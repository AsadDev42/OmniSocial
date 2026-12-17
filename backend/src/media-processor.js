'use strict';

// Phase 3 Media Processing Pipeline, Video Thumbnail Extractor,
// HTTP Range Partial-Content Streamer & SSRF-Guarded BYOK Stock Media Proxy.
// Zero shell interpolation (child_process.spawn with strict arg arrays & shell: false).

const { spawn } = require('node:child_process');
const dns = require('node:dns');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { validatePublicHttpsUrl, verifyPublicDnsHost } = require('./direct-publishers');
const {
  detectMediaMagic,
  sha256Hex,
  sanitizeFilename,
} = require('./media-storage');

let _sharpChecked = false;
let _sharpMod = null;
function getSharp() {
  if (!_sharpChecked) {
    _sharpChecked = true;
    try {
      _sharpMod = require('sharp');
    } catch {
      _sharpMod = null;
    }
  }
  return _sharpMod;
}

const MAX_STDIO_BYTES = 256 * 1024;
const MAX_STOCK_RESPONSE_BYTES = 2 * 1024 * 1024;
const DEFAULT_STOCK_TIMEOUT_MS = 10000;
const ALLOWED_FFMPEG_PRESETS = new Set(['ultrafast', 'superfast', 'veryfast', 'faster', 'fast', 'medium']);

const STOCK_PROVIDERS = Object.freeze({
  unsplash: Object.freeze({
    id: 'unsplash',
    label: 'Unsplash',
    allowedHost: 'api.unsplash.com',
    baseUrl: 'https://api.unsplash.com/search/photos',
    envVars: Object.freeze(['UNSPLASH_ACCESS_KEY', 'OMNI_UNSPLASH_KEY']),
    docsUrl: 'https://unsplash.com/developers',
  }),
  pexels: Object.freeze({
    id: 'pexels',
    label: 'Pexels',
    allowedHost: 'api.pexels.com',
    baseUrl: 'https://api.pexels.com/v1/search',
    envVars: Object.freeze(['PEXELS_API_KEY', 'OMNI_PEXELS_KEY']),
    docsUrl: 'https://www.pexels.com/api/',
  }),
  giphy: Object.freeze({
    id: 'giphy',
    label: 'Giphy',
    allowedHost: 'api.giphy.com',
    baseUrl: 'https://api.giphy.com/v1/gifs/search',
    envVars: Object.freeze(['GIPHY_API_KEY', 'OMNI_GIPHY_KEY']),
    docsUrl: 'https://developers.giphy.com/',
  }),
});

function redactSecrets(text, secrets = []) {
  let out = String(text ?? '');
  const list = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const s of list) {
    if (out.includes(s)) out = out.split(s).join('[redacted]');
  }
  return out;
}

// =========================================================================
// Safe Binary Execution (strict argument arrays, shell: false ALWAYS)
// =========================================================================

function assertSafeArgs(args) {
  if (!Array.isArray(args)) throw new Error('Binary arguments must be an array of strings.');
  for (const arg of args) {
    if (typeof arg !== 'string' || arg.includes('\0')) {
      throw new Error('Binary arguments must be clean strings without null bytes.');
    }
  }
}

function assertSafeLocalFilePath(filePath) {
  if (typeof filePath !== 'string' || !filePath.trim() || filePath.includes('\0')) {
    throw new Error('Invalid local media file path.');
  }
  const abs = path.resolve(filePath);
  if (abs.startsWith('-')) {
    throw new Error('Resolved file path cannot start with a flag prefix.');
  }
  return abs;
}

async function spawnSafeBinary(binary, args, opts = {}) {
  if (typeof binary !== 'string' || !binary.trim() || binary.includes('\0')) {
    return { ok: false, notFound: false, code: 'INVALID_BINARY', error: 'Invalid binary path.' };
  }
  assertSafeArgs(args);
  const spawnImpl = opts.spawnImpl || spawn;
  const timeoutMs = Number.isFinite(Number(opts.timeoutMs))
    ? Math.max(500, Math.min(300000, Number(opts.timeoutMs)))
    : 30000;

  return new Promise((resolve) => {
    let settled = false;
    let child;
    try {
      // Security invariant: shell MUST always be false; args are passed strictly as an array.
      child = spawnImpl(binary, args, {
        shell: false,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      return resolve({
        ok: false,
        notFound: err && err.code === 'ENOENT',
        code: (err && err.code) || 'SPAWN_FAILED',
        error: String((err && err.message) || 'Failed to spawn process.'),
        stdout: '',
        stderr: '',
      });
    }

    const stdoutChunks = [];
    const stderrChunks = [];
    let stdoutLen = 0;
    let stderrLen = 0;
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill('SIGTERM'); } catch { /* ignore */ }
      setTimeout(() => {
        try { child.kill('SIGKILL'); } catch { /* ignore */ }
      }, 1500).unref();
    }, timeoutMs);
    timer.unref();

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    if (child.stdout) {
      child.stdout.on('data', (chunk) => {
        if (stdoutLen < MAX_STDIO_BYTES) {
          const slice = chunk.subarray(0, MAX_STDIO_BYTES - stdoutLen);
          stdoutChunks.push(slice);
          stdoutLen += slice.length;
        }
      });
    }
    if (child.stderr) {
      child.stderr.on('data', (chunk) => {
        if (stderrLen < MAX_STDIO_BYTES) {
          const slice = chunk.subarray(0, MAX_STDIO_BYTES - stderrLen);
          stderrChunks.push(slice);
          stderrLen += slice.length;
        }
      });
    }

    child.on('error', (err) => {
      finish({
        ok: false,
        notFound: err && err.code === 'ENOENT',
        code: (err && err.code) || 'PROCESS_ERROR',
        error: String((err && err.message) || 'Process error.'),
        stdout: Buffer.concat(stdoutChunks).toString('utf8'),
        stderr: Buffer.concat(stderrChunks).toString('utf8'),
      });
    });

    child.on('close', (exitCode, signal) => {
      const stdout = Buffer.concat(stdoutChunks).toString('utf8');
      const stderr = Buffer.concat(stderrChunks).toString('utf8');
      if (timedOut) {
        return finish({
          ok: false,
          notFound: false,
          code: 'TIMEOUT',
          exitCode,
          signal,
          error: `Process timed out after ${timeoutMs}ms.`,
          stdout,
          stderr,
        });
      }
      if (exitCode === 0) {
        return finish({ ok: true, notFound: false, exitCode: 0, stdout, stderr });
      }
      return finish({
        ok: false,
        notFound: false,
        code: 'NON_ZERO_EXIT',
        exitCode,
        signal,
        error: stderr.trim().slice(0, 400) || `Process exited with code ${exitCode}.`,
        stdout,
        stderr,
      });
    });
  });
}

async function detectFfmpegCapabilities(opts = {}) {
  const env = opts.env || process.env;
  const ffmpegBin = opts.ffmpegPath || env.FFMPEG_PATH || 'ffmpeg';
  const ffprobeBin = opts.ffprobePath || env.FFPROBE_PATH || 'ffprobe';

  const [ffRes, fpRes] = await Promise.all([
    spawnSafeBinary(ffmpegBin, ['-version'], { timeoutMs: 4000, spawnImpl: opts.spawnImpl }),
    spawnSafeBinary(ffprobeBin, ['-version'], { timeoutMs: 4000, spawnImpl: opts.spawnImpl }),
  ]);

  return {
    ffmpeg: ffRes.ok,
    ffprobe: fpRes.ok,
    ffmpegVersion: ffRes.ok ? (ffRes.stdout.split(/\r?\n/)[0] || '').trim() : null,
    ffprobeVersion: fpRes.ok ? (fpRes.stdout.split(/\r?\n/)[0] || '').trim() : null,
  };
}

// =========================================================================
// Image Normalization & Thumbnail Generation (sharp + graceful fallback)
// =========================================================================

async function normalizeImage(inputBuffer, opts = {}) {
  const buf = Buffer.isBuffer(inputBuffer) ? inputBuffer : Buffer.from(inputBuffer);
  const detected = detectMediaMagic(buf);
  if (!detected || detected.mediaKind !== 'image') {
    throw new Error('normalizeImage requires a valid image buffer (PNG, JPEG, WebP, or GIF).');
  }

  const sharp = opts.sharpImpl !== undefined ? opts.sharpImpl : getSharp();
  const stripMetadata = opts.stripMetadata !== false;
  const maxWidth = Number.isInteger(opts.maxWidth) && opts.maxWidth >= 64 ? opts.maxWidth : 4096;
  const maxHeight = Number.isInteger(opts.maxHeight) && opts.maxHeight >= 64 ? opts.maxHeight : 4096;

  // Preserve animated GIFs untouched unless explicitly flattened
  if (!sharp || (detected.mimeType === 'image/gif' && !opts.flattenGif)) {
    return {
      buffer: buf,
      mimeType: detected.mimeType,
      width: detected.width,
      height: detected.height,
      sizeBytes: buf.length,
      sha256: sha256Hex(buf),
      normalized: false,
      exifStripped: false,
      fallback: !sharp,
      processor: sharp ? 'passthrough_gif' : 'header_fallback',
    };
  }

  try {
    let pipeline = sharp(buf, { limitInputPixels: 268402689 });
    const meta = await pipeline.metadata();

    if (opts.reencode !== false) {
      pipeline = pipeline.rotate(); // Apply EXIF orientation before stripping EXIF
      if ((meta.width && meta.width > maxWidth) || (meta.height && meta.height > maxHeight)) {
        pipeline = pipeline.resize({
          width: maxWidth,
          height: maxHeight,
          fit: 'inside',
          withoutEnlargement: true,
        });
      }
      if (!stripMetadata) {
        pipeline = pipeline.withMetadata();
      }
      if (detected.mimeType === 'image/jpeg') {
        pipeline = pipeline.jpeg({ quality: Number(opts.quality) || 88, mozjpeg: false });
      } else if (detected.mimeType === 'image/webp') {
        pipeline = pipeline.webp({ quality: Number(opts.quality) || 86 });
      } else if (detected.mimeType === 'image/png') {
        pipeline = pipeline.png({ compressionLevel: 6 });
      }

      const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
      return {
        buffer: data,
        mimeType: detected.mimeType,
        width: info.width || meta.width || detected.width,
        height: info.height || meta.height || detected.height,
        sizeBytes: data.length,
        sha256: sha256Hex(data),
        normalized: true,
        exifStripped: stripMetadata,
        fallback: false,
        processor: 'sharp',
      };
    }

    return {
      buffer: buf,
      mimeType: detected.mimeType,
      width: meta.width || detected.width,
      height: meta.height || detected.height,
      sizeBytes: buf.length,
      sha256: sha256Hex(buf),
      normalized: false,
      exifStripped: false,
      fallback: false,
      processor: 'sharp_probe',
    };
  } catch {
    return {
      buffer: buf,
      mimeType: detected.mimeType,
      width: detected.width,
      height: detected.height,
      sizeBytes: buf.length,
      sha256: sha256Hex(buf),
      normalized: false,
      exifStripped: false,
      fallback: true,
      processor: 'header_fallback',
    };
  }
}

async function generateImageThumbnail(inputBuffer, opts = {}) {
  const buf = Buffer.isBuffer(inputBuffer) ? inputBuffer : Buffer.from(inputBuffer);
  const detected = detectMediaMagic(buf);
  if (!detected || detected.mediaKind !== 'image') {
    throw new Error('generateImageThumbnail requires a valid image buffer.');
  }

  const sharp = opts.sharpImpl !== undefined ? opts.sharpImpl : getSharp();
  const maxWidth = Number.isInteger(opts.width) && opts.width >= 64 && opts.width <= 1920 ? opts.width : 640;
  const maxHeight = Number.isInteger(opts.height) && opts.height >= 64 && opts.height <= 1920 ? opts.height : 640;
  const quality = Number.isInteger(opts.quality) && opts.quality >= 40 && opts.quality <= 95 ? opts.quality : 82;

  if (!sharp) {
    return {
      buffer: buf,
      mimeType: detected.mimeType,
      width: detected.width,
      height: detected.height,
      sizeBytes: buf.length,
      sha256: sha256Hex(buf),
      fallback: true,
    };
  }

  try {
    const { data, info } = await sharp(buf, { limitInputPixels: 268402689 })
      .rotate()
      .resize({ width: maxWidth, height: maxHeight, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality })
      .toBuffer({ resolveWithObject: true });

    return {
      buffer: data,
      mimeType: 'image/jpeg',
      width: info.width || detected.width,
      height: info.height || detected.height,
      sizeBytes: data.length,
      sha256: sha256Hex(data),
      fallback: false,
    };
  } catch {
    return {
      buffer: buf,
      mimeType: detected.mimeType,
      width: detected.width,
      height: detected.height,
      sizeBytes: buf.length,
      sha256: sha256Hex(buf),
      fallback: true,
    };
  }
}

// =========================================================================
// Video Probing, Async Normalization & Thumbnail Frame Extraction (FFmpeg)
// =========================================================================

function parseFpsRatio(raw) {
  if (typeof raw !== 'string' || !raw.includes('/')) return null;
  const [numRaw, denRaw] = raw.split('/');
  const num = Number(numRaw);
  const den = Number(denRaw);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return null;
  return Math.round((num / den) * 100) / 100;
}

async function probeVideo(inputPath, opts = {}) {
  const absInput = assertSafeLocalFilePath(inputPath);
  const env = opts.env || process.env;
  const ffprobeBin = opts.ffprobePath || env.FFPROBE_PATH || 'ffprobe';

  const res = await spawnSafeBinary(
    ffprobeBin,
    ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', absInput],
    { timeoutMs: opts.timeoutMs || 15000, spawnImpl: opts.spawnImpl }
  );

  if (!res.ok) {
    return {
      ok: true,
      probed: false,
      fallback: true,
      ffmpegAvailable: !res.notFound,
      width: null,
      height: null,
      durationMs: null,
      videoCodec: null,
      audioCodec: null,
      hasAudio: false,
      fps: null,
      bitrate: null,
      note: res.notFound
        ? 'ffprobe not installed; using graceful fallback video metadata.'
        : 'ffprobe could not parse video container; using graceful fallback metadata.',
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(res.stdout || '{}');
  } catch {
    return {
      ok: true,
      probed: false,
      fallback: true,
      ffmpegAvailable: true,
      width: null,
      height: null,
      durationMs: null,
      videoCodec: null,
      audioCodec: null,
      hasAudio: false,
      fps: null,
      bitrate: null,
      note: 'ffprobe returned non-JSON output; using fallback metadata.',
    };
  }

  const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
  const videoStream = streams.find((s) => s && s.codec_type === 'video') || null;
  const audioStream = streams.find((s) => s && s.codec_type === 'audio') || null;
  const format = parsed.format && typeof parsed.format === 'object' ? parsed.format : {};

  const durationSec = Number(format.duration ?? (videoStream && videoStream.duration));
  const durationMs = Number.isFinite(durationSec) && durationSec >= 0 ? Math.round(durationSec * 1000) : null;
  const width = videoStream && Number.isInteger(Number(videoStream.width)) ? Number(videoStream.width) : null;
  const height = videoStream && Number.isInteger(Number(videoStream.height)) ? Number(videoStream.height) : null;

  return {
    ok: true,
    probed: true,
    fallback: false,
    ffmpegAvailable: true,
    width,
    height,
    durationMs,
    videoCodec: (videoStream && videoStream.codec_name) || null,
    audioCodec: (audioStream && audioStream.codec_name) || null,
    hasAudio: Boolean(audioStream),
    fps: videoStream ? parseFpsRatio(videoStream.avg_frame_rate || videoStream.r_frame_rate) : null,
    bitrate: format.bit_rate ? Number(format.bit_rate) || null : null,
  };
}

async function normalizeVideo(inputPath, outputPath, opts = {}) {
  const absInput = assertSafeLocalFilePath(inputPath);
  const absOutput = assertSafeLocalFilePath(outputPath);
  const env = opts.env || process.env;
  const ffmpegBin = opts.ffmpegPath || env.FFMPEG_PATH || 'ffmpeg';

  const maxWidth = Number.isInteger(opts.maxWidth) && opts.maxWidth >= 160 && opts.maxWidth <= 3840
    ? opts.maxWidth
    : 1920;
  const crf = Number.isInteger(opts.crf) && opts.crf >= 15 && opts.crf <= 35 ? opts.crf : 23;
  const preset = ALLOWED_FFMPEG_PRESETS.has(opts.preset) ? opts.preset : 'veryfast';

  const args = [
    '-y',
    '-i', absInput,
    '-movflags', '+faststart',
    '-c:v', 'libx264',
    '-preset', preset,
    '-crf', String(crf),
    '-pix_fmt', 'yuv420p',
    '-vf', `scale=min(${maxWidth}\\,iw):-2`,
    '-c:a', 'aac',
    '-b:a', '128k',
    absOutput,
  ];

  const res = await spawnSafeBinary(ffmpegBin, args, {
    timeoutMs: opts.timeoutMs || 120000,
    spawnImpl: opts.spawnImpl,
  });

  if (!res.ok) {
    return {
      ok: true,
      normalized: false,
      fallback: true,
      ffmpegAvailable: !res.notFound,
      reason: res.notFound ? 'ffmpeg_unavailable' : 'ffmpeg_failed',
      error: res.error,
    };
  }

  const probe = await probeVideo(absOutput, opts);
  return {
    ok: true,
    normalized: true,
    fallback: false,
    ffmpegAvailable: true,
    outputPath: absOutput,
    metadata: probe,
  };
}

async function extractVideoThumbnail(inputPath, opts = {}) {
  const absInput = assertSafeLocalFilePath(inputPath);
  const env = opts.env || process.env;
  const ffmpegBin = opts.ffmpegPath || env.FFMPEG_PATH || 'ffmpeg';

  const rawTs = opts.timestampSeconds !== undefined ? Number(opts.timestampSeconds) : 0;
  if (!Number.isFinite(rawTs) || rawTs < 0 || rawTs > 86400) {
    return { ok: false, code: 'INVALID_TIMESTAMP', error: 'timestamp_seconds must be a number between 0 and 86400.' };
  }
  const safeWidth = Number.isInteger(opts.width) && opts.width >= 64 && opts.width <= 1920 ? opts.width : 640;
  const tsStr = rawTs.toFixed(3);

  const ownTemp = !opts.outputPath;
  const absOutput = ownTemp
    ? path.join(os.tmpdir(), `omni-thumb-${crypto.randomBytes(8).toString('hex')}.jpg`)
    : assertSafeLocalFilePath(opts.outputPath);

  const args = [
    '-y',
    '-ss', tsStr,
    '-i', absInput,
    '-frames:v', '1',
    '-vf', `scale=min(${safeWidth}\\,iw):-2`,
    '-q:v', '3',
    '-f', 'image2',
    absOutput,
  ];

  try {
    const res = await spawnSafeBinary(ffmpegBin, args, {
      timeoutMs: opts.timeoutMs || 30000,
      spawnImpl: opts.spawnImpl,
    });

    if (!res.ok) {
      return {
        ok: false,
        ffmpegAvailable: !res.notFound,
        code: res.notFound ? 'FFMPEG_UNAVAILABLE' : 'THUMBNAIL_EXTRACT_FAILED',
        error: res.notFound
          ? 'Local ffmpeg binary is not installed; upload a browser-captured poster frame instead.'
          : (res.error || 'Could not extract video thumbnail frame.'),
      };
    }

    const buf = await fs.promises.readFile(absOutput);
    const detected = detectMediaMagic(buf);
    if (!detected || detected.mediaKind !== 'image') {
      return {
        ok: false,
        ffmpegAvailable: true,
        code: 'THUMBNAIL_INVALID_OUTPUT',
        error: 'Extracted thumbnail frame is not a valid image.',
      };
    }

    return {
      ok: true,
      ffmpegAvailable: true,
      buffer: buf,
      mimeType: detected.mimeType,
      sizeBytes: buf.length,
      sha256: sha256Hex(buf),
      width: detected.width,
      height: detected.height,
      timestampSeconds: rawTs,
    };
  } finally {
    if (ownTemp) {
      await fs.promises.unlink(absOutput).catch(() => {});
    }
  }
}

async function processUploadedMedia(buffer, validation, opts = {}) {
  if (validation.mediaKind === 'image') {
    const normalized = await normalizeImage(buffer, opts);
    let thumbnail = null;
    if (opts.generateThumbnail !== false) {
      thumbnail = await generateImageThumbnail(normalized.buffer, {
        width: 480,
        height: 480,
        sharpImpl: opts.sharpImpl,
      }).catch(() => null);
    }
    return {
      buffer: normalized.buffer,
      mimeType: normalized.mimeType,
      width: normalized.width,
      height: normalized.height,
      durationMs: null,
      sizeBytes: normalized.sizeBytes,
      sha256: normalized.sha256,
      thumbnail,
      processingMeta: {
        processor: normalized.processor,
        normalized: normalized.normalized,
        exif_stripped: normalized.exifStripped,
        fallback: normalized.fallback,
      },
    };
  }

  // Video: probe metadata using local temp file (or existing file path) with graceful fallback
  let tmpPath = null;
  let targetPath = opts.localFilePath || null;
  try {
    if (!targetPath) {
      tmpPath = path.join(os.tmpdir(), `omni-probe-${crypto.randomBytes(8).toString('hex')}${validation.ext}`);
      await fs.promises.writeFile(tmpPath, buffer);
      targetPath = tmpPath;
    }
    const probe = await probeVideo(targetPath, opts);
    return {
      buffer,
      mimeType: validation.mimeType,
      width: probe.width,
      height: probe.height,
      durationMs: probe.durationMs,
      sizeBytes: buffer.length,
      sha256: validation.sha256,
      thumbnail: null,
      processingMeta: {
        probed: probe.probed,
        ffmpeg_available: probe.ffmpegAvailable,
        fallback: probe.fallback,
        video_codec: probe.videoCodec,
        audio_codec: probe.audioCodec,
        has_audio: probe.hasAudio,
        fps: probe.fps,
        bitrate: probe.bitrate,
        note: probe.note || null,
      },
    };
  } finally {
    if (tmpPath) {
      await fs.promises.unlink(tmpPath).catch(() => {});
    }
  }
}

// =========================================================================
// HTTP Range Partial-Content Streamer (RFC 9110)
// =========================================================================

function parseHttpRange(rangeHeader, totalSize) {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;
  if (!Number.isInteger(totalSize) || totalSize <= 0) {
    return { valid: false, status: 416, reason: 'empty_resource' };
  }
  const trimmed = rangeHeader.trim();
  if (!trimmed.toLowerCase().startsWith('bytes=')) {
    return { valid: false, status: 416, reason: 'unsupported_unit' };
  }
  const spec = trimmed.slice(6).trim();
  // Reject multi-range specs for simplicity & DoS safety
  if (!spec || spec.includes(',')) {
    return { valid: false, status: 416, reason: 'multi_range_unsupported' };
  }
  const m = /^(\d*)-(\d*)$/.exec(spec);
  if (!m || (m[1] === '' && m[2] === '')) {
    return { valid: false, status: 416, reason: 'malformed_range' };
  }

  let start;
  let end;
  if (m[1] === '') {
    // Suffix byte range: bytes=-500
    const suffix = Number(m[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) {
      return { valid: false, status: 416, reason: 'invalid_suffix' };
    }
    start = Math.max(0, totalSize - suffix);
    end = totalSize - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? totalSize - 1 : Number(m[2]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
      return { valid: false, status: 416, reason: 'invalid_bounds' };
    }
    if (start >= totalSize || start > end || start < 0) {
      return { valid: false, status: 416, reason: 'unsatisfiable' };
    }
    if (end >= totalSize) end = totalSize - 1;
  }

  return {
    valid: true,
    start,
    end,
    contentLength: end - start + 1,
    contentRange: `bytes ${start}-${end}/${totalSize}`,
  };
}

function safeContentDispositionFilename(filename) {
  return sanitizeFilename(filename, '.bin').replace(/["\\]/g, '_');
}

async function streamMediaWithRange(req, res, { driver, objectKey, mimeType, filename, totalSize, etag, cacheControl = 'private, max-age=900' }) {
  let sizeBytes = Number.isInteger(totalSize) && totalSize > 0 ? totalSize : null;
  let resolvedEtag = etag || null;

  if (sizeBytes === null) {
    const st = await driver.stat(objectKey);
    if (!st.exists) {
      return res.status(404).json({ ok: false, code: 'BLOB_NOT_FOUND', error: 'Media blob not found.' });
    }
    sizeBytes = st.sizeBytes;
    if (!resolvedEtag && st.etag) resolvedEtag = st.etag;
  }

  const rangeHeader = req.headers && req.headers.range;
  const parsedRange = parseHttpRange(rangeHeader, sizeBytes);

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', mimeType || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('Content-Disposition', `inline; filename="${safeContentDispositionFilename(filename)}"`);
  if (resolvedEtag) res.setHeader('ETag', resolvedEtag);

  if (parsedRange && !parsedRange.valid) {
    res.setHeader('Content-Range', `bytes */${sizeBytes}`);
    return res.status(416).end();
  }

  const isHead = String(req.method || 'GET').toUpperCase() === 'HEAD';

  if (parsedRange && parsedRange.valid) {
    res.setHeader('Content-Range', parsedRange.contentRange);
    res.setHeader('Content-Length', String(parsedRange.contentLength));
    res.status(206);
    if (isHead) return res.end();

    let streamObj;
    try {
      streamObj = await driver.getStream(objectKey, { start: parsedRange.start, end: parsedRange.end });
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        return res.status(404).json({ ok: false, code: 'BLOB_NOT_FOUND', error: 'Media blob not found.' });
      }
      throw err;
    }
    return pipeStreamToResponse(streamObj.stream, res);
  }

  res.setHeader('Content-Length', String(sizeBytes));
  res.status(200);
  if (isHead) return res.end();

  let streamObj;
  try {
    streamObj = await driver.getStream(objectKey);
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return res.status(404).json({ ok: false, code: 'BLOB_NOT_FOUND', error: 'Media blob not found.' });
    }
    throw err;
  }
  return pipeStreamToResponse(streamObj.stream, res);
}

function pipeStreamToResponse(stream, res) {
  return new Promise((resolve, reject) => {
    let finished = false;
    const done = (err) => {
      if (finished) return;
      finished = true;
      if (err) reject(err);
      else resolve();
    };
    stream.on('error', (err) => {
      if (!res.headersSent) {
        res.status(500).json({ ok: false, code: 'STREAM_ERROR', error: 'Failed to read media stream.' });
      } else {
        res.destroy(err);
      }
      done();
    });
    res.on('close', () => {
      if (typeof stream.destroy === 'function') stream.destroy();
      done();
    });
    res.on('finish', () => done());
    stream.pipe(res);
  });
}

// =========================================================================
// SSRF-Guarded BYOK Stock Media Search Proxy (Unsplash, Pexels, Giphy)
// =========================================================================

function resolveStockProviderKey(provider, opts = {}) {
  if (typeof opts.apiKey === 'string' && opts.apiKey.trim()) return opts.apiKey.trim();
  const env = opts.env || process.env;
  const spec = STOCK_PROVIDERS[provider];
  if (!spec) return '';
  for (const name of spec.envVars) {
    if (typeof env[name] === 'string' && env[name].trim()) return env[name].trim();
  }
  return '';
}

function getStockProviderStatus(env = process.env) {
  const out = {};
  for (const [id, spec] of Object.entries(STOCK_PROVIDERS)) {
    out[id] = {
      configured: Boolean(resolveStockProviderKey(id, { env })),
      env_var: spec.envVars[0],
    };
  }
  return out;
}

async function validateStockTargetUrl(rawUrl, allowedHost, lookupImpl) {
  const urlCheck = validatePublicHttpsUrl(rawUrl, { label: 'Stock media API URL', maxLength: 2048 });
  if (!urlCheck.ok) {
    return { ok: false, code: 'SSRF_BLOCKED', error: urlCheck.error };
  }
  const parsed = new URL(urlCheck.url);
  if (parsed.hostname.toLowerCase() !== allowedHost) {
    return {
      ok: false,
      code: 'SSRF_BLOCKED',
      error: `Stock media host "${parsed.hostname}" is not in the pinned allowlist (${allowedHost}).`,
    };
  }
  const dnsCheck = await verifyPublicDnsHost(urlCheck.url, lookupImpl);
  if (!dnsCheck.ok) {
    return { ok: false, code: 'SSRF_BLOCKED', error: dnsCheck.error };
  }
  return { ok: true, url: urlCheck.url };
}

async function readJsonCapped(res, maxBytes = MAX_STOCK_RESPONSE_BYTES) {
  if (res && res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new Error('Upstream stock media response exceeded size limit.');
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }
  if (res && typeof res.text === 'function') {
    const txt = await res.text();
    if (Buffer.byteLength(txt, 'utf8') > maxBytes) {
      throw new Error('Upstream stock media response exceeded size limit.');
    }
    return JSON.parse(txt);
  }
  if (res && typeof res.json === 'function') {
    return res.json();
  }
  return {};
}

function normalizeUnsplashResults(data) {
  const results = Array.isArray(data && data.results) ? data.results : [];
  return {
    total: Number(data && data.total) || results.length,
    items: results.map((r) => ({
      id: String(r.id || ''),
      provider: 'unsplash',
      kind: 'image',
      title: String(r.description || r.alt_description || 'Unsplash Photo').slice(0, 200),
      alt_text: String(r.alt_description || r.description || '').slice(0, 500),
      width: Number(r.width) || null,
      height: Number(r.height) || null,
      preview_url: (r.urls && (r.urls.small || r.urls.thumb || r.urls.regular)) || '',
      full_url: (r.urls && (r.urls.regular || r.urls.full || r.urls.small)) || '',
      mime_type: 'image/jpeg',
      author_name: (r.user && r.user.name) || 'Unsplash Photographer',
      author_url: (r.user && r.user.links && r.user.links.html) || 'https://unsplash.com',
      attribution: `Photo by ${(r.user && r.user.name) || 'Unknown'} on Unsplash`,
    })),
  };
}

function normalizePexelsResults(data) {
  const photos = Array.isArray(data && data.photos) ? data.photos : [];
  return {
    total: Number(data && data.total_results) || photos.length,
    items: photos.map((p) => ({
      id: String(p.id || ''),
      provider: 'pexels',
      kind: 'image',
      title: String(p.alt || `Pexels Photo ${p.id || ''}`).slice(0, 200),
      alt_text: String(p.alt || '').slice(0, 500),
      width: Number(p.width) || null,
      height: Number(p.height) || null,
      preview_url: (p.src && (p.src.medium || p.src.small || p.src.large)) || '',
      full_url: (p.src && (p.src.large2x || p.src.original || p.src.large)) || '',
      mime_type: 'image/jpeg',
      author_name: p.photographer || 'Pexels Photographer',
      author_url: p.photographer_url || 'https://www.pexels.com',
      attribution: `Photo by ${p.photographer || 'Unknown'} on Pexels`,
    })),
  };
}

function normalizeGiphyResults(data) {
  const list = Array.isArray(data && data.data) ? data.data : [];
  return {
    total: Number(data && data.pagination && data.pagination.total_count) || list.length,
    items: list.map((g) => {
      const images = g.images && typeof g.images === 'object' ? g.images : {};
      const orig = images.original || {};
      const preview = images.fixed_width || images.downsized_medium || orig;
      return {
        id: String(g.id || ''),
        provider: 'giphy',
        kind: 'gif',
        title: String(g.title || 'Giphy GIF').slice(0, 200),
        alt_text: String(g.alt_text || g.title || '').slice(0, 500),
        width: Number(orig.width || preview.width) || null,
        height: Number(orig.height || preview.height) || null,
        preview_url: preview.url || orig.url || '',
        full_url: orig.url || preview.url || '',
        mime_type: 'image/gif',
        author_name: g.username || 'GIPHY',
        author_url: g.url || 'https://giphy.com',
        attribution: `GIF via GIPHY${g.username ? ` (@${g.username})` : ''}`,
      };
    }),
  };
}

async function searchStockMedia({
  provider,
  query,
  page = 1,
  perPage = 20,
  apiKey,
  baseUrlOverride,
  env = process.env,
  fetchImpl = globalThis.fetch,
  lookupImpl = (host, o) => dns.promises.lookup(host, o),
  timeoutMs = DEFAULT_STOCK_TIMEOUT_MS,
} = {}) {
  const cleanProvider = String(provider || '').trim().toLowerCase();
  const spec = STOCK_PROVIDERS[cleanProvider];
  if (!spec) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_PROVIDER',
      error: `Unsupported stock provider "${cleanProvider}". Use unsplash, pexels, or giphy.`,
    };
  }

  const cleanQuery = typeof query === 'string' ? query.trim() : '';
  if (!cleanQuery || cleanQuery.length > 200) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_QUERY',
      error: 'Search query "q" must be 1-200 characters.',
    };
  }

  const safePage = Number.isInteger(Number(page)) && Number(page) >= 1 && Number(page) <= 100
    ? Number(page) : 1;
  const safePerPage = Number.isInteger(Number(perPage)) && Number(perPage) >= 1 && Number(perPage) <= 50
    ? Number(perPage) : 20;

  // Run SSRF check BEFORE checking API key so explicit SSRF injection attempts always fail closed with 400!
  const targetBase = typeof baseUrlOverride === 'string' && baseUrlOverride.trim()
    ? baseUrlOverride.trim()
    : spec.baseUrl;

  const ssrfBaseCheck = await validateStockTargetUrl(targetBase, spec.allowedHost, lookupImpl);
  if (!ssrfBaseCheck.ok) {
    return {
      ok: false,
      status: 400,
      code: ssrfBaseCheck.code,
      error: ssrfBaseCheck.error,
    };
  }

  const resolvedKey = resolveStockProviderKey(cleanProvider, { apiKey, env });
  if (!resolvedKey) {
    return {
      ok: true,
      status: 200,
      configured: false,
      provider: cleanProvider,
      query: cleanQuery,
      page: safePage,
      per_page: safePerPage,
      total: 0,
      items: [],
      setup: {
        env_var: spec.envVars[0],
        docs_url: spec.docsUrl,
        message: `${spec.label} BYOK API key is not configured. Set ${spec.envVars[0]} on the backend to enable live ${spec.label} search.`,
      },
    };
  }

  const targetUrl = new URL(ssrfBaseCheck.url);
  const headers = {
    Accept: 'application/json',
    'User-Agent': 'OmniSocial-MediaStudio/1.0',
  };

  if (cleanProvider === 'unsplash') {
    targetUrl.searchParams.set('query', cleanQuery);
    targetUrl.searchParams.set('page', String(safePage));
    targetUrl.searchParams.set('per_page', String(safePerPage));
    headers.Authorization = `Client-ID ${resolvedKey}`;
  } else if (cleanProvider === 'pexels') {
    targetUrl.searchParams.set('query', cleanQuery);
    targetUrl.searchParams.set('page', String(safePage));
    targetUrl.searchParams.set('per_page', String(safePerPage));
    headers.Authorization = resolvedKey;
  } else if (cleanProvider === 'giphy') {
    targetUrl.searchParams.set('api_key', resolvedKey);
    targetUrl.searchParams.set('q', cleanQuery);
    targetUrl.searchParams.set('limit', String(safePerPage));
    targetUrl.searchParams.set('offset', String((safePage - 1) * safePerPage));
    targetUrl.searchParams.set('rating', 'g');
  }

  let res;
  try {
    res = await fetchImpl(targetUrl.toString(), {
      method: 'GET',
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    return {
      ok: false,
      status: 502,
      code: 'UPSTREAM_NETWORK_ERROR',
      error: redactSecrets(`${spec.label} request failed: ${(err && err.message) || 'network error'}`, [resolvedKey]),
    };
  }

  if (!res || !res.ok) {
    const status = res ? res.status : 502;
    return {
      ok: false,
      status: status === 401 || status === 403 ? 502 : status,
      code: 'UPSTREAM_HTTP_ERROR',
      error: redactSecrets(`${spec.label} returned HTTP ${status}.`, [resolvedKey]),
    };
  }

  let data;
  try {
    data = await readJsonCapped(res, MAX_STOCK_RESPONSE_BYTES);
  } catch (err) {
    return {
      ok: false,
      status: 502,
      code: 'UPSTREAM_PARSE_ERROR',
      error: redactSecrets(`${spec.label} returned invalid JSON: ${(err && err.message) || 'parse error'}`, [resolvedKey]),
    };
  }

  const normalized = cleanProvider === 'unsplash'
    ? normalizeUnsplashResults(data)
    : (cleanProvider === 'pexels' ? normalizePexelsResults(data) : normalizeGiphyResults(data));

  return {
    ok: true,
    status: 200,
    configured: true,
    provider: cleanProvider,
    query: cleanQuery,
    page: safePage,
    per_page: safePerPage,
    total: normalized.total,
    items: normalized.items,
  };
}

module.exports = {
  STOCK_PROVIDERS,
  isSharpAvailable: () => Boolean(getSharp()),
  spawnSafeBinary,
  detectFfmpegCapabilities,
  normalizeImage,
  generateImageThumbnail,
  probeVideo,
  normalizeVideo,
  extractVideoThumbnail,
  processUploadedMedia,
  parseHttpRange,
  streamMediaWithRange,
  getStockProviderStatus,
  validateStockTargetUrl,
  searchStockMedia,
};

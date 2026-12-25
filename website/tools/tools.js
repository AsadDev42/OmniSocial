/* OmniSocial Free Creator Web Tools Hub (website/tools/tools.js)
   Strict Zero-CDN CSP: pure vanilla JS, DOM createElement/textContent/addEventListener,
   zero external CDN dependencies, zero inline handler attributes, zero dynamic markup strings. */
(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const XLINK_ICON_PATH = "../platform-icons.svg";
  const UTM_HISTORY_KEY = "omni-tools-utm-history";
  const TIME_FMT_KEY = "sm-time-format";
  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

  const $ = (id) => document.getElementById(id);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null && text !== "") {
      node.textContent = String(text);
    }
    return node;
  }

  function cleanStr(val, max = 2000) {
    return String(val == null ? "" : val).replace(CONTROL_RE, "").trim().slice(0, max);
  }

  let toastTimer = 0;
  function showToast(msg) {
    let box = $("tools-toast");
    if (!box) {
      box = el("div", "tool-toast");
      box.id = "tools-toast";
      box.setAttribute("role", "status");
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    box.textContent = String(msg || "");
    box.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      box.classList.remove("is-visible");
    }, 2400);
  }

  function copyText(text, btn, okMsg) {
    const str = String(text || "");
    if (!str) {
      showToast("Nothing to copy yet.");
      return;
    }
    const finish = () => {
      if (btn) {
        const orig = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = orig;
        btn.textContent = "Copied";
        window.setTimeout(() => {
          if (btn.isConnected) btn.textContent = orig;
        }, 1600);
      }
      showToast(okMsg || "Copied to clipboard.");
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(str).then(finish).catch(() => {
        showToast("Clipboard blocked by browser. Select and copy manually.");
      });
    } else {
      showToast("Clipboard unavailable in this browser context.");
    }
  }

  function downloadFile(filename, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function makePlatformBadge(platform) {
    if (platform.icon) {
      const wrap = el("span", "pf-badge pf-bg-" + platform.icon);
      wrap.setAttribute("aria-hidden", "true");
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "pf-icon pf-c-" + platform.icon);
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "16");
      svg.setAttribute("focusable", "false");
      const use = document.createElementNS(SVG_NS, "use");
      use.setAttribute("href", XLINK_ICON_PATH + "#" + platform.icon);
      svg.appendChild(use);
      wrap.appendChild(svg);
      return wrap;
    }
    const mono = el("span", "cc-monogram", platform.mono || platform.name.slice(0, 2).toUpperCase());
    mono.setAttribute("aria-hidden", "true");
    return mono;
  }

  /* ==========================================================================
     1. Shared Theme & Navigation Polish (website/tools/* depth = ../../)
     ========================================================================== */
  function initThemeAndNav() {
    const themeBtn = $("theme-toggle");
    function paintTheme() {
      const light = document.documentElement.dataset.theme === "light";
      if (themeBtn) {
        themeBtn.textContent = light ? "Dark theme" : "Light theme";
        themeBtn.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
      }
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute("content", light ? "#ffffff" : "#141415");
      }
      const fav = $("favicon");
      if (fav) {
        fav.setAttribute("href", light ? "../../brand/icon-light.svg" : "../../brand/icon-dark.svg");
      }
    }
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        document.documentElement.dataset.theme = next;
        try {
          if (typeof window.saveOmniTheme === "function") {
            window.saveOmniTheme(next);
          } else {
            localStorage.setItem("sm-theme", next);
            localStorage.setItem("sm-theme-version", "2");
          }
        } catch {}
        paintTheme();
      });
    }
    paintTheme();

    // Close open header dropdowns on outside click or Escape
    const dropdowns = Array.from(document.querySelectorAll("header details"));
    document.addEventListener("click", (e) => {
      dropdowns.forEach((d) => {
        if (d.open && !d.contains(e.target)) d.open = false;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        dropdowns.forEach((d) => {
          if (d.open) d.open = false;
        });
      }
    });
  }

  /* ==========================================================================
     2. Pure-JS ISO/IEC 18004 QR Code Matrix Encoder (Byte Mode, Versions 1-10)
     Zero dependencies, zero CDNs, renders crisp scannable QR to HTML5 <canvas>.
     ========================================================================== */
  const QR = (() => {
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    (() => {
      let x = 1;
      for (let i = 0; i < 255; i++) {
        EXP[i] = x;
        LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11d;
      }
      for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    })();

    function gfMul(a, b) {
      if (a === 0 || b === 0) return 0;
      return EXP[LOG[a] + LOG[b]];
    }

    function rsGenPoly(ecLen) {
      let poly = [1];
      for (let i = 0; i < ecLen; i++) {
        const next = new Array(poly.length + 1).fill(0);
        const factor = EXP[i];
        for (let j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], factor);
        }
        poly = next;
      }
      return poly;
    }

    function rsRemainder(data, ecLen) {
      const gen = rsGenPoly(ecLen);
      const rem = new Uint8Array(ecLen);
      for (let i = 0; i < data.length; i++) {
        const factor = data[i] ^ rem[0];
        for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1];
        rem[ecLen - 1] = 0;
        if (factor !== 0) {
          for (let j = 0; j < ecLen; j++) {
            rem[j] ^= gfMul(gen[j + 1], factor);
          }
        }
      }
      return rem;
    }

    // Version table for Versions 1..10: [totalCodewords, ecPerBlock, blocksG1, dataG1, blocksG2, dataG2]
    const SPEC_L = [
      null,
      [26, 7, 1, 19, 0, 0],
      [44, 10, 1, 34, 0, 0],
      [70, 15, 1, 55, 0, 0],
      [100, 20, 1, 80, 0, 0],
      [134, 26, 1, 108, 0, 0],
      [172, 18, 2, 68, 0, 0],
      [196, 20, 2, 78, 0, 0],
      [242, 24, 2, 97, 0, 0],
      [292, 30, 2, 116, 0, 0],
      [346, 18, 2, 68, 2, 69],
    ];
    const SPEC_M = [
      null,
      [26, 10, 1, 16, 0, 0],
      [44, 16, 1, 28, 0, 0],
      [70, 26, 1, 44, 0, 0],
      [100, 18, 2, 32, 0, 0],
      [134, 24, 2, 43, 0, 0],
      [172, 16, 4, 27, 0, 0],
      [196, 18, 4, 31, 0, 0],
      [242, 22, 2, 38, 2, 39],
      [292, 22, 3, 36, 2, 37],
      [346, 26, 4, 43, 1, 44],
    ];

    const ALIGN_POS = [
      [], [], [6, 18], [6, 22], [6, 26], [6, 30],
      [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
    ];

    function formatBits(eccLevel, mask) {
      // ECC L = 01, M = 00
      const eccBits = eccLevel === "M" ? 0 : 1;
      const data = (eccBits << 3) | mask;
      let rem = data << 10;
      const gen = 0x537;
      for (let i = 14; i >= 10; i--) {
        if ((rem >> i) & 1) rem ^= gen << (i - 10);
      }
      return ((data << 10) | rem) ^ 0x5412;
    }

    function versionBits(ver) {
      let rem = ver << 12;
      const gen = 0x1f25;
      for (let i = 17; i >= 12; i--) {
        if ((rem >> i) & 1) rem ^= gen << (i - 12);
      }
      return (ver << 12) | rem;
    }

    function encode(text, eccLevel = "M") {
      const bytes = new TextEncoder().encode(String(text || ""));
      const table = eccLevel === "L" ? SPEC_L : SPEC_M;
      let ver = 0;
      for (let v = 1; v <= 10; v++) {
        const s = table[v];
        const dataCap = s[2] * s[3] + s[4] * s[5];
        const countBits = v >= 10 ? 16 : 8;
        const neededBits = 4 + countBits + bytes.length * 8;
        if (neededBits <= dataCap * 8) {
          ver = v;
          break;
        }
      }
      if (!ver) return null;

      const s = table[ver];
      const ecLen = s[1];
      const dataCap = s[2] * s[3] + s[4] * s[5];
      const countBits = ver >= 10 ? 16 : 8;

      // Build bit stream: Byte mode (0100) + length + payload + terminator + pad bytes
      const bits = [];
      function pushBits(val, len) {
        for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
      }
      pushBits(0b0100, 4);
      pushBits(bytes.length, countBits);
      for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
      const maxBits = dataCap * 8;
      for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);

      const dataCodewords = [];
      for (let i = 0; i < bits.length; i += 8) {
        let b = 0;
        for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
        dataCodewords.push(b);
      }
      let padToggle = 0;
      while (dataCodewords.length < dataCap) {
        dataCodewords.push(padToggle % 2 === 0 ? 0xec : 0x11);
        padToggle++;
      }

      // Split into RS blocks and interleave
      const blocks = [];
      let offset = 0;
      for (let b = 0; b < s[2]; b++) {
        const d = dataCodewords.slice(offset, offset + s[3]);
        offset += s[3];
        blocks.push({ d, ec: rsRemainder(d, ecLen) });
      }
      for (let b = 0; b < s[4]; b++) {
        const d = dataCodewords.slice(offset, offset + s[5]);
        offset += s[5];
        blocks.push({ d, ec: rsRemainder(d, ecLen) });
      }

      const interleaved = [];
      const maxDataLen = Math.max(s[3], s[5]);
      for (let i = 0; i < maxDataLen; i++) {
        for (const blk of blocks) {
          if (i < blk.d.length) interleaved.push(blk.d[i]);
        }
      }
      for (let i = 0; i < ecLen; i++) {
        for (const blk of blocks) interleaved.push(blk.ec[i]);
      }

      const size = ver * 4 + 17;
      const base = Array.from({ length: size }, () => new Int8Array(size));
      const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

      function setFn(r, c, dark) {
        if (r < 0 || c < 0 || r >= size || c >= size) return;
        base[r][c] = dark ? 1 : 0;
        isFunc[r][c] = 1;
      }

      function drawFinder(top, left) {
        for (let dr = -1; dr <= 7; dr++) {
          for (let dc = -1; dc <= 7; dc++) {
            const r = top + dr;
            const c = left + dc;
            if (r < 0 || c < 0 || r >= size || c >= size) continue;
            const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            const center = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            setFn(r, c, inOuter && (border || center));
          }
        }
      }

      drawFinder(0, 0);
      drawFinder(0, size - 7);
      drawFinder(size - 7, 0);

      // Timing patterns
      for (let i = 8; i < size - 8; i++) {
        setFn(6, i, i % 2 === 0);
        setFn(i, 6, i % 2 === 0);
      }

      // Alignment patterns
      const aligns = ALIGN_POS[ver];
      for (let i = 0; i < aligns.length; i++) {
        for (let j = 0; j < aligns.length; j++) {
          const ar = aligns[i];
          const ac = aligns[j];
          const nearTL = ar < 9 && ac < 9;
          const nearTR = ar < 9 && ac > size - 9;
          const nearBL = ar > size - 9 && ac < 9;
          if (nearTL || nearTR || nearBL) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dist = Math.max(Math.abs(dr), Math.abs(dc));
              setFn(ar + dr, ac + dc, dist === 2 || dist === 0);
            }
          }
        }
      }

      // Reserve format info areas & dark module
      for (let i = 0; i < 9; i++) {
        if (i !== 6) {
          setFn(8, i, false);
          setFn(i, 8, false);
        }
      }
      for (let i = size - 8; i < size; i++) {
        setFn(8, i, false);
        setFn(i, 8, false);
      }
      setFn(size - 8, 8, true);

      // Version info for v >= 7
      if (ver >= 7) {
        const vb = versionBits(ver);
        for (let i = 0; i < 18; i++) {
          const bit = ((vb >> i) & 1) === 1;
          const r = Math.floor(i / 3);
          const c = size - 11 + (i % 3);
          setFn(r, c, bit);
          setFn(c, r, bit);
        }
      }

      // Place interleaved data + EC bits in zigzag columns
      let bitIdx = 0;
      const totalBits = interleaved.length * 8;
      let upward = true;
      for (let col = size - 1; col >= 1; col -= 2) {
        if (col === 6) col--;
        for (let step = 0; step < size; step++) {
          const r = upward ? size - 1 - step : step;
          for (let dx = 0; dx < 2; dx++) {
            const c = col - dx;
            if (isFunc[r][c]) continue;
            let bit = 0;
            if (bitIdx < totalBits) {
              bit = (interleaved[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
              bitIdx++;
            }
            base[r][c] = bit;
          }
        }
        upward = !upward;
      }

      function maskBit(m, r, c) {
        switch (m) {
          case 0: return (r + c) % 2 === 0;
          case 1: return r % 2 === 0;
          case 2: return c % 3 === 0;
          case 3: return (r + c) % 3 === 0;
          case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
          case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
          case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
          default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
        }
      }

      function applyFormat(mat, mask) {
        const fb = formatBits(eccLevel, mask);
        const coordsA = [
          [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
          [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
        ];
        for (let i = 0; i < 15; i++) {
          const bit = (fb >> (14 - i)) & 1;
          mat[coordsA[i][0]][coordsA[i][1]] = bit;
          if (i < 7) {
            mat[size - 1 - i][8] = bit;
          } else {
            mat[8][size - 15 + i] = bit;
          }
        }
      }

      function penaltyScore(mat) {
        let score = 0;
        // N1: adjacent same color runs
        for (let r = 0; r < size; r++) {
          let run = 1;
          for (let c = 1; c < size; c++) {
            if (mat[r][c] === mat[r][c - 1]) {
              run++;
              if (run === 5) score += 3;
              else if (run > 5) score += 1;
            } else {
              run = 1;
            }
          }
        }
        for (let c = 0; c < size; c++) {
          let run = 1;
          for (let r = 1; r < size; r++) {
            if (mat[r][c] === mat[r - 1][c]) {
              run++;
              if (run === 5) score += 3;
              else if (run > 5) score += 1;
            } else {
              run = 1;
            }
          }
        }
        // N2: 2x2 blocks
        for (let r = 0; r < size - 1; r++) {
          for (let c = 0; c < size - 1; c++) {
            const v = mat[r][c];
            if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) {
              score += 3;
            }
          }
        }
        // N4: dark/light balance
        let dark = 0;
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) dark += mat[r][c];
        }
        const pct = (dark * 100) / (size * size);
        score += Math.floor(Math.abs(pct - 50) / 5) * 10;
        return score;
      }

      let bestMat = null;
      let bestScore = Infinity;
      for (let m = 0; m < 8; m++) {
        const mat = base.map((row) => Int8Array.from(row));
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (!isFunc[r][c] && maskBit(m, r, c)) {
              mat[r][c] ^= 1;
            }
          }
        }
        applyFormat(mat, m);
        const sc = penaltyScore(mat);
        if (sc < bestScore) {
          bestScore = sc;
          bestMat = mat;
        }
      }

      return { version: ver, size, modules: bestMat };
    }

    function drawToCanvas(canvas, text, eccLevel = "M") {
      if (!canvas) return null;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      const qr = encode(text, eccLevel);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (!qr) return null;

      const quiet = 4;
      const total = qr.size + quiet * 2;
      const scale = Math.max(1, Math.floor(canvas.width / total));
      const pad = Math.floor((canvas.width - total * scale) / 2);
      ctx.fillStyle = "#18181b";
      for (let r = 0; r < qr.size; r++) {
        for (let c = 0; c < qr.size; c++) {
          if (qr.modules[r][c]) {
            ctx.fillRect(pad + (c + quiet) * scale, pad + (r + quiet) * scale, scale, scale);
          }
        }
      }
      return qr;
    }

    return { encode, drawToCanvas };
  })();

  /* ==========================================================================
     3. Multi-Platform Grapheme & Weighted Character Counter (27+ Platforms)
     ========================================================================== */
  const CC_PLATFORMS = Object.freeze([
    { id: "snapchat", name: "Snapchat", icon: "snapchat", limit: 250, category: "short", note: "Public story caption estimate." },
    { id: "x", name: "X (Twitter)", icon: "x", limit: 280, premiumLimit: 25000, weighted: true, category: "short", note: "Weighted: URLs count as 23, emojis/CJK weight 2." },
    { id: "bluesky", name: "Bluesky", icon: "bluesky", limit: 300, category: "short", note: "300 graphemes per ATProto post ($0 direct)." },
    { id: "moltbook", name: "Moltbook", mono: "MB", limit: 300, category: "short", note: "300 characters per submolt post." },
    { id: "threads", name: "Threads", icon: "threads", limit: 500, category: "short", note: "500 characters per post or reply." },
    { id: "mastodon", name: "Mastodon", icon: "mastodon", limit: 500, category: "short", note: "Default instance cap is 500 ($0 direct)." },
    { id: "pinterest", name: "Pinterest", icon: "pinterest", limit: 500, titleLimit: 100, category: "short", note: "500 description · 100 Pin title." },
    { id: "twitch", name: "Twitch", mono: "TW", limit: 500, category: "community", note: "500 characters for chat & announcements." },
    { id: "kick", name: "Kick", mono: "KK", limit: 500, category: "community", note: "500 characters for live stream chat." },
    { id: "farcaster", name: "Farcaster", mono: "FC", limit: 800, category: "short", note: "800-character cast limit (Warpcast)." },
    { id: "gbp", name: "Google Business Profile", icon: "google", limit: 1500, category: "feeds", note: "1,500 chars; first ~100 show in search preview." },
    { id: "discord", name: "Discord", icon: "discord", limit: 2000, category: "community", note: "2,000 Markdown characters ($0 webhook)." },
    { id: "vk", name: "VK", mono: "VK", limit: 2048, category: "feeds", note: "2,048 characters for wall posts." },
    { id: "instagram", name: "Instagram", icon: "instagram", limit: 2200, fold: 125, maxHashtags: 30, category: "feeds", note: "2,200 cap · ~125 before 'more' · up to 30 hashtags." },
    { id: "instagram_standalone", name: "Instagram Standalone", icon: "instagram", limit: 2200, fold: 125, maxHashtags: 30, category: "feeds", note: "2,200 cap · ~125 before 'more' · up to 30 hashtags." },
    { id: "tiktok", name: "TikTok", icon: "tiktok", limit: 2200, category: "feeds", note: "2,200 video caption (4,000 photo carousel)." },
    { id: "tiktok_business", name: "TikTok Business", icon: "tiktok", limit: 2200, category: "feeds", note: "2,200 video caption (4,000 photo carousel)." },
    { id: "linkedin_profile", name: "LinkedIn Profile", icon: "linkedin", limit: 3000, fold: 210, category: "feeds", note: "3,000 cap · ~210 before 'see more' fold." },
    { id: "linkedin_page", name: "LinkedIn Page", icon: "linkedin", limit: 3000, fold: 210, category: "feeds", note: "3,000 cap · company Page updates." },
    { id: "telegram", name: "Telegram Channel", icon: "telegram", limit: 4096, category: "community", note: "4,096 text message · 1,024 with photo/video ($0 direct)." },
    { id: "whatsapp", name: "WhatsApp Business", icon: "whatsapp", limit: 4096, category: "community", note: "4,096 text message preview (1,024 template body)." },
    { id: "tumblr", name: "Tumblr", icon: "tumblr", limit: 4096, category: "feeds", note: "4,096 caption preview (32,768 full NPF post)." },
    { id: "youtube", name: "YouTube", icon: "youtube", limit: 5000, titleLimit: 100, category: "feeds", note: "5,000 description · 100 video title." },
    { id: "reddit", name: "Reddit", icon: "reddit", limit: 40000, titleLimit: 300, category: "community", note: "40,000 Markdown self-post · 300 title." },
    { id: "dribbble", name: "Dribbble", mono: "DR", limit: 40000, titleLimit: 100, category: "feeds", note: "Shot description + required title (400×300 / 800×600)." },
    { id: "slack", name: "Slack", mono: "SL", limit: 40000, category: "community", note: "40,000 characters via Incoming Webhook ($0 direct)." },
    { id: "lemmy", name: "Lemmy", mono: "LM", limit: 50000, category: "community", note: "50,000 Markdown body ($0 direct)." },
    { id: "whop", name: "Whop", mono: "WH", limit: 50000, category: "community", note: "50,000 Markdown forum experience post." },
    { id: "facebook_page", name: "Facebook Page", icon: "facebook", limit: 63206, fold: 477, category: "feeds", note: "63,206 cap · ~477 before 'See more'." },
    { id: "facebook_group", name: "Facebook Group", icon: "facebook", limit: 63206, category: "community", note: "63,206 cap · manual handoff recommended." },
    { id: "mewe", name: "MeWe", mono: "MW", limit: 63206, category: "community", note: "63,206 characters for timeline or group posts." },
    { id: "wordpress", name: "WordPress", mono: "WP", limit: 70000, category: "longform", note: "70,000 HTML body via REST API v2 ($0 direct)." },
    { id: "devto", name: "Dev.to", mono: "DV", limit: 70000, category: "longform", note: "70,000 Markdown article · up to 4 tags ($0 direct)." },
    { id: "hashnode", name: "Hashnode", mono: "HN", limit: 70000, category: "longform", note: "70,000 characters for a Markdown article in the counter. Hashnode Pro is required for API publishing; manual posting is separate." },
    { id: "listmonk", name: "Listmonk", mono: "LN", limit: 70000, category: "longform", note: "70,000 HTML newsletter draft ($0 direct)." },
    { id: "medium", name: "Medium", mono: "MD", limit: 70000, category: "longform", note: "70,000 Markdown story · manual / RSS handoff." },
    { id: "nostr", name: "Nostr", mono: "NO", limit: 100000, category: "longform", note: "100,000 chars NIP-01 relay note ($0 direct)." },
  ]);

  const CC_SAMPLES = Object.freeze({
    launch: "Shipping OmniSocial's $0 local-first creator tools today.\n\nCheck exact grapheme counts across 37 platforms, build clean UTM links with scannable QR codes, and convert posting windows across IANA timezones — right in your browser.\n\nTry it free: https://asaddev42.github.io/OmniSocial/website/tools/ #BuildInPublic #SocialMedia",
    thread: "Most creators lose reach because they paste the exact same 600-character draft onto X, Bluesky, LinkedIn, and Instagram.\n\nHere is a simple 3-step workflow to tailor one core idea for every network without rewriting from scratch:\n\n1. Lead with a concrete outcome in the first 125 characters (above Instagram's fold).\n2. Keep X under 280 weighted chars and Bluesky under 300 graphemes.\n3. Put links in a follow-up reply or UTM-tagged CTA so you know which channel actually drove clicks.\n\nSave this checklist for your next weekly content batch. #ContentStrategy #CreatorWorkflow",
    stress: "Testing complex emojis 👨‍👩‍👧‍👦 🇵🇰 👩🏽‍💻 and URLs https://example.com/very-long-campaign-landing-page?utm_source=x&utm_medium=social&utm_campaign=launch_2026 plus bilingual اردو / العربية text! @omnisocial #Unicode #Testing",
  });

  function getGraphemes(text) {
    const str = String(text || "");
    if (!str) return [];
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      const seg = new Intl.Segmenter("en", { granularity: "grapheme" });
      const out = [];
      for (const part of seg.segment(str)) out.push(part.segment);
      return out;
    }
    return Array.from(str);
  }

  function sliceGraphemes(text, limit) {
    if (limit <= 0) return "";
    return getGraphemes(text).slice(0, limit).join("");
  }

  function countForPlatform(platform, text, xPremium) {
    const graphemes = getGraphemes(text).length;
    const max = platform.id === "x" && xPremium ? platform.premiumLimit : platform.limit;
    if (platform.weighted && globalThis.OmniXText && typeof globalThis.OmniXText.parseTweet === "function") {
      const normalized = String(text || "").normalize();
      const parsed = globalThis.OmniXText.parseTweet(normalized);
      return {
        used: parsed.weightedLength,
        max,
        unit: "weighted",
        validRangeEnd: parsed.validRangeEnd,
      };
    }
    return { used: graphemes, max, unit: "graphemes", validRangeEnd: -1 };
  }

  function splitIntoThread(text, maxChars) {
    const clean = String(text || "").trim();
    if (!clean) return [];
    const reserve = 6; // e.g. " 10/10"
    const budget = Math.max(40, maxChars - reserve);
    const paragraphs = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    const rawParts = [];

    for (const para of paragraphs) {
      if (getGraphemes(para).length <= budget) {
        if (rawParts.length > 0 && getGraphemes(rawParts[rawParts.length - 1] + "\n\n" + para).length <= budget) {
          rawParts[rawParts.length - 1] += "\n\n" + para;
        } else {
          rawParts.push(para);
        }
        continue;
      }
      const words = para.split(/\s+/);
      let current = "";
      for (const word of words) {
        const candidate = current ? current + " " + word : word;
        if (getGraphemes(candidate).length <= budget) {
          current = candidate;
        } else {
          if (current) rawParts.push(current);
          if (getGraphemes(word).length > budget) {
            const gs = getGraphemes(word);
            for (let i = 0; i < gs.length; i += budget) {
              rawParts.push(gs.slice(i, i + budget).join(""));
            }
            current = "";
          } else {
            current = word;
          }
        }
      }
      if (current) rawParts.push(current);
    }

    if (rawParts.length <= 1) return rawParts;
    const total = rawParts.length;
    return rawParts.map((part, idx) => `${part}\n${idx + 1}/${total}`);
  }

  function initCharacterCounter() {
    const input = $("cc-input");
    const grid = $("cc-platform-grid");
    if (!input || !grid) return;

    const titleInput = $("cc-title");
    const commentInput = $("cc-comment");
    const searchInput = $("cc-search");
    const filterSel = $("cc-filter");
    const sortSel = $("cc-sort");
    const xPremiumChk = $("cc-x-premium");
    const threadLimitSel = $("cc-thread-limit");
    const threadOut = $("cc-thread-out");

    function render() {
      const text = input.value || "";
      const titleText = titleInput ? titleInput.value || "" : "";
      const commentText = commentInput ? commentInput.value || "" : "";
      const xPremium = Boolean(xPremiumChk && xPremiumChk.checked);
      const graphemes = getGraphemes(text);
      const gCount = graphemes.length;
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      const lines = text ? text.split(/\r?\n/).length : 0;
      const combinedForTags = text + " " + commentText;
      const hashtags = (combinedForTags.match(/(^|[^\p{L}\p{N}_])#[\p{L}\p{N}_]+/gu) || []).length;
      const mentions = (text.match(/(^|[^\p{L}\p{N}_])@[A-Za-z0-9._-]+/gu) || []).length;
      const urls = (text.match(/https?:\/\/[^\s]+/gi) || []).length;
      const readSec = words > 0 ? Math.max(1, Math.round((words / 220) * 60)) : 0;

      const setText = (id, val) => {
        const node = $(id);
        if (node) node.textContent = String(val);
      };
      setText("cc-stat-graphemes", gCount.toLocaleString("en"));
      setText("cc-stat-utf16", text.length.toLocaleString("en"));
      setText("cc-stat-words", words.toLocaleString("en"));
      setText("cc-stat-lines", lines.toLocaleString("en"));
      setText("cc-stat-tags", `${hashtags} # · ${mentions} @ · ${urls} URL`);
      setText("cc-stat-read", readSec < 60 ? `${readSec}s` : `${Math.floor(readSec / 60)}m ${readSec % 60}s`);

      const titleCount = getGraphemes(titleText).length;
      const titleHint = $("cc-title-hint");
      if (titleHint) {
        if (!titleCount) {
          titleHint.textContent = "Optional: checks YouTube (100), Pinterest (100), Dribbble (100) and Reddit (300) title limits.";
        } else {
          const flags = [];
          if (titleCount > 100) flags.push("Over YouTube/Pinterest/Dribbble 100-char cap");
          if (titleCount > 300) flags.push("Over Reddit 300-char cap");
          titleHint.textContent = `${titleCount} graphemes` + (flags.length ? " — " + flags.join("; ") : " — fits all title caps.");
        }
      }

      const commentHint = $("cc-comment-hint");
      if (commentHint) {
        commentHint.textContent = hashtags > 30
          ? `${hashtags} total hashtags — exceeds Instagram's 30-hashtag limit.`
          : `${hashtags} total hashtag${hashtags === 1 ? "" : "s"} across caption & first comment (Instagram max: 30; LinkedIn best practice: 3–5).`;
      }

      const q = cleanStr(searchInput ? searchInput.value : "", 60).toLowerCase();
      const filt = filterSel ? filterSel.value : "all";
      const sortBy = sortSel ? sortSel.value : "limit";

      const scored = CC_PLATFORMS.map((p) => {
        const res = countForPlatform(p, text, xPremium);
        const pct = res.max > 0 ? Math.min(100, Math.round((res.used / res.max) * 100)) : 0;
        const over = res.used > res.max;
        const warn = !over && pct >= 85;
        const state = over ? "over" : warn ? "warn" : "ok";
        return { p, res, pct, over, warn, state };
      });

      const overCount = scored.filter((x) => x.over).length;
      const fitCount = scored.length - overCount;
      setText("cc-summary-status", `${fitCount} of ${scored.length} platforms fit` + (overCount ? ` · ${overCount} over limit` : ""));

      const filtered = scored.filter(({ p, over }) => {
        if (q && !p.name.toLowerCase().includes(q) && !p.id.includes(q)) return false;
        if (filt === "over") return over;
        if (filt === "fits") return !over;
        if (filt !== "all" && p.category !== filt) return false;
        return true;
      });

      filtered.sort((a, b) => {
        if (sortBy === "alpha") return a.p.name.localeCompare(b.p.name);
        if (sortBy === "usage") return (b.res.used / b.res.max) - (a.res.used / a.res.max);
        return a.res.max - b.res.max;
      });

      const frag = document.createDocumentFragment();
      if (!filtered.length) {
        const empty = el("p", "tool-hint", "No platforms match the current search or filter.");
        frag.appendChild(empty);
      } else {
        for (const { p, res, pct, over, state } of filtered) {
          const card = el("article", "cc-card");
          card.dataset.state = state;
          card.dataset.platform = p.id;

          const head = el("div", "cc-card-head");
          const titleWrap = el("div", "cc-card-title");
          titleWrap.appendChild(makePlatformBadge(p));
          titleWrap.appendChild(el("span", "", p.name));

          const rem = res.max - res.used;
          const badgeText = over
            ? `+${Math.abs(rem).toLocaleString("en")} over`
            : `${rem.toLocaleString("en")} left`;
          const badge = el("span", "tool-status-badge", badgeText);
          badge.dataset.state = state;
          head.append(titleWrap, badge);

          const counts = el("div", "cc-card-counts");
          const usedStrong = el("strong", "", res.used.toLocaleString("en"));
          const maxSpan = el("span", "", `/ ${res.max.toLocaleString("en")} ${res.unit}`);
          counts.append(usedStrong, maxSpan);

          const meter = document.createElement("progress");
          meter.className = "tool-meter";
          meter.max = 100;
          meter.value = pct;
          meter.dataset.state = state;
          meter.setAttribute("aria-label", `${p.name} character usage: ${res.used} of ${res.max}`);

          let extraNote = p.note;
          if (p.fold && gCount > p.fold) {
            extraNote += ` Truncates visually after ${p.fold} chars.`;
          }
          if (p.titleLimit && titleCount > p.titleLimit) {
            extraNote += ` Title is ${titleCount - p.titleLimit} over ${p.titleLimit}-char limit.`;
          }
          if (p.maxHashtags && hashtags > p.maxHashtags) {
            extraNote += ` Hashtags (${hashtags}) exceed ${p.maxHashtags}.`;
          }
          const noteEl = el("p", "cc-card-note", extraNote);

          const foot = el("div", "cc-card-foot");
          const pctLabel = el("span", "tool-hint", `${pct}% used`);
          const copyBtn = el("button", "ghost small", over ? "Trim & copy" : "Copy");
          copyBtn.type = "button";
          copyBtn.addEventListener("click", () => {
            if (!text) {
              showToast("Type a caption first.");
              return;
            }
            const toCopy = over ? sliceGraphemes(text, res.max) : text;
            copyText(toCopy, copyBtn, over ? `Trimmed to ${res.max} graphemes for ${p.name}.` : `Copied for ${p.name}.`);
          });
          foot.append(pctLabel, copyBtn);

          card.append(head, counts, meter, noteEl, foot);
          frag.appendChild(card);
        }
      }
      grid.replaceChildren(frag);

      // Thread preview
      if (threadOut && threadLimitSel) {
        const lim = Number(threadLimitSel.value) || 280;
        const parts = splitIntoThread(text, lim);
        const tFrag = document.createDocumentFragment();
        if (!parts.length) {
          tFrag.appendChild(el("p", "tool-hint", "Enter a longer draft above to preview automatic numbered thread breaks."));
        } else {
          parts.forEach((part, idx) => {
            const box = el("div", "cc-thread-part");
            const row = el("div", "tool-row-between");
            row.appendChild(el("strong", "", `Part ${idx + 1} of ${parts.length}`));
            const cnt = getGraphemes(part).length;
            const b = el("span", "tool-status-badge", `${cnt} / ${lim}`);
            b.dataset.state = cnt > lim ? "over" : "ok";
            const cBtn = el("button", "ghost small", "Copy part");
            cBtn.type = "button";
            cBtn.addEventListener("click", () => copyText(part, cBtn, `Copied part ${idx + 1}.`));
            const right = el("div", "tool-row");
            right.append(b, cBtn);
            row.appendChild(right);
            box.append(row, el("p", "cc-thread-text", part));
            tFrag.appendChild(box);
          });
        }
        threadOut.replaceChildren(tFrag);
      }
    }

    input.addEventListener("input", render);
    if (titleInput) titleInput.addEventListener("input", render);
    if (commentInput) commentInput.addEventListener("input", render);
    if (searchInput) searchInput.addEventListener("input", render);
    if (filterSel) filterSel.addEventListener("change", render);
    if (sortSel) sortSel.addEventListener("change", render);
    if (xPremiumChk) xPremiumChk.addEventListener("change", render);
    if (threadLimitSel) threadLimitSel.addEventListener("change", render);

    document.querySelectorAll("[data-cc-sample]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.ccSample;
        if (key === "clear") {
          input.value = "";
          if (titleInput) titleInput.value = "";
          if (commentInput) commentInput.value = "";
        } else if (CC_SAMPLES[key]) {
          input.value = CC_SAMPLES[key];
        }
        render();
        input.focus();
      });
    });

    const copyMain = $("cc-copy-main");
    if (copyMain) {
      copyMain.addEventListener("click", () => copyText(input.value, copyMain, "Caption copied."));
    }

    const copyThread = $("cc-copy-thread");
    if (copyThread && threadLimitSel) {
      copyThread.addEventListener("click", () => {
        const parts = splitIntoThread(input.value, Number(threadLimitSel.value) || 280);
        if (!parts.length) {
          showToast("Write a draft first to copy thread parts.");
          return;
        }
        copyText(parts.join("\n\n---\n\n"), copyThread, `Copied ${parts.length}-part thread.`);
      });
    }

    render();
  }

  /* ==========================================================================
     4. Interactive UTM Campaign Link Builder + QR Code + Presets
     ========================================================================== */
  const UTM_PRESETS = Object.freeze({
    ig_bio: { label: "Instagram Bio", source: "instagram", medium: "social", campaign: "profile_bio", content: "bio_link", term: "" },
    li_post: { label: "LinkedIn Organic", source: "linkedin", medium: "social", campaign: "thought_leadership", content: "post_cta", term: "" },
    x_thread: { label: "X Thread", source: "x", medium: "social", campaign: "launch_thread", content: "final_reply", term: "" },
    yt_desc: { label: "YouTube Description", source: "youtube", medium: "video", campaign: "tutorial_series", content: "description_top", term: "" },
    newsletter: { label: "Email Newsletter", source: "newsletter", medium: "email", campaign: "weekly_digest", content: "primary_button", term: "" },
    whatsapp: { label: "WhatsApp Broadcast", source: "whatsapp", medium: "messaging", campaign: "vip_update", content: "broadcast_link", term: "" },
    meta_ad: { label: "Meta Paid Ad", source: "facebook", medium: "paid_social", campaign: "retargeting_q2", content: "carousel_v1", term: "lookalike_1pct" },
    qr_flyer: { label: "Print / QR Flyer", source: "print_flyer", medium: "qr", campaign: "event_booth", content: "poster_a4", term: "" },
  });

  const UTM_BATCH_CHANNELS = Object.freeze([
    { id: "instagram", label: "Instagram", source: "instagram", medium: "social" },
    { id: "linkedin", label: "LinkedIn", source: "linkedin", medium: "social" },
    { id: "x", label: "X (Twitter)", source: "x", medium: "social" },
    { id: "youtube", label: "YouTube", source: "youtube", medium: "video" },
    { id: "tiktok", label: "TikTok", source: "tiktok", medium: "social" },
    { id: "bluesky", label: "Bluesky", source: "bluesky", medium: "social" },
    { id: "threads", label: "Threads", source: "threads", medium: "social" },
    { id: "newsletter", label: "Newsletter", source: "newsletter", medium: "email" },
  ]);

  function normalizeUtmValue(raw, opts) {
    let val = cleanStr(raw, 200);
    if (!val) return "";
    if (opts.lowercase) val = val.toLowerCase();
    if (opts.spacesToUnderscore) val = val.replace(/\s+/g, "_");
    return val;
  }

  function parseSafeHttpUrl(raw) {
    const trimmed = cleanStr(raw, 2048);
    if (!trimmed) return { ok: false, error: "Enter a destination URL starting with https:// or http://." };
    const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : "https://" + trimmed;
    try {
      const u = new URL(candidate);
      if (u.protocol !== "https:" && u.protocol !== "http:") {
        return { ok: false, error: "Only https:// and http:// destination URLs are permitted." };
      }
      if (!u.hostname || !u.hostname.includes(".") && u.hostname !== "localhost") {
        return { ok: false, error: "Enter a valid domain name (for example https://example.com/launch)." };
      }
      return { ok: true, url: u };
    } catch {
      return { ok: false, error: "Destination URL is not valid. Check for spaces or malformed characters." };
    }
  }

  function readUtmHistory() {
    try {
      const raw = localStorage.getItem(UTM_HISTORY_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 15) : [];
    } catch {
      return [];
    }
  }

  function writeUtmHistory(items) {
    try {
      localStorage.setItem(UTM_HISTORY_KEY, JSON.stringify(items.slice(0, 15)));
    } catch {}
  }

  function initUtmBuilder() {
    const urlInput = $("utm-url");
    const outBox = $("utm-output");
    if (!urlInput || !outBox) return;

    const fields = {
      source: $("utm-source"),
      medium: $("utm-medium"),
      campaign: $("utm-campaign"),
      content: $("utm-content"),
      term: $("utm-term"),
      id: $("utm-id"),
    };
    const optLower = $("utm-opt-lower");
    const optSnake = $("utm-opt-snake");
    const optClean = $("utm-opt-clean");
    const errEl = $("utm-error");
    const openLink = $("utm-open-link");
    const breakdownBody = $("utm-breakdown-body");
    const qrCanvas = $("utm-qr-canvas");
    const qrStatus = $("utm-qr-status");
    const qrEccSel = $("utm-qr-ecc");
    const batchWrap = $("utm-batch-list");
    const historyWrap = $("utm-history-list");

    let lastValidUrl = "";

    function getOpts() {
      return {
        lowercase: !optLower || optLower.checked,
        spacesToUnderscore: !optSnake || optSnake.checked,
        stripEmpty: !optClean || optClean.checked,
      };
    }

    function buildTaggedUrl(baseUrl, overrides) {
      const parsed = parseSafeHttpUrl(baseUrl);
      if (!parsed.ok) return { ok: false, error: parsed.error };
      const u = new URL(parsed.url.toString());
      const opts = getOpts();
      const pairs = [
        ["utm_source", overrides && overrides.source !== undefined ? overrides.source : fields.source.value],
        ["utm_medium", overrides && overrides.medium !== undefined ? overrides.medium : fields.medium.value],
        ["utm_campaign", overrides && overrides.campaign !== undefined ? overrides.campaign : fields.campaign.value],
        ["utm_content", overrides && overrides.content !== undefined ? overrides.content : fields.content.value],
        ["utm_term", overrides && overrides.term !== undefined ? overrides.term : fields.term.value],
        ["utm_id", overrides && overrides.id !== undefined ? overrides.id : fields.id.value],
      ];
      for (const [k, rawVal] of pairs) {
        const val = normalizeUtmValue(rawVal, opts);
        if (val) {
          u.searchParams.set(k, val);
        } else if (opts.stripEmpty) {
          u.searchParams.delete(k);
        }
      }
      return { ok: true, url: u, href: u.toString() };
    }

    function renderHistory() {
      if (!historyWrap) return;
      const items = readUtmHistory();
      const frag = document.createDocumentFragment();
      if (!items.length) {
        frag.appendChild(el("p", "tool-hint", "No saved campaign links yet. Click 'Save to history' to keep links locally in this browser."));
      } else {
        for (const item of items) {
          const row = el("div", "utm-batch-row");
          const label = el("strong", "", item.campaign || item.source || "Saved UTM");
          const urlSpan = el("span", "utm-batch-url", item.href);
          const acts = el("div", "tool-row");
          const copyBtn = el("button", "ghost small", "Copy");
          copyBtn.type = "button";
          copyBtn.addEventListener("click", () => copyText(item.href, copyBtn, "Saved UTM link copied."));
          const loadBtn = el("button", "ghost small", "Load");
          loadBtn.type = "button";
          loadBtn.addEventListener("click", () => {
            urlInput.value = item.baseUrl || "";
            fields.source.value = item.source || "";
            fields.medium.value = item.medium || "";
            fields.campaign.value = item.campaign || "";
            fields.content.value = item.content || "";
            fields.term.value = item.term || "";
            fields.id.value = item.id || "";
            render();
            showToast("Loaded campaign into builder.");
          });
          acts.append(copyBtn, loadBtn);
          row.append(label, urlSpan, acts);
          frag.appendChild(row);
        }
      }
      historyWrap.replaceChildren(frag);
    }

    function renderBatch() {
      if (!batchWrap) return;
      const checked = Array.from(document.querySelectorAll("[data-utm-batch-ch]:checked")).map((c) => c.dataset.utmBatchCh);
      const frag = document.createDocumentFragment();
      const parsed = parseSafeHttpUrl(urlInput.value);
      if (!parsed.ok) {
        frag.appendChild(el("p", "tool-hint", "Enter a valid destination URL above to generate a multi-channel UTM matrix."));
        batchWrap.replaceChildren(frag);
        return;
      }
      const chosen = UTM_BATCH_CHANNELS.filter((c) => checked.includes(c.id));
      if (!chosen.length) {
        frag.appendChild(el("p", "tool-hint", "Select one or more channels above to generate campaign links."));
        batchWrap.replaceChildren(frag);
        return;
      }
      for (const ch of chosen) {
        const built = buildTaggedUrl(urlInput.value, { source: ch.source, medium: ch.medium });
        if (!built.ok) continue;
        const row = el("div", "utm-batch-row");
        row.appendChild(el("strong", "", ch.label));
        row.appendChild(el("span", "utm-batch-url", built.href));
        const btn = el("button", "ghost small", "Copy");
        btn.type = "button";
        btn.addEventListener("click", () => copyText(built.href, btn, `Copied ${ch.label} UTM link.`));
        row.appendChild(btn);
        frag.appendChild(row);
      }
      batchWrap.replaceChildren(frag);
    }

    function render() {
      const built = buildTaggedUrl(urlInput.value);
      const missingReq = [];
      if (!cleanStr(fields.source.value, 100)) missingReq.push("utm_source");
      if (!cleanStr(fields.medium.value, 100)) missingReq.push("utm_medium");
      if (!cleanStr(fields.campaign.value, 100)) missingReq.push("utm_campaign");

      if (!built.ok) {
        lastValidUrl = "";
        outBox.textContent = "Enter a valid https:// destination URL to generate your campaign link.";
        if (errEl) {
          errEl.textContent = built.error;
          errEl.hidden = false;
        }
        if (openLink) {
          openLink.setAttribute("href", "#utm-url");
          openLink.setAttribute("aria-disabled", "true");
        }
        if (qrCanvas) QR.drawToCanvas(qrCanvas, "", "M");
        if (qrStatus) qrStatus.textContent = "Waiting for a valid destination URL.";
        if (breakdownBody) breakdownBody.replaceChildren();
        renderBatch();
        return;
      }

      lastValidUrl = built.href;
      outBox.textContent = built.href;
      if (errEl) {
        if (missingReq.length) {
          errEl.textContent = `Recommended for GA4 attribution: fill ${missingReq.join(", ")}.`;
          errEl.hidden = false;
        } else {
          errEl.textContent = "";
          errEl.hidden = true;
        }
      }
      if (openLink) {
        openLink.setAttribute("href", built.href);
        openLink.removeAttribute("aria-disabled");
      }

      // Render scannable QR code
      if (qrCanvas) {
        const ecc = qrEccSel ? qrEccSel.value : "M";
        const qr = QR.drawToCanvas(qrCanvas, built.href, ecc);
        if (qrStatus) {
          if (qr) {
            qrStatus.textContent = `Scannable QR v${qr.version} (${qr.size}×${qr.size} modules, ECC ${ecc}) · ${built.href.length} chars.`;
          } else {
            qrStatus.textContent = "URL is longer than QR v10 capacity (271 bytes at ECC L). Switch ECC to L or shorten parameters.";
          }
        }
      }

      // Breakdown table
      if (breakdownBody) {
        const frag = document.createDocumentFragment();
        const rows = [
          ["Origin & Path", built.url.origin + built.url.pathname],
        ];
        for (const [k, v] of built.url.searchParams.entries()) {
          rows.push([k, v]);
        }
        if (built.url.hash) {
          rows.push(["Hash fragment", built.url.hash]);
        }
        for (const [k, v] of rows) {
          const tr = document.createElement("tr");
          const td1 = document.createElement("td");
          td1.appendChild(el("code", "", k));
          const td2 = el("td", "", v);
          tr.append(td1, td2);
          frag.appendChild(tr);
        }
        breakdownBody.replaceChildren(frag);
      }

      renderBatch();
    }

    urlInput.addEventListener("input", render);
    Object.values(fields).forEach((f) => {
      if (f) f.addEventListener("input", render);
    });
    [optLower, optSnake, optClean].forEach((c) => {
      if (c) c.addEventListener("change", render);
    });
    if (qrEccSel) qrEccSel.addEventListener("change", render);

    document.querySelectorAll("[data-utm-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = UTM_PRESETS[btn.dataset.utmPreset];
        if (!preset) return;
        document.querySelectorAll("[data-utm-preset]").forEach((b) => {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        if (!cleanStr(urlInput.value, 2048)) {
          urlInput.value = "https://example.com/launch";
        }
        fields.source.value = preset.source;
        fields.medium.value = preset.medium;
        fields.campaign.value = preset.campaign;
        fields.content.value = preset.content;
        fields.term.value = preset.term;
        render();
        showToast(`Applied ${preset.label} preset.`);
      });
    });

    document.querySelectorAll("[data-utm-batch-ch]").forEach((chk) => {
      chk.addEventListener("change", renderBatch);
    });

    const copyBtn = $("utm-copy-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        if (!lastValidUrl) {
          showToast("Enter a valid destination URL first.");
          return;
        }
        copyText(lastValidUrl, copyBtn, "UTM URL copied to clipboard.");
      });
    }

    const copyMdBtn = $("utm-copy-md");
    if (copyMdBtn) {
      copyMdBtn.addEventListener("click", () => {
        if (!lastValidUrl) {
          showToast("Enter a valid destination URL first.");
          return;
        }
        const label = cleanStr(fields.campaign.value, 60) || "Campaign link";
        copyText(`[${label}](${lastValidUrl})`, copyMdBtn, "Markdown link copied.");
      });
    }

    const dlQrBtn = $("utm-download-qr");
    if (dlQrBtn && qrCanvas) {
      dlQrBtn.addEventListener("click", () => {
        if (!lastValidUrl) {
          showToast("Generate a valid URL first.");
          return;
        }
        const ecc = qrEccSel ? qrEccSel.value : "M";
        const qr = QR.drawToCanvas(qrCanvas, lastValidUrl, ecc);
        if (!qr) {
          showToast("URL too long for QR export. Shorten parameters first.");
          return;
        }
        const slug = (cleanStr(fields.campaign.value, 40) || "omnisocial-utm").replace(/[^a-z0-9_-]+/gi, "-");
        if (typeof qrCanvas.toBlob === "function") {
          qrCanvas.toBlob((blob) => {
            if (blob) {
              downloadFile(`qr-${slug}.png`, blob, "image/png");
              showToast("Downloaded QR PNG.");
            }
          }, "image/png");
        }
      });
    }

    const saveHistBtn = $("utm-save-history");
    if (saveHistBtn) {
      saveHistBtn.addEventListener("click", () => {
        if (!lastValidUrl) {
          showToast("Generate a valid URL before saving.");
          return;
        }
        const items = readUtmHistory().filter((x) => x.href !== lastValidUrl);
        items.unshift({
          href: lastValidUrl,
          baseUrl: urlInput.value.trim(),
          source: fields.source.value.trim(),
          medium: fields.medium.value.trim(),
          campaign: fields.campaign.value.trim(),
          content: fields.content.value.trim(),
          term: fields.term.value.trim(),
          id: fields.id.value.trim(),
          savedAt: new Date().toISOString(),
        });
        writeUtmHistory(items);
        renderHistory();
        showToast("Saved link to local browser history.");
      });
    }

    const clearHistBtn = $("utm-clear-history");
    if (clearHistBtn) {
      clearHistBtn.addEventListener("click", () => {
        writeUtmHistory([]);
        renderHistory();
        showToast("Cleared local UTM history.");
      });
    }

    const resetBtn = $("utm-reset-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        urlInput.value = "";
        Object.values(fields).forEach((f) => {
          if (f) f.value = "";
        });
        document.querySelectorAll("[data-utm-preset]").forEach((b) => b.setAttribute("aria-pressed", "false"));
        render();
        urlInput.focus();
      });
    }

    const copyBatchBtn = $("utm-batch-copy");
    if (copyBatchBtn) {
      copyBatchBtn.addEventListener("click", () => {
        const checked = Array.from(document.querySelectorAll("[data-utm-batch-ch]:checked")).map((c) => c.dataset.utmBatchCh);
        const lines = [];
        for (const ch of UTM_BATCH_CHANNELS) {
          if (!checked.includes(ch.id)) continue;
          const b = buildTaggedUrl(urlInput.value, { source: ch.source, medium: ch.medium });
          if (b.ok) lines.push(`${ch.label}: ${b.href}`);
        }
        if (!lines.length) {
          showToast("Enter a valid URL and select at least one channel.");
          return;
        }
        copyText(lines.join("\n"), copyBatchBtn, `Copied ${lines.length} channel UTM links.`);
      });
    }

    const exportBatchCsv = $("utm-batch-csv");
    if (exportBatchCsv) {
      exportBatchCsv.addEventListener("click", () => {
        const checked = Array.from(document.querySelectorAll("[data-utm-batch-ch]:checked")).map((c) => c.dataset.utmBatchCh);
        const rows = [["channel", "utm_source", "utm_medium", "utm_campaign", "url"]];
        for (const ch of UTM_BATCH_CHANNELS) {
          if (!checked.includes(ch.id)) continue;
          const b = buildTaggedUrl(urlInput.value, { source: ch.source, medium: ch.medium });
          if (b.ok) {
            rows.push([ch.label, ch.source, ch.medium, fields.campaign.value.trim(), b.href]);
          }
        }
        if (rows.length <= 1) {
          showToast("Enter a valid URL and select at least one channel.");
          return;
        }
        const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
        downloadFile("omnisocial-utm-links.csv", csv, "text/csv;charset=utf-8");
        showToast("Downloaded UTM matrix CSV.");
      });
    }

    renderHistory();
    render();
  }

  /* ==========================================================================
     5. Timezone-Aware Best Time to Post Calculator (Full IANA + DST Math)
     ========================================================================== */
  const QUICK_TIMEZONES = Object.freeze([
    { id: "Asia/Karachi", label: "Pakistan (PKT)" },
    { id: "Asia/Dubai", label: "Dubai (GST)" },
    { id: "Europe/London", label: "London (UK)" },
    { id: "Europe/Berlin", label: "Berlin (CET)" },
    { id: "America/New_York", label: "New York (ET)" },
    { id: "America/Los_Angeles", label: "Los Angeles (PT)" },
    { id: "Asia/Singapore", label: "Singapore (SGT)" },
    { id: "UTC", label: "UTC" },
  ]);

  const FALLBACK_IANA_ZONES = Object.freeze([
    "Africa/Cairo", "Africa/Johannesburg", "Africa/Lagos", "Africa/Nairobi",
    "America/Anchorage", "America/Argentina/Buenos_Aires", "America/Bogota",
    "America/Chicago", "America/Denver", "America/Halifax", "America/Lima",
    "America/Los_Angeles", "America/Mexico_City", "America/New_York",
    "America/Phoenix", "America/Santiago", "America/Sao_Paulo", "America/Toronto",
    "America/Vancouver", "Asia/Bangkok", "Asia/Dhaka", "Asia/Dubai",
    "Asia/Hong_Kong", "Asia/Jakarta", "Asia/Jerusalem", "Asia/Karachi",
    "Asia/Kathmandu", "Asia/Kolkata", "Asia/Kuala_Lumpur", "Asia/Manila",
    "Asia/Riyadh", "Asia/Seoul", "Asia/Shanghai", "Asia/Singapore",
    "Asia/Taipei", "Asia/Tehran", "Asia/Tokyo", "Atlantic/Reykjavik",
    "Australia/Adelaide", "Australia/Brisbane", "Australia/Melbourne",
    "Australia/Perth", "Australia/Sydney", "Europe/Amsterdam", "Europe/Athens",
    "Europe/Berlin", "Europe/Brussels", "Europe/Dublin", "Europe/Helsinki",
    "Europe/Istanbul", "Europe/Lisbon", "Europe/London", "Europe/Madrid",
    "Europe/Moscow", "Europe/Paris", "Europe/Prague", "Europe/Rome",
    "Europe/Stockholm", "Europe/Vienna", "Europe/Warsaw", "Europe/Zurich",
    "Pacific/Auckland", "Pacific/Honolulu", "UTC",
  ]);

  const AUDIENCE_REGIONS = Object.freeze([
    { id: "us_east", label: "North America — East (New York / Toronto)", zones: [{ tz: "America/New_York", weight: 1 }] },
    { id: "us_west", label: "North America — West (LA / SF / Vancouver)", zones: [{ tz: "America/Los_Angeles", weight: 1 }] },
    { id: "uk", label: "UK & Ireland (London / Dublin)", zones: [{ tz: "Europe/London", weight: 1 }] },
    { id: "eu_central", label: "Central Europe (Berlin / Paris / Madrid)", zones: [{ tz: "Europe/Berlin", weight: 1 }] },
    { id: "gcc", label: "GCC & Middle East (Dubai / Riyadh)", zones: [{ tz: "Asia/Dubai", weight: 1 }] },
    { id: "south_asia", label: "South Asia (Karachi / Lahore / Mumbai)", zones: [{ tz: "Asia/Karachi", weight: 1 }] },
    { id: "sea", label: "Southeast Asia (Singapore / KL / Jakarta)", zones: [{ tz: "Asia/Singapore", weight: 1 }] },
    { id: "east_asia", label: "East Asia (Tokyo / Seoul)", zones: [{ tz: "Asia/Tokyo", weight: 1 }] },
    { id: "anz", label: "Australia & NZ (Sydney / Melbourne)", zones: [{ tz: "Australia/Sydney", weight: 1 }] },
    { id: "latam", label: "Latin America (São Paulo / Buenos Aires)", zones: [{ tz: "America/Sao_Paulo", weight: 1 }] },
    {
      id: "global_overlap",
      label: "Global Overlap (US East + UK/EU + South Asia)",
      zones: [
        { tz: "America/New_York", weight: 0.45 },
        { tz: "Europe/London", weight: 0.30 },
        { tz: "Asia/Karachi", weight: 0.25 },
      ],
    },
  ]);

  // Day index: 0=Mon .. 6=Sun. Peak hours expressed in Audience Local Time (0..23).
  const BT_PROFILES = Object.freeze({
    instagram: {
      label: "Instagram",
      peakDays: [1, 2, 3, 4],
      goodDays: [0, 5, 6],
      peakHours: [11, 12, 18, 19, 20],
      goodHours: [9, 10, 13, 17, 21],
      rationale: "Reels and carousels peak during midday breaks and 6–9 PM evening scrolling.",
    },
    linkedin: {
      label: "LinkedIn",
      peakDays: [1, 2, 3],
      goodDays: [0, 4],
      peakHours: [8, 9, 10, 12],
      goodHours: [7, 11, 13, 16, 17],
      rationale: "B2B professionals browse Tue–Thu mornings and lunch breaks; weekends stay quieter.",
    },
    x: {
      label: "X (Twitter)",
      peakDays: [0, 1, 2, 3, 4],
      goodDays: [5, 6],
      peakHours: [9, 12, 13, 17],
      goodHours: [8, 10, 11, 14, 18, 20],
      rationale: "Real-time commentary peaks during weekday morning kickoffs, lunch, and commute hours.",
    },
    tiktok: {
      label: "TikTok",
      peakDays: [1, 3, 4, 5],
      goodDays: [0, 2, 6],
      peakHours: [18, 19, 20, 21],
      goodHours: [12, 15, 16, 17, 22],
      rationale: "Short-form video completion climbs strongly after work/school between 6–10 PM.",
    },
    youtube: {
      label: "YouTube",
      peakDays: [2, 3, 4, 5],
      goodDays: [0, 1, 6],
      peakHours: [15, 16, 17, 18, 19],
      goodHours: [12, 14, 20, 21],
      rationale: "Publishing 1–2 hours before prime evening TV/mobile viewing gives indexing time.",
    },
    bluesky: {
      label: "Bluesky",
      peakDays: [0, 1, 2, 3, 4],
      goodDays: [5, 6],
      peakHours: [10, 12, 13, 18],
      goodHours: [9, 11, 14, 17, 19, 20],
      rationale: "Chronological feeds reward midday and early-evening check-ins when active followers are online.",
    },
    threads: {
      label: "Threads",
      peakDays: [1, 2, 3, 4],
      goodDays: [0, 5, 6],
      peakHours: [8, 9, 12, 19],
      goodHours: [10, 13, 18, 20, 21],
      rationale: "Short conversational prompts pick up early morning and post-dinner replies.",
    },
    facebook: {
      label: "Facebook Page",
      peakDays: [0, 1, 2, 3, 4],
      goodDays: [5, 6],
      peakHours: [9, 13, 14, 15],
      goodHours: [10, 11, 12, 18, 19],
      rationale: "Afternoon community checks (1–3 PM) and weekday mornings see steady Page reach.",
    },
    mastodon: {
      label: "Mastodon",
      peakDays: [0, 1, 2, 3, 4],
      goodDays: [5, 6],
      peakHours: [9, 12, 13, 18],
      goodHours: [8, 10, 14, 17, 19, 20],
      rationale: "Reverse-chronological timelines favor local workday breaks and early evening boosts.",
    },
    pinterest: {
      label: "Pinterest",
      peakDays: [4, 5, 6],
      goodDays: [1, 2, 3],
      peakHours: [20, 21, 22],
      goodHours: [14, 15, 19, 23],
      rationale: "Planning and shopping saves spike late evenings and across Friday–Sunday.",
    },
    reddit: {
      label: "Reddit",
      peakDays: [0, 1, 5, 6],
      goodDays: [2, 3, 4],
      peakHours: [8, 9, 12, 20, 21],
      goodHours: [7, 10, 11, 13, 19, 22],
      rationale: "Early morning posts catch rising queues before midday traffic peaks.",
    },
    telegram: {
      label: "Telegram Channel",
      peakDays: [0, 1, 2, 3, 4, 6],
      goodDays: [5],
      peakHours: [10, 13, 19, 20],
      goodHours: [9, 12, 18, 21],
      rationale: "Direct channel broadcasts perform best at morning briefings and evening roundups.",
    },
    discord: {
      label: "Discord",
      peakDays: [2, 3, 4, 5, 6],
      goodDays: [0, 1],
      peakHours: [18, 19, 20, 21],
      goodHours: [15, 16, 17, 22],
      rationale: "Community servers see peak concurrent online members in late afternoon and evening.",
    },
    nostr: {
      label: "Nostr",
      peakDays: [0, 1, 2, 3, 4, 6],
      goodDays: [5],
      peakHours: [13, 17, 18, 19],
      goodHours: [12, 14, 16, 20, 21],
      rationale: "Global Bitcoin/builder relays align well with afternoon Americas + evening EMEA overlap.",
    },
    blog: {
      label: "Blog / Newsletter (WordPress, Dev.to, Hashnode)",
      peakDays: [1, 2, 3],
      goodDays: [0, 4],
      peakHours: [9, 10, 14],
      goodHours: [8, 11, 13, 15],
      rationale: "Long-form technical articles and newsletters get highest open rates Tue–Thu mornings.",
    },
  });

  const DAY_SHORT = Object.freeze(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  const DAY_FULL = Object.freeze(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
  const ICS_BYDAY = Object.freeze(["MO", "TU", "WE", "TH", "FR", "SA", "SU"]);

  function listAllIanaZones() {
    if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
      try {
        const vals = Intl.supportedValuesOf("timeZone");
        if (Array.isArray(vals) && vals.length > 20) return vals;
      } catch {}
    }
    return FALLBACK_IANA_ZONES.slice();
  }

  function getOffsetMinutes(timeZone, dateObj) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }).formatToParts(dateObj);
      const map = {};
      for (const p of parts) map[p.type] = p.value;
      const asUtc = Date.UTC(
        Number(map.year),
        Number(map.month) - 1,
        Number(map.day),
        Number(map.hour) % 24,
        Number(map.minute),
        Number(map.second)
      );
      return Math.round((asUtc - dateObj.getTime()) / 60000);
    } catch {
      return 0;
    }
  }

  function formatUtcOffset(mins) {
    const sign = mins >= 0 ? "+" : "-";
    const abs = Math.abs(mins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `UTC${sign}${h}${m ? ":" + String(m).padStart(2, "0") : ""}`;
  }

  function formatHourMinute(hour, minute, use24h) {
    const h = ((hour % 24) + 24) % 24;
    const m = String(minute || 0).padStart(2, "0");
    if (use24h) {
      return `${String(h).padStart(2, "0")}:${m}`;
    }
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${m} ${suffix}`;
  }

  function formatLiveClock(timeZone, use24h) {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone,
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: !use24h,
      }).format(new Date());
    } catch {
      return "—";
    }
  }

  function rawAudienceScore(profile, audDay, audHour) {
    const dayBonus = profile.peakDays.includes(audDay) ? 1.0 : profile.goodDays.includes(audDay) ? 0.78 : 0.48;
    let hourBase = 0.15;
    if (profile.peakHours.includes(audHour)) hourBase = 1.0;
    else if (profile.goodHours.includes(audHour)) hourBase = 0.72;
    else if (audHour >= 7 && audHour <= 22) hourBase = 0.42;
    return dayBonus * hourBase;
  }

  function scoreToTier(val) {
    if (val >= 0.88) return 4;
    if (val >= 0.65) return 3;
    if (val >= 0.42) return 2;
    if (val >= 0.24) return 1;
    return 0;
  }

  function tierLabel(tier) {
    return ["Quiet", "Moderate", "Good", "Strong", "Peak"][tier] || "Quiet";
  }

  function initBestTimeCalculator() {
    const tzSelect = $("bt-creator-tz");
    const audSelect = $("bt-audience");
    const platSelect = $("bt-platform");
    const heatmapWrap = $("bt-heatmap");
    if (!tzSelect || !audSelect || !platSelect || !heatmapWrap) return;

    const dateInput = $("bt-date");
    const fmt12Btn = $("bt-fmt-12");
    const fmt24Btn = $("bt-fmt-24");
    const clockBanner = $("bt-clock-banner");
    const topSlotsEl = $("bt-top-slots");
    const inspectorEl = $("bt-cell-detail");

    let use24h = false;
    try {
      use24h = localStorage.getItem(TIME_FMT_KEY) === "24h";
    } catch {}

    // Populate IANA timezone dropdown
    const zones = listAllIanaZones();
    const detectedTz = (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Karachi";
      } catch {
        return "Asia/Karachi";
      }
    })();
    const tzFrag = document.createDocumentFragment();
    for (const z of zones) {
      const opt = document.createElement("option");
      opt.value = z;
      opt.textContent = z.replace(/_/g, " ");
      tzFrag.appendChild(opt);
    }
    tzSelect.replaceChildren(tzFrag);
    tzSelect.value = zones.includes(detectedTz) ? detectedTz : "Asia/Karachi";

    // Populate audience regions
    const audFrag = document.createDocumentFragment();
    for (const reg of AUDIENCE_REGIONS) {
      const opt = document.createElement("option");
      opt.value = reg.id;
      opt.textContent = reg.label;
      audFrag.appendChild(opt);
    }
    audSelect.replaceChildren(audFrag);
    audSelect.value = "us_east";

    // Populate platforms
    const pFrag = document.createDocumentFragment();
    for (const [key, prof] of Object.entries(BT_PROFILES)) {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = prof.label;
      pFrag.appendChild(opt);
    }
    platSelect.replaceChildren(pFrag);
    platSelect.value = "instagram";

    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().slice(0, 10);
    }

    let lastTopSlots = [];
    let selectedCell = null;

    function syncFmtButtons() {
      if (fmt12Btn) fmt12Btn.setAttribute("aria-pressed", String(!use24h));
      if (fmt24Btn) fmt24Btn.setAttribute("aria-pressed", String(use24h));
    }

    function getReferenceDate() {
      const val = dateInput && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.value)
        ? dateInput.value
        : new Date().toISOString().slice(0, 10);
      return new Date(val + "T12:00:00Z");
    }

    function computeSlot(creatorTz, region, profile, refDate, creatorDay, creatorHour) {
      const creatorOff = getOffsetMinutes(creatorTz, refDate);
      let weightedSum = 0;
      const primaryAud = region.zones[0];
      let primaryAudDay = creatorDay;
      let primaryAudHour = creatorHour;
      let primaryAudMin = 0;
      let primaryShift = 0;

      for (let i = 0; i < region.zones.length; i++) {
        const z = region.zones[i];
        const audOff = getOffsetMinutes(z.tz, refDate);
        const diffMins = audOff - creatorOff;
        const totalMins = creatorHour * 60 + diffMins;
        const dayShift = Math.floor(totalMins / 1440);
        const modMins = ((totalMins % 1440) + 1440) % 1440;
        const aHour = Math.floor(modMins / 60);
        const aMin = modMins % 60;
        const aDay = ((creatorDay + dayShift) % 7 + 7) % 7;
        weightedSum += rawAudienceScore(profile, aDay, aHour) * z.weight;
        if (i === 0) {
          primaryAudDay = aDay;
          primaryAudHour = aHour;
          primaryAudMin = aMin;
          primaryShift = dayShift;
        }
      }

      return {
        creatorDay,
        creatorHour,
        score: weightedSum,
        tier: scoreToTier(weightedSum),
        audTz: primaryAud.tz,
        audDay: primaryAudDay,
        audHour: primaryAudHour,
        audMin: primaryAudMin,
        dayShift: primaryShift,
      };
    }

    function describeSlot(slot, creatorTz, region, profile) {
      const localStr = `${DAY_FULL[slot.creatorDay]} at ${formatHourMinute(slot.creatorHour, 0, use24h)} (${creatorTz.replace(/_/g, " ")})`;
      const shiftTag = slot.dayShift > 0 ? " (+1 day)" : slot.dayShift < 0 ? " (-1 day)" : "";
      const audStr = `${DAY_SHORT[slot.audDay]} ${formatHourMinute(slot.audHour, slot.audMin, use24h)}${shiftTag}`;
      const regionNote = region.zones.length > 1
        ? `Weighted global overlap (anchor: ${slot.audTz.replace(/_/g, " ")} ${audStr}).`
        : `Audience local time (${slot.audTz.replace(/_/g, " ")}): ${audStr}.`;
      return `${tierLabel(slot.tier)} window — ${localStr}. ${regionNote} ${profile.rationale}`;
    }

    function render() {
      syncFmtButtons();
      const creatorTz = tzSelect.value || "Asia/Karachi";
      const region = AUDIENCE_REGIONS.find((r) => r.id === audSelect.value) || AUDIENCE_REGIONS[0];
      const profile = BT_PROFILES[platSelect.value] || BT_PROFILES.instagram;
      const refDate = getReferenceDate();

      // Update quick-chip pressed states
      document.querySelectorAll("[data-bt-tz]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.btTz === creatorTz));
      });

      // Clock comparison banner
      if (clockBanner) {
        const cOff = getOffsetMinutes(creatorTz, refDate);
        const primaryTz = region.zones[0].tz;
        const aOff = getOffsetMinutes(primaryTz, refDate);
        const deltaH = (cOff - aOff) / 60;
        const deltaLabel = deltaH === 0
          ? "Same UTC offset"
          : `${deltaH > 0 ? "+" : ""}${Number.isInteger(deltaH) ? deltaH : deltaH.toFixed(1)}h ${deltaH > 0 ? "ahead of" : "behind"} audience`;

        const cFrag = document.createDocumentFragment();
        const cards = [
          {
            label: `Your clock (${creatorTz.replace(/_/g, " ")})`,
            val: formatLiveClock(creatorTz, use24h),
            sub: formatUtcOffset(cOff),
          },
          {
            label: region.zones.length > 1 ? `Primary anchor (${primaryTz.replace(/_/g, " ")})` : `Audience clock (${primaryTz.replace(/_/g, " ")})`,
            val: formatLiveClock(primaryTz, use24h),
            sub: formatUtcOffset(aOff),
          },
          {
            label: "Timezone difference (selected date)",
            val: deltaLabel,
            sub: `Checked for ${refDate.toISOString().slice(0, 10)} (DST-aware)`,
          },
        ];
        for (const c of cards) {
          const card = el("div", "bt-clock-card");
          card.append(el("span", "tool-kpi-label", c.label), el("strong", "", c.val), el("span", "tool-hint", c.sub));
          cFrag.appendChild(card);
        }
        clockBanner.replaceChildren(cFrag);
      }

      // Compute full 7 x 24 matrix
      const allSlots = [];
      for (let d = 0; d < 7; d++) {
        for (let h = 0; h < 24; h++) {
          allSlots.push(computeSlot(creatorTz, region, profile, refDate, d, h));
        }
      }

      // Pick Top 5 diverse slots (prefer distinct days, reasonable creator awake hours tie-break)
      const ranked = allSlots.slice().sort((a, b) => {
        if (Math.abs(b.score - a.score) > 0.015) return b.score - a.score;
        const awakeA = a.creatorHour >= 7 && a.creatorHour <= 22 ? 1 : 0;
        const awakeB = b.creatorHour >= 7 && b.creatorHour <= 22 ? 1 : 0;
        return awakeB - awakeA;
      });
      const picked = [];
      const dayCounts = new Map();
      for (const s of ranked) {
        const dc = dayCounts.get(s.creatorDay) || 0;
        if (dc >= 1 && picked.length < 5) {
          // try to diversify days first
          continue;
        }
        picked.push(s);
        dayCounts.set(s.creatorDay, dc + 1);
        if (picked.length >= 5) break;
      }
      if (picked.length < 5) {
        for (const s of ranked) {
          if (!picked.includes(s)) picked.push(s);
          if (picked.length >= 5) break;
        }
      }
      lastTopSlots = picked;

      if (topSlotsEl) {
        const sFrag = document.createDocumentFragment();
        picked.forEach((slot, idx) => {
          const card = el("article", "bt-slot-card");
          card.dataset.tier = slot.tier >= 4 ? "peak" : "strong";
          const top = el("div", "tool-row-between");
          top.appendChild(el("span", "tool-hint", `#${idx + 1} recommended`));
          const badge = el("span", "tool-status-badge", tierLabel(slot.tier));
          badge.dataset.state = slot.tier >= 4 ? "accent" : "ok";
          top.appendChild(badge);

          const timeText = `${DAY_SHORT[slot.creatorDay]} · ${formatHourMinute(slot.creatorHour, 0, use24h)}`;
          const shiftTag = slot.dayShift > 0 ? " (+1d)" : slot.dayShift < 0 ? " (-1d)" : "";
          const audText = region.zones.length > 1
            ? `Overlap anchor: ${DAY_SHORT[slot.audDay]} ${formatHourMinute(slot.audHour, slot.audMin, use24h)}${shiftTag}`
            : `Audience: ${DAY_SHORT[slot.audDay]} ${formatHourMinute(slot.audHour, slot.audMin, use24h)}${shiftTag}`;

          const copyBtn = el("button", "ghost small", "Copy slot");
          copyBtn.type = "button";
          copyBtn.addEventListener("click", () => {
            copyText(`${profile.label} — ${timeText} (${creatorTz}) | ${audText}`, copyBtn, "Posting slot copied.");
          });

          card.append(top, el("div", "bt-slot-time", timeText), el("div", "bt-slot-sub", audText), copyBtn);
          sFrag.appendChild(card);
        });
        topSlotsEl.replaceChildren(sFrag);
      }

      // Render 7x24 heatmap table (rows: 00..23 in Creator Local Time)
      const table = el("table", "bt-heatmap");
      table.setAttribute("aria-label", `${profile.label} weekly engagement windows in ${creatorTz}`);
      const thead = document.createElement("thead");
      const headRow = document.createElement("tr");
      const corner = el("th", "bt-hour-head", "Your time");
      corner.scope = "col";
      headRow.appendChild(corner);
      for (const day of DAY_SHORT) {
        const th = el("th", "", day);
        th.scope = "col";
        headRow.appendChild(th);
      }
      thead.appendChild(headRow);
      table.appendChild(thead);

      const tbody = document.createElement("tbody");
      const slotLookup = new Map();
      for (const s of allSlots) slotLookup.set(`${s.creatorDay}-${s.creatorHour}`, s);

      for (let h = 0; h < 24; h++) {
        const tr = document.createElement("tr");
        const th = el("th", "bt-hour-head", formatHourMinute(h, 0, use24h));
        th.scope = "row";
        tr.appendChild(th);
        for (let d = 0; d < 7; d++) {
          const td = document.createElement("td");
          const slot = slotLookup.get(`${d}-${h}`);
          const btn = el("button", "bt-heat-cell", slot.tier >= 4 ? "Peak" : slot.tier === 3 ? "Strong" : "");
          btn.type = "button";
          btn.dataset.score = String(slot.tier);
          const isPicked = selectedCell && selectedCell.d === d && selectedCell.h === h;
          btn.setAttribute("aria-pressed", String(Boolean(isPicked)));
          btn.setAttribute("aria-label", `${DAY_FULL[d]} ${formatHourMinute(h, 0, use24h)}: ${tierLabel(slot.tier)}`);
          btn.addEventListener("click", () => {
            selectedCell = { d, h };
            table.querySelectorAll(".bt-heat-cell[aria-pressed='true']").forEach((elBtn) => {
              elBtn.setAttribute("aria-pressed", "false");
            });
            btn.setAttribute("aria-pressed", "true");
            if (inspectorEl) {
              inspectorEl.textContent = describeSlot(slot, creatorTz, region, profile);
            }
          });
          td.appendChild(btn);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      heatmapWrap.replaceChildren(table);

      if (inspectorEl) {
        const inspectSlot = selectedCell
          ? slotLookup.get(`${selectedCell.d}-${selectedCell.h}`) || picked[0]
          : picked[0];
        if (inspectSlot) {
          inspectorEl.textContent = describeSlot(inspectSlot, creatorTz, region, profile);
        }
      }
    }

    tzSelect.addEventListener("change", render);
    audSelect.addEventListener("change", render);
    platSelect.addEventListener("change", render);
    if (dateInput) dateInput.addEventListener("change", render);

    document.querySelectorAll("[data-bt-tz]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const z = btn.dataset.btTz;
        if (zones.includes(z)) {
          tzSelect.value = z;
          render();
        }
      });
    });

    if (fmt12Btn) {
      fmt12Btn.addEventListener("click", () => {
        use24h = false;
        try { localStorage.setItem(TIME_FMT_KEY, "12h"); } catch {}
        render();
      });
    }
    if (fmt24Btn) {
      fmt24Btn.addEventListener("click", () => {
        use24h = true;
        try { localStorage.setItem(TIME_FMT_KEY, "24h"); } catch {}
        render();
      });
    }

    const copySlotsBtn = $("bt-copy-slots");
    if (copySlotsBtn) {
      copySlotsBtn.addEventListener("click", () => {
        const uniqueHours = [...new Set(lastTopSlots.map((s) => `${String(s.creatorHour).padStart(2, "0")}:00`))].sort();
        if (!uniqueHours.length) return;
        copyText(uniqueHours.join(", "), copySlotsBtn, "Copied queue times for OmniSocial Settings.");
      });
    }

    const downloadIcsBtn = $("bt-download-ics");
    if (downloadIcsBtn) {
      downloadIcsBtn.addEventListener("click", () => {
        if (!lastTopSlots.length) return;
        const creatorTz = tzSelect.value || "UTC";
        const profile = BT_PROFILES[platSelect.value] || BT_PROFILES.instagram;
        const now = new Date();
        const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
        const lines = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//OmniSocial//Best Time Planner//EN",
          "CALSCALE:GREGORIAN",
        ];
        lastTopSlots.slice(0, 3).forEach((slot, idx) => {
          // Find next upcoming date matching slot.creatorDay (0=Mon..6=Sun)
          const targetJsDay = (slot.creatorDay + 1) % 7;
          const d = new Date(now);
          const diff = (targetJsDay - d.getDay() + 7) % 7 || 7;
          d.setDate(d.getDate() + diff);
          const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
          const hh = String(slot.creatorHour).padStart(2, "0");
          const hhEnd = String((slot.creatorHour + 1) % 24).padStart(2, "0");
          lines.push(
            "BEGIN:VEVENT",
            `UID:omnisocial-slot-${idx + 1}-${stamp}@omnisocial.local`,
            `DTSTAMP:${stamp}`,
            `DTSTART;TZID=${creatorTz}:${ymd}T${hh}0000`,
            `DTEND;TZID=${creatorTz}:${ymd}T${hhEnd}0000`,
            `RRULE:FREQ=WEEKLY;BYDAY=${ICS_BYDAY[slot.creatorDay]}`,
            `SUMMARY:${profile.label} posting window (${tierLabel(slot.tier)})`,
            `DESCRIPTION:${profile.rationale}`,
            "END:VEVENT"
          );
        });
        lines.push("END:VCALENDAR");
        downloadFile(`omnisocial-${platSelect.value}-slots.ics`, lines.join("\r\n"), "text/calendar;charset=utf-8");
        showToast("Downloaded weekly .ics posting schedule.");
      });
    }

    render();
  }

  function boot() {
    initThemeAndNav();
    const tool = document.body ? document.body.dataset.tool : "";
    if (tool === "character-counter") initCharacterCounter();
    else if (tool === "utm-builder") initUtmBuilder();
    else if (tool === "best-time-calculator") initBestTimeCalculator();
  }

  window.OmniFreeTools = Object.freeze({
    QR,
    CC_PLATFORMS,
    AUDIENCE_REGIONS,
    BT_PROFILES,
    getGraphemes,
    sliceGraphemes,
    splitIntoThread,
    parseSafeHttpUrl,
    getOffsetMinutes,
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();

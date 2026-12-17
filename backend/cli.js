#!/usr/bin/env node
'use strict';

// PZ-092: Zero-Dependency OmniSocial CLI (`omni`)
// Wraps Public REST API v1 (/api/v1/*) with API key or Ed25519 signed agent requests.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const DEFAULT_API_URL = 'http://127.0.0.1:3000';
const CONFIG_DIR = path.join(os.homedir(), '.omnisocial');
const CONFIG_PATH = path.join(CONFIG_DIR, 'config.json');

const COMMANDS = Object.freeze([
  'auth:login',
  'channels:list',
  'channels:schema',
  'posts:list',
  'posts:create',
  'posts:schedule',
  'posts:delete',
  'slots:next',
  'rss:list',
  'rss:add',
  'webhooks:list',
  'shortlinks:create',
  'trust:status',
  'trust:verify-evidence',
  'analytics:summary',
  'mcp:config',
]);

function parseArgs(argv) {
  const positional = [];
  const flags = Object.create(null);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') {
      positional.push(...argv.slice(i + 1));
      break;
    }
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq > 2) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        const key = arg.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i += 1;
        } else {
          flags[key] = true;
        }
      }
    } else if (arg === '-h') {
      flags.help = true;
    } else {
      positional.push(arg);
    }
  }
  return { command: positional[0] || '', positional: positional.slice(1), flags };
}

function readConfig(configFile = CONFIG_PATH) {
  try {
    if (!fs.existsSync(configFile)) return {};
    const parsed = JSON.parse(fs.readFileSync(configFile, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeConfig(data, configFile = CONFIG_PATH) {
  const dir = path.dirname(configFile);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(configFile, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
}

function buildAuthHeaders({ apiKey, privateKeyPem, agentId, method, requestPath, rawBody }) {
  const headers = {
    Accept: 'application/json',
    'User-Agent': 'OmniSocial-CLI/1.0',
  };
  if (rawBody !== undefined) headers['Content-Type'] = 'application/json';
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (privateKeyPem) {
    const nonce = crypto.randomBytes(16).toString('hex');
    const bodyHash = crypto.createHash('sha256').update(rawBody || '', 'utf8').digest('hex');
    const signingInput = `${String(method).toUpperCase()}\n${requestPath}\n${nonce}\n${bodyHash}`;
    const sig = crypto.sign(null, Buffer.from(signingInput, 'utf8'), privateKeyPem).toString('base64url');
    headers['X-Omni-Nonce'] = nonce;
    headers['X-Omni-Agent-Sig'] = sig;
    if (agentId) headers['X-Omni-Agent-Id'] = agentId;
  }
  return headers;
}

function buildMcpSnippet(client = 'claude', apiUrl = DEFAULT_API_URL, apiKey = 'omni_live_YOUR_API_KEY') {
  const base = String(apiUrl || DEFAULT_API_URL).replace(/\/+$/, '');
  const c = String(client || 'claude').toLowerCase();
  if (c === 'http' || c === 'chatgpt' || c === 'streamable-http' || c === 'remote') {
    return {
      mcpServers: {
        omnisocial: {
          transport: 'streamable-http',
          url: `${base}/api/mcp`,
          headers: {
            Authorization: `Bearer ${apiKey}`,
          },
        },
      },
    };
  }
  return {
    mcpServers: {
      omnisocial: {
        command: 'node',
        args: ['backend/mcp-server.js'],
        env: {
          OMNI_USER_ID: '1',
        },
      },
    },
  };
}

function formatHelp() {
  return [
    'OmniSocial CLI (omni) — Zero-Dependency Social OS & Zero-Trust Agentic CLI',
    '',
    'Usage: omni <command> [options]',
    '',
    'Commands:',
    '  auth:login              Save API URL and Bearer key (--url, --api-key)',
    '  channels:list           List all supported channels & capabilities',
    '  channels:schema [name]  Inspect platform_meta JSON Schema for a channel',
    '  posts:list              List posts (--status draft|review|ready|posted --limit 50)',
    '  posts:create            Create a post (--platform --text --status --date --time --account)',
    '  posts:schedule          Schedule/reschedule a post (--id --date --time --timezone)',
    '  posts:delete            Delete a post (--id)',
    '  slots:next              Find next open channel slot (--channel --platform --timezone)',
    '  rss:list                List configured RSS/Atom auto-post feeds',
    '  rss:add                 Create an RSS feed (--name --url --channels --target-status)',
    '  webhooks:list           List configured outbound webhooks',
    '  shortlinks:create       Create a tracked shortlink (--url --slug --provider)',
    '  trust:status            Inspect agent identities, trust scores & evidence chain status',
    '  trust:verify-evidence   Verify an exported compliance bundle offline (--file or live fetch)',
    '  analytics:summary       Return latest verified analytics summary per account',
    '  mcp:config              Print ready-to-paste MCP client configuration (--client stdio|http)',
    '',
    'Environment:',
    '  OMNI_API_URL            Base server URL (default http://127.0.0.1:3000)',
    '  OMNI_API_KEY            Scoped Bearer API key (omni_live_...)',
    '  OMNI_AGENT_KEY_FILE     Optional Ed25519 private key PEM path for signed agent requests',
    '  OMNI_WORKSPACE_ID       Optional default workspace ID',
  ].join('\n');
}

async function runCli(argv = process.argv.slice(2), opts = {}) {
  const env = opts.env || process.env;
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  const configFile = opts.configFile || env.OMNI_CLI_CONFIG || CONFIG_PATH;
  const out = [];
  const err = [];
  const writeOut = (line) => out.push(String(line));
  const writeErr = (line) => err.push(String(line));

  const { command, positional, flags } = parseArgs(argv);
  if (!command || command === 'help' || command === '--help' || flags.help) {
    writeOut(formatHelp());
    return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
  }

  const saved = readConfig(configFile);
  const urlFlagForBase = (command === 'auth:login' || command === 'mcp:config') ? flags.url : undefined;
  const apiUrl = String(flags['api-url'] || urlFlagForBase || env.OMNI_API_URL || saved.apiUrl || DEFAULT_API_URL).replace(/\/+$/, '');
  const apiKey = String(flags['api-key'] || env.OMNI_API_KEY || saved.apiKey || '').trim();
  const workspaceId = flags['workspace-id'] || env.OMNI_WORKSPACE_ID || saved.workspaceId || '';
  let privateKeyPem = '';
  const keyFile = flags['key-file'] || env.OMNI_AGENT_KEY_FILE || saved.keyFile || '';
  if (keyFile && fs.existsSync(keyFile)) {
    privateKeyPem = fs.readFileSync(keyFile, 'utf8');
  }

  const request = async (method, endpointPath, body) => {
    const rawBody = body !== undefined ? JSON.stringify(body) : undefined;
    const url = `${apiUrl}${endpointPath}`;
    const headers = buildAuthHeaders({
      apiKey,
      privateKeyPem,
      agentId: env.OMNI_AGENT_ID || saved.agentId || '',
      method,
      requestPath: endpointPath,
      rawBody,
    });
    const res = await fetchImpl(url, {
      method,
      headers,
      body: rawBody,
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { json = { raw: text }; }
    if (!res.ok) {
      const msg = (json && (json.error || json.message)) || `HTTP ${res.status}`;
      const e = new Error(msg);
      e.status = res.status;
      e.body = json;
      throw e;
    }
    return json;
  };

  const withWs = (basePath, extra = {}) => {
    const qs = new URLSearchParams();
    if (workspaceId) qs.set('workspace_id', String(workspaceId));
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    }
    const q = qs.toString();
    return q ? `${basePath}?${q}` : basePath;
  };

  try {
    switch (command) {
      case 'auth:login': {
        if (!apiKey) throw new Error('Provide --api-key omni_live_... or set OMNI_API_KEY.');
        writeConfig({ apiUrl, apiKey, ...(workspaceId ? { workspaceId } : {}), ...(keyFile ? { keyFile } : {}) }, configFile);
        writeOut(JSON.stringify({ ok: true, api_url: apiUrl, config_path: configFile, key_prefix: apiKey.slice(0, 14) }, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'mcp:config': {
        const snippet = buildMcpSnippet(flags.client || positional[0] || 'stdio', apiUrl, apiKey || 'omni_live_YOUR_API_KEY');
        writeOut(JSON.stringify(snippet, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'channels:list': {
        const data = await request('GET', '/api/v1/channels');
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'channels:schema': {
        const plat = flags.platform || positional[0] || '';
        const data = plat
          ? await request('GET', `/api/v1/channels/${encodeURIComponent(plat)}/schema`)
          : await request('GET', '/api/v1/channels');
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'posts:list': {
        const data = await request('GET', withWs('/api/v1/posts', { status: flags.status, limit: flags.limit, offset: flags.offset }));
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'posts:create': {
        const platform = flags.platform || positional[0];
        const text = flags.text || positional[1];
        if (!platform || !text) throw new Error('posts:create requires --platform and --text.');
        const body = {
          platform,
          text,
          ...(flags.status ? { status: flags.status } : { status: 'draft' }),
          ...(flags.date ? { date: flags.date } : {}),
          ...(flags.time ? { time: flags.time } : {}),
          ...(flags.account ? { account: flags.account } : {}),
          ...(flags.timezone ? { timezone: flags.timezone } : {}),
          ...(flags.comment ? { comment: flags.comment } : {}),
          ...(flags.media ? { media: flags.media } : {}),
          ...(workspaceId ? { workspace_id: Number(workspaceId) } : {}),
        };
        const data = await request('POST', '/api/v1/posts', body);
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'posts:schedule': {
        const id = flags.id || positional[0];
        if (!id || !flags.date) throw new Error('posts:schedule requires --id and --date (YYYY-MM-DD).');
        const data = await request('POST', `/api/v1/posts/${encodeURIComponent(id)}/schedule`, {
          date: flags.date,
          ...(flags.time ? { time: flags.time } : {}),
          ...(flags.timezone ? { timezone: flags.timezone } : {}),
        });
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'posts:delete': {
        const id = flags.id || positional[0];
        if (!id) throw new Error('posts:delete requires --id.');
        const data = await request('DELETE', `/api/v1/posts/${encodeURIComponent(id)}`);
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'slots:next': {
        const channelKey = flags.channel || flags['channel-key'] || positional[0] || '';
        const platform = flags.platform || '';
        if (!channelKey && !platform) throw new Error('slots:next requires --channel or --platform.');
        const data = await request('POST', '/api/v1/slots/find-next', {
          ...(channelKey ? { channel_key: channelKey } : {}),
          ...(platform ? { platform } : {}),
          ...(flags.timezone ? { timezone: flags.timezone } : {}),
          ...(workspaceId ? { workspace_id: Number(workspaceId) } : {}),
        });
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'rss:list': {
        const data = await request('GET', withWs('/api/v1/rss-feeds'));
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'rss:add': {
        if (!flags.name || !flags.url) throw new Error('rss:add requires --name and --url.');
        const channels = flags.channels
          ? String(flags.channels).split(',').map((s) => s.trim()).filter(Boolean)
          : ['Bluesky'];
        const data = await request('POST', '/api/v1/rss-feeds', {
          name: flags.name,
          url: flags.url,
          channel_keys: channels,
          target_status: flags['target-status'] || 'draft',
          ...(workspaceId ? { workspace_id: Number(workspaceId) } : {}),
        });
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'webhooks:list': {
        const data = await request('GET', withWs('/api/v1/webhooks'));
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'shortlinks:create': {
        const targetUrl = flags.url || positional[0];
        if (!targetUrl) throw new Error('shortlinks:create requires --url.');
        const data = await request('POST', '/api/v1/short-links', {
          target_url: targetUrl,
          ...(flags.slug ? { slug: flags.slug } : {}),
          ...(flags.provider ? { provider: flags.provider } : {}),
          ...(workspaceId ? { workspace_id: Number(workspaceId) } : {}),
        });
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'trust:status': {
        const [identities, chain] = await Promise.all([
          request('GET', withWs('/api/v1/trust/identities')),
          request('GET', withWs('/api/v1/trust/evidence/verify')),
        ]);
        writeOut(JSON.stringify({ ok: true, identities, chain }, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      case 'trust:verify-evidence': {
        let bundle;
        if (flags.file || positional[0]) {
          const targetFile = flags.file || positional[0];
          bundle = JSON.parse(fs.readFileSync(targetFile, 'utf8'));
        } else {
          bundle = await request('GET', withWs('/api/v1/trust/evidence/export'));
        }
        const verifierPath = path.join(__dirname, 'scripts', 'verify-evidence-chain.cjs');
        if (fs.existsSync(verifierPath)) {
          const verifier = require(verifierPath);
          const verifyFn = verifier.verifyComplianceBundle || verifier.verifyBundle;
          if (typeof verifyFn === 'function') {
            const report = verifyFn(bundle);
            writeOut(JSON.stringify(report, null, 2));
            return { exitCode: report.valid ? 0 : 1, stdout: out.join('\n'), stderr: '' };
          }
        }
        const verified = await request('GET', withWs('/api/v1/trust/evidence/verify'));
        writeOut(JSON.stringify(verified, null, 2));
        return { exitCode: verified.valid ? 0 : 1, stdout: out.join('\n'), stderr: '' };
      }
      case 'analytics:summary': {
        const data = await request('GET', withWs('/api/v1/analytics/summary'));
        writeOut(JSON.stringify(data, null, 2));
        return { exitCode: 0, stdout: out.join('\n'), stderr: '' };
      }
      default:
        writeErr(`Unknown command: ${command}\nRun "omni --help" to list available commands.`);
        return { exitCode: 2, stdout: '', stderr: err.join('\n') };
    }
  } catch (e) {
    writeErr(`Error: ${e.message}`);
    return { exitCode: 1, stdout: out.join('\n'), stderr: err.join('\n') };
  }
}

if (require.main === module) {
  runCli(process.argv.slice(2)).then((res) => {
    if (res.stdout) process.stdout.write(res.stdout + '\n');
    if (res.stderr) process.stderr.write(res.stderr + '\n');
    process.exit(res.exitCode);
  });
}

module.exports = {
  COMMANDS,
  parseArgs,
  buildAuthHeaders,
  buildMcpSnippet,
  formatHelp,
  runCli,
};

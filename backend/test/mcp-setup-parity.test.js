const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { resolve, join } = require('node:path');
const { spawnSync } = require('node:child_process');
const { runInNewContext } = require('node:vm');
const root = resolve(__dirname, '../..');

test('MCP setup never substitutes a different local account and catalog matches tools/list', () => {
  const source = readFileSync(join(root, 'campaigns-ai.js'), 'utf8');
  const client = {};
  runInNewContext(source.replace(/  render\(\);\s*\}\)\(\);\s*$/, `
    window.fixtures = { MCP_TOOLS, buildFor(id) { mcpUserId = id; return buildMcpClients(); } };
  })();`), { window: client });
  const { MCP_TOOLS, buildFor } = client.fixtures;
  for (const id of ['', '0', '1.5', '1000000001', 'not an ID']) {
    assert.equal(buildFor(id)[0].snippet, null, `invalid ID ${id} should not build a config`);
  }
  const valid = JSON.parse(buildFor('1000000000')[0].snippet);
  assert.equal(valid.mcpServers.omnisocial.env.OMNI_USER_ID, '1000000000');

  const dir = mkdtempSync(join(tmpdir(), 'omni-mcp-catalog-'));
  try {
    const proc = spawnSync(process.execPath, [join(root, 'backend/mcp-server.js')], {
      input: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n',
      encoding: 'utf8',
      env: { PATH: process.env.PATH, DATABASE_PATH: join(dir, 'catalog.db'), OMNI_USER_ID: '1000000000',
        OMNI_CREATE_USER: '1', OMNI_USER_EMAIL: 'fixture@example.test' }
    });
    assert.equal(proc.status, 0, proc.stderr);
    const { result } = JSON.parse(proc.stdout.trim());
    const published = result.tools.map(t => [t.name, t.annotations.readOnlyHint === true]).sort();
    const shown = Array.from(MCP_TOOLS, t => [t.name, t.access === 'Read-only']).sort();
    assert.deepEqual(shown, published);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

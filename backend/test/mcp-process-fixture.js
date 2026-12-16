const { spawn } = require('node:child_process');
const { join } = require('node:path');

// Wait for EOF and the actual result. MCP subprocess startup can exceed the
// old 900ms debounce; killing a slow process isn't evidence that MCP failed.
function exchangeMcp(messages, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [join(__dirname,'..','mcp-server.js')], {
      env: { ...process.env, ...env, OMNI_QUIET_LOG:'1' },
      stdio: ['pipe','pipe','pipe'],
    });
    let stdout='', stderr='';
    child.stdout.setEncoding('utf8').on('data', data => { stdout += data; });
    child.stderr.setEncoding('utf8').on('data', data => { stderr = (stderr + data).slice(-2500); });
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('MCP test process did not close after EOF: '+stderr));
    }, 30000);
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.stdin.on('error', error => { clearTimeout(timer); reject(error); });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      if (code!==0) reject(new Error('MCP test process failed: '+(signal??code)+' '+stderr));
      else resolve(stdout);
    });
    child.stdin.end(messages.map(line=>JSON.stringify(line)).join('\n')+'\n');
  });
}

module.exports = { exchangeMcp };

'use strict';

// A mail server inside the test. It keeps every message and can refuse an address, the login, or break the line.
const net = require('node:net');

const decode = (part) => Buffer.from(part.replace(/\r\n/g, ''), 'base64').toString('utf8');
function read(raw) {
  const cut = raw.indexOf('\r\n\r\n'), head = raw.slice(0, cut).replace(/\r\n[ \t]+/g, ' '), headers = {};
  for (const line of head.split('\r\n')) { const at = line.indexOf(':'); (headers[line.slice(0, at).toLowerCase()] ||= []).push(line.slice(at + 1).trim()); }
  const parts = raw.split(/\r\n--omni_[^\r]*\r\n/).slice(1).filter(Boolean).map((p) => ({ type: /Content-Type: ([^;]+)/.exec(p)[1], body: decode(p.slice(p.indexOf('\r\n\r\n') + 4)) }));
  const subject = (headers.subject || [''])[0].replace(/\?= =\?UTF-8\?B\?/g, '?==?UTF-8?B?').replace(/=\?UTF-8\?B\?([^?]*)\?=/g, (_, b) => Buffer.from(b, 'base64').toString('utf8'));
  return { raw, headers, subject, text: (parts.find((p) => p.type === 'text/plain') || {}).body, html: (parts.find((p) => p.type === 'text/html') || {}).body };
}

function fakeSmtp() {
  const smtp = { mails: [], tries: 0, refuse: new Map(), badLogin: false, breakAfterData: false };
  const sockets = new Set();
  const server = net.createServer((socket) => {
    sockets.add(socket); socket.on('close', () => sockets.delete(socket)); socket.on('error', () => {});
    socket.setEncoding('utf8'); socket.write('220 fake ESMTP\r\n'); smtp.tries++;
    let buf = '', data = null, login = 0, to = '';
    const say = (line) => socket.write(`${line}\r\n`);
    socket.on('data', (chunk) => {
      buf += chunk;
      for (let at; (at = buf.indexOf('\r\n')) >= 0;) {
        const line = buf.slice(0, at); buf = buf.slice(at + 2);
        if (data !== null) {
          if (line !== '.') { data += `${line.startsWith('..') ? line.slice(1) : line}\r\n`; continue; }
          smtp.mails.push({ to, ...read(data) }); data = null;
          if (smtp.breakAfterData) return socket.destroy();
          say('250 queued'); continue;
        }
        if (login) { login = login === 2 ? 0 : 2; say(login ? '334 UGFzc3dvcmQ6' : smtp.badLogin ? '535 wrong password' : '235 ok'); continue; }
        if (/^EHLO/.test(line)) say('250-fake\r\n250 AUTH LOGIN');
        else if (line === 'AUTH LOGIN') { login = 1; say('334 VXNlcm5hbWU6'); }
        else if (/^RCPT TO:/.test(line)) { to = /<([^>]*)>/.exec(line)[1]; say(smtp.refuse.get(to) || '250 ok'); }
        else if (line === 'DATA') { data = ''; say('354 go'); }
        else if (line === 'QUIT') { say('221 bye'); socket.end(); }
        else say('250 ok');
      }
      return undefined;
    });
  });
  smtp.close = () => new Promise((done) => { sockets.forEach((s) => s.destroy()); server.close(done); });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => { smtp.port = server.address().port; done(smtp); }));
}

module.exports = { fakeSmtp };

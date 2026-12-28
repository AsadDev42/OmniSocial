'use strict';

/* The DNS check before a request looks the name up once, and the built-in fetch looks it up again. A hostile name
   server can answer the second time with a private address. This request checks the address it really connects to.
   Only the built-in fetch is replaced: a fetch given by the caller or by a test stays as it is. */

const dns = require('node:dns');
const http = require('node:http');
const https = require('node:https');
const zlib = require('node:zlib');
const net = require('node:net');
const { Readable, pipeline } = require('node:stream');
const { isPrivateOrSpecialIp } = require('./direct-publishers');

const builtInFetch = globalThis.fetch;
const NO_BODY = new Set([204, 205, 304]);
const DECODERS = { gzip: zlib.createGunzip, 'x-gzip': zlib.createGunzip, deflate: zlib.createInflate, br: zlib.createBrotliDecompress };

const blocked = (hostname) => Object.assign(
  new Error(`Target host "${hostname}" resolved to a private or reserved IP address.`), { code: 'SSRF_BLOCKED' });

function publicLookup(resolve = dns.lookup) {
  return (hostname, options, callback) => resolve(hostname, { ...options, all: true }, (err, found) => {
    if (err) return callback(err);
    const list = Array.isArray(found) ? found : [];
    if (!list.length || list.some((x) => !x || isPrivateOrSpecialIp(x.address))) return callback(blocked(hostname));
    return options && options.all ? callback(null, list) : callback(null, list[0].address, list[0].family);
  });
}

function pinnedFetch(rawUrl, init = {}, { resolve } = {}) {
  return new Promise((done, reject) => {
    // Like fetch: an abort gives its own reason, a network fault one plain message with the detail as its cause.
    const fail = (err) => reject(init.signal && init.signal.aborted ? init.signal.reason
      : err.code === 'SSRF_BLOCKED' ? err : Object.assign(new Error('The address could not be reached.', { cause: err }), { code: err.code || 'FETCH_FAILED' }));
    const url = new URL(rawUrl);
    // An address written as a number is never looked up, so it is checked here.
    const literal = url.hostname.replace(/^\[|\]$/g, '');
    if (net.isIP(literal) && isPrivateOrSpecialIp(literal)) return fail(blocked(url.hostname));
    const headers = new Headers(init.headers || {});
    headers.set('Accept-Encoding', 'identity');
    if (!headers.has('Accept')) headers.set('Accept', '*/*');
    if (!headers.has('User-Agent')) headers.set('User-Agent', 'OmniSocial/1.0');
    let body = null;
    if (init.body !== undefined && init.body !== null) {
      if (init.body instanceof URLSearchParams && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/x-www-form-urlencoded;charset=UTF-8');
      }
      body = Buffer.isBuffer(init.body) ? init.body : Buffer.from(String(init.body), 'utf8');
      headers.set('Content-Length', String(body.length));
    }
    const request = (url.protocol === 'http:' ? http : https).request(url, {
      method: init.method || 'GET',
      headers: Object.fromEntries(headers),
      lookup: publicLookup(resolve),
      agent: false, // a kept connection was checked for another request
      signal: init.signal || undefined,
    }, (message) => {
      const status = message.statusCode;
      if (status >= 300 && status < 400 && message.headers.location && init.redirect !== 'manual') {
        message.destroy();
        return fail(new TypeError('The address sends the request on to another one.'));
      }
      const kept = new Headers();
      for (let i = 0; i < message.rawHeaders.length; i += 2) kept.append(message.rawHeaders[i], message.rawHeaders[i + 1]);
      const empty = NO_BODY.has(status) || init.method === 'HEAD';
      if (empty) message.resume();
      // Some servers compress without being asked.
      const decoder = empty ? undefined : DECODERS[String(message.headers['content-encoding'] || '').trim().toLowerCase()];
      let body = message;
      if (decoder) {
        body = pipeline(message, decoder(), () => {}); // a fault reaches the reader of the body
        kept.delete('content-encoding'); kept.delete('content-length');
      }
      try {
        return done(new Response(empty ? null : Readable.toWeb(body), { status, statusText: message.statusMessage, headers: kept }));
      } catch (err) { message.destroy(); return fail(err); }
    });
    request.on('error', fail);
    // An answer that switches the protocol gives neither a response nor an error.
    request.on('upgrade', (message, socket) => { socket.destroy(); fail(new Error('The address answered with another protocol.')); });
    request.on('close', () => fail(new Error('The connection closed without an answer.')));
    return request.end(body || undefined);
  });
}

const safeFetch = (fetchImpl) => (fetchImpl === undefined || fetchImpl === builtInFetch ? pinnedFetch : fetchImpl);

module.exports = { safeFetch, pinnedFetch, publicLookup };

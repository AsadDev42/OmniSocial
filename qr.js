/* QR codes, drawn here in the browser: bytes, error level M, up to version 13 (331 characters).
   OmniQR.svg(address, label) -> picture as text, "" when the address is too long.
   OmniQR.save(address, name) -> saves a PNG of about 1000 pixels. */
(() => {
  "use strict";
  const QR_ROOM = [null, [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]], [18, [31, 31, 31, 31]], [22, [38, 38, 39, 39]], [22, [36, 36, 36, 37, 37]],
    [26, [43, 43, 43, 43, 44]], [30, [50, 51, 51, 51, 51]], [22, [36, 36, 36, 36, 36, 36, 37, 37]], [22, [37, 37, 37, 37, 37, 37, 37, 37, 38]]];
  const QR_SPOTS = [, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62]];
  function qrCells(words) {
    const bytes = [...new TextEncoder().encode(words)], sum = list => list.reduce((a, b) => a + b, 0);
    const v = QR_ROOM.findIndex((x, i) => x && sum(x[1]) >= bytes.length + (i > 9 ? 3 : 2));
    if (v < 1) return null;
    const [extra, blocks] = QR_ROOM[v], room = sum(blocks), size = 17 + 4 * v, bin = (n, width) => n.toString(2).padStart(width, "0");
    let bits = "0100" + bin(bytes.length, v > 9 ? 16 : 8) + bytes.map(b => bin(b, 8)).join("");
    bits += "0".repeat(Math.min(4, room * 8 - bits.length));
    bits += "0".repeat((8 - bits.length % 8) % 8);
    const data = bits.match(/.{8}/g).map(x => parseInt(x, 2));
    for (let i = 0; data.length < room; i++) data.push(i % 2 ? 17 : 236);
    // Reed-Solomon over GF(256).
    const exp = [1], log = [];
    for (let i = 0; i < 255; i++) { log[exp[i]] = i; const n = exp[i] << 1; exp.push(n > 255 ? n ^ 285 : n); }
    const times = (a, b) => a && b ? exp[(log[a] + log[b]) % 255] : 0;
    let poly = [1];
    for (let i = 0; i < extra; i++) { const was = poly; poly = [...was, 0].map((c, k) => c ^ times(was[k - 1] || 0, exp[i])); }
    const rest = block => { const out = [...block, ...Array(extra).fill(0)]; block.forEach((_, i) => { const f = out[i]; if (f) poly.forEach((c, k) => { out[i + k] ^= times(c, f); }); }); return out.slice(block.length); };
    let from = 0;
    const parts = blocks.map(n => data.slice(from, from += n)), ends = parts.map(rest), stream = [];
    for (let i = 0; i < Math.max(...blocks); i++) parts.forEach(p => { if (i < p.length) stream.push(p[i]); });
    for (let i = 0; i < extra; i++) ends.forEach(p => stream.push(p[i]));
    const flow = stream.map(b => bin(b, 8)).join("");

    const fixed = Array.from({ length: size }, () => Array(size).fill(null));
    const put = (r, c, on) => { if (r >= 0 && c >= 0 && r < size && c < size) fixed[r][c] = on ? 1 : 0; };
    for (const [r0, c0] of [[0, 0], [0, size - 7], [size - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) put(r0 + r, c0 + c, ![2, 4].includes(Math.max(Math.abs(r - 3), Math.abs(c - 3))));
    for (let i = 8; i < size - 8; i++) { put(6, i, i % 2 === 0); put(i, 6, i % 2 === 0); }
    const far = size - 10;
    for (const r of QR_SPOTS[v]) for (const c of QR_SPOTS[v]) if (!(r < 9 && c < 9 || r < 9 && c > far || r > far && c < 9))
      for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) put(r + y, c + x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    if (v > 6) {
      let n = v << 12;
      for (let b = 5; b >= 0; b--) if (n >> (b + 12) & 1) n ^= 0x1f25 << b;
      const info = v << 12 | n;
      for (let i = 0; i < 18; i++) { put(size - 11 + i % 3, Math.floor(i / 3), info >> i & 1); put(Math.floor(i / 3), size - 11 + i % 3, info >> i & 1); }
    }
    const format = (set, info) => {
      const bit = i => info >> i & 1;
      for (let i = 0; i < 6; i++) set(i, 8, bit(i));
      set(7, 8, bit(6)); set(8, 8, bit(7)); set(8, 7, bit(8));
      for (let i = 9; i < 15; i++) set(8, 14 - i, bit(i));
      for (let i = 0; i < 8; i++) set(8, size - 1 - i, bit(i));
      for (let i = 8; i < 15; i++) set(size - 15 + i, 8, bit(i));
      set(size - 8, 8, 1);
    };
    format(put, 0);
    const masks = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];
    let best = null, least = Infinity;
    masks.forEach((mask, m) => {
      const g = fixed.map(row => [...row]);
      let i = 0, up = true;
      for (let right = size - 1; right > 0; right -= 2, up = !up) {
        if (right === 6) right = 5;
        for (let k = 0; k < size; k++) { const r = up ? size - 1 - k : k; for (const c of [right, right - 1]) if (g[r][c] === null) g[r][c] = (flow[i++] === "1") !== (mask(r, c) === 0) ? 1 : 0; }
      }
      let n = m << 10;
      for (let b = 4; b >= 0; b--) if (n >> (b + 10) & 1) n ^= 0x537 << b;
      format((r, c, on) => { g[r][c] = on; }, (m << 10 | n) ^ 0x5412);
      let bad = 0;
      for (const line of [...g.map(r => r.join("")), ...g.map((_, c) => g.map(r => r[c]).join(""))]) {
        (line.match(/0{5,}|1{5,}/g) || []).forEach(run => { bad += run.length - 2; });
        for (const p of ["10111010000", "00001011101"]) for (let k = line.indexOf(p); k >= 0; k = line.indexOf(p, k + 1)) bad += 40;
      }
      for (let r = 1; r < size; r++) for (let c = 1; c < size; c++) if (g[r][c] === g[r - 1][c] && g[r][c] === g[r][c - 1] && g[r][c] === g[r - 1][c - 1]) bad += 3;
      bad += Math.floor(Math.abs(sum(g.flat()) * 20 - size * size * 10) / (size * size)) * 10;
      if (bad < least) { least = bad; best = g; }
    });
    return best;
  }
  function svg(address, label = "QR code that opens this address") {
    const cells = qrCells(address);
    if (!cells) return "";
    const n = cells.length + 8, name = String(label).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
    return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="${name}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#111" d="${cells.map((row, r) => row.map((on, c) => on ? `M${c + 4} ${r + 4}h1v1h-1z` : "").join("")).join("")}"/></svg>`;
  }
  function save(address, name) {
    const cells = qrCells(address);
    if (!cells) return toast("This address is too long for a QR code.");
    const n = cells.length + 8, dot = Math.ceil(1000 / n), canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
    canvas.width = canvas.height = n * dot;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, n * dot, n * dot); ctx.fillStyle = "#111";
    cells.forEach((row, r) => row.forEach((on, c) => { if (on) ctx.fillRect((c + 4) * dot, (r + 4) * dot, dot, dot); }));
    canvas.toBlob(blob => {
      if (!blob) return toast("The picture could not be made. Try again.");
      const a = document.createElement("a"), file = String(name || "link").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "link";
      a.href = URL.createObjectURL(blob); a.download = file + "-qr.png";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      toast("QR code saved as a picture");
    }, "image/png");
  }
  window.OmniQR = { svg, save, cells: qrCells };
})();

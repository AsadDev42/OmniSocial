'use strict';

// How an e-mail of the server looks: one column, simple tables, styles written on the elements, no pictures.
// Every text that comes in is plain text. It is escaped here and nowhere else.

const COLORS = Object.freeze({
  violet: '#6d28d9', blue: '#1d4ed8', teal: '#0f766e', green: '#15803d', amber: '#a34a07',
  red: '#b91c1c', pink: '#be185d', indigo: '#4338ca', slate: '#475569', brown: '#7c4a21',
});
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INK = '#18181b', SOFT = '#52525b', LINE = '#e4e4e7', PAPER = '#ffffff', GROUND = '#f4f4f5';

// Control characters, line separators and the marks that turn text around do not belong in a name or a subject.
const ODD = /[\u0000-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u2028\u2029\u202A-\u202E\u2060-\u206F\uFEFF\uFFF0-\uFFFB]/g;
const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

/** One line of clean text, at most `max` letters long. */
function plain(value, max = 200) {
  const text = String(value ?? '').slice(0, 20000).replace(ODD, ' ').replace(/\s+/g, ' ').trim();
  const letters = [];
  for (const { segment } of segmenter.segment(text)) {
    letters.push(segment);
    if (letters.length > max) return letters.slice(0, max - 1).join('').trimEnd() + '…';
  }
  return text;
}
const escapeHtml = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Only a normal web address can become a link. */
function webUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** A colour name of the app or a hex colour. Anything else becomes the app's violet. */
function colorOf(value) {
  if (Object.hasOwn(COLORS, value)) return COLORS[value];
  const hex = String(value || '').toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(hex)) return '#' + [...hex.slice(1)].map((c) => c + c).join('');
  return /^#[0-9a-f]{6}$/.test(hex) ? hex : COLORS.violet;
}
const wordsOn = (hex) => (contrast(hex, '#ffffff') >= 4.5 ? '#ffffff' : INK);

const cell = (style, body, cls = '', extra = '') => `<td${cls ? ` class="${cls}"` : ''}${extra} style="${style}">${body}</td>`;
const heading = (text) => `<h2 class="ink" style="margin:28px 0 8px;font:600 16px/24px ${FONT};color:${INK}">${escapeHtml(text)}</h2>`;
const TABLE = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

/* The first cell of a table row: a word, or a name with a small line under it. */
const first = (v) => (v && typeof v === 'object' ? v : { name: v, small: '' });
/* One part of a mail as HTML and as text. Kinds: text, facts, list, numbers, bars, table. */
const PARTS = {
  text: {
    html: (p) => `<p class="ink" style="margin:0 0 16px;font:400 16px/24px ${FONT};color:${INK}">${escapeHtml(p.text)}</p>`,
    text: (p) => p.text,
  },
  facts: {
    html: (p) => `<table ${TABLE} style="margin:0 0 16px">${p.rows.map(([label, value]) => `<tr>${
      cell(`padding:10px 16px 10px 0;border-top:1px solid ${LINE};font:400 14px/20px ${FONT};color:${SOFT};vertical-align:top;width:30%`, escapeHtml(label), 'soft line')}${
      cell(`padding:10px 0;border-top:1px solid ${LINE};font:600 14px/20px ${FONT};color:${INK};vertical-align:top;word-break:break-word`, escapeHtml(value), 'ink line')}</tr>`).join('')}</table>`,
    text: (p) => p.rows.map(([label, value]) => `${label}: ${value}`).join('\n'),
  },
  list: {
    html: (p) => (p.title ? heading(p.title) : '') + `<table ${TABLE} style="margin:0 0 16px">${p.items.map((x) => `<tr>${
      cell(`padding:12px 0;border-top:1px solid ${LINE};font:600 15px/22px ${FONT};color:${INK};word-break:break-word`,
        `${escapeHtml(x.title)}${[x.meta, x.note].filter(Boolean).map((t) => `<br><span class="soft" style="font-weight:400;font-size:14px;line-height:20px;color:${SOFT}">${escapeHtml(t)}</span>`).join('')}`, 'ink line')}</tr>`).join('')}</table>`
      + (p.more ? PARTS.text.html({ text: p.more }) : ''),
    text: (p) => [p.title, ...p.items.map((x) => [`- ${x.title}`, ...[x.meta, x.note].filter(Boolean).map((t) => `  ${t}`)].join('\n')), p.more].filter(Boolean).join('\n'),
  },
  numbers: {
    html: (p) => `<table ${TABLE} style="margin:0 0 8px">${p.items.map((x) => `<tr>${
      cell(`padding:12px 16px 12px 0;border-top:1px solid ${LINE};font:400 14px/20px ${FONT};color:${SOFT};vertical-align:top`, `${escapeHtml(x.label)}<br><span style="font-size:13px">${escapeHtml(x.note)}</span>`, 'soft line')}${
      cell(`padding:12px 0;border-top:1px solid ${LINE};font:600 22px/28px ${FONT};color:${INK};text-align:right;vertical-align:top;white-space:nowrap`, escapeHtml(x.value), 'ink line', ' align="right"')}</tr>`).join('')}</table>`,
    text: (p) => p.items.map((x) => `${x.label}: ${x.value}${x.note ? ` (${x.note})` : ''}`).join('\n'),
  },
  bars: {
    html: (p, color) => {
      const top = Math.max(1, ...p.items.map((x) => x.value));
      return heading(p.title) + `<table ${TABLE}>${p.items.map((x) => {
        const wide = Math.max(2, Math.round(x.value / top * 100));
        return `<tr>${cell(`padding:6px 12px 6px 0;font:400 14px/20px ${FONT};color:${INK};width:34%`, escapeHtml(x.label), 'ink')}${
          cell('padding:6px 0;width:54%', `<table ${TABLE}><tr>${cell(`width:${wide}%;height:10px;line-height:10px;font-size:1px;border-radius:5px;background:${color}`, '&nbsp;', '', ` width="${wide}%" bgcolor="${color}"`)}${wide < 100 ? cell('font-size:1px;line-height:10px', '&nbsp;') : ''}</tr></table>`)}${
          cell(`padding:6px 0 6px 12px;font:600 14px/20px ${FONT};color:${INK};text-align:right`, escapeHtml(x.shown), 'ink', ' align="right"')}</tr>`;
      }).join('')}</table>`;
    },
    text: (p) => `${p.title}\n${p.items.map((x) => `- ${x.label}: ${x.shown}`).join('\n')}`,
  },
  table: {
    html: (p) => heading(p.title) + `<table width="100%" cellpadding="0" cellspacing="0" border="0"><thead><tr>${p.head.map((h, i) =>
      `<th scope="col" class="soft line" align="${i ? 'right' : 'left'}" style="padding:8px ${i ? '0 8px 8px' : '0 8px 0'};border-bottom:1px solid ${LINE};font:400 13px/18px ${FONT};color:${SOFT};text-align:${i ? 'right' : 'left'};vertical-align:bottom">${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${
      p.rows.map((row) => `<tr>${row.map((v, i) => (i
        ? cell(`padding:10px 0 10px 8px;border-bottom:1px solid ${LINE};font:400 14px/20px ${FONT};color:${INK};text-align:right;vertical-align:top`, escapeHtml(v), 'ink line', ' align="right"')
        : `<th scope="row" class="ink line" align="left" style="padding:10px 0;border-bottom:1px solid ${LINE};font:600 14px/20px ${FONT};color:${INK};text-align:left;vertical-align:top;word-break:break-word">${escapeHtml(first(v).name)}${first(v).small ? `<br><span class="soft" style="font-weight:400;font-size:13px;line-height:18px;color:${SOFT}">${escapeHtml(first(v).small)}</span>` : ''}</th>`)).join('')}</tr>`).join('')}</tbody></table>`,
    text: (p) => `${p.title}\n${p.rows.map((row) => `- ${first(row[0]).name}${first(row[0]).small ? ` (${first(row[0]).small})` : ''}: ${row.slice(1).map((v, i) => `${p.head[i + 1]} ${v}`).join(', ')}`).join('\n')}`,
  },
};

/**
 * mail = { brand, color, title, line, parts: [{ kind, ... }], button: { text, url }, foot, why, stopUrl, stopText, hint }
 * Gives { html, text }.
 */
function layout(mail) {
  const color = colorOf(mail.color), ink = wordsOn(color), brand = plain(mail.brand, 60) || 'OmniSocial';
  const url = mail.button ? webUrl(mail.button.url) : '', stop = webUrl(mail.stopUrl);
  const same = mail.title === brand; // a report is called like the workspace, and that name is on top already
  const small = (text, extra = '') => `<p class="soft" style="margin:0 0 8px;font:400 13px/20px ${FONT};color:${SOFT}">${escapeHtml(text)}${extra}</p>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(mail.title)}</title>
<style>:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (prefers-color-scheme:dark){.ground{background:#111113!important}.paper{background:#1c1c1f!important}.ink{color:#f4f4f5!important}.soft{color:#b4b4bd!important}.line{border-color:#3a3a40!important}}
@media (max-width:480px){.pad{padding-left:16px!important;padding-right:16px!important}}</style></head>
<body class="ground" style="margin:0;padding:0;background:${GROUND}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escapeHtml(mail.hint || mail.line || '')}</div>
<table ${TABLE} class="ground" style="background:${GROUND}"><tr><td align="center" style="padding:24px 8px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="paper" style="width:100%;max-width:600px;background:${PAPER};border-radius:12px">
<tr><td class="pad" bgcolor="${color}" style="padding:14px 24px;background:${color};border-radius:12px 12px 0 0;font:600 15px/22px ${FONT};color:${ink}">${escapeHtml(brand)}</td></tr>
<tr><td class="pad" style="padding:24px">
${same ? '' : `<h1 class="ink" style="margin:0 0 8px;font:600 22px/30px ${FONT};color:${INK}">${escapeHtml(mail.title)}</h1>`}
${mail.line ? `<p class="soft" style="margin:0 0 20px;font:400 14px/22px ${FONT};color:${SOFT}">${escapeHtml(mail.line)}</p>` : ''}
${mail.parts.map((p) => PARTS[p.kind].html(p, color)).join('\n')}
${url ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px"><tr><td bgcolor="${color}" style="border-radius:10px;background:${color}"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 20px;font:600 15px/20px ${FONT};color:${ink};text-decoration:none;border-radius:10px">${escapeHtml(mail.button.text)}</a></td></tr></table>` : ''}
${mail.foot ? `<div style="margin-top:20px">${small(mail.foot)}</div>` : ''}
</td></tr>
<tr><td class="pad line" style="padding:16px 24px 20px;border-top:1px solid ${LINE}">
${mail.why ? small(mail.why) : ''}${stop ? small('', `<a class="soft" href="${escapeHtml(stop)}" style="color:${SOFT};text-decoration:underline">${escapeHtml(mail.stopText || 'Stop these e-mails')}</a>`) : ''}
</td></tr></table>
</td></tr></table>
</body></html>
`;
  const text = [
    brand, [same ? '' : mail.title, mail.line].filter(Boolean).join('\n'),
    ...mail.parts.map((p) => PARTS[p.kind].text(p)),
    url && `${mail.button.text}: ${url}`, mail.foot, '--',
    [mail.why, stop && `${mail.stopText || 'Stop these e-mails'}: ${stop}`].filter(Boolean).join('\n'),
  ].filter(Boolean).join('\n\n') + '\n';
  return { html, text };
}

module.exports = { COLORS, layout, plain, escapeHtml, webUrl, colorOf, wordsOn, contrast };

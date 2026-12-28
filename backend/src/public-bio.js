const { randomUUID } = require('node:crypto');
const { validateTargetUrl } = require('./shortlinks');

const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const themes = new Map([['light',['#fff','#18181b','#6634d9']],['dark',['#141415','#ededed','#a78bfa']]]);

function normalize(body) {
  if (!body || typeof body.title !== 'string' || !body.title.trim() || body.title.length > 80 ||
      !themes.has(body.theme) || !Array.isArray(body.links) || !body.links.length || body.links.length > 20) return null;
  const links = [];
  for (const link of body.links) {
    const target = validateTargetUrl(link?.url);
    if (!target.ok || !target.url.startsWith('https://') || typeof link.name !== 'string' ||
        !link.name.trim() || link.name.length > 100) return null;
    links.push({name:link.name.trim(), url:target.url});
  }
  return {title:body.title.trim(), theme:body.theme, links};
}

module.exports = function installBio(app, db, auth, limit) {
  const mine = db.prepare('SELECT * FROM public_bio WHERE user_id=?');
  const find = db.prepare('SELECT * FROM public_bio WHERE page_id=?');
  function view(row) {
    return row ? {id:row.page_id, version:row.version, ...JSON.parse(row.content), clicks:JSON.parse(row.clicks)} : null;
  }
  const conflict = res => res.status(409).json({error:'The public page changed. Refresh before continuing.'});
  app.get('/api/public-bio', auth, (req,res) => res.json({ok:true,page:view(mine.get(req.userId))}));
  app.put('/api/public-bio', auth, (req,res) => {
    const content = normalize(req.body);
    if (!content) return res.status(400).json({error:'Choose a title, theme and 1–20 named HTTPS links.'});
    const old = view(mine.get(req.userId));
    if ((old?.version ?? null) !== req.body.version) return conflict(res);
    const version = randomUUID();
    const clicks = content.links.map((link,i) => old?.links[i]?.url === link.url ? old.clicks[i] : 0);
    const result = old ? db.prepare('UPDATE public_bio SET content=?,clicks=?,version=? WHERE user_id=? AND version=?')
      .run(JSON.stringify(content),JSON.stringify(clicks),version,req.userId,old.version)
      : db.prepare('INSERT OR IGNORE INTO public_bio VALUES(?,?,?,?,?)')
        .run(req.userId,randomUUID(),version,JSON.stringify(content),JSON.stringify(clicks));
    if (!result.changes) return conflict(res);
    res.json({ok:true,page:view(mine.get(req.userId))});
  });
  app.delete('/api/public-bio', auth, (req,res) => {
    if (typeof req.body?.version !== 'string' || !db.prepare('DELETE FROM public_bio WHERE user_id=? AND version=?')
      .run(req.userId,req.body.version).changes) return conflict(res);
    res.json({ok:true,page:null});
  });
  app.get('/bio/:id', limit, (req,res) => {
    const page = view(find.get(req.params.id));
    if (!page) return res.sendStatus(404);
    const [bg,fg,accent] = themes.get(page.theme);
    const links = page.links.map(({name,url},i) =>
      `<a rel="nofollow noreferrer" href="/bio/${page.id}/${page.version}/${i}">${escape(name)}<small>${escape(new URL(url).hostname)}</small></a>`).join('');
    res.set('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <title>${escape(page.title)}</title><style>body{background:${bg};color:${fg};font:1rem/1.5 system-ui;max-width:32rem;margin:8vh auto;padding:1rem;text-align:center;overflow-wrap:anywhere}
      a{display:block;margin:1rem 0;padding:1rem;border:1px solid currentColor;border-radius:1rem;color:${accent};font-weight:600}
      small{display:block;color:${fg};font-weight:400}</style><main><h1 dir="auto">${escape(page.title)}</h1>${links}<p>External links · Clicks are counted</p></main></html>`);
  });
  app.get('/bio/:id/:version/:index', limit, (req,res) => {
    const {id,version,index} = req.params;
    const page = view(find.get(id));
    if (!page || page.version !== version || !/^(0|[1-9]\d?)$/.test(index) || !page.links[index]) return res.sendStatus(404);
    if (req.method === 'GET') {
      const path = '$['+index+']';
      db.prepare('UPDATE public_bio SET clicks=json_set(clicks,?,json_extract(clicks,?)+1) WHERE page_id=? AND version=?')
        .run(path,path,id,version);
    }
    res.redirect(302,page.links[index].url);
  });
};

const fs = require('node:fs');
const path = require('node:path');

// Only serve the files shipped in the offline app, never the repository root.
function installHosted(app, sandbox) {
  const root = path.resolve(__dirname,'../..');
  const sw = fs.readFileSync(path.join(root,'sw.js'),'utf8');
  const files = new Set([
    'sw.js',
    'website/og.png',
    'privacy-og.png',
    'robots.txt',
    'sitemap.xml',
    'llms.txt',
    'llms-full.txt',
  ]);
  for (const name of ['SHELL','WEBSITE_PROOF']) {
    const list = sw.match(new RegExp('const '+name+' = (\\[[^\\]]+\\])'))[1];
    for (const item of JSON.parse(list.replace(/,\s*\]$/,']'))) {
      if (!item.startsWith('./') || item.includes('..')) throw Error('Invalid shell asset');
      files.add(item.slice(2));
    }
  }
  const hostedMeta = '<meta name="omni-hosted" content="'+(sandbox?'test':'hosted')+'">';
  const cachedHtml = new Map();
  for (const htmlFile of ['index.html','website/pricing.html']) {
    const html = fs.readFileSync(path.join(root,htmlFile),'utf8');
    cachedHtml.set(htmlFile, html.replace('<head>', '<head>'+hostedMeta));
  }
  const notFoundPath = path.join(root,'404.html');
  const notFoundHtml = fs.existsSync(notFoundPath) ? fs.readFileSync(notFoundPath,'utf8') : null;
  const querySuffix = (originalUrl) => {
    const idx = String(originalUrl || '').indexOf('?');
    return idx >= 0 ? originalUrl.slice(idx) : '';
  };
  app.get('/',(req,res)=>res.redirect('/OmniSocial/'+querySuffix(req.originalUrl)));
  app.use('/OmniSocial',(req,res,next)=>{
    if (!['GET','HEAD'].includes(req.method)) return next();
    const qs = querySuffix(req.originalUrl);
    const pathOnly = qs ? req.originalUrl.slice(0, req.originalUrl.length - qs.length) : req.originalUrl;
    if (['/OmniSocial','/OmniSocial/website','/OmniSocial/website/tools'].includes(pathOnly))
      return res.redirect(pathOnly+'/'+qs);
    const file=req.path.slice(1)+(req.path.endsWith('/')?'index.html':'');
    // The app and public pages specify their own restrictive CSP in HTML.
    res.set('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
    if (!files.has(file)) {
      return notFoundHtml ? res.status(404).type('html').send(notFoundHtml) : res.sendStatus(404);
    }
    if (cachedHtml.has(file)) {
      return res.type('html').send(cachedHtml.get(file));
    }
    res.sendFile(file,{root,cacheControl:false});
  });
}
module.exports=installHosted;

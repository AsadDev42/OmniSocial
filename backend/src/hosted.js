const fs = require('node:fs');
const path = require('node:path');

// Only serve the files shipped in the offline app, never the repository root.
function installHosted(app, sandbox) {
  const root = path.resolve(__dirname,'../..');
  const sw = fs.readFileSync(path.join(root,'sw.js'),'utf8');
  const files = new Set(['sw.js','website/og.png']);
  for (const name of ['SHELL','WEBSITE_PROOF']) {
    const list = sw.match(new RegExp('const '+name+' = (\\[[^\\]]+\\])'))[1];
    for (const item of JSON.parse(list.replace(/,\s*\]$/,']'))) {
      if (!item.startsWith('./') || item.includes('..')) throw Error('Invalid shell asset');
      files.add(item.slice(2));
    }
  }
  app.get('/',(_req,res)=>res.redirect('/OmniSocial/'));
  app.use('/OmniSocial',(req,res,next)=>{
    if (!['GET','HEAD'].includes(req.method)) return next();
    if (['/OmniSocial','/OmniSocial/website'].includes(req.originalUrl.split('?')[0]))
      return res.redirect('/OmniSocial'+(req.path==='/'?'':req.path)+'/');
    const file=req.path.slice(1)+(req.path.endsWith('/')?'index.html':'');
    if (!files.has(file)) return res.sendStatus(404);
    // The app and public pages specify their own restrictive CSP in HTML.
    res.set('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
    if (file==='index.html'||file==='website/pricing.html') {
      const html=fs.readFileSync(path.join(root,file),'utf8');
      return res.type('html').send(html.replace('<head>', '<head><meta name="omni-hosted" content="'+(sandbox?'test':'hosted')+'">'));
    }
    res.sendFile(file,{root,cacheControl:false});
  });
}
module.exports=installHosted;

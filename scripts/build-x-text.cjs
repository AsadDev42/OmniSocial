const fs=require('node:fs');
const path=require('node:path');
const esbuild=require(require.resolve('esbuild',{paths:[process.cwd()]}));
(async()=>{await esbuild.build({
  stdin:{contents:"export { default as parseTweet } from 'twitter-text/dist/esm/parseTweet.js';",resolveDir:process.cwd()},
  bundle:true,platform:'browser',format:'iife',globalName:'OmniXText',minify:true,target:'es2020',
  plugins:[{name:'skip-legacy-polyfills',setup(build){
    build.onResolve({filter:/^core-js\/modules\//},()=>({path:'legacy',namespace:'omni-polyfills'}));
    build.onLoad({filter:/.*/,namespace:'omni-polyfills'},()=>({contents:''}));
  }}],
  legalComments:'inline',
  banner:{js:'/* twitter-text 3.1.0 (Apache-2.0) and its bundled dependencies. See X-TEXT-LICENSES.md. */'},
  footer:{js:"if(typeof module==='object' && module.exports) module.exports=OmniXText;"},
  outfile:path.resolve(__dirname,'../backend/vendor/x-text.js')
});})().catch(e=>{console.error(e);process.exitCode=1;});

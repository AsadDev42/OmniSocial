// Local synthetic sessions, no configured delivery or provider.
const root=require('node:path').join(__dirname,'../backend/src');
const {openDb}=require(root+'/db'),{createApp}=require(root+'/app');
process.env.OMNI_QUIET_LOG='1';
const db=openDb(':memory:'),app=createApp(db,{jwtSecret:'synthetic-only-session-fixture'});
app.listen(Number(process.env.QA_SESSION_PORT||8839),'127.0.0.1',()=>console.log('ready'));

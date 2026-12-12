// Isolated synthetic QA; no provider or persistent storage.
const root=require('node:path').join(__dirname,'../backend/src');
const {openDb}=require(root+'/db'),{createApp}=require(root+'/app');
process.env.OMNI_QUIET_LOG='1';
const db=openDb(':memory:'),app=createApp(db,{jwtSecret:'synthetic-fixture-pass34'});
app.listen(Number(process.env.QA_SYNC_PORT||8836),'127.0.0.1',()=>console.log('ready'));

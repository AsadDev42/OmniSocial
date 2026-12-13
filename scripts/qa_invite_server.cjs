const {openDb}=require('../backend/src/db'),{createApp}=require('../backend/src/app');
process.env.OMNI_QUIET_LOG='1';
const db=openDb(':memory:');
const app=createApp(db,{jwtSecret:'isolated-invitation-fixture'});
app.listen(8827,'127.0.0.1',()=>process.stdout.write('ready\n'));

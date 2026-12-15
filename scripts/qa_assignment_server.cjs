const {openDb}=require('../backend/src/db'),{createApp}=require('../backend/src/app');
const express=require('../backend/node_modules/express');
process.env.OMNI_QUIET_LOG='1';
const db=openDb(':memory:');
const app=express();
if(process.env.QA_ASSIGNMENT_SYNTHETIC_CONNECTION==='1'){
  // Fixture only: unlock the connected-account workflow, without OAuth or providers.
  const seed=db.prepare(`INSERT INTO social_connections(workspace_id,platform,handle,status)
    SELECT w.id,'Instagram','@backup_fixture','connected' FROM workspaces w
    JOIN users u ON u.id=w.owner_id
    WHERE u.email IN ('scope-review-390@example.invalid','scope-review-1440@example.invalid')
    AND NOT EXISTS(SELECT 1 FROM social_connections c WHERE c.workspace_id=w.id AND c.platform='Instagram')`);
  app.use((req,res,next)=>{seed.run();next();});
}
app.use(createApp(db,{jwtSecret:'isolated-assignment-fixture'}));
app.listen(Number(process.env.QA_ASSIGNMENT_PORT||8829),'127.0.0.1',()=>process.stdout.write('ready\n'));

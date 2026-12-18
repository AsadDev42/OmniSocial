const {test} = require('node:test');
const assert = require('node:assert/strict');
const {openDb} = require('../src/db');
const {createApp} = require('../src/app');

test('caption checks require authentication and evaluate the supplied brand rules', async t => {
  const db = openDb(':memory:');
  const app = createApp(db,{jwtSecret:'test-secret'});
  const server = await new Promise(resolve => {
    const s = app.listen(0,'127.0.0.1',()=>resolve(s));
  });
  t.after(()=>{server.close();db.close();});
  const base='http://127.0.0.1:'+server.address().port;
  const post=(path,body,token)=>fetch(base+path,{method:'POST',body:JSON.stringify(body),
    headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})}});
  const path='/api/caption-check';
  const input={text:'New collection available today.',platform:'Instagram'};
  assert.equal((await post(path,input)).status,401);
  const {token}=await (await post('/api/auth/register',{email:'writer@example.test',password:'password123'})).json();
  const clean=await (await post(path,input,token)).json();
  const review=await (await post(path,{...input,include:'summer',avoid:'today'},token)).json();
  assert.ok(clean.score>review.score);
  assert.match(review.tips.join(' '),/summer/);
  assert.match(review.tips.join(' '),/today/);
  assert.equal((await post(path,{...input,text:''},token)).status,400);
});

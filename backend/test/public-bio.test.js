const {test} = require('node:test');
const assert = require('node:assert/strict');
const {openDb} = require('../src/db');
const {createApp} = require('../src/app');

test('public bio is explicit, scoped, escaped, versioned and revocable', async t => {
  const db = openDb(':memory:');
  const app = createApp(db,{jwtSecret:'test-secret',hosted:true});
  const server = await new Promise(resolve => {
    const s=app.listen(0,'127.0.0.1',()=>resolve(s));
  });
  t.after(()=>{server.close();db.close();});
  const base='http://127.0.0.1:'+server.address().port;
  function call(method,token,body,path='/api/public-bio') {
    return fetch(base+path,{method,redirect:'manual',body:JSON.stringify(body),
      headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})}});
  }
  async function register(email) {
    const data=await (await call('POST',null,{email,password:'password123'},'/api/auth/register')).json();
    assert.ok(data.token);
    return data.token;
  }
  const owner=await register('page@example.test'), other=await register('second@example.test');
  const input={version:null,title:'<script>Example',theme:'dark',links:[{name:'Shop',url:'https://example.org/sale'}]};
  assert.equal((await call('GET')).status,401);
  assert.equal((await call('PUT',owner,{...input,links:[{name:'Bad',url:'javascript:void(0)'}]})).status,400);
  const result=await call('PUT',owner,input);
  assert.equal(result.status,200);
  const {page}=await result.json();
  assert.equal((await (await call('GET',other)).json()).page,null);
  assert.equal((await call('DELETE',other,page)).status,409);
  const path='/bio/'+page.id, click=path+'/'+page.version+'/0';
  const html=await (await call('GET',null,undefined,path)).text();
  assert.match(html,/&lt;script&gt;Example/);
  assert.ok(html.includes(click));
  const response=await call('GET',null,undefined,click);
  assert.equal(response.headers.get('location'),input.links[0].url);
  assert.deepEqual((await (await call('GET',owner)).json()).page.clicks,[1]);
  assert.equal((await call('PUT',owner,input)).status,409);
  const updated=await (await call('PUT',owner,{...page,theme:'light'})).json();
  assert.equal((await call('GET',null,undefined,click)).status,404);
  assert.equal((await call('DELETE',owner,updated.page)).status,200);
  assert.equal((await call('GET',null,undefined,path)).status,404);
});

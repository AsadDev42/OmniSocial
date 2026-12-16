const test = require('node:test');
const assert = require('node:assert/strict');
const {openDb} = require('../src/db');
const {createApp} = require('../src/app');
const quote = require('../vendor/channel-price');

test('pricing bands and invalid inputs',()=>{
  assert.equal(quote('essentials','year',11),640);
  assert.equal(quote('team','year',51),2570);
  assert.equal(quote('essentials','month',51),196);
  assert.equal(quote('team','month',51),257);
  for(const n of [0,1.5,'2',10000]) assert.throws(()=>quote('team','month',n));
  assert.throws(()=>quote('team','day',1));
});

test('hosted UI, isolated owner checkout, verification and cancellation',async t=>{
  const db=openDb(':memory:');
  let session, state='open', calls=0;
  const stripeFetch=async(url,opts)=>{
    const params=opts.body;
    if(url.endsWith('/billing_portal/sessions')){
      assert.equal(params.get('customer'),'cus_mock');
      return Response.json({url:'https://billing.stripe.com/p/session/mock'});
    }
    if(opts.method==='POST'){
      calls++;
      assert.equal(params.get('line_items[0][price_data][unit_amount]'),'64000');
      session={id:'cs_test_example',livemode:false,mode:'subscription',amount_total:64000,currency:'usd',
        client_reference_id:params.get('client_reference_id'),url:'https://checkout.stripe.com/c/pay/cs_test_example'};
    }
    return Response.json({...session,status:state==='open'?'open':'complete',customer:'cus_mock',
      payment_status:'paid',subscription:state==='open'?null:{status:state}});
  };
  const app=createApp(db,{jwtSecret:'testsecret',registrationOpen:true,hosted:true,
    billing:{origin:'https://planner.example',key:'sk_test_synthetic',fetch:stripeFetch}});
  const server=app.listen(0,'127.0.0.1');
  await new Promise(r=>server.once('listening',r));
  t.after(()=>{server.close();db.close()});
  const base='http://127.0.0.1:'+server.address().port;
  const request=(path,token,body)=>fetch(base+path,{method:body?'POST':'GET',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
  const home=await request('/OmniSocial/');
  assert.match(await home.text(),/name="omni-hosted"/);
  assert.equal((await request('/OmniSocial/backend/src/app.js')).status,404);
  assert.equal((await request('/OmniSocial/website/pricing.html')).status,200);
  const register=async email=>(await request('/api/auth/register',null,{name:'QA',email,password:'sample123456'})).json();
  const owner=await register('owner@example.net'), other=await register('other@example.net');
  const ws=(await (await request('/api/workspaces',owner.token)).json()).workspaces[0].id;
  const path='/api/workspaces/'+ws+'/billing';
  const plan={plan:'essentials',period:'year',channels:11};
  assert.equal((await request(path)).status,401);
  assert.equal((await request(path+'/checkout',other.token,plan)).status,403);
  assert.equal((await request(path+'/checkout',owner.token,{...plan,amount:1})).status,400);
  const start=()=>request(path+'/checkout',owner.token,plan);
  assert.equal((await start()).status,200);
  assert.equal((await start()).status,200);
  assert.equal(calls,1);
  const status=async()=> (await request(path,owner.token)).json();
  assert.equal((await status()).state,'open');
  state='active';
  assert.equal((await status()).state,'active');
  assert.equal((await start()).status,409);
  assert.equal((await request(path+'/portal',owner.token,{})).status,200);
  state='canceled';
  assert.equal((await status()).state,'canceled');
  session.amount_total=1;
  assert.equal((await request(path,owner.token)).status,502);
});

test('test billing stays off without a key and refuses live keys and non-HTTPS redirects',()=>{
  const {configure}=require('../src/billing-test');
  assert.equal(configure({}),null);
  assert.throws(()=>configure({key:'sk_live_fake',origin:'https://planner.example'}));
  assert.throws(()=>configure({key:'sk_test_fake',origin:'http://planner.example'}));
  assert.throws(()=>configure({key:'sk_test_fake',origin:'https://planner.example/path'}));
});

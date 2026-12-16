// A test-mode rehearsal only. Subscription state never changes workspace permissions.
const {randomUUID} = require('node:crypto');
const channelPrice = require('../vendor/channel-price');

function configure(config) {
  const {key,origin} = config;
  if (!key) return null;
  if (!/^sk_test_[a-zA-Z0-9]+$/.test(key) || !origin?.startsWith('https://') ||
      new URL(origin).origin!==origin) throw Error('Use a Stripe test key and a canonical HTTPS origin');
  const request=config.fetch||globalThis.fetch;
  return async (path,body,idempotency)=>{
    const headers={Authorization:'Bearer '+key};
    if (idempotency) headers['Idempotency-Key']=idempotency;
    const response=await request('https://api.stripe.com/v1/'+path,{
      method:body?'POST':'GET',headers,body:body?new URLSearchParams(body):undefined,
      signal:AbortSignal.timeout(10000),redirect:'error'
    });
    if (!response.ok) throw Error('Provider unavailable');
    return response.json();
  };
}

function install(app,db,auth,config,stripe) {
  db.exec(`CREATE TABLE IF NOT EXISTS test_checkout (
    workspace INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    owner INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    ref TEXT NOT NULL UNIQUE, session TEXT, plan TEXT NOT NULL, period TEXT NOT NULL,
    channels INTEGER NOT NULL, PRIMARY KEY(workspace,owner))`);
  const base='/api/workspaces/:workspace/billing';
  const back=config.origin+'/OmniSocial/#team';
  const read=db.prepare('SELECT * FROM test_checkout WHERE workspace=? AND owner=?');
  const owns=db.prepare('SELECT 1 FROM workspaces WHERE id=? AND owner_id=?');
  const busy=new Set();
  function route(action) {
    return async (req,res)=>{
      const ws=Number(req.params.workspace), user=req.userId;
      if (!Number.isSafeInteger(ws)||!owns.get(ws,user)) return res.status(403).json({error:'Primary owner required.'});
      if (busy.has(ws)) return res.status(409).json({error:'A billing check is in progress.'});
      busy.add(ws);
      try {
        const {plan,period,channels}=req.body;
        if (action==='checkout') {
          try {
            if (Object.keys(req.body).length!==3) throw Error();
            channelPrice(plan,period,channels);
          } catch { return res.status(400).json({error:'Choose a plan, period and 1–9999 channels.'}); }
        }
        let row=read.get(ws,user), state='none', session;
        if (row?.session) {
          session=await stripe('checkout/sessions/'+encodeURIComponent(row.session)+'?expand[]=subscription');
          if (session.id!==row.session||session.livemode!==false||session.mode!=='subscription'||
              session.client_reference_id!==row.ref||session.currency!=='usd'||
              session.amount_total!==100*channelPrice(row.plan,row.period,row.channels)) throw Error();
          state=session.status;
          if (state==='complete') state=session.subscription?.status || 'processing';
          if (state==='active' && session.payment_status!=='paid') state='processing';
          if (state==='active' && session.subscription?.cancel_at_period_end) state='canceling';
        } else if (row) state='pending';
        if (!owns.get(ws,user)) return res.sendStatus(403);
        const result={state};
        if (row) Object.assign(result,{plan:row.plan,period:row.period,channels:row.channels});
        if (action==='status') return res.json(result);
        if (action==='portal') {
          if (!session?.customer || session.status!=='complete') return res.status(409).json({error:'No completed checkout.'});
          const portal=await stripe('billing_portal/sessions',{customer:session.customer,return_url:back});
          if (!owns.get(ws,user)||!portal.url?.startsWith('https://billing.stripe.com/')) throw Error();
          return res.json({url:portal.url});
        }
        if (['none','expired','canceled','incomplete_expired'].includes(state)) {
          const ref=randomUUID();
          db.prepare('INSERT OR REPLACE INTO test_checkout(workspace,owner,ref,plan,period,channels) VALUES(?,?,?,?,?,?)')
            .run(ws,user,ref,plan,period,channels);
          row=read.get(ws,user);
          state='pending';
        }
        if (!['pending','open'].includes(state)||row.plan!==plan||row.period!==period||row.channels!==channels)
          return res.status(409).json({error:'Finish the existing test checkout or manage the subscription first.'});
        if (state==='pending') {
          session=await stripe('checkout/sessions',{
            mode:'subscription',client_reference_id:row.ref,success_url:back,cancel_url:back,
            'line_items[0][quantity]':'1','line_items[0][price_data][currency]':'usd',
            'line_items[0][price_data][unit_amount]':channelPrice(plan,period,channels)*100,
            'line_items[0][price_data][recurring][interval]':period,
            'line_items[0][price_data][product_data][name]':'OmniSocial '+plan+' · '+channels+' channels'
          },row.ref);
          if (session.livemode!==false||!session.id?.startsWith('cs_test_')||session.client_reference_id!==row.ref) throw Error();
          db.prepare('UPDATE test_checkout SET session=? WHERE ref=?').run(session.id,row.ref);
        }
        if (!owns.get(ws,user)||!session.url?.startsWith('https://checkout.stripe.com/')) throw Error();
        res.json({url:session.url});
      } catch {
        res.status(502).json({error:'Unable to verify Stripe test mode. Check the sandbox setup and retry.'});
      } finally { busy.delete(ws); }
    };
  }
  app.get(base,auth,route('status'));
  app.post(base+'/checkout',auth,route('checkout'));
  app.post(base+'/portal',auth,route('portal'));
}
module.exports={configure,install};

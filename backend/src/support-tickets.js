const {randomUUID,createHash}=require('node:crypto');
const {rollbackIfActive}=require('./sqlite-transactions');

const ROOT='/api/support/tickets';
const STAFF='/api/support/staff/tickets';
const CATEGORIES=new Set(['account','connections','inbox','publishing','analytics','billing','other']);
const UUID_V4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_PER_ACCOUNT=100;
const MAX_EVENTS=200;
const SELECT_SUMMARY='reference, category, subject, status, created_at, updated_at, state, revision';
const SELECT_DETAIL=SELECT_SUMMARY+', message';
const SELECT_EVENT='type, actor, message, created_at, revision';
const notFound=res=>res.status(404).json({code:'support_not_found',error:'Support record not found.'});
const respond=(res,status,code,error)=>res.status(status).json({code,error});
const digest=key=>createHash('sha256').update(key.toLowerCase()).digest('hex');

function installedIds(config){
  const parts=Array.isArray(config)?config:typeof config==='string'&&config.trim()?config.split(','):[];
  if(parts.length>32)return [];
  const ids=parts.map(value=>{
    if(typeof value==='number')return value;
    return typeof value==='string'&&/^[1-9][0-9]*$/.test(value.trim())?Number(value.trim()):NaN;
  });
  return ids.every(id=>Number.isSafeInteger(id)&&id>0)?[...new Set(ids)]:[];
}

function registerSupportTickets(app,db,{requireAuth,unknownBody,unknownQuery,badChars,hasVisible,operatorIds}){
  const auth=db.prepare('SELECT token_version FROM users WHERE id=?');
  // An unassigned ID must never acquire staff access when somebody signs up later.
  const operators=new Set(installedIds(operatorIds).filter(id=>auth.get(id)));
  const list=db.prepare(`SELECT ${SELECT_SUMMARY} FROM support_tickets
    WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT ?`);
  const listStaff=db.prepare(`SELECT ${SELECT_SUMMARY} FROM support_tickets
    WHERE user_id<>? ORDER BY id DESC LIMIT ? OFFSET ?`);
  const byReference=db.prepare(`SELECT id,user_id,${SELECT_DETAIL} FROM support_tickets WHERE user_id=? AND reference=?`);
  const forStaff=db.prepare(`SELECT id,user_id,${SELECT_DETAIL} FROM support_tickets WHERE user_id<>? AND reference=?`);
  const byKey=db.prepare(`SELECT id,user_id,${SELECT_DETAIL} FROM support_tickets WHERE user_id=? AND idempotency_sha256=?`);
  const count=db.prepare('SELECT COUNT(*) AS count FROM support_tickets WHERE user_id=?');
  const store=db.prepare(`INSERT INTO support_tickets
    (user_id,idempotency_sha256,reference,category,subject,message,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?)`);
  const allEvents=db.prepare(`SELECT ${SELECT_EVENT} FROM support_ticket_events WHERE ticket_id=? ORDER BY revision`);
  const eventByKey=db.prepare(`SELECT ${SELECT_EVENT} FROM support_ticket_events
    WHERE ticket_id=? AND actor_user_id=? AND idempotency_sha256=?`);
  const writeEvent=db.prepare(`INSERT INTO support_ticket_events
    (ticket_id,actor_user_id,actor,type,message,revision,idempotency_sha256,created_at) VALUES (?,?,?,?,?,?,?,?)`);
  const updateState=db.prepare(`UPDATE support_tickets SET state=?,revision=?,updated_at=? WHERE id=? AND revision=?`);
  const support=id=>({
    staff_available:[...operators].some(operator=>auth.get(operator)),
    viewer_is_staff:operators.has(id)&&!!auth.get(id),
    notifications_available:false
  });
  const detail=({id,user_id,...ticket})=>({...ticket,thread:allEvents.all(id)});
  const invalid=res=>respond(res,400,'support_invalid','Check the support fields and try again.');
  const roleError=(res,scope)=>scope.staff_available
    ?respond(res,403,'support_staff_required','This account is not an installation support operator.')
    :notFound(res);

  app.get(ROOT,requireAuth,(req,res)=>{
    if(unknownQuery(req,[]))return invalid(res);
    res.json({tickets:list.all(req.userId,MAX_PER_ACCOUNT),support:support(req.userId)});
  });
  app.get(STAFF,requireAuth,(req,res)=>{
    const scope=support(req.userId);
    if(!scope.viewer_is_staff)return roleError(res,scope);
    const {offset='0'}=req.query;
    if(unknownQuery(req,['offset'])||typeof offset!=='string'||!/^(0|[1-9][0-9]*)$/.test(offset)
      ||!Number.isSafeInteger(Number(offset)))return invalid(res);
    const start=Number(offset),rows=listStaff.all(req.userId,MAX_PER_ACCOUNT+1,start);
    return res.json({tickets:rows.slice(0,MAX_PER_ACCOUNT),support:scope,
      next_offset:rows.length>MAX_PER_ACCOUNT?start+MAX_PER_ACCOUNT:null});
  });
  const read=(staff)=>(req,res)=>{
    const scope=support(req.userId);
    if(staff&&!scope.viewer_is_staff)return roleError(res,scope);
    if(unknownQuery(req,[]))return invalid(res);
    const {reference}=req.params;
    if(!UUID_V4.test(reference))return notFound(res);
    const ticket=(staff?forStaff:byReference).get(req.userId,reference.toLowerCase());
    return ticket?res.json({ticket:detail(ticket),support:scope}):notFound(res);
  };
  app.get(ROOT+'/:reference',requireAuth,read(false));
  app.get(STAFF+'/:reference',requireAuth,read(true));

  app.post(ROOT,requireAuth,(req,res)=>{
    if(unknownQuery(req,[])||unknownBody(req.body,['category','subject','message']))return invalid(res);
    const key=req.get('Idempotency-Key');
    if(typeof key!=='string'||!UUID_V4.test(key))
      return respond(res,400,'support_request_key_required','Use a new request key to record support.');
    const {category,subject:rawSubject,message:rawMessage}=req.body;
    if(!CATEGORIES.has(category)||typeof rawSubject!=='string'||typeof rawMessage!=='string'
      ||rawSubject.length>120||rawMessage.length>4000||badChars(rawSubject)||badChars(rawMessage)
      ||/[\r\n\t]/.test(rawSubject)||!hasVisible(rawSubject)||!hasVisible(rawMessage))return invalid(res);
    const subject=rawSubject.trim(),message=rawMessage.replace(/\r\n?/g,'\n').trim();
    const keyHash=digest(key);
    let outcome;
    db.exec('BEGIN IMMEDIATE');
    try{
      const account=auth.get(req.userId);
      if(!account||account.token_version!==req.tokenVersion)
        outcome={status:401,error:{code:'support_session_changed',error:'Sign in again before recording support.'}};
      else {
        const previous=byKey.get(req.userId,keyHash);
        if(previous){
          outcome=previous.category===category&&previous.subject===subject&&previous.message===message
            ?{status:200,ticket:detail(previous)}
            :{status:409,error:{code:'support_request_conflict',error:'This request key already recorded a different report.'}};
        }else if(count.get(req.userId).count>=MAX_PER_ACCOUNT){
          outcome={status:409,error:{code:'support_limit_reached',error:'This account already has 100 private support records. Nothing new was recorded.'}};
        }else{
          const reference=randomUUID(),time=new Date().toISOString();
          store.run(req.userId,keyHash,reference,category,subject,message,time,time);
          outcome={status:201,ticket:detail(byReference.get(req.userId,reference))};
        }
      }
      db.exec('COMMIT');
    }catch(error){rollbackIfActive(db);throw error;}
    return res.status(outcome.status).json(outcome.error||{ticket:outcome.ticket,support:support(req.userId)});
  });

  function saveAction(staff,type){
    const validState=type==='reopened'?'closed':'open';
    const nextState=type==='closed'?'closed':'open';
    const actor=staff?'staff':'customer';
    return (req,res)=>{
      const scope=support(req.userId);
      if(staff&&!scope.viewer_is_staff)return roleError(res,scope);
      const {reference}=req.params;
      if(!UUID_V4.test(reference))return notFound(res);
      if(unknownQuery(req,[])||unknownBody(req.body,type==='reply'?['revision','message']:['revision']))return invalid(res);
      const key=req.get('Idempotency-Key');
      if(typeof key!=='string'||!UUID_V4.test(key))
        return respond(res,400,'support_request_key_required','Use a new request key to update support.');
      const {revision,message:rawMessage}=req.body;
      if(!Number.isSafeInteger(revision)||revision<0||revision>MAX_EVENTS
        ||(type==='reply'&&(typeof rawMessage!=='string'||rawMessage.length>4000
          ||badChars(rawMessage)||!hasVisible(rawMessage))))return invalid(res);
      const message=type==='reply'?rawMessage.replace(/\r\n?/g,'\n').trim():null,keyHash=digest(key);
      const find=staff?forStaff:byReference;
      let result;
      db.exec('BEGIN IMMEDIATE');
      try {
        const current=auth.get(req.userId);
        const ticket=current&&current.token_version===req.tokenVersion&&find.get(req.userId,reference.toLowerCase());
        if(!current||current.token_version!==req.tokenVersion){
          result=[401,'support_session_changed','Sign in again before updating support.'];
        }else if(!ticket){
          result=[404,'support_not_found','Support record not found.'];
        }else{
          const prior=eventByKey.get(ticket.id,req.userId,keyHash);
          if(prior){
            result=prior.type===type&&prior.message===message&&prior.revision===revision+1
              ?[200,{ticket:detail(ticket),event:prior,support:support(req.userId)}]
              :[409,'support_request_conflict','This request key already recorded a different update.'];
          }else if(!support(req.userId).staff_available){
            result=[409,'support_staff_unavailable','No support operator is currently available. Your report is still private.'];
          }else if(ticket.revision!==revision||ticket.state!==validState){
            result=[409,'support_ticket_changed','This report changed. Reload it and try again.'];
          }else if(ticket.revision>=MAX_EVENTS){
            result=[409,'support_thread_full','This report reached its conversation limit. Start a new private report if needed.'];
          }else{
            const created_at=new Date().toISOString();
            if(updateState.run(nextState,revision+1,created_at,ticket.id,revision).changes!==1)
              throw new Error('Support revision could not be updated');
            writeEvent.run(ticket.id,req.userId,actor,type,message,revision+1,keyHash,created_at);
            const event={type,actor,message,created_at,revision:revision+1};
            result=[201,{ticket:detail({...ticket,state:nextState,revision:revision+1,updated_at:created_at}),
              event,support:support(req.userId)}];
          }
        }
        db.exec('COMMIT');
      }catch(error){rollbackIfActive(db);throw error;}
      const [status,body,error]=result;
      return error?respond(res,status,body,error):res.status(status).json(body);
    };
  }
  app.post(ROOT+'/:reference/replies',requireAuth,saveAction(false,'reply'));
  app.post(ROOT+'/:reference/reopen',requireAuth,saveAction(false,'reopened'));
  app.post(STAFF+'/:reference/replies',requireAuth,saveAction(true,'reply'));
  app.post(STAFF+'/:reference/close',requireAuth,saveAction(true,'closed'));
}
module.exports={registerSupportTickets};

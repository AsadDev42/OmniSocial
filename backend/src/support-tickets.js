const {randomUUID,createHash}=require('node:crypto');
const {rollbackIfActive}=require('./sqlite-transactions');

const ROOT='/api/support/tickets';
const CATEGORIES=new Set(['account','connections','inbox','publishing','analytics','billing','other']);
const UUID_V4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SUPPORT=Object.freeze({staff_available:false,notifications_available:false});
const MAX_PER_ACCOUNT=100;
const SELECT_SUMMARY='reference, category, subject, status, created_at, updated_at';
const SELECT_DETAIL=SELECT_SUMMARY+', message';
const notFound=res=>res.status(404).json({code:'support_not_found',error:'Support record not found.'});

function registerSupportTickets(app,db,{requireAuth,unknownBody,unknownQuery,badChars,hasVisible}){
  const list=db.prepare(`SELECT ${SELECT_SUMMARY} FROM support_tickets
    WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT ?`);
  const byReference=db.prepare(`SELECT ${SELECT_DETAIL} FROM support_tickets WHERE user_id=? AND reference=?`);
  const byKey=db.prepare(`SELECT ${SELECT_DETAIL} FROM support_tickets WHERE user_id=? AND idempotency_sha256=?`);
  const count=db.prepare('SELECT COUNT(*) AS count FROM support_tickets WHERE user_id=?');
  const auth=db.prepare('SELECT token_version FROM users WHERE id=?');
  const store=db.prepare(`INSERT INTO support_tickets
    (user_id,idempotency_sha256,reference,category,subject,message,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,?)`);
  const invalid=res=>res.status(400).json({code:'support_invalid',error:'Use a valid category, subject and message to record support.'});

  app.get(ROOT,requireAuth,(req,res)=>{
    if(unknownQuery(req,[]))return invalid(res);
    res.json({tickets:list.all(req.userId,MAX_PER_ACCOUNT),support:SUPPORT});
  });
  app.get(ROOT+'/:reference',requireAuth,(req,res)=>{
    if(unknownQuery(req,[]))return invalid(res);
    const {reference}=req.params;
    if(!UUID_V4.test(reference))return notFound(res);
    const ticket=byReference.get(req.userId,reference.toLowerCase());
    return ticket?res.json({ticket,support:SUPPORT}):notFound(res);
  });
  app.post(ROOT,requireAuth,(req,res)=>{
    if(unknownQuery(req,[])||unknownBody(req.body,['category','subject','message']))return invalid(res);
    const key=req.get('Idempotency-Key');
    if(typeof key!=='string'||!UUID_V4.test(key))
      return res.status(400).json({code:'support_request_key_required',error:'Use a new request key to record support.'});
    const {category,subject:rawSubject,message:rawMessage}=req.body;
    if(!CATEGORIES.has(category)||typeof rawSubject!=='string'||typeof rawMessage!=='string'
      ||rawSubject.length>120||rawMessage.length>4000||badChars(rawSubject)||badChars(rawMessage)
      ||/[\r\n\t]/.test(rawSubject)||!hasVisible(rawSubject)||!hasVisible(rawMessage))return invalid(res);
    const subject=rawSubject.trim(),message=rawMessage.replace(/\r\n?/g,'\n').trim();
    const keyHash=createHash('sha256').update(key.toLowerCase()).digest('hex');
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
            ?{status:200,ticket:previous}
            :{status:409,error:{code:'support_request_conflict',error:'This request key already recorded a different report.'}};
        }else if(count.get(req.userId).count>=MAX_PER_ACCOUNT){
          outcome={status:409,error:{code:'support_limit_reached',error:'This account already has 100 private support records. Nothing new was recorded.'}};
        }else{
          const reference=randomUUID(),time=new Date().toISOString();
          store.run(req.userId,keyHash,reference,category,subject,message,time,time);
          outcome={status:201,ticket:byReference.get(req.userId,reference)};
        }
      }
      db.exec('COMMIT');
    }catch(error){rollbackIfActive(db);throw error;}
    return res.status(outcome.status).json(outcome.error||{ticket:outcome.ticket,support:SUPPORT});
  });
}
module.exports={registerSupportTickets};

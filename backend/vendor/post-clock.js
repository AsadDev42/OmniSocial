/* Classify a local wall time using the runtime's time-zone rules.
   A missing/repeated wall time does not authorize an automatic send. */
(function(root,factory){
  const clock=factory();
  if(typeof module==="object"&&module.exports)module.exports=clock;
  else root.OmniPostClock=clock;
})(globalThis,function(){
  const formatters=new Map(),cache=new Map();
  const hour=3600000;
  function wallAt(ms,zone){
    if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat("en-CA",{
      timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"
    }));
    const parts=Object.fromEntries(formatters.get(zone).formatToParts(new Date(ms)).map(p=>[p.type,p.value]));
    return Date.parse(String(parts.year).padStart(4,"0")+"-"+parts.month+"-"+parts.day+"T"+parts.hour+":"+parts.minute+":00Z");
  }
  function classify(date,time,zone){
    time=time||"09:00";
    if(typeof zone!=="string"||!zone.trim()||zone!==zone.trim())return {kind:"invalid",instants:[]};
    const key=date+"|"+time+"|"+zone;
    if(cache.has(key))return cache.get(key);
    const value=String(date)+"T"+String(time)+":00.000Z";
    const wall=Date.parse(value);
    if(!Number.isFinite(wall)||new Date(wall).toISOString()!==value)return {kind:"invalid",instants:[]};
    try{
      const offsets=new Set([-36,0,36].map(h=>{const sample=wall+h*hour;return wallAt(sample,zone)-sample;}));
      const instants=[...offsets].map(offset=>wall-offset).filter(ms=>wallAt(ms,zone)===wall).sort((a,b)=>a-b);
      const result=Object.freeze({kind:instants.length===1?"exact":instants.length?"repeated":"skipped",
        instants:Object.freeze(instants),offsetMinutes:instants.length===1?(wall-instants[0])/60000:null});
      if(cache.size>=4096)cache.clear();
      cache.set(key,result);return result;
    }catch(e){return {kind:"invalid",instants:[]};}
  }
  function problem(date,time,zone){
    if(!date)return "";
    const {kind}=classify(date,time,zone);
    if(kind==="skipped")return "This time does not exist in "+zone+" because the clock moves forward. Choose another time.";
    if(kind==="repeated")return "This time occurs twice in "+zone+". Choose another local time, or switch to UTC to enter the exact time.";
    if(kind==="invalid")return "Choose a valid date, time and time zone.";
    return "";
  }
  return Object.freeze({classify,problem});
});

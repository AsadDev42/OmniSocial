// Test-only Node preload. Route fetch to the same process's test HTTP handlers.
// Exercises app logic without a network client. No transport, TLS or provider coverage.
const http=require("node:http"),{Duplex}=require("node:stream");
const handlers=new Map();
const listen=http.Server.prototype.listen;
http.Server.prototype.listen=function(...args){
 const server=listen.apply(this,args);
 if(server.address()) handlers.set(server.address().port,server);
 server.on("listening",()=>handlers.set(server.address().port,server));
 server.on("close",()=>{for(const [k,v] of handlers)if(v===server)handlers.delete(k)});
 return server;
};
global.fetch=async(input,init={})=>{
 const url=new URL(input.url||input);
 const server=handlers.get(Number(url.port));
 if(!server||!["localhost","127.0.0.1","[::1]"].includes(url.hostname))throw Error("Only in-process test apps supported");
 const socket=new Duplex({read(){},write(buf,enc,cb){cb()}});
 socket.remoteAddress="127.0.0.1";
 const req=new http.IncomingMessage(socket);
 req.method=init.method||"GET"; req.url=url.pathname+url.search;
 const body=Buffer.from(init.body||"");
 req.headers=Object.fromEntries(new Headers(init.headers)); req.headers.host=url.host;
 if(body.length)req.headers["content-length"]=String(body.length);
 req.rawHeaders=Object.entries(req.headers).flat();req.httpVersion="1.1"; req.httpVersionMajor=1;req.httpVersionMinor=1;
 const res=new http.ServerResponse(req);res.assignSocket(socket);
 const chunks=[];
 for(const name of ["write","end"]){
  const orig=res[name]; res[name]=function(data,...rest){
   if(data&&typeof data!=="function")chunks.push(Buffer.from(data));
   return orig.call(this,data,...rest);
  };
 }
 return new Promise((resolve,reject)=>{
  if(init.signal)init.signal.addEventListener("abort",()=>reject(init.signal.reason),{once:true});res.on("error",reject);
  res.on("finish",()=>{
   const status=res.statusCode;
   resolve(new Response([204,304,205].includes(status)?null:Buffer.concat(chunks),{status,headers:res.getHeaders()}));
   socket.destroy();
  });
  server.emit("request",req,res);req.complete=true;req.push(body);req.push(null);
 });
};

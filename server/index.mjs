// V22.2: authoritative room engine on a single Render Node.js instance.
import { createServer } from 'node:http';
import { createReadStream, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomInt } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { makeMatch } from './engine.mjs';

const LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789', IDLE=15*60e3;
const rooms=new Map();
const send=(s,m)=>{if(s?.readyState===WebSocket.OPEN){try{s.send(JSON.stringify(m));}catch{}}};
const close=(s,code=1000,why='')=>{try{s.close(code,why);}catch{}};
const root=fileURLToPath(new URL('../',import.meta.url));
const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',json:'application/json; charset=utf-8',png:'image/png',webp:'image/webp',gz:'application/gzip',jpg:'image/jpeg',jpeg:'image/jpeg',svg:'image/svg+xml',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav'};
// Explicit public directory whitelist; never serve server code, credentials or source archives.
const files=new Map();
for(const dir of ['', 'assets/pixelfx/']){
  for(const ent of readdirSync(root+dir,{withFileTypes:true})){
    const ext=ent.name.split('.').at(-1);
    if(ent.isFile() && mime[ext] && !ent.name.startsWith('.')) files.set('/'+dir+ent.name,{path:root+dir+ent.name,type:mime[ext]});
  }
}
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
  if(url.pathname==='/healthz'){res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});return res.end('V22.2 OK');}
  if(url.pathname==='/room'){res.writeHead(426,{'Content-Type':'text/plain'});return res.end('Cần WebSocket');}
  const f=files.get(url.pathname==='/'?'/index.html':url.pathname);
  if(!f){res.writeHead(404);return res.end('Không tìm thấy');}
  res.writeHead(200,{'Content-Type':f.type,'Content-Length':statSync(f.path).size,'Cache-Control':url.pathname==='/'||url.pathname==='/index.html'?'no-store':'public, max-age=300','X-Content-Type-Options':'nosniff'});
  if(req.method==='HEAD')return res.end();
  const stream=createReadStream(f.path);stream.on('error',()=>res.destroy());stream.pipe(res);
});
const wss=new WebSocketServer({noServer:true,maxPayload:512*1024,perMessageDeflate:false});
const reject=(socket,status)=>socket.end('HTTP/1.1 '+status+'\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
server.on('upgrade',(req,socket,head)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname!=='/room')return reject(socket,'404 Not Found');
    if(URL.parse(req.headers.origin||'')?.host!==req.headers.host)return reject(socket,'403 Forbidden');
    const code=url.searchParams.get('code');
    if(code!==null&&!/^[A-Z0-9]{6}$/.test(code))return reject(socket,'400 Bad Request');
    wss.handleUpgrade(req,socket,head,s=>{
      if(code!==null){
        const room=rooms.get(code);
        if(!room||room.room.players[1]){send(s,{op:'error',message:'Phòng không tồn tại hoặc đã đầy'});close(s);return;}
        room.attach(s,1,code);
      }else{
        if(rooms.size>=1000){send(s,{op:'error',message:'Máy chủ đầy'});close(s);return;}
        let id;
        do{id=Array.from({length:6},()=>LETTERS[randomInt(LETTERS.length)]).join('');}while(rooms.has(id));
        const room=new Room();rooms.set(id,room);room.attach(s,0,id);
      }
    });
  }catch(err){console.error('Upgrade failed',err.message);socket.destroy();}
});
class Room{
  room=null;
  attach(s,i,code){
    if(i===0){
      const r=this.room={code,players:[s,null],ready:[],votes:[],round:0,match:null,ended:false,seen:Date.now()};
      r.beat=setInterval(()=>{if(Date.now()-r.seen<IDLE)return r.players.forEach(p=>p&&send(p,{op:'ping'}));r.players.forEach(p=>p&&send(p,{op:'error',message:'Phòng đã đóng vì không ai chơi.'}));this.leave(r);},25e3);
      send(s,{op:'room',code});
    }else{this.room.players[1]=s;this.room.seen=Date.now();for(const p of this.room.players)send(p,{op:'paired',code});}
    const r=this.room;let windowStart=Date.now(),count=0;
    s.on('message',raw=>{
      if(this.room!==r)return;
      if(Date.now()-windowStart>1000){count=0;windowStart=Date.now();}if(++count>150){close(s,1008,'Rate');this.leave(r,s);return;}
      let m;try{m=JSON.parse(raw.toString());}catch{return;}
      if(m?.op==='relay'&&r.players[1]&&m.data&&typeof m.data==='object'){r.seen=Date.now();try{this.relay(r,i,s,m.data);}catch(err){console.error(err);this.leave(r);}}
    });
    for(const event of ['close','error'])s.on(event,()=>{close(s);this.leave(r,s);});
  }
  leave(r,s){if(this.room!==r)return;this.room=null;rooms.delete(r.code);clearInterval(r.beat);clearInterval(r.loop);for(const p of r.players)if(p&&p!==s){send(p,{op:'left'});close(p);}}
  relay(r,i,s,d){
    const other=r.players[1-i];
    if(d.t==='hello')send(s,{op:'relay',data:{t:'hello',v:221}});
    else if(d.t==='ready'&&!r.match){if(!makeMatch().ids.includes(d.char))return;r.ready[i]=d.char;send(other,{op:'relay',data:d});if(r.ready[0]&&r.ready[1])this.startRound(r);}
    else if(d.t==='ping')send(s,{op:'relay',data:{t:'pong',at:d.at,round:r.round}});
    else if(d.t==='rematch'&&r.match&&r.ended&&d.round===r.round){
      r.votes[i]=true;
      if(r.votes[0]&&r.votes[1])this.startRound(r);
      else for(const [j,p] of r.players.entries())send(p,{op:'relay',data:{t:'rematch',round:r.round,you:!!r.votes[j],other:!!r.votes[1-j]}});
    }
    else if(r.match&&!r.ended&&d.round===r.round&&['input','atk','cast'].includes(d.t))r.match.command(i,d);
  }
  startRound(r){
    clearInterval(r.loop);r.match=makeMatch();r.match.start(...r.ready);r.round++;r.ended=false;r.votes=[];
    for(const [j,p] of r.players.entries())send(p,{op:'relay',data:{t:'start',char:r.ready[1-j],night:false,side:j,round:r.round}});
    let last=Date.now(),due=0,ticks=0;
    r.loop=setInterval(()=>{try{
      const now=Date.now();due=Math.min(due+(now-last)*.06,6);last=now; // bù nhịp hẹn giờ trễ, tối đa 0,1 giây
      for(;due>=1&&!r.ended;due--){r.match.tick(1/60);if(++ticks%3)continue;const data={...r.match.snapshot(),round:r.round};r.ended=data.ended;for(const p of r.players)send(p,{op:'relay',data});}
      if(r.ended)clearInterval(r.loop);
    }catch(err){console.error(err);this.leave(r);}},1000/60);
  }
}

const shutdown=()=>{for(const room of rooms.values())room.leave(room.room);wss.close();server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),5000).unref();};
process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
server.listen(Number(process.env.PORT||10000),'0.0.0.0',()=>console.log('V22.2 Node.js server listening on',server.address().port));

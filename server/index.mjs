import {WebSocketServer,WebSocket} from 'ws';
import {createServer} from 'node:http';
import {randomInt} from 'node:crypto';
const rooms=new Map();
const server=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/plain'});res.end('Vuot Gioi V16 online');});
const wss=new WebSocketServer({server,maxPayload:512*1024});
const send=(s,m)=>{if(s?.readyState===WebSocket.OPEN)s.send(JSON.stringify(m));};
function leave(s){const r=s.room;if(!r)return;rooms.delete(r.code);for(const p of [r.host,r.guest])if(p&&p!==s){p.room=null;send(p,{op:'left'});}s.room=null;}
wss.on('connection',(s,req)=>{
 if(req.headers.origin!=='https://tvankhang99-beep.github.io'){s.close(1008,'Origin');return;}
 s.alive=true;s.on('pong',()=>s.alive=true);let windowStart=Date.now(),count=0;
 s.on('message',raw=>{if(Date.now()-windowStart>1000){count=0;windowStart=Date.now();}if(++count>150){s.close(1008,'Rate');return;}let m;try{m=JSON.parse(raw.toString());}catch{return;}if(!m||typeof m!=='object')return;
 if(m.op==='create'&&!s.room){if(rooms.size>=1000){send(s,{op:'error',message:'Máy chủ đầy'});return;}let code;do{code=Array.from({length:6},()=> 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('');}while(rooms.has(code));const r={code,host:s,guest:null};rooms.set(code,r);s.room=r;send(s,{op:'room',code});}
 else if(m.op==='join'&&!s.room){const r=rooms.get(String(m.code).toUpperCase());if(!r||r.guest){send(s,{op:'error',message:'Phòng không tồn tại hoặc đã đầy'});return;}r.guest=s;s.room=r;send(r.host,{op:'paired',code:r.code});send(s,{op:'paired',code:r.code});}
 else if(m.op==='relay'&&s.room?.guest){const r=s.room;const host=s===r.host;const allowed=host?['hello','ready','start','state','pong']:['hello','ready','input','cast','atk','ping'];if(allowed.includes(m.data?.t))send(host?r.guest:r.host,{op:'relay',data:m.data});}
 });s.on('close',()=>leave(s));s.on('error',()=>leave(s));
});
setInterval(()=>{for(const s of wss.clients){if(!s.alive){s.terminate();continue;}s.alive=false;s.ping();}},15000).unref();
server.listen(process.env.PORT||8080,'0.0.0.0');

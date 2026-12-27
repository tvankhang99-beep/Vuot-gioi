import {readFileSync} from 'node:fs';
import {makeMatch} from './engine.mjs';
import {WebSocketServer,WebSocket} from 'ws';
import {createServer} from 'node:http';
import {randomInt} from 'node:crypto';
const rooms=new Map();
const selectArtFiles=new Set(["/ly-chan-select-v195.webp","/sang-hoang-select-v195.webp","/sang-hoang-select-v21.webp","/sang-hoang-select-v211.webp","/cao-viem-select-v195.webp","/khien-select-v195.webp","/solari-select-v195.webp","/zuika-select-v195.webp","/ngo-tu-thanh-select-v195.webp","/bogdan-select-v195.webp","/kazane-select-v200.webp"]);
const server=createServer((req,res)=>{const pathname=new URL(req.url,'http://localhost').pathname;if(pathname==='/menu-solari.webp'){res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'public, max-age=86400'});res.end(readFileSync(new URL('../menu-solari.webp',import.meta.url)));return;}if(pathname==='/sfx-bank.json'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'});res.end(readFileSync(new URL('./sfx-bank.json',import.meta.url)));return;}if(pathname==='/menu-group-v197.webp'||pathname==='/vesper-medals-v211.webp'||selectArtFiles.has(pathname)){res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'public, max-age=86400'});res.end(readFileSync(new URL('..'+pathname,import.meta.url)));return;}if(pathname==='/healthz'){res.end('V21.1 OK');return;}if(pathname==='/'||pathname==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(readFileSync(new URL('../index.html',import.meta.url)));return;}if(pathname==='/online-config.json'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({endpoint:'wss://'+req.headers.host}));return;}res.writeHead(404);res.end();});
const wss=new WebSocketServer({server,maxPayload:512*1024});
const send=(s,m)=>{if(s?.readyState===WebSocket.OPEN)s.send(JSON.stringify(m));};
function leave(s){const r=s.room;if(!r)return;rooms.delete(r.code);for(const p of [r.host,r.guest])if(p&&p!==s){p.room=null;send(p,{op:'left'});}s.room=null;}
function startRound(r){
 const engine=makeMatch();engine.start(...r.ready);r.match=engine;r.round=(r.round||0)+1;r.ended=false;r.votes=[false,false];
 for(const [j,p] of [r.host,r.guest].entries())send(p,{op:'relay',data:{t:'start',char:r.ready[1-j],night:false,side:j,round:r.round}});
}
wss.on('connection',(s,req)=>{
 if(req.headers.origin!=='https://tvankhang99-beep.github.io'&&req.headers.origin!==`https://${req.headers.host}`){s.close(1008,'Origin');return;}
 s.alive=true;s.on('pong',()=>s.alive=true);let windowStart=Date.now(),count=0;
 s.on('message',raw=>{if(Date.now()-windowStart>1000){count=0;windowStart=Date.now();}if(++count>150){s.close(1008,'Rate');return;}let m;try{m=JSON.parse(raw.toString());}catch{return;}if(!m||typeof m!=='object')return;
 if(m.op==='create'&&!s.room){if(rooms.size>=50){send(s,{op:'error',message:'Máy chủ đầy'});return;}let code;do{code=Array.from({length:6},()=> 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[randomInt(32)]).join('');}while(rooms.has(code));const r={code,host:s,guest:null};rooms.set(code,r);s.room=r;send(s,{op:'room',code});}
 else if(m.op==='join'&&!s.room){const r=rooms.get(String(m.code).toUpperCase());if(!r||r.guest){send(s,{op:'error',message:'Phòng không tồn tại hoặc đã đầy'});return;}r.guest=s;s.room=r;send(r.host,{op:'paired',code:r.code});send(s,{op:'paired',code:r.code});}
 else if(m.op==='relay'&&s.room?.guest){const r=s.room,i=s===r.host?0:1,d=m.data;if(!d||typeof d!=='object')return;
 if(d.t==='hello'){send(s,{op:'relay',data:{t:'hello',v:211}});}
 else if(d.t==='ready'&&!r.match){r.ready??=[];const engine=makeMatch();if(!engine.ids.includes(d.char))return;r.ready[i]=d.char;send(i?r.host:r.guest,{op:'relay',data:d});if(r.ready[0]&&r.ready[1])startRound(r);}
 else if(d.t==='ping')send(s,{op:'relay',data:{t:'pong',at:d.at,round:r.round}});
 else if(d.t==='rematch'&&r.match&&r.ended&&d.round===r.round){
  r.votes[i]=true;
  if(r.votes.every(Boolean)){try{startRound(r);}catch(e){console.error(e);leave(s);}}
  else for(const [j,p] of [r.host,r.guest].entries())send(p,{op:'relay',data:{t:'rematch',round:r.round,you:r.votes[j],other:r.votes[1-j]}});
 }
 else if(r.match&&!r.ended&&d.round===r.round&&['input','atk','cast'].includes(d.t)){try{r.match.command(i,d);}catch(e){console.error(e);leave(s);}}
 }
 });s.on('close',()=>leave(s));s.on('error',()=>leave(s));
});
setInterval(()=>{for(const s of wss.clients){if(!s.alive){s.terminate();continue;}s.alive=false;s.ping();}},15000).unref();
let ticks=0;setInterval(()=>{ticks++;for(const r of rooms.values()){if(!r.match)continue;try{r.match.tick(1/60);if(ticks%3===0){const data={...r.match.snapshot(),round:r.round};r.ended=data.ended;for(const p of [r.host,r.guest])if(p.bufferedAmount<32768)send(p,{op:'relay',data});}}catch(e){console.error(e);leave(r.host);}}},1000/60).unref();
server.listen(process.env.PORT||8080,'0.0.0.0');

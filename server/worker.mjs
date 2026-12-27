// Máy chủ trên Cloudflare: trang game là tệp tĩnh, mỗi phòng đấu là một Durable Object tự chạy trận.
import {DurableObject} from 'cloudflare:workers';
import {makeMatch} from './engine.gen.mjs';
const LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',IDLE=15*60e3;
const send=(s,m)=>{try{s.send(JSON.stringify(m));}catch{}}; // người chơi có thể vừa rớt mạng
const close=(s,code=1000,why='')=>{try{s.close(code,why);}catch{}};

export default {async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname!=='/room')return new Response('Không tìm thấy',{status:404});
  if(req.headers.get('Upgrade')!=='websocket')return new Response('Cần WebSocket',{status:426});
  // Chỉ nhận người chơi từ chính trang này.
  if(URL.parse(req.headers.get('Origin')||'')?.host!==url.host)return new Response('Sai nguồn',{status:403});
  const room=(code,role)=>env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(new Request(`https://room/${role}?code=${code}`,req));
  const code=url.searchParams.get('code');
  if(code!==null)return /^[A-Z0-9]{6}$/.test(code)?room(code,'guest'):new Response('Sai mã phòng',{status:400});
  for(let i=0;i<5;i++){const res=await room(Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>LETTERS[n%32]).join(''),'host');if(res.status!==409)return res;}
  return new Response('Máy chủ đầy',{status:503});
}};

export class Room extends DurableObject{
  room=null;
  fetch(req){
    const url=new URL(req.url),code=url.searchParams.get('code'),i=url.pathname==='/host'?0:1;
    if(i===0&&this.room)return new Response(null,{status:409}); // trùng mã, bên ngoài chọn mã khác
    const [client,s]=Object.values(new WebSocketPair()),reply=new Response(null,{status:101,webSocket:client});s.accept();
    if(i===1&&(!this.room||this.room.players[1])){send(s,{op:'error',message:'Phòng không tồn tại hoặc đã đầy'});close(s);return reply;}
    if(i===0){
      const r=this.room={code,players:[s,null],ready:[],votes:[],round:0,match:null,ended:false,seen:Date.now()};
      // Nhắn định kỳ để đường truyền không bị ngắt khi chờ; phòng bỏ không thì đóng cho khỏi tốn hạn mức.
      r.beat=setInterval(()=>{if(Date.now()-r.seen<IDLE)return r.players.forEach(p=>p&&send(p,{op:'ping'}));r.players.forEach(p=>p&&send(p,{op:'error',message:'Phòng đã đóng vì không ai chơi.'}));this.leave(r);},25e3);
      send(s,{op:'room',code});
    }else{this.room.players[1]=s;this.room.seen=Date.now();for(const p of this.room.players)send(p,{op:'paired',code});}
    const r=this.room;let windowStart=Date.now(),count=0;
    s.addEventListener('message',e=>{
      if(this.room!==r)return;
      if(Date.now()-windowStart>1000){count=0;windowStart=Date.now();}if(++count>150){close(s,1008,'Rate');this.leave(r,s);return;}
      let m;try{m=JSON.parse(e.data);}catch{return;}
      if(m?.op==='relay'&&r.players[1]&&m.data&&typeof m.data==='object'){r.seen=Date.now();try{this.relay(r,i,s,m.data);}catch(err){console.error(err);this.leave(r);}}
    });
    for(const type of ['close','error'])s.addEventListener(type,()=>{close(s);this.leave(r,s);});
    return reply;
  }
  leave(r,s){if(this.room!==r)return;this.room=null;clearInterval(r.beat);clearInterval(r.loop);for(const p of r.players)if(p&&p!==s){send(p,{op:'left'});close(p);}}
  relay(r,i,s,d){
    const other=r.players[1-i];
    if(d.t==='hello')send(s,{op:'relay',data:{t:'hello',v:220}});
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

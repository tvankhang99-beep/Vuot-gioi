// Run both sides through the actual room loop without a Cloudflare account or sockets.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

const hooks=registerHooks({
  resolve(specifier,context,next){
    if(specifier==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{}'};
    return next(specifier,context);
  }
});
const {Room}=await import('./worker.mjs');
hooks.deregister();
const room=new Room();
const players=[0,1].map(()=>({
  send(raw){const {data}=JSON.parse(raw); if(data?.t==='state')this.state=data; if(data?.t==='start')this.start=data;}
}));
const r=room.room={players,ready:[],votes:[],round:0,match:null,ended:false};
const relay=(i,data)=>room.relay(r,i,players[i],{round:r.round,...data});
const clock=Date.now,interval=globalThis.setInterval;
let now=5000;
Date.now=()=>now;
globalThis.setInterval=fn=>fn;
try{
  relay(0,{t:'ready',char:'ly_chan'});
  relay(1,{t:'ready',char:'sang_hoang'});
  assert.equal(r.round,1);
  assert.deepEqual(players.map(p=>p.start.side),[0,1]);
  const tick=()=>{now+=50;r.loop();assert.deepEqual(players[0].state,players[1].state);return players[0].state;};
  let s=tick();
  assert.equal(s.b.maxHp,3920);
  let procs=0,active=false;
  for(let i=0;i<1600&&!r.ended;i++){
    relay(0,{t:'input',x:s.b.x-s.a.x>240?1:0,y:0,aim:0,atk:true});
    relay(1,{t:'input',x:0,y:0,aim:Math.PI,atk:i<120});
    if(i%120===60)relay(0,{t:'cast',slot:0,aim:0,hold:true});
    s=tick();
    const healing=s.b.hoiQuangTimer>0;
    if(healing&&!active)procs++;
    active=healing;
  }
  assert(r.ended&&s.ended);
  assert.equal(s.b.hp,0);
  assert(s.a.hp<s.a.maxHp);
  assert.equal(procs,1);
  relay(0,{t:'rematch'});assert.equal(r.round,1);
  relay(1,{t:'rematch'});assert.equal(r.round,2);
  relay(0,{t:'input',round:1,x:1,y:0,aim:0,atk:true});
  const fresh=tick();
  assert.equal(fresh.round,2);
  assert.equal(fresh.a.x,710);
  assert.equal(fresh.b.hp??fresh.b.maxHp,3920);
  assert(!fresh.b.hoiQuangUsed);
  console.log('Room simulation PASS: two peers, identical states, one heal, KO, rematch, stale input');
}finally{
  Date.now=clock;
  globalThis.setInterval=interval;
}

// node server/test-kazane-online.mjs [127.0.0.1:8787 | https://<worker>.<domain>]
import {readFileSync} from 'node:fs';
import {makeMatch} from './engine.mjs';
const address=process.argv[2]||'127.0.0.1:8787';
const local=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(address);
const site=new URL(address.includes('://')?address:(local?'http://':'https://')+address);
if(site.protocol!=='https:'&&!(site.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(site.hostname)))
  throw Error('Use HTTPS for the public game');
const endpoint=new URL('/room',site);
endpoint.protocol=site.protocol==='https:'?'wss:':'ws:';
import assert from 'node:assert/strict';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function connect(query='',origin=site.origin){const socket=new WebSocket(endpoint.href+query,{headers:{origin}});const messages=[];let state;socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.data?.t==='state')state=m.data;else messages.push(m);});return {socket,messages,get state(){return state},send:m=>socket.send(JSON.stringify(m)),relay:d=>socket.send(JSON.stringify({op:'relay',data:d}))};}
async function until(fn,label,ms=10000){const end=Date.now()+ms;while(Date.now()<end){const v=fn();if(v)return v;await delay(20);}throw Error('Timeout: '+label);}
// Wait for propagation and check the actual page before testing the room.
const normalize=text=>text.replace(/\r\n/g,'\n').trim();
const expected=normalize(readFileSync(new URL('../index.html',import.meta.url),'utf8'));
let current=false;
for(let i=0;i<12&&!current;i++){
  try{
    const res=await fetch(site.origin+'/?verify='+Date.now(),{signal:AbortSignal.timeout(7000),cache:'no-store'});
    current=res.ok&&normalize(await res.text())===expected;
  }catch(err){if(i===11)throw err;}
  if(!current)await delay(2000);
}
assert(current,'Published index.html does not match the local build');
console.log('Verified client',site.origin,endpoint.protocol);
const refused=connect('','https://example.com');await until(()=>refused.socket.readyState===3,'foreign page refused');assert.equal(refused.messages.length,0);
const missing=connect('?code=000000');await until(()=>missing.messages.some(x=>x.op==='error'),'missing room');
const host=connect();let guest;try{
 const room=await until(()=>host.messages.find(x=>x.op==='room'),'room');guest=connect('?code='+room.code);
 await until(()=>[host,guest].every(p=>p.messages.some(x=>x.op==='paired')),'paired');
 const third=connect('?code='+room.code);await until(()=>third.messages.some(x=>x.op==='error'),'full room');
 host.relay({t:'ready',char:'kazane_arashi'});guest.relay({t:'ready',char:'ly_chan'});
 await until(()=>host.state?.round===1&&guest.state?.round===1,'round one');
 assert.equal(host.state.a.charId,'kazane_arashi');assert.equal(host.state.b.charId,'ly_chan');
 const localMatch=makeMatch();
 localMatch.start('kazane_arashi','ly_chan');
 const baseline=localMatch.snapshot();
 for(const peer of [host,guest])for(const key of ['a','b']){
   for(const stat of ['charId','maxHp','dmgMul'])assert.equal(peer.state[key][stat],baseline[key][stat],key+' '+stat);
 }
 console.log('Verified server hero stats on both peers');
 host.relay({t:'rematch',round:1});guest.relay({t:'rematch',round:1});await delay(200);assert.equal(host.state.round,1);
 console.log('Paired; premature rematch rejected',room.code);
 // Walk into attack range and repeatedly use normal attacks and available skills until KO.
 const deadline=Date.now()+75000;let n=0;
 while(!host.state.ended&&Date.now()<deadline){const {a,b}=host.state,dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy),aim=Math.atan2(dy,dx);host.relay({t:'input',round:1,x:dist>95?dx/dist:0,y:dist>95?dy/dist:0,aim,atk:true,hold:false});
 if(n%6===0)host.relay({t:'cast',round:1,slot:(n/6)%3,hold:false,aim});if(n%50===0)console.log('Fighting',Math.round(dist),'HP',b.hp??b.maxHp);n++;await delay(100);}
 assert(host.state.ended,'round one ended');await until(()=>guest.state.ended,'guest sees end');assert.equal(host.state.b.hp,0);assert.equal(guest.state.b.hp,0);console.log('First match ended',host.state.roundTime);
 host.relay({t:'rematch',round:1});
 await until(()=>host.messages.some(x=>x.data?.t==='rematch'&&x.data.you&& !x.data.other)&&guest.messages.some(x=>x.data?.t==='rematch'&&!x.data.you&&x.data.other),'votes');
 host.relay({t:'rematch',round:1});await delay(200);assert.equal(host.state.round,1);
 guest.relay({t:'rematch',round:1});await until(()=>host.state?.round===2&&guest.state?.round===2,'round two');
 assert(!host.state.ended&&!guest.state.ended);assert.equal(host.state.a.charId,'kazane_arashi');assert.equal(host.state.b.charId,'ly_chan');assert.equal(host.state.a.hp??host.state.a.maxHp,host.state.a.maxHp);assert.equal(host.state.b.hp??host.state.b.maxHp,host.state.b.maxHp);assert.deepEqual(host.state.a.cds,[0,0,0]);assert.deepEqual(host.state.b.cds,[0,0,0]);assert(host.state.roundTime<2);
 host.relay({t:'rematch',round:1});guest.relay({t:'rematch',round:1});await delay(100);assert.equal(host.state.round,2);
 host.relay({t:'cast',round:1,slot:0,aim:0,hold:false});await delay(100);assert.deepEqual(host.state.a.cds,[0,0,0]);host.relay({t:'cast',round:2,slot:0,aim:0,hold:false});await until(()=>host.state.a.cds[0]>0,'skill round two');
 const startY=host.state.a.y;for(let i=0;i<12;i++){host.relay({t:'input',round:2,x:0,y:-1,aim:-Math.PI/2,atk:false});await delay(50);}await until(()=>[host,guest].every(p=>p.state.round===2&&p.state.a.y<startY-10),'movement on both peers');console.log('Second match: same room and heroes, full reset, stale input rejected, skills and movement usable');
 guest.socket.close();await until(()=>host.messages.some(x=>x.op==='left'),'opponent left');console.log('Disconnect handled; PASS');
}finally{host.socket.close();guest?.socket.close();}

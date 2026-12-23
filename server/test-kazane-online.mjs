import {WebSocket} from 'ws';
import assert from 'node:assert/strict';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function connect(){const socket=new WebSocket('ws://127.0.0.1:8181',{origin:'https://tvankhang99-beep.github.io'});const messages=[];let state;socket.on('message',raw=>{const m=JSON.parse(raw);if(m.data?.t==='state')state=m.data;else messages.push(m);});return {socket,messages,get state(){return state},send:m=>socket.send(JSON.stringify(m)),relay:d=>socket.send(JSON.stringify({op:'relay',data:d}))};}
async function until(fn,label,ms=10000){const end=Date.now()+ms;while(Date.now()<end){const v=fn();if(v)return v;await delay(20);}throw Error('Timeout: '+label);}
const host=connect(),guest=connect();try{
 await until(()=>[host,guest].every(p=>p.socket.readyState===1),'connect');host.send({op:'create'});const room=await until(()=>host.messages.find(x=>x.op==='room'),'room');guest.send({op:'join',code:room.code});
 await until(()=>[host,guest].every(p=>p.messages.some(x=>x.op==='paired')),'paired');
 host.relay({t:'ready',char:'kazane_arashi'});guest.relay({t:'ready',char:'ly_chan'});
 await until(()=>host.state?.round===1&&guest.state?.round===1,'round one');
 assert.equal(host.state.a.charId,'kazane_arashi');assert.equal(host.state.b.charId,'ly_chan');
 host.relay({t:'rematch',round:1});guest.relay({t:'rematch',round:1});await delay(200);assert.equal(host.state.round,1);
 console.log('Paired; premature rematch rejected',room.code);
 // Walk into attack range and repeatedly use normal attacks and available skills until KO.
 const deadline=Date.now()+75000;let n=0;
 while(!host.state.ended&&Date.now()<deadline){const {a,b}=host.state,dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy),aim=Math.atan2(dy,dx);host.relay({t:'input',round:1,x:dist>95?dx/dist:0,y:dist>95?dy/dist:0,aim,atk:true,hold:false});
 if(n%6===0)host.relay({t:'cast',round:1,slot:(n/6)%3,hold:false,aim});if(n%50===0)console.log('Fighting',Math.round(dist),'HP',b.hp??b.maxHp);n++;await delay(100);}
 assert(host.state.ended,'round one ended');await until(()=>guest.state.ended,'guest sees end');console.log('First match ended',host.state.roundTime);
 host.relay({t:'rematch',round:1});
 await until(()=>host.messages.some(x=>x.data?.t==='rematch'&&x.data.you&& !x.data.other)&&guest.messages.some(x=>x.data?.t==='rematch'&&!x.data.you&&x.data.other),'votes');
 host.relay({t:'rematch',round:1});await delay(200);assert.equal(host.state.round,1);
 guest.relay({t:'rematch',round:1});await until(()=>host.state?.round===2&&guest.state?.round===2,'round two');
 assert(!host.state.ended&&!guest.state.ended);assert.equal(host.state.a.charId,'kazane_arashi');assert.equal(host.state.b.charId,'ly_chan');assert.equal(host.state.a.hp??host.state.a.maxHp,host.state.a.maxHp);assert.equal(host.state.b.hp??host.state.b.maxHp,host.state.b.maxHp);assert.deepEqual(host.state.a.cds,[0,0,0]);assert.deepEqual(host.state.b.cds,[0,0,0]);assert(host.state.roundTime<2);
 host.relay({t:'rematch',round:1});guest.relay({t:'rematch',round:1});await delay(100);assert.equal(host.state.round,2);
 host.relay({t:'cast',round:1,slot:0,aim:0,hold:false});await delay(100);assert.deepEqual(host.state.a.cds,[0,0,0]);host.relay({t:'cast',round:2,slot:0,aim:0,hold:false});await until(()=>host.state.a.cds[0]>0,'skill round two');
 const x=host.state.a.x;for(let i=0;i<12;i++){host.relay({t:'input',round:2,x:0,y:-1,aim:-Math.PI/2,atk:false});await delay(50);}assert(host.state.a.y<400);console.log('Second match: same room and heroes, full reset, stale input rejected, skills and movement usable');
 guest.socket.close();await until(()=>host.messages.some(x=>x.op==='left'),'opponent left');console.log('Disconnect handled; PASS');
}finally{host.socket.close();guest.socket.close();}

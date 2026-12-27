import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const url=new URL(process.argv[2]||'http://127.0.0.1:18787');
const endpoint=new URL('/room',url);endpoint.protocol=url.protocol==='https:'?'wss:':'ws:';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(check,label,ms=10000){const end=Date.now()+ms;while(Date.now()<end){const v=check();if(v)return v;await sleep(25);}throw Error('Timeout: '+label);}
function peer(code=''){const ws=new WebSocket(endpoint.href+code,{headers:{origin:url.origin}}),p={ws,messages:[],state:null,relay(data){ws.send(JSON.stringify({op:'relay',data}));}};ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.data?.t==='state')p.state=m.data;else p.messages.push(m);});return p;}
for(const path of ['index.html','nicolas-select-v22.webp','assets/pixelfx/hero-nicolas_bioscian.png','assets/pixelfx/atlas.js','sfx-bank.json']){
  const response=await fetch(new URL('/'+path+'?verify='+Date.now(),url),{signal:AbortSignal.timeout(15000)});
  assert(response.ok,path+' HTTP '+response.status);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync(new URL('../'+path,import.meta.url)),path+' differs');
}
let a=peer(),b;
try{
  const room=await until(()=>a.messages.find(m=>m.op==='room'),'room create');
  b=peer('?code='+room.code);
  await until(()=>a.messages.some(m=>m.op==='paired')&&b.messages.some(m=>m.op==='paired'),'pair');
  a.relay({t:'ready',char:'nicolas_bioscian'});b.relay({t:'ready',char:'ly_chan'});
  await until(()=>a.state?.round===1&&b.state?.round===1,'round');
  for(const p of [a,b]){assert.equal(p.state.a.charId,'nicolas_bioscian');assert.equal(p.state.a.maxHp,3840);assert.equal(p.state.a.dmgMul,1.33);}
  for(let slot=0;slot<3;slot++){
    a.relay({t:'cast',round:1,slot,aim:0,hold:false});
    await until(()=>[a,b].every(p=>p.state.a.cds[slot]>0),'skill '+slot+' both peers');
  }
  const x=a.state.a.x;
  for(let i=0;i<12;i++){a.relay({t:'input',round:1,x:1,y:0,aim:0,atk:true});await sleep(50);}
  await until(()=>[a,b].every(p=>p.state.a.x>x+20),'movement');
  console.log('V22.2 online PASS: exact client, Nicolas art and audio, both players, Nicolas Q/E/R and movement.');
}finally{a.ws.close();b?.ws.close();}

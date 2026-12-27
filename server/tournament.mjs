import {makeMatch} from './ai-harness.mjs';
import {writeFileSync,appendFileSync} from 'node:fs';
const roster=makeMatch().roster;
const n=Number(process.argv[2]||20),limit=180,dt=1/60;
if(n%2)throw Error('Need even number for balanced sides');
function rng(seed){let t=seed>>>0;return ()=>{t+=0x6D2B79F5;let x=t;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return ((x^x>>>14)>>>0)/4294967296;}}
const results=[];
writeFileSync('matches.jsonl','');
for(let i=0;i<roster.length;i++)for(let j=i+1;j<roster.length;j++){
 const A=roster[i].id,B=roster[j].id;
 for(let k=0;k<n;k++){
  const [a,b]=k%2===0?[A,B]:[B,A];
  const seed=((Number(process.env.VG_SEED)||20261227)+(i*roster.length+j)*1000+Math.floor(k/2))>>>0;
  let time=1000;const m=makeMatch(()=>time,rng(seed)); m.start(a,b);
  let s=m.summary();let error=null;
  try{for(let step=0;step<limit/dt&&!s.ended;step++){time+=1000*dt;m.tick(dt);s=m.summary();if(!Number.isFinite(s.a.hp)||!Number.isFinite(s.b.hp)||!Number.isFinite(s.a.x)||!Number.isFinite(s.b.x)||!Number.isFinite(s.a.y)||!Number.isFinite(s.b.y))throw Error('Non-finite combat state');if(s.a.hp<=0||s.b.hp<=0)break;}}catch(e){error=String(e.stack||e);}
  const outcome=error?'ERROR':s.a.hp<=0&&s.b.hp<=0?'DRAW_DOUBLE_KO':s.a.hp<=0?b:s.b.hp<=0?a:'DRAW_TIMEOUT';
  const r={a,b,seed,k,outcome,time:s.time,hpA:s.a.hp,hpB:s.b.hp,maxHpA:s.a.maxHp,maxHpB:s.b.maxHp,error};
  results.push(r);appendFileSync('matches.jsonl',JSON.stringify(r)+'\n');
 }
 console.log(A,B,results.slice(-n).reduce((acc,r)=>(acc[r.outcome]=(acc[r.outcome]||0)+1,acc),{}));
}
writeFileSync('results.json',JSON.stringify({roster,n,limit,dt,results},null,2));

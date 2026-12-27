import assert from 'node:assert/strict';
import {makeMatch} from './engine.mjs';
import {makeMatch as worker} from './engine.gen.mjs';
const MUL=1.33;
const N='nicolas_bioscian',L='ly_chan';
function env(make=makeMatch,a=N,b=L){
 let now=1000;const m=make(()=>now);m.start(a,b);
 const step=(secs=1/60)=>{for(let i=0;i<Math.round(secs*60);i++){now+=1000/60;m.tick(1/60);}};
 const s=()=>m.snapshot(),hp=x=>x.hp??x.maxHp;
 const input=(i,x,y,aim=i?Math.PI:0)=>m.command(i,{t:'input',x,y,aim});
 const cast=(i,slot,hold=false,aim=i?Math.PI:0)=>m.command(i,{t:'cast',slot,hold,aim});
 const atk=(i=0,aim=i?Math.PI:0)=>m.command(i,{t:'atk',aim});
 const walk=(i,x,y)=>{for(let j=0;j<850;j++){const f=i?s().b:s().a,d=Math.hypot(x-f.x,y-f.y);if(d<3){input(i,0,0);step();return;}input(i,(x-f.x)/d,(y-f.y)/d);step();}throw Error('walk failed '+x+','+y)};
 const approach=(d)=>{const b=s().b;walk(0,b.x-d,b.y)};
 return {m,s,step,cast,atk,input,walk,approach,hp};
}
const near=(a,b,t=.04)=>assert(Math.abs(a-b)<=t,`${a} != ${b}`);
for(const make of [makeMatch,worker]){
 let e=env(make);assert(e.m.ids.includes(N));assert.equal(e.s().a.maxHp,3840);assert.equal(e.s().a.atkRange??170,170);
 assert.equal(e.m.observe().a.sensesEnemy,false);e.approach(545);assert.equal(e.m.observe().a.sensesEnemy,true);e.approach(150);
 let before=e.s();e.atk();near(e.hp(before.b)-e.hp(e.s().b),67*MUL);e.step(.46);e.cast(0,1,true);let s=e.s();near(s.a.cds[1],11.5);near((before.a.mp??100)-(s.a.mp??100),20);near(s.a.nicBoost,4.25);
 before=e.s();e.atk();near(e.hp(before.b)-e.hp(e.s().b),95.14*MUL);e.step(.46);e.atk(0,Math.PI);near(e.hp(e.s().b),e.hp(before.b)-95.14*MUL);
 e.step(3.81);near(e.s().a.nicBoost,0);before=e.s();e.atk();near(e.hp(before.b)-e.hp(e.s().b),67*MUL);
 e=env(make);e.walk(0,710,480);e.cast(0,1);e.input(0,0,-1,-Math.PI/2);e.step();near(e.s().a.vy,-317.25);
 e=env(make);e.approach(390);before=e.s();e.cast(0,0);near((before.a.mp??100)-(e.s().a.mp??100),15);near(e.s().a.cds[0],5);e.step(.8);near(e.hp(before.b)-e.hp(e.s().b),110*MUL);
 e=env(make);e.approach(530);before=e.s();e.cast(0,0,true);near((before.a.mp??100)-(e.s().a.mp??100),21);e.step(1);near(e.hp(before.b)-e.hp(e.s().b),175*MUL);
 e=env(make);e.approach(455);before=e.s();e.cast(0,0);e.step(.8);near(e.hp(before.b),e.hp(e.s().b));
 e=env(make);e.approach(390);before=e.s();e.cast(0,0,false,Math.PI);e.step(1);near(e.hp(before.b),e.hp(e.s().b));
 e=env(make);e.approach(390);before=e.s();Object.assign(before.obstacles.find(o=>o.kind==='cabin'),{x:(before.a.x+before.b.x)/2,y:before.a.y});e.cast(0,0);e.step(.8);near(e.hp(before.b),e.hp(e.s().b));
 e=env(make);e.approach(200);before=e.s();e.cast(0,2,true);near(e.s().a.cds[2],25);near((before.a.mp??100)-(e.s().a.mp??100),35);e.step(2.5);near(e.hp(before.b)-e.hp(e.s().b),285*MUL);assert(!e.s().fx.zones.some(z=>z.kind==='nicDomain'));
 e=env(make);e.approach(285);before=e.s();e.cast(0,2);e.step(2.6);near(e.hp(before.b),e.hp(e.s().b));
 e=env(make);e.approach(330);before=e.s();e.cast(0,2);for(let i=0;i<60;i++){e.input(0,1,0);e.step();}let domain=e.s().fx.zones.find(z=>z.kind==='nicDomain');near(domain.x,e.s().a.x);assert(e.hp(e.s().b)<e.hp(before.b));
 // Stealth and wall do not suppress detection; wall still blocks actual attacks.
 e=env(make,N,'ngo_tu_thanh');e.approach(320);e.cast(1,1);e.step(.1);assert.equal(e.m.observe().a.sensesEnemy,true);
 // Both sides and all 9 opponent pairings, E/R taps and held variants.
 for(const id of e.m.ids.filter(id=>id!==N))for(const [a,b] of [[N,id],[id,N]]){
  e=env(make,a,b);e.approach(180);for(let i=0;i<3;i++){e.cast(0,i,i===0);e.cast(1,i,false);e.step(.25);}e.step(4);
  const s=e.s();assert([s.a.x,s.a.y,s.b.x,s.b.y,e.hp(s.a),e.hp(s.b)].every(Number.isFinite));
 }
 console.log('Nicolas PASS –',make===worker?'generated Worker engine':'client-extracted engine',': base stats, 550 sensing, 67/95.14 attack, 4.25s boost, range/aim/wall, 5×57 domain, both sides of 9 matchups');
}

import assert from 'node:assert/strict';
import {makeMatch} from './engine.mjs';
const K='kazane_arashi',L='ly_chan';
function env(a=K,b=L){
 let now=1000;const m=makeMatch(()=>now);m.start(a,b);
 const step=(secs=1/60)=>{for(let i=0;i<Math.round(secs*60);i++){now+=1000/60;m.tick(1/60);}};
 const snap=()=>m.snapshot();
 const input=(i,x,y,aim=0,atk=false)=>m.command(i,{t:'input',x,y,aim,atk});
 const cast=(i,slot,hold=false,aim=0)=>m.command(i,{t:'cast',slot,hold,aim});
 const attack=(i=0,aim=0)=>m.command(i,{t:'atk',aim});
 const approach=(distance)=>{for(let i=0;i<300;i++){const {a,b}=snap(),d=Math.hypot(b.x-a.x,b.y-a.y);if(d<=distance){input(0,0,0);step();return;}input(0,(b.x-a.x)/d,(b.y-a.y)/d);step();}throw Error('approach failed');};
 return {m,step,snap,input,cast,attack,approach};
}
const hp=(s)=>s.hp??s.maxHp,marks=s=>s.kazMarks||0;
function near(a,b,tol=.01){assert(Math.abs(a-b)<tol,`${a} != ${b}`);}
let e=env();assert.equal(e.m.ids.length,9);e.approach(175);let before=e.snap();e.cast(0,0,false,0);let after=e.snap();near(hp(before.b)-hp(after.b),72*1.41);assert.equal(marks(after.a),1);near(after.a.cds[0],5.5);near((before.a.mp??before.a.maxMp)-(after.a.mp??after.a.maxMp),15);e.cast(0,0);near(hp(after.b),hp(e.snap().b));console.log('Q TAP damage, mark, cooldown/MP PASS');
e=env();e.approach(175);before=e.snap();e.cast(0,0,false,Math.PI);assert.equal(hp(e.snap().b),hp(before.b));assert.equal(marks(e.snap().a),0);console.log('Q TAP miss PASS');
e=env();e.approach(305);before=e.snap();e.cast(0,0,true);e.step(2.7);after=e.snap();near(hp(before.b)-hp(after.b),120*1.41);assert.equal(marks(after.a),1);assert.equal(after.fx.zones.filter(z=>z.kind==='kazSaw').length,0);console.log('Q HOLD outbound + return, 120 base damage max, one seal PASS');
e=env();e.approach(117);before=e.snap();for(let i=0;i<5;i++){e.attack();e.step(.46);}after=e.snap();assert.equal(marks(after.a),5);near(hp(before.b)-hp(after.b),280*1.41);e.attack();after=e.snap();assert.equal(marks(after.a),0);near(hp(before.b)-hp(after.b),360*1.41);console.log('Basic attacks: five stack cap + 24 enhanced attack and reset PASS');
e=env();before=e.snap();e.cast(0,1);after=e.snap();near(after.a.x-before.a.x,205);near(after.a.cds[1],7);e.input(0,1,0);e.step();near(e.snap().a.vx,265*1.18);e.step(1.3);assert.equal(e.snap().a.kazHaste,0);console.log('E TAP dash and limited speed PASS');
e=env();e.approach(355);before=e.snap();e.cast(0,1,true);after=e.snap();near(after.a.x-before.a.x,245);near(after.a.cds[1],10);near(after.a.kazGuard,1.8);e.attack(1,Math.PI);e.step(.4);near(hp(e.snap().a),hp(before.a));e.step(1.5);after=e.snap();near(hp(before.b)-hp(after.b),65*1.41);assert.equal(marks(after.a),1);assert(after.b.slowTimer>0);console.log('E HOLD deflects basic shot, pulse damage, slow PASS');
e=env();e.approach(230);before=e.snap();e.cast(0,2);after=e.snap();near(hp(before.b)-hp(after.b),118*1.41);assert.equal(marks(after.a),5);assert(after.b.kazInterrupt>0);near(after.a.cds[2],24);e.cast(1,0,false,Math.PI);assert.equal(e.snap().b.cds[0],0);console.log('R TAP damage, five seals, skill interrupt PASS');
e=env();e.approach(175);e.cast(0,0);e.step(.08);before=e.snap();assert.equal(marks(before.a),1);e.cast(0,2,true);assert.equal(marks(e.snap().a),0);e.step(3.6);after=e.snap();near(hp(before.b)-hp(after.b),108*1.41);assert.equal(marks(after.a),0);assert(!after.fx.zones.some(z=>z.kind==='kazStorm'));console.log('R HOLD consumes mark, 108 base damage over five ticks PASS');
e=env();e.approach(117);for(let i=0;i<5;i++){e.attack();e.step(.45);}before=e.snap();e.cast(0,2,true);e.step(3.6);after=e.snap();assert.equal(marks(after.a),0);near(hp(before.b)-hp(after.b),140*1.41);console.log('R HOLD with full stacks, 140 base damage PASS');
e=env();e.approach(330);e.input(0,1,0);e.step();near(e.snap().a.vx,265);console.log('No river slow PASS');
e=env();e.approach(117);e.attack();e.step(6.1);assert.equal(marks(e.snap().a),0);console.log('Seal expiry PASS');
// Smoke counter, basic shot, slow duration, all original matchups exercise both directions.
for(const id of e.m.ids.filter(id=>id!==K)){for(const [a,b] of [[K,id],[id,K]]){e=env(a,b);e.approach(180);for(let i=0;i<3;i++){e.cast(0,i,i%2===1,0);e.cast(1,i,i%2===0,Math.PI);e.step(.3);}e.step(4);let s=e.snap();assert(Number.isFinite(s.a.x)&&Number.isFinite(s.b.x));assert(Number.isFinite(hp(s.a))&&Number.isFinite(hp(s.b)));}}
console.log('All 8 opponent pairings, both sides PASS');
// Slow duration test: Bogdan's third normal attack gives 1.5s slow, shortened to 0.9s on Kazane.
e=env(K,'bogdan');e.approach(135);
for(let i=0;i<3;i++){e.attack(1,Math.PI);if(i<2)e.step(.5);}
assert(e.snap().a.slowTimer>=1.49);
e.step(1);assert.equal(e.snap().a.slowTimer,0);console.log('40% slow-duration resistance PASS');
// Root and stun are not shortened by the new passive; use a close Solari root.
e=env(K,'dryada_solari');e.approach(180);e.cast(1,1,false,Math.PI);e.step(.28);if(e.snap().a.rootTimer>0){assert(e.snap().a.rootTimer>.4);console.log('Root unchanged PASS');}
// Wind guard avoids smoke blindness inside its radius, without erasing the whole field.
e=env(K,'ngo_tu_thanh');e.approach(280);e.cast(0,1,true,0);e.cast(1,1,true,Math.PI);e.step(.4);assert.equal(e.snap().a.blindTimer,0);assert(e.snap().fx.zones.some(z=>z.kind==='smoke'));console.log('Smoke counter local, field preserved PASS');

// V20.1 narrow attack geometry, visuals use the exact same angle.
e=env();e.approach(145);before=e.snap();e.attack();after=e.snap();near(hp(before.b),hp(after.b));assert.equal(marks(after.a),0);near(after.fx.slashes.at(-1).half,.65);assert(after.fx.slashes.at(-1).r<125);console.log('Attack misses outside 125 range PASS');
e=env();e.approach(116);before=e.snap();e.attack(0,.85);after=e.snap();near(hp(before.b),hp(after.b));assert.equal(marks(after.a),0);e.step(.5);e.attack();near(hp(before.b)-hp(e.snap().b),56*1.41);console.log('Attack rejects target outside narrow 74 degree arc PASS');
e=env();e.approach(230);before=e.snap();e.cast(0,0);after=e.snap();near(hp(before.b),hp(after.b));near(after.a.x-before.a.x,110);near(after.fx.slashes.at(-1).half,.60);assert(after.fx.slashes.at(-1).r<105);console.log('Q TAP dash 110 followed by narrow 105 slash PASS');
e=env();e.approach(175);before=e.snap();e.cast(0,0,false,.85);near(hp(before.b),hp(e.snap().b));console.log('Q TAP rejects target outside narrow arc PASS');
e=env();e.approach(117);for(let i=0;i<5;i++){e.attack();e.step(.45);}e.cast(0,1,false,Math.PI);after=e.snap();assert.equal(after.a.kazEHold,false);assert(after.fx.ghosts.some(v=>v.wind&&Number.isFinite(v.tx)));e.input(0,1,0);e.step();near(e.snap().a.vx,265*1.24);console.log('Wind burst caps at 1.24x base speed, trail serialized PASS');

// Near-target Q must stop before the target, not overshoot.
e=env();e.approach(76);before=e.snap();e.cast(0,0);after=e.snap();assert(after.a.x<after.b.x);near(hp(before.b)-hp(after.b),72*1.41);assert(after.a.x-before.a.x<110);console.log('Q TAP lunge stops before close opponent PASS');
// Returning saw follows changing player location instead of retracing cast origin.
e=env();e.approach(305);before=e.snap();e.cast(0,0,true);e.step(.48);after=e.snap();near(hp(before.b)-hp(after.b),60*1.41);assert.equal(marks(after.a),1);e.input(0,0,1);e.step(.18);let saw=e.snap().fx.zones.find(z=>z.kind==='kazSaw');assert(saw?.returning);assert(saw.y>before.a.y);e.input(0,0,1);e.step(.3);e.input(0,0,0);e.step(1.6);assert(!e.snap().fx.zones.some(z=>z.kind==='kazSaw'));assert(hp(before.b)-hp(e.snap().b)<=120*1.41+1e-7);assert.equal(marks(e.snap().a),1);console.log('Q HOLD steers toward moving owner, bounded hits PASS');
// R HOLD follows the caster with +20% speed, then wears off; no hits outside radius.
e=env();e.approach(280);before=e.snap();e.cast(0,2,true);e.step(.12);after=e.snap();near(hp(before.b),hp(after.b));assert.equal(after.fx.zones.find(z=>z.kind==='kazStorm').r,145);e.input(0,1,0);e.step(.48);after=e.snap();near(after.a.vx,265*1.2);let storm=after.fx.zones.find(z=>z.kind==='kazStorm');near(storm.x,after.a.x);near(storm.y,after.a.y);assert(after.b.kazSlow>0);e.input(0,0,0);e.step(3);after=e.snap();assert(hp(before.b)>hp(after.b));assert(hp(before.b)-hp(after.b)<=100*1.41+1e-7);assert.equal(after.a.kazStormTimer,0);assert(!after.fx.zones.some(z=>z.kind==='kazStorm'));e.input(0,-1,0,Math.PI);e.step();near(e.snap().a.vx,-265);console.log('R HOLD follows caster; radius, damage, slow, boost expiration PASS');
// Root prevents movement even in wind form.
e=env(K,'dryada_solari');e.approach(180);e.cast(0,2,true);e.cast(1,1,false,Math.PI);e.step(.3);after=e.snap();assert(after.a.rootTimer>0);let rootX=after.a.x;e.input(0,1,0);e.step(.1);near(e.snap().a.x,rootX);console.log('R HOLD does not bypass root PASS');
// V20.2: airborne R HOLD traverses cabins, then lands outside solid terrain.
const insideCabin=(f,o)=>Math.abs(f.x-o.x)<o.w/2+20&&Math.abs(f.y-o.y)<o.h/2+20;
e=env();let cabin=e.snap().obstacles.find(o=>o.id==='c3');
for(let i=0;i<5;i++){e.input(0,0,1,Math.PI/2);e.step(.4);}
assert(!insideCabin(e.snap().a,cabin));assert(e.snap().a.y<cabin.y);
e.cast(0,2,true,Math.PI/2);e.input(0,0,1,Math.PI/2);e.step(.12);after=e.snap();assert(insideCabin(after.a,cabin));assert(after.a.z>0);assert.equal(after.a.zTarget,42);
e.input(0,0,1,Math.PI/2);e.step(.4);after=e.snap();assert(after.a.y>cabin.y+50);assert(after.a.z>35);console.log('R HOLD airborne passes through cabin; ground movement blocked PASS');
e=env();cabin=e.snap().obstacles.find(o=>o.id==='c3');e.cast(0,2,true,Math.PI/2);
e.input(0,0,1,Math.PI/2);e.step(.4);e.input(0,0,1,Math.PI/2);e.step(.33);e.input(0,0,0);e.step(.25);after=e.snap();assert(insideCabin(after.a,cabin));assert(after.a.z>35);
e.step(3.5);after=e.snap();assert(!insideCabin(after.a,cabin));assert.equal(after.a.kazStormTimer,0);assert.equal(after.a.zTarget,0);assert(after.a.z<.1);console.log('R HOLD lands safely outside cabin; height returns to zero PASS');
e=env(K,'bogdan');e.approach(116);e.cast(0,2,true);e.step(.3);before=e.snap();assert(before.a.z>30);e.attack(1,Math.PI);after=e.snap();assert(hp(after.a)<hp(before.a));console.log('Flying Kazane remains vulnerable to attacks PASS');

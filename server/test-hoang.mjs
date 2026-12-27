import assert from 'node:assert/strict';
import {makeMatch} from './engine.mjs';
const H='sang_hoang',L='ly_chan';
function env(a=H,b=L){
 let now=1000;const m=makeMatch(()=>now);m.start(a,b);
 const step=(secs=1/60)=>{for(let i=0;i<Math.round(secs*60);i++){now+=1000/60;m.tick(1/60);}};
 const snap=()=>m.snapshot();
 const input=(i,x,y,aim=0,atk=false)=>m.command(i,{t:'input',x,y,aim,atk});
 const cast=(i,slot,hold=false,aim=0,medal)=>m.command(i,{t:'cast',slot,hold,aim,medal});
 const medal=(n,i=0)=>cast(i,1,false,0,n);
 const attack=(i=0,aim=0)=>m.command(i,{t:'atk',aim});
 const approach=(distance)=>{for(let i=0;i<300;i++){const {a,b}=snap(),d=Math.hypot(b.x-a.x,b.y-a.y);if(d<=distance){input(0,0,0);step();return;}input(0,(b.x-a.x)/d,(b.y-a.y)/d);step();}throw Error('approach failed');};
 return {m,step,snap,input,cast,medal,attack,approach};
}
const hp=p=>p.hp??p.maxHp;const near=(a,b,e=.1)=>assert(Math.abs(a-b)<e,`${a} != ${b}`);
let e=env();e.cast(0,0);assert(e.snap().a.cds[0]>4);e.medal(1);let s=e.snap();assert.equal(s.a.medal,1);assert.equal(s.a.cds[0],0);assert.equal(s.a.cds[1],15);assert.equal(s.a.atkRange,192);assert.equal(s.a.atkDmg,67.5);e.medal(2);assert.equal(e.snap().a.medal,1);e.step(16);e.cast(0,0);let cd=e.snap().a.cds[0];e.medal(1);assert.equal(e.snap().a.cds[0],cd);assert.equal(e.snap().a.cds[1],0);e.step(1.51);e.medal(2);assert.equal(e.snap().a.cds[0],0);assert.equal(e.snap().a.medal,2);console.log('Switch, lock, same medal no reset, persistent PASS');
e=env(H,'kazane_arashi');e.medal(1);e.approach(95);let before=e.snap();e.attack();near(hp(before.b)-hp(e.snap().b),67.5*1.05);e.step(.5);before=e.snap();e.cast(0,0);let after=e.snap();near(after.a.cds[0],7);near(after.a.parryTimer,1.5);near(after.a.x,before.a.x);near(after.a.y,before.a.y);const aim=Math.atan2(after.a.y-after.b.y,after.a.x-after.b.x);e.attack(1,aim);e.step(.45);e.attack(1,aim);after=e.snap();near(hp(after.a),hp(before.a));near(hp(after.b),hp(before.b));near(after.a.parryDamage,61.6*.85*2);e.step(1.06);after=e.snap();near(hp(before.b)-hp(after.b),61.6*.85*2*.75);assert.equal(after.a.parryTimer,0);assert.equal(after.a.parryDamage,0);console.log('Swordgun: accumulates two attacks, no damage until 1.5s, exactly 75% reflected PASS');
e=env(H,'kazane_arashi');e.medal(1);e.approach(95);before=e.snap();e.cast(0,0);e.attack(1,Math.atan2(before.a.y-before.b.y,before.a.x-before.b.x));e.step(.2);e.m.command(0,{t:'cast',slot:0,parryRelease:true});near(hp(before.b)-hp(e.snap().b),61.6*.85*.75);assert.equal(e.snap().a.parryTimer,0);e.m.command(0,{t:'cast',slot:0,parryRelease:true});near(hp(before.b)-hp(e.snap().b),61.6*.85*.75);console.log('Early release reflects once, repeated release ignored PASS');
e=env(H,'kazane_arashi');e.medal(1);e.approach(95);e.cast(0,0);e.step(1.6);before=e.snap();e.attack(1,Math.atan2(before.a.y-before.b.y,before.a.x-before.b.x));assert(hp(e.snap().a)<hp(before.a));near(hp(e.snap().b),hp(before.b));console.log('No damage on empty parry; cooldown and expiry PASS');
e=env(H,'bogdan');e.medal(1);e.approach(85);before=e.snap();e.cast(0,0);const bAim=Math.atan2(before.a.y-before.b.y,before.a.x-before.b.x);e.attack(1,bAim);e.cast(1,2,true,bAim);e.step(.3);after=e.snap();console.log('absorbed',after.a.parryDamage);assert(after.a.parryDamage*.75>180);near(hp(after.a),hp(before.a));let absorbed=after.a.parryDamage;e.m.command(0,{t:'cast',slot:0,parryRelease:true});near(hp(before.b)-hp(e.snap().b),absorbed*.75);console.log('No cap: strong combined hit reflects >180 PASS');
e=env();e.medal(2);e.approach(300);e.cast(0,0);s=e.snap();let z=s.fx.zones.find(z=>z.kind==='vesperClone');assert(z);near(z.hp,s.a.maxHp*.25);near(s.a.cds[0],12);let x=s.a.x;e.input(0,-1,0);e.step(.3);e.input(0,0,0);e.step();
let old=e.snap().a.x;assert(old<x);z=e.snap().fx.zones.find(z=>z.kind==='vesperClone');assert(Math.hypot(z.x-x,z.y-s.a.y)>15);assert(Math.hypot(z.vx,z.vy)>0);let swapX=z.x,swapY=z.y;e.cast(0,0);near(e.snap().a.x,swapX);near(e.snap().a.y,swapY);near(e.snap().fx.zones.find(z=>z.kind==='vesperClone').x,old);assert.equal(e.snap().a.spiritRecast,false);e.cast(0,0);near(e.snap().a.x,swapX);console.log('Moving Spiriparall single swap PASS');
e=env();e.medal(2);e.approach(250);e.cast(0,0);e.input(0,0,-1);e.step(.3);e.input(0,0,0);e.step();e.attack(0,Math.PI);
e.step(.33);s=e.snap();const shot=s.fx.proj.find(p=>p.vesperCopy);assert(shot);assert.equal(shot.dmg,20);const angle=Math.atan2(s.b.y-shot.y,s.b.x-shot.x);assert(Math.abs(Math.atan2(Math.sin(angle-Math.atan2(shot.vy,shot.vx)),Math.cos(angle-Math.atan2(shot.vy,shot.vx))))<.06);assert(s.fx.proj.some(p=>!p.vesperCopy&&p.vx<0));console.log('Clone independent target focus while owner aims away PASS');
e=env();e.medal(3);e.approach(250);e.cast(0,0);e.attack();e.step(1.5);s=e.snap();near(s.b.maxHp-hp(s.b),50*1.8*1.05);assert(s.a.bullTimer>0);e.step(4);assert.equal(e.snap().a.bullTimer,0);console.log('Bullmerang 60/120 return damage PASS');
e=env(H,'kazane_arashi');e.cast(0,2);assert.equal(e.snap().a.cds[2],0);assert.equal(e.snap().a.shield,0);e.approach(85);
function attackUntilLow(e){
  for(let n=0;n<120;n++){
    const {a,b}=e.snap();
    assert(!a.hoiQuangTimer && hp(a)>=a.maxHp*.30);
    e.attack(1,Math.atan2(a.y-b.y,a.x-b.x));
    const next=e.snap().a;
    if(hp(next)<next.maxHp*.30)return next;
    e.step(.5);
  }
  throw Error('Did not reach low HP');
}
const first=attackUntilLow(e);
assert.equal(first.hoiQuangUsed,true);assert.equal(first.shield,70);near(first.hoiQuangTimer,5);
e.step(5);near(hp(e.snap().a)-hp(first),first.maxHp*.5,1);
e.medal(3);e.step(35);
const again=attackUntilLow(e);
assert.equal(again.hoiQuangUsed,true);assert.equal(again.hoiQuangTimer,0);assert.equal(again.shield,0);
e.cast(0,2,true);e.step(1);near(hp(e.snap().a),hp(again));assert.equal(e.snap().a.shield,0);
e.m.start(H,'kazane_arashi');assert.equal(e.snap().a.hoiQuangUsed,false);
e.approach(85);assert.equal(attackUntilLow(e).shield,70);
console.log('Auto R once per match, survives medal swap and 35s, resets on rematch PASS');
// 980 HP requires ten shield strikes. Keep the random walk reproducible.
const originalRandom=Math.random;
let seed=71;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
e=env(H,'khien');e.medal(2);e.approach(70);e.cast(0,0);
for(let n=0;n<390;n++){let s=e.snap(),c=s.fx.zones.find(z=>z.kind==='vesperClone');if(!c)break;let b=s.b,dx=c.x-b.x,dy=c.y-b.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);e.input(1,d>70?dx/d:0,d>70?dy/d:0,a,true);e.step();}
Math.random=originalRandom;
assert(!e.snap().fx.zones.some(z=>z.kind==='vesperClone'));assert(!e.snap().a.spiritRecast);console.log('Opponent can pursue and destroy moving clone, swap revoked PASS');
e=env();e.medal(2);e.cast(0,0);e.step(7.1);assert(!e.snap().a.spiritRecast);assert(!e.snap().fx.zones.some(z=>z.kind==='vesperClone'));console.log('Clone expiry PASS');
e=env(L,H);e.medal(3,1);assert.equal(e.snap().b.medal,3);e.medal(99,1);assert.equal(e.snap().b.medal,3);console.log('Second player and invalid selection PASS');

for(let n=0;n<12;n++){e=env();e.medal(2);e.cast(0,0);for(let i=0;i<12;i++){e.step(.5);const s=e.snap(),z=s.fx.zones.find(z=>z.kind==='vesperClone');assert(z);assert(z.x>=38&&z.y>=38);for(const o of s.obstacles.filter(o=>o.alive&&o.kind==='cabin'))assert(!(Math.abs(z.x-o.x)<o.w/2+20-.001&&Math.abs(z.y-o.y)<o.h/2+20-.001));}}console.log('Random movement never intersects cabin in 12 trials PASS');

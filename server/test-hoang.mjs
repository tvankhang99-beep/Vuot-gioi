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
e=env(H,'kazane_arashi');e.medal(1);e.approach(95);let before=e.snap();e.attack();near(hp(before.b)-hp(e.snap().b),67.5*.79);e.step(.5);before=e.snap();e.cast(0,0);let after=e.snap();near(after.a.cds[0],7);near(after.a.parryTimer,1.5);near(after.a.x,before.a.x);near(after.a.y,before.a.y);const aim=Math.atan2(after.a.y-after.b.y,after.a.x-after.b.x);e.attack(1,aim);e.step(.45);e.attack(1,aim);after=e.snap();near(hp(after.a),hp(before.a));near(hp(after.b),hp(before.b));near(after.a.parryDamage,56*.85*1.41*2);e.step(1.06);after=e.snap();near(hp(before.b)-hp(after.b),56*.85*1.41*2*.75);assert.equal(after.a.parryTimer,0);assert.equal(after.a.parryDamage,0);console.log('Swordgun: accumulates two attacks, no damage until 1.5s, exactly 75% reflected PASS');
e=env(H,'kazane_arashi');e.medal(1);e.approach(95);before=e.snap();e.cast(0,0);e.attack(1,Math.atan2(before.a.y-before.b.y,before.a.x-before.b.x));e.step(.2);e.m.command(0,{t:'cast',slot:0,parryRelease:true});near(hp(before.b)-hp(e.snap().b),56*.85*1.41*.75);assert.equal(e.snap().a.parryTimer,0);e.m.command(0,{t:'cast',slot:0,parryRelease:true});near(hp(before.b)-hp(e.snap().b),56*.85*1.41*.75);console.log('Early release reflects once, repeated release ignored PASS');
e=env(H,L);e.medal(1);e.approach(400);before=e.snap();e.cast(0,0);e.cast(1,0,false,Math.PI);after=e.snap();assert(after.a.parryDamage>0);near(hp(after.a),hp(before.a));const farAbsorbed=after.a.parryDamage;e.m.command(0,{t:'cast',slot:0,parryRelease:true});near(hp(before.b)-hp(e.snap().b),farAbsorbed*.75);console.log('Reflection reaches ranged opponent outside sword range, up to 520px PASS');

e=env(H,'kazane_arashi');e.medal(1);e.approach(95);e.cast(0,0);e.step(1.6);before=e.snap();e.attack(1,Math.atan2(before.a.y-before.b.y,before.a.x-before.b.x));assert(hp(e.snap().a)<hp(before.a));near(hp(e.snap().b),hp(before.b));console.log('No damage on empty parry; cooldown and expiry PASS');
e=env(H,L);e.medal(1);e.approach(85);before=e.snap();e.cast(0,0);const bAim=Math.atan2(before.a.y-before.b.y,before.a.x-before.b.x);e.cast(1,0,true,bAim);for(let k=0;k<3;k++){e.attack(1,bAim);e.step(.42);}after=e.snap();assert(after.a.parryDamage*.75>180);near(hp(after.a),hp(before.a));let absorbed=after.a.parryDamage;e.m.command(0,{t:'cast',slot:0,parryRelease:true});near(hp(before.b)-hp(e.snap().b),absorbed*.75);console.log('No cap: combined hits reflect >180 PASS');
e=env();e.medal(2);e.approach(300);e.cast(0,0);s=e.snap();let z=s.fx.zones.find(z=>z.kind==='vesperClone');assert(z);near(z.hp,245);near(s.a.cds[0],12);let x=s.a.x;e.input(0,-1,0);e.step(.3);e.input(0,0,0);e.step();
let old=e.snap().a.x;assert(old<x);z=e.snap().fx.zones.find(z=>z.kind==='vesperClone');assert(Math.hypot(z.x-x,z.y-s.a.y)>15);assert(Math.hypot(z.vx,z.vy)>0);let swapX=z.x,swapY=z.y;e.cast(0,0);near(e.snap().a.x,swapX);near(e.snap().a.y,swapY);near(e.snap().fx.zones.find(z=>z.kind==='vesperClone').x,old);assert.equal(e.snap().a.spiritRecast,false);e.cast(0,0);near(e.snap().a.x,swapX);console.log('Moving Spiriparall single swap PASS');
e=env();e.medal(2);e.approach(250);e.cast(0,0);e.input(0,0,-1);e.step(.3);e.input(0,0,0);e.step();e.attack(0,Math.PI);
e.step(.33);s=e.snap();const shot=s.fx.proj.find(p=>p.vesperCopy);assert(shot);assert.equal(shot.dmg,20);const angle=Math.atan2(s.b.y-shot.y,s.b.x-shot.x);assert(Math.abs(Math.atan2(Math.sin(angle-Math.atan2(shot.vy,shot.vx)),Math.cos(angle-Math.atan2(shot.vy,shot.vx))))<.06);assert(s.fx.proj.some(p=>!p.vesperCopy&&p.vx<0));console.log('Clone independent target focus while owner aims away PASS');
e=env();e.medal(3);e.approach(250);e.cast(0,0);e.attack();e.step(1.5);s=e.snap();near(1000-hp(s.b),50*1.8*.79);assert(s.a.bullTimer>0);e.step(4);assert.equal(e.snap().a.bullTimer,0);console.log('Bullmerang 60/120 return damage PASS');
e=env(H,'kazane_arashi');e.cast(0,2);assert.equal(e.snap().a.cds[2],0);assert.equal(e.snap().a.shield,0);e.approach(85);
for(let n=0;n<30;n++){let s=e.snap();const a=Math.atan2(s.a.y-s.b.y,s.a.x-s.b.x);e.attack(1,a);s=e.snap();if(s.a.hoiQuangTimer>0)break;e.step(.5);}
s=e.snap();assert(s.a.hp<s.a.maxHp*.30);near(s.a.cds[2],30);assert.equal(s.a.shield,70);near(s.a.hoiQuangTimer,5);const low=hp(s.a);e.step(5);near(hp(e.snap().a)-low,490,1);e.medal(3);near(e.snap().a.cds[2],25,.1);console.log('Auto R only at <30% HP, 50% heal over 5s, 70 shield, cooldown preserved on medal swap PASS');
e=env(H,'kazane_arashi');e.medal(2);e.approach(70);e.cast(0,0);
for(let n=0;n<300;n++){let s=e.snap(),c=s.fx.zones.find(z=>z.kind==='vesperClone');if(!c)break;let b=s.b,dx=c.x-b.x,dy=c.y-b.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);e.input(1,d>70?dx/d:0,d>70?dy/d:0,a,true);e.step();}
assert(!e.snap().fx.zones.some(z=>z.kind==='vesperClone'));assert(!e.snap().a.spiritRecast);console.log('Opponent can pursue and destroy moving clone, swap revoked PASS');
e=env();e.medal(2);e.cast(0,0);e.step(7.1);assert(!e.snap().a.spiritRecast);assert(!e.snap().fx.zones.some(z=>z.kind==='vesperClone'));console.log('Clone expiry PASS');
e=env(L,H);e.medal(3,1);assert.equal(e.snap().b.medal,3);e.medal(99,1);assert.equal(e.snap().b.medal,3);console.log('Second player and invalid selection PASS');

for(let n=0;n<12;n++){e=env();e.medal(2);e.cast(0,0);for(let i=0;i<12;i++){e.step(.5);const s=e.snap(),z=s.fx.zones.find(z=>z.kind==='vesperClone');assert(z);assert(z.x>=38&&z.y>=38);for(const o of s.obstacles.filter(o=>o.alive&&o.kind==='cabin'))assert(!(Math.abs(z.x-o.x)<o.w/2+20-.001&&Math.abs(z.y-o.y)<o.h/2+20-.001));}}console.log('Random movement never intersects cabin in 12 trials PASS');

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
let e=env();e.cast(0,0);assert(e.snap().a.cds[0]>4);e.medal(1);let s=e.snap();assert.equal(s.a.medal,1);assert.equal(s.a.cds[0],0);assert.equal(s.a.cds[1],15);assert.equal(s.a.atkRange,192);assert.equal(s.a.atkDmg,67.5);e.medal(2);assert.equal(e.snap().a.medal,1);e.step(16);e.cast(0,0);let cd=e.snap().a.cds[0];e.medal(1);assert.equal(e.snap().a.cds[0],cd);assert.equal(e.snap().a.cds[1],0);e.medal(2);assert.equal(e.snap().a.cds[0],0);assert.equal(e.snap().a.medal,2);console.log('Switch, lock, same medal no reset, persistent PASS');
e=env();e.medal(1);e.approach(160);const before=e.snap();e.attack();near(hp(before.b)-hp(e.snap().b),67.5*1.05);e.step(.5);e.cast(0,0);near(e.snap().a.cds[0],7);assert(hp(e.snap().b)<hp(before.b)-67.5);console.log('Swordgun melee and Q PASS');
e=env();e.medal(2);e.approach(300);e.cast(0,0);s=e.snap();let z=s.fx.zones.find(z=>z.kind==='vesperClone');assert(z);near(z.hp,245);near(s.a.cds[0],12);let x=s.a.x;e.input(0,-1,0);e.step(.3);e.input(0,0,0);e.step();let old=e.snap().a.x;assert(old<x);e.cast(0,0);near(e.snap().a.x,x);near(e.snap().fx.zones.find(z=>z.kind==='vesperClone').x,old);assert.equal(e.snap().a.spiritRecast,false);e.cast(0,0);near(e.snap().a.x,x);console.log('Spiriparall single swap PASS');
e=env();e.medal(2);e.approach(250);e.cast(0,0);e.input(0,0,-1);e.step(.3);e.input(0,0,0);e.step();e.attack(0,0);e.step(.38);assert(e.snap().fx.proj.some(p=>p.vesperCopy));console.log('Clone attack delay PASS');
e=env();e.medal(3);e.approach(250);e.cast(0,0);e.attack();e.step(1.5);s=e.snap();near(1000-hp(s.b),50*1.8*1.05);assert(s.a.bullTimer>0);e.step(4);assert.equal(e.snap().a.bullTimer,0);console.log('Bullmerang 60/120 return damage PASS');
e=env();e.medal(1);e.cast(0,2);s=e.snap();near(s.a.cds[2],30);assert.equal(s.a.shield,70);e.step(15.1);let r=e.snap().a.cds[2];e.medal(3);near(e.snap().a.cds[2],r);console.log('Manual R unchanged by medal PASS');
e=env();e.medal(2);e.approach(235);e.cast(0,0);const c=e.snap().fx.zones.find(z=>z.kind==='vesperClone');e.input(0,0,-1);e.step(.45);e.input(0,0,0);e.step();
for(let n=0;n<8;n++){let b=e.snap().b;e.attack(1,Math.atan2(c.y-b.y,c.x-b.x));e.step(.48);}
assert(!e.snap().fx.zones.some(z=>z.kind==='vesperClone'));assert(!e.snap().a.spiritRecast);console.log('Opponent can destroy stationary clone, swap revoked PASS');
e=env();e.medal(2);e.cast(0,0);e.step(7.1);assert(!e.snap().a.spiritRecast);assert(!e.snap().fx.zones.some(z=>z.kind==='vesperClone'));console.log('Clone expiry PASS');
e=env(L,H);e.medal(3,1);assert.equal(e.snap().b.medal,3);e.medal(99,1);assert.equal(e.snap().b.medal,3);console.log('Second player and invalid selection PASS');

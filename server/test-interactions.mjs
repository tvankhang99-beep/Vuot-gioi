// Tương tác giữa các chiêu: node server/test-interactions.mjs
import assert from 'node:assert/strict';
import {makeMatch} from './engine.mjs';
function env(a,b){
  let now=1000;const m=makeMatch(()=>now);m.start(a,b);
  const step=(secs=1/60)=>{for(let i=0;i<Math.max(1,Math.round(secs*60));i++){now+=1000/60;m.tick(1/60);}};
  const snap=()=>{const s=m.snapshot();s.a.hp??=s.a.maxHp;s.b.hp??=s.b.maxHp;return s;};
  const input=(i,x,y)=>m.command(i,{t:'input',x,y,aim:i?Math.PI:0,atk:false});
  const face=i=>{const {a,b}=snap(),[u,t]=i?[b,a]:[a,b];return Math.atan2(t.y-u.y,t.x-u.x);};
  const cast=(i,slot,hold=false,aim=face(i))=>m.command(i,{t:'cast',slot,hold,aim});
  // Combat fixtures are relative to the midpoint of the duel.
  const initial=snap(),cx=(initial.a.x+initial.b.x)/2,cy=(initial.a.y+initial.b.y)/2;
  const walk=(i,x,y)=>{for(let n=0;n<500;n++){const s=snap(),p=i?s.b:s.a,d=Math.hypot(x-p.x,y-p.y);if(d<8){input(i,0,0);step(.3);return;}input(i,(x-p.x)/d,(y-p.y)/d);step();}throw Error('không đi tới được '+x+','+y);};
  const crate=(x,y)=>{const o=snap().obstacles.find(o=>o.kind==='crate');Object.assign(o,{x,y});return o;};
  return {m,step,snap,input,cast,walk,crate,cx,cy};
}
let e,s,o;

// Hai cầu lửa ngang sức: ghì nhau rồi cùng nổ, không ai mất máu
e=env('cao_viem','cao_viem');e.cast(0,0);e.cast(1,0);let locked=false;
for(let i=0;i<120;i++){e.step();locked||=e.snap().fx.clashes.length>0;}
s=e.snap();assert(locked,'phải có đụng độ');assert.equal(s.a.hp,s.a.maxHp);assert.equal(s.b.hp,s.b.maxHp);assert.equal(s.fx.clashes.length,0);console.log('Đụng độ ngang sức PASS');

// Khiên phản đạn: người bắn trúng đòn của chính mình, Khiên không mất máu
e=env('cao_viem','khien');e.walk(1,e.cx,e.cy);e.cast(1,1,true);e.step(.05);e.cast(0,0);e.step(2);
s=e.snap();assert(s.a.hp<s.a.maxHp,'đạn phải quay về');assert.equal(s.b.hp,s.b.maxHp);console.log('Phản đạn PASS');

// Ụ nham thạch: đứng yên thì trúng, chạy ra lúc đã khóa chỗ thì thoát
e=env('cao_viem','khien');e.walk(1,e.cx-80,e.cy);e.cast(0,2,true);e.step(1.5);s=e.snap();assert(s.b.maxHp-s.b.hp>=100);assert(s.b.stunTimer>0);
e=env('cao_viem','khien');e.walk(1,e.cx-160,e.cy-30);e.cast(0,2,true);e.step(.85);for(let i=0;i<36;i++){e.input(1,0,-1);e.step();}s=e.snap();assert.equal(s.b.hp,s.b.maxHp,'chạy khỏi vòng phải thoát');console.log('Ụ nham thạch PASS');

// Tia sét phải ngắm trúng; địch đứng trong nước chịu thêm 25%
const zap=(y,aim)=>{const v=env('ly_chan','khien');v.walk(1,v.cx,v.cy+y);v.walk(0,v.cx-140,v.cy+y);const t=v.snap();v.cast(0,0,false,aim??Math.atan2(t.b.y-t.a.y,t.b.x-t.a.x));const r=v.snap();return {lost:r.b.maxHp-r.b.hp,wet:!!r.b.inWater};};
assert.equal(zap(0,Math.PI/2).lost,0,'bắn lệch phải trượt');
const both=[-80,-60,-40,-20,0,20,40,60,-170].map(y=>zap(y)),dry=both.find(v=>!v.wet&&v.lost),wet=both.find(v=>v.wet&&v.lost);
assert(dry&&wet,'cần cả chỗ khô lẫn chỗ nước');assert(Math.abs(wet.lost/dry.lost-1.25)<.03,`${wet.lost}/${dry.lost}`);console.log('Ngắm tia và dẫn điện PASS');

// Thùng gỗ: vỡ khi trúng chiêu diện rộng, rơi ngọc và nhặt được
e=env('cao_viem','khien');s=e.snap();o=e.crate(s.a.x+90,s.a.y);e.cast(0,2);s=e.snap();assert.equal(o.alive,false);const orb=()=>e.snap().fx.zones.some(z=>z.kind==='orb'&&z.x===o.x);assert(orb());
e.step(.8);e.walk(0,o.x,o.y);assert(!orb(),'ngọc phải được nhặt');console.log('Thùng gỗ PASS');

// Bị hất vào vật cản: mất thêm máu và choáng; bỏng gây sát thương dần
const slam=blocked=>{const v=env('cao_viem','ngo_tu_thanh');v.walk(1,v.cx-140,v.cy);const t=v.snap();if(blocked)v.crate(t.b.x+48,t.b.y);v.cast(0,2);return v.snap().b;};
const free=slam(false),wall=slam(true);assert.equal(Math.round(free.hp-wall.hp),30);assert(wall.stunTimer>0);console.log('Va đập PASS');

// Vùng lửa và bỏng hạ gục được đối thủ, trận phải kết thúc
e=env('cao_viem','ngo_tu_thanh');e.walk(1,e.cx-230,e.cy);
for(let i=0;i<1e4&&!e.snap().ended;i++){if(i%60===0)e.cast(0,0,true);e.step();}
s=e.snap();assert(s.ended&&s.b.hp<=0);JSON.stringify(s);console.log('Hạ gục bằng lửa PASS');

// Đòn đánh trừ đúng lượng giáp kể cả khi hệ số sát thương lớn hoặc nhỏ hơn 1.
for(const [id,base] of [['ly_chan',48],['khien',105]]){
  const v=env(id,'bogdan');
  v.walk(0,v.snap().b.x-100,v.cy);
  v.cast(1,1);
  const start=v.snap();
  assert.equal(start.b.shield,230);
  const damage=base*start.a.dmgMul;
  assert(damage>0);
  const hits=Math.ceil(start.b.shield/damage);
  for(let n=1;n<=hits;n++){
    v.m.command(0,{t:'atk',aim:0});
    v.step(.55);
    const {b}=v.snap(),remaining=start.b.shield-n*damage;
    assert(Math.abs(b.shield-Math.max(0,remaining))<1e-6,id+' shield '+n);
    assert(Math.abs(b.hp-(start.b.maxHp+Math.min(0,remaining)))<1e-6,id+' HP '+n);
  }
}
console.log('Giáp và sát thương xuyên giáp PASS');

import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const a=script.indexOf('  function loop(now)'),b=script.indexOf('          for (const f of [p1, p2]) {',a),c=script.indexOf('          updateFx(gFx, dt);',b);
if(Math.min(a,b,c)<0)throw Error('Missing combat anchors');
export const source=script.slice(0,a).replace('(() => {','return (() => {').replace('const msg = ','throw new Error(label + ": " + (err?.message || err));\n    const msg = ')+`
const N={role:null,remote:{}};const $n=id=>document.getElementById(id);
function netClose(){} function netSend(){}
SFX.on=false;
const inputs=[{},{}];
getSafeAimAngle=(u)=>safeNum(inputs[u===p1?0:1].aim,u.aim);
function start(a,b){selectedId=a;startMatch('DUEL',b);p2.isBot=false;inputs[0]={aim:0};inputs[1]={aim:Math.PI};}
function command(i,d){if(mode!=='DUEL'||!p1||!p2||![0,1].includes(i))return;const u=i===0?p1:p2;
if(d.t==='input')inputs[i]={x:clamp(safeNum(d.x),-1,1),y:clamp(safeNum(d.y),-1,1),aim:safeNum(d.aim,u.aim),hold:d.hold===true,atk:d.atk===true,at:performance.now()};
else if(d.t==='atk'){inputs[i].aim=safeNum(d.aim,u.aim);tryAttack(u);}
else if(d.t==='cast'&&Number.isInteger(d.slot)&&d.slot>=0&&d.slot<3){if(d.slot===0&&d.parryRelease===true)finishParry(u);else tryCastSkill(u,d.slot,d.hold===true,safeNum(d.aim,u.aim),d.medal);}}
function tick(dt){if(mode!=='DUEL')return;dt=clamp(dt,.001,.05);roundTime+=dt;gFx.hitstop=0;
for(const [i,f] of [p1,p2].entries()){const r=inputs[i],fresh=performance.now()-(r.at||0)<500,x=fresh?safeNum(r.x):0,y=fresh?safeNum(r.y):0,l=Math.hypot(x,y);f.aim=safeNum(r.aim,f.aim);
if(l>.05&&f.stunTimer<=0&&f.rootTimer<=0){const sp=f.speed*movementBoost(f)*(r.hold?.78:1)*slowScale(f)*waterSpeed(f);f.vx=x/l*sp;f.vy=y/l*sp;terrainMove(f,clamp(f.x+f.vx*dt,34,WORLD_W-34),clamp(f.y+f.vy*dt,34,WORLD_H-34));}else f.vx=f.vy=0;if(fresh&&r.atk)tryAttack(f);}
`+script.slice(b,c+'          updateFx(gFx, dt);'.length)+`
// Browser ticks parry after all FX damage; this extracted server loop must do the same.
for(const f of [p1,p2])if(f.charId==='sang_hoang')tickParry(f,dt);
if(p1.hp<=0||p2.hp<=0)mode='END';}
function snapshot(){const fx={...gFx,iceQueue:[],particles:gFx.particles.slice(-12)};const clean=JSON.parse(JSON.stringify(fx,(k,v)=>v===p1?{netOwner:1}:v===p2?{netOwner:2}:typeof v==='function'?undefined:v));function compact(p){const def=CHARS.find(c=>c.id===p.charId)||{};return Object.fromEntries(Object.entries(p).filter(([k,v])=>k==='charId'||v!==def[k]));}return {t:'state',a:compact(p1),b:compact(p2),fx:clean,obstacles,roundTime,ended:mode==='END'};}
// Lightweight state for balance simulations. Network packets still use snapshot().
function observe(){
  const read=({charId,x,y,hp,maxHp,mp,atkRange,medal,cds,stunTimer,parryTimer,waterRecast,flood,skills})=>
    ({charId,x,y,hp,maxHp,mp,atkRange,medal,cds:[...cds],stunTimer,parryTimer,waterRecast,flood,skills:skills.map(s=>({mp:s.mp}))});
  return {a:{...read(p1),sensesEnemy:nicSense(p1,p2)},b:{...read(p2),sensesEnemy:nicSense(p2,p1)},roundTime,ended:mode==='END'};
}
return {ids:CHARS.map(c=>c.id),start,command,tick,snapshot,observe};})();`;
const factory=new Function('document','window','Image','performance','setTimeout',source);
const noop=()=>{};
function el(){return {style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},addEventListener:noop,appendChild:noop,prepend:noop,querySelector:()=>el(),getContext:()=>({}),getBoundingClientRect:()=>({width:800,height:450}),parentElement:{getBoundingClientRect:()=>({width:800,height:450})}};}
export function makeMatch(clock=()=>performance.now()){const nodes=new Map(),document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,el());return nodes.get(id);},createElement:el,querySelector:el,querySelectorAll:()=>[],documentElement:el,addEventListener:noop},window={innerWidth:800,innerHeight:450,devicePixelRatio:1,addEventListener:noop,matchMedia:()=>({matches:true,addEventListener:noop})};return factory(document,window,class {},{now:clock},noop);}

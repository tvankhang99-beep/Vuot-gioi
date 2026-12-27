import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const a=script.indexOf('  function loop(now)'),b=script.indexOf('          for (const f of [p1, p2]) {',a),c=script.indexOf('          updateFx(gFx, dt);',b);
if(Math.min(a,b,c)<0)throw Error('Missing combat anchors');
const botStart=script.indexOf("          if (!N.role && mode === \"DUEL\" && p2.stunTimer <= 0",a);
if(botStart<0)throw Error('Missing AI anchor');
const botRight=script.slice(botStart,b).trim();
const botLeft=botRight.replace(/\bp[12]\b/g,m=>m==='p1'?'p2':'p1');
const source=script.slice(0,a).replace('(() => {','return (() => {').replace('const msg = ','throw new Error(label + ": " + (err?.message || err));\n    const msg = ')+`
const N={role:null,remote:{}};const $n=id=>document.getElementById(id);
function netClose(){} function netSend(){}
SFX.on=false;
const inputs=[{},{}];
function start(a,b){selectedId=a;startMatch('DUEL',b);p1.isBot=p2.isBot=true;inputs[0]={aim:0};inputs[1]={aim:Math.PI};}
function command(i,d){if(mode!=='DUEL'||!p1||!p2||![0,1].includes(i))return;const u=i===0?p1:p2;
if(d.t==='input')inputs[i]={x:clamp(safeNum(d.x),-1,1),y:clamp(safeNum(d.y),-1,1),aim:safeNum(d.aim,u.aim),hold:d.hold===true,atk:d.atk===true,at:performance.now()};
else if(d.t==='atk'){inputs[i].aim=safeNum(d.aim,u.aim);tryAttack(u);}
else if(d.t==='cast'&&Number.isInteger(d.slot)&&d.slot>=0&&d.slot<3){if(d.slot===0&&d.parryRelease===true)finishParry(u);else tryCastSkill(u,d.slot,d.hold===true,safeNum(d.aim,u.aim),d.medal);}}
let turn=0;
function tick(dt){if(mode!=='DUEL')return;dt=clamp(dt,.001,.05);roundTime+=dt;gFx.hitstop=0;
const aiLeft=()=>{ ${botLeft} }; const aiRight=()=>{ ${botRight} };
if(turn++%2===0){aiLeft();aiRight();}else{aiRight();aiLeft();}
`+script.slice(b,c+'          updateFx(gFx, dt);'.length)+`
// Browser ticks parry after all FX damage; this extracted server loop must do the same.
for(const f of [p1,p2])if(f.charId==='sang_hoang')tickParry(f,dt);
if(p1.hp<=0||p2.hp<=0)mode='END';}
function snapshot(){const fx={...gFx,iceQueue:[],particles:gFx.particles.slice(-12)};const clean=JSON.parse(JSON.stringify(fx,(k,v)=>v===p1?{netOwner:1}:v===p2?{netOwner:2}:typeof v==='function'?undefined:v));const art=(castArt.get(gFx)||[]).filter(v=>performance.now()-v.start<(v.slot===2?950:650)).map(v=>({...v,start:performance.now()-v.start}));function compact(p){const def=CHARS.find(c=>c.id===p.charId)||{};return Object.fromEntries(Object.entries(p).filter(([k,v])=>k==='charId'||v!==def[k]));}return {t:'state',a:compact(p1),b:compact(p2),fx:clean,art,obstacles,roundTime,ended:mode==='END'};}
return {ids:CHARS.map(c=>c.id),roster:CHARS.map(c=>({id:c.id,name:c.name})),start,command,tick,snapshot,summary:()=>({a:{id:p1.charId,hp:p1.hp,maxHp:p1.maxHp,x:p1.x,y:p1.y},b:{id:p2.charId,hp:p2.hp,maxHp:p2.maxHp,x:p2.x,y:p2.y},time:roundTime,ended:mode==='END'})};})();`;
const factory=new Function('document','window','Image','performance','setTimeout','Math',source);
const noop=()=>{};
function el(){return {style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},addEventListener:noop,appendChild:noop,prepend:noop,querySelector:()=>el(),getContext:()=>({}),getBoundingClientRect:()=>({width:800,height:450}),parentElement:{getBoundingClientRect:()=>({width:800,height:450})}};}
export function makeMatch(clock=()=>performance.now(),random=Math.random){const nodes=new Map(),document={getElementById:id=>{if(!nodes.has(id))nodes.set(id,el());return nodes.get(id);},createElement:el,querySelector:el,querySelectorAll:()=>[],documentElement:el,addEventListener:noop},window={innerWidth:800,innerHeight:450,devicePixelRatio:1,addEventListener:noop,matchMedia:()=>({matches:true,addEventListener:noop})};return factory(document,window,class {},{now:clock},noop,Object.assign(Object.create(Math),{random}));}

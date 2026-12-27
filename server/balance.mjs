// Fixed-seed, side-swapped duels. Use the same controls and 60 Hz tick as the Worker.
import {makeMatch} from './engine.mjs';
import assert from 'node:assert/strict';


const castRange = {ly_chan:[425,380,210],sang_hoang:[450,370,0],cao_viem:[420,350,195],
  khien:[210,285,165],dryada_solari:[380,320,310],zuika_yasumi:[410,270,270],
  ngo_tu_thanh:[175,330,415],bogdan:[175,340,250],kazane_arashi:[200,290,240],nicolas_bioscian:[600,550,245]};

function act(game,side,u,v,style,frame){
  const id=u.charId, aim=Math.atan2(v.y-u.y,v.x-u.x);
  const d=Math.hypot(v.x-u.x,v.y-u.y);
  const range=id==='sang_hoang'&&u.medal===1?140:u.atkRange;
  const keep=style==='kite'&&range>300;
  const step=d>range*.78?1:keep&&d<range*.58?-1:0;
  game.command(side,{t:'input',aim,x:step*Math.cos(aim),y:step*Math.sin(aim),atk:d<range});
  if(u.stunTimer>0||u.parryTimer>0)return;
  for(const slot of [2,0,1]){
    if(u.cds[slot]>.05||d>castRange[id][slot])continue;
    if(id==='nicolas_bioscian'&&(slot===0&&style==='tap'&&d>420||slot===1&&d<125))continue;
    if(id==='sang_hoang'&&(slot===2||slot===1&&style==='kite'))continue;
    if(id==='zuika_yasumi'&&slot===1&&u.waterRecast>0&&d>150)continue;
    const cost=u.skills[slot].mp;
    const free=id==='zuika_yasumi'&&(slot===1&&u.waterRecast>0||slot===2&&u.flood>0);
    if(u.mp<cost&&!free)continue;
    const hold=id==='nicolas_bioscian'?(slot===0&&style!=='tap'&&(d>420||frame%3!==0)&&u.mp>=21):style!=='tap'&&frame%3!==0&&u.mp>=Math.ceil(1.4*cost);
    game.command(side,{t:'cast',slot,aim,hold,medal:style==='tap'?1:2});
    break;
  }
}

function run(){
  let now=1000;
  const game=makeMatch(()=>now), ids=game.ids;
  assert.deepEqual(ids.toSorted(),Object.keys(castRange).sort());
  const totals=Object.fromEntries(ids.map(id=>[id,{win:0,margin:0,byStyle:{}}]));
  let count=0,timeout=0,seconds=0;
  for(const style of ['tap','mixed','kite']){
    for(const a of ids)for(const b of ids){
      if(a===b)continue;
      game.start(a,b);
      let s=game.observe();
      for(let frame=0;frame<450&&!s.ended;frame++){
        act(game,0,s.a,s.b,style,frame);
        act(game,1,s.b,s.a,style,frame);
        for(let j=0;j<12;j++){now+=1000/60;game.tick(1/60);}
        s=game.observe();
      }
      const hp=f=>(f.hp??f.maxHp)/f.maxHp;
      const margin=hp(s.a)-hp(s.b);
      assert(Number.isFinite(margin)&&Math.abs(margin)<=1);
      for(const [id,delta] of [[a,margin],[b,-margin]]){
        const row=totals[id];
        row.margin+=delta;
        const points=s.ended?Number(delta>0):.5;
        row.win+=points;
        row.byStyle[style]=(row.byStyle[style]||0)+points;
      }
      seconds+=s.roundTime;count++;if(!s.ended)timeout++;
      if(process.argv.includes('--detail'))console.log(style,a,b,margin.toFixed(2),s.roundTime.toFixed(1));
    }
  }
  const n=2*count/ids.length;
  console.log({count,timeout,meanSeconds:+(seconds/count).toFixed(1)});
  console.table(Object.fromEntries(ids.map(id=>{
    const row=totals[id];
    return [id,{...row.byStyle,points:row.win,marginPct:+(100*row.margin/n).toFixed(1)}];
  })));
}
const original=Math.random;
let seed=Number(process.env.VG_SEED||127);
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
try{run();}finally{Math.random=original;}

import assert from 'node:assert/strict';
import {makeMatch} from './engine.mjs';
import {makeMatch as generated} from './engine.gen.mjs';
const Z='zuika_yasumi',L='ly_chan',M=1.375;
const near=(x,y,t=.12)=>assert(Math.abs(x-y)<=t,`${x} != ${y}`);
for(const make of [makeMatch,generated]){
 function env(){
  let now=1000;const m=make(()=>now);m.start(Z,L);
  const s=()=>m.snapshot(),hp=f=>f.hp??f.maxHp;
  const step=(sec=1/60)=>{for(let i=0;i<Math.round(sec*60);i++){now+=1000/60;m.tick(1/60);}};
  const cast=(slot,hold=false)=>m.command(0,{t:'cast',slot,hold,aim:0});
  const approach=d=>{for(let i=0;i<350;i++){const {a,b}=s(),x=b.x-a.x,y=b.y-a.y,l=Math.hypot(x,y);if(l<=d){m.command(0,{t:'input',x:0,y:0,aim:0});step();return;}m.command(0,{t:'input',x:x/l,y:y/l,aim:0});step();}throw Error('approach failed')};
  return {m,s,hp,step,cast,approach};
 }
 let e=env();assert.equal(e.s().a.maxHp,3876);assert.equal(e.s().a.dmgMul,M);e.approach(145);let prev=e.s();e.m.command(0,{t:'atk',aim:0});near(e.hp(prev.b)-e.hp(e.s().b),49*M);
 e=env();e.approach(200);e.cast(1);assert(e.s().a.waterRecast>0);prev=e.s();e.cast(1);near(e.hp(prev.b)-e.hp(e.s().b),97*1.03*M);assert.equal(e.s().a.cds[1],12);
 e=env();e.approach(180);e.cast(2);assert(e.s().a.flood>0);e.step(3.05);prev=e.s();e.cast(2);near(e.hp(prev.b)-e.hp(e.s().b),103*M);e.step(12.1);near(e.s().a.cds[2],25.35,.35);
 console.log('Zuika V22.1 PASS: HP, attack, E recast damage, R dash damage and cooldown');
}

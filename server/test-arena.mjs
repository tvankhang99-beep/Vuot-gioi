import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeMatch} from './engine.mjs';
import {makeMatch as makeWorkerMatch} from './engine.gen.mjs';
import {GROUND} from '../tools/pixelfx-world.mjs';

const base = {ly_chan:1000,sang_hoang:980,cao_viem:980,khien:1180,dryada_solari:960,
  zuika_yasumi:950,ngo_tu_thanh:940,bogdan:1250,kazane_arashi:980,nicolas_bioscian:960};
const png = readFileSync(new URL('../assets/pixelfx/ground.png',import.meta.url));
const atlas = readFileSync(new URL('../assets/pixelfx/atlas.js',import.meta.url),'utf8');
assert.deepEqual(JSON.parse(atlas.split('window.PixelFXAtlas=')[1].split(';')[0]).ground, GROUND);
assert.equal(png.readUInt32BE(16),GROUND.w);
assert.equal(png.readUInt32BE(20),GROUND.h);

for (const create of [makeMatch,makeWorkerMatch]) {
  let now=1000;
  const game=create(()=>now);
  assert.deepEqual(game.ids.slice().sort(),Object.keys(base).sort());
  for(const id of game.ids){
    game.start(id,id);
    const {a,b,obstacles}=game.snapshot();
    for(const f of [a,b]){
      assert.equal(f.hp??f.maxHp,base[id]*4);
      assert.equal(f.maxHp,base[id]*4);
      assert(!obstacles.some(o=>Math.abs(o.x-f.x)<o.w/2+24 && Math.abs(o.y-f.y)<o.h/2+24));
    }
    assert.equal(a.x+b.x,2100);
    assert.equal(a.y+b.y,1230);
    assert.equal(b.x-a.x,680);
    assert.equal(new Set(obstacles.map(o=>o.id)).size,obstacles.length);
    for(const o of obstacles){
      assert(o.x>o.w/2 && o.x<2100-o.w/2 && o.y>o.h/2 && o.y<1230-o.h/2);
    }
  }
  // Move both players across the original bounds into the new side lanes.
  game.start('kazane_arashi','kazane_arashi');
  for(let i=0;i<240;i++){
    for(const side of [0,1])game.command(side,{t:'input',x:side?1:-1,y:0,aim:0});
    now+=1000/60;
    game.tick(1/60);
  }
  const {a,b}=game.snapshot();
  assert(Math.abs(a.x-34)<.01 && Math.abs(b.x-2066)<.01);
}
console.log('PASS: terrain, spawns, all ten HP totals and arena edges in both engines');

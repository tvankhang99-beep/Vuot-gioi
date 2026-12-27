import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {HEROES,W,H,COLS} from './pixelfx-heroes.mjs';
const base=process.argv[2];
const atlas=JSON.parse(readFileSync(new URL('../assets/pixelfx/atlas.js',import.meta.url),'utf8').match(/=(\{[\s\S]*\});/)[1]);
const sha=b=>createHash('sha256').update(b).digest('hex');
const total=new Set();
for(const id of Object.keys(HEROES)){
  const key='hero-'+id,path='assets/pixelfx/'+key+'.png',file=readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const width=file.readUInt32BE(16),height=file.readUInt32BE(20),bpp=file[25]===3?1:4;
  assert.equal(width,W*COLS);assert.equal(height,H*8);
  const meta=atlas[key];assert.equal(meta.w,W);assert.equal(meta.h,H);assert.equal(meta.cols,COLS);
  const parts=[];let alpha;
  for(let p=8;p<file.length;){const size=file.readUInt32BE(p),type=file.toString('ascii',p+4,p+8),data=file.subarray(p+8,p+8+size);if(type==='IDAT')parts.push(data);if(type==='tRNS')alpha=data;p+=size+12;}
  const raw=inflateSync(Buffer.concat(parts)),stride=width*bpp+1;
  assert.equal(raw.length,height*stride);
  for(let y=0;y<height;y++)assert.equal(raw[y*stride],0,'expected unfiltered generated PNG');
  for(let d=0;d<8;d++)for(let c=0;c<COLS;c++){
    let opaque=0,head=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const p=(d*H+y)*stride+1+(c*W+x)*bpp;
      if((bpp===4?raw[p+3]:alpha?.[raw[p]]??255)>0){opaque++;if(y<35)head++}
    }
    assert(opaque>100&&opaque<W*H*.7,`empty/invalid frame ${id} ${d} ${c}`);
  }
  const hash=sha(file);assert(!total.has(hash));total.add(hash);
  if(base){const r=await fetch(base.replace(/\/$/,'')+'/'+path+'?model=222',{signal:AbortSignal.timeout(25000)});assert(r.ok,path);assert.equal(sha(Buffer.from(await r.arrayBuffer())),hash,path+' differs');}
  console.log(id,8*COLS,'frames OK',base?'live SHA matches':'');
}
console.log(total.size*8*COLS,'frames checked in 10 distinct hero sheets.');

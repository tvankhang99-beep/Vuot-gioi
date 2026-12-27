// Rebuild the 10 hero sheets with their existing rigs, without external dependencies.
// Usage: node tools/build-hero-sheets.mjs [output-directory] [hero-id ...]
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync} from 'node:zlib';
import {skeleton} from './pixelfx-rig.mjs';
import {W,H,ANIMS,COLS,HEROES,drawHero} from './pixelfx-heroes.mjs';
function nicolasSkeleton(p){
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),lean=p.lean||0,cr=p.crouch||0;
  const at=(f,r,y)=>[f*c-r*s,y,f*s+r*c];
  const j={pelvis:at(lean*.25,0,-18+cr*.65),chest:at(lean,0,-29+cr),neck:at(lean,0,-34+cr)};
  for(const [side,k] of [['N',1],['F',-1]]){
    const fx=k>0?p.ffx??2:p.fbx??-2,fy=k>0?p.ffy??-4:p.fby??-4;
    j['hip'+side]=at(lean*.25,k*2.55,-17.5+cr*.65);
    j['knee'+side]=at((lean*.25+fx)*.53+2,k*2.6,(-17.5+cr*.65+fy)*.51);
    j['ankle'+side]=at(fx,k*2.6,fy);
    j['toe'+side]=at(fx+3,k*2.6,fy);
    const hx=k>0?p.fx??-3:p.bx??4,hy=k>0?p.fy??-16:p.by??-16;
    j['shoulder'+side]=at(lean,k*4.8,-27.7+cr);
    j['elbow'+side]=at((lean+hx)*.50-1.3,k*5.6,(-27.7+cr+hy)*.53);
    j['hand'+side]=at(hx,k*4.8,hy);
  }
  return {joints:j};
}
function png(w, h, px) {
  const crcT = png.t ??= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const chunk = (type, data) => { const b = Buffer.alloc(data.length + 12); b.writeUInt32BE(data.length); b.write(type, 4, "latin1"); data.copy(b, 8); let c = -1; for (let i = 4; i < data.length + 8; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); b.writeUInt32BE(~c >>> 0, data.length + 8); return b; };
  const u32 = new Uint32Array(px.buffer, px.byteOffset, w * h), count = new Map(), part = (c) => [c & 255, (c >> 8) & 255, (c >> 16) & 255, c >>> 24];
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 255) { const a = (px[i + 3] = Math.round(px[i + 3] / 24) * 24), m = a > 72 ? 0xf0 : 0xc0; for (let k = 0; k < 3; k++) px[i + k] = a ? (px[i + k] & m) | (~m & 0x3f) >> 1 : 0; }
  for (const c of u32) count.set(c, (count.get(c) ?? 0) + (c >>> 24 === 255 ? 4 : 1));
  const cols = [...count.keys()].sort((a, b) => count.get(b) - count.get(a)).slice(0, 256), keep = cols.map(part), pal = new Map(cols.map((c, i) => [c, i]));
  for (const c of count.keys()) if (!pal.has(c)) { const q = part(c); let best = 0, d = Infinity; keep.forEach((k, i) => { const e = (k[0] - q[0]) ** 2 + (k[1] - q[1]) ** 2 + (k[2] - q[2]) ** 2 + 2 * (k[3] - q[3]) ** 2; if (e < d) { d = e; best = i; } }); pal.set(c, best); }
  const raw = Buffer.alloc(h * (w + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = pal.get(u32[y * w + x]);
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("PLTE", Buffer.from(keep.flatMap((c) => c.slice(0, 3)))), chunk("tRNS", Buffer.from(keep.map((c) => c[3]))), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
function rgbaPng(w,h,px){
const crc=Uint32Array.from({length:256},(_,x)=>{for(let i=0;i<8;i++)x=(x&1)?0xedb88320^(x>>>1):x>>>1; return x});
function chunk(type,data){let b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length);b.write(type,4);data.copy(b,8);let v=-1;for(let i=4;i<8+data.length;i++)v=crc[(v^b[i])&255]^(v>>>8);b.writeUInt32BE((v^-1)>>>0,8+data.length);return b}
const ih=Buffer.alloc(13);ih.writeUInt32BE(w);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=6;
const raw=Buffer.alloc(h*(w*4+1));for(let y=0;y<h;y++)raw.set(px.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ih),chunk("IDAT",deflateSync(raw,{level:9})),chunk("IEND",Buffer.alloc(0))]);
}
const [out=fileURLToPath(new URL('../assets/pixelfx/',import.meta.url)),...ids]=process.argv.slice(2);
mkdirSync(out,{recursive:true});
for(const id of ids.length?ids:Object.keys(HEROES)){
  if(!HEROES[id])throw Error('Unknown hero '+id);
  const w=W*COLS,h=H*8,px=new Uint8ClampedArray(w*h*4),nicolas=id==='nicolas_bioscian';
  for(let d=0;d<8;d++){let c=0;for(const [a,n] of Object.entries(ANIMS))for(let i=0;i<n;i++)drawHero(nicolas?nicolasSkeleton:skeleton,id,a,i,d,px,c++*W,d*H,w);}
  writeFileSync(join(out,'hero-'+id+'.png'),nicolas?rgbaPng(w,h,px):png(w,h,px));
  console.log(id, w, h);
}

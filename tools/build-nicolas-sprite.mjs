// Stand-alone rig for Nicolas; uses the same pixel z-buffer renderer, 8 directions,
// animation table and atlas layout as the other heroes. No external art dependency.
import {readFileSync,writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {W,H,OX,OY,ANIMS,COLS,drawHero} from './pixelfx-heroes.mjs';
function skeleton(p){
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
const w=W*COLS,h=H*8,px=new Uint8ClampedArray(w*h*4);
for(let d=0;d<8;d++){let c=0;for(const [a,n] of Object.entries(ANIMS))for(let i=0;i<n;i++)drawHero(skeleton,'nicolas_bioscian',a,i,d,px,c++*W,d*H,w);}
const crc=Uint32Array.from({length:256},(_,x)=>{for(let i=0;i<8;i++)x=(x&1)?0xedb88320^(x>>>1):x>>>1; return x});
function chunk(type,data){let b=Buffer.alloc(12+data.length);b.writeUInt32BE(data.length);b.write(type,4);data.copy(b,8);let v=-1;for(let i=4;i<8+data.length;i++)v=crc[(v^b[i])&255]^(v>>>8);b.writeUInt32BE((v^-1)>>>0,8+data.length);return b}
const ih=Buffer.alloc(13);ih.writeUInt32BE(w);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=6;
const raw=Buffer.alloc(h*(w*4+1));for(let y=0;y<h;y++)raw.set(px.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
const dir=new URL('../assets/pixelfx/',import.meta.url);
writeFileSync(new URL('hero-nicolas_bioscian.png',dir),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));
const atlasFile=new URL('atlas.js',dir),old=readFileSync(atlasFile,'utf8'),atlas=JSON.parse(old.match(/=(\{[\s\S]*\});/)[1]);
atlas['hero-nicolas_bioscian']={w:W,h:H,ox:OX,oy:OY,cols:COLS,anims:ANIMS};
writeFileSync(atlasFile,old.slice(0,old.indexOf('window.PixelFXAtlas='))+'window.PixelFXAtlas='+JSON.stringify(atlas)+';\n');
console.log('Nicolas sprite:',w,h, '240 frames / 8 directions');

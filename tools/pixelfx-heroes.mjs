// Tướng pixel: khung xương và IK lấy từ pixelfx (skeleton), phần thịt/áo/vũ khí vẽ qua z-buffer nhìn chéo từ trên xuống.
// Mỗi tướng = 8 hàng hướng (E, SE, S, SW, W, NW, N, NE) x các cột khung hình trong ANIMS.
export const W = 80, H = 72, OX = 40, OY = 56, PITCH = 0.42;
export const ANIMS = { idle: 4, run: 8, atk: 5, cast: 4, charge: 2, hurt: 2, air: 2, ko: 3 };
export const COLS = Object.values(ANIMS).reduce((a, b) => a + b);

const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => mul(a, 1 / (len(a) || 1e-6));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const LIGHT = unit([-0.5, -0.78, 0.45]);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const mats = new Map();
const mat = (h) => { if (!mats.has(h)) { const b = rgb(h), dark = b[0] + b[1] + b[2] < 210, c = dark ? mix(b, [120, 120, 160], 0.16) : b; mats.set(h, [mix(c, dark ? [190, 190, 225] : [255, 246, 222], dark ? 0.36 : 0.3), c, mix(c, [28, 18, 58], 0.34), mix(c, [16, 10, 36], 0.6)]); } return mats.get(h); };

function pose(name, i) {
  const n = ANIMS[name], u = i / n, s = Math.sin(u * Math.PI * 2), c = Math.cos(u * Math.PI * 2);
  switch (name) {
    // Chạy: chân trụ đạp 40% nhịp, chân kia đá gót rồi đưa gối lên; giữa hai bước có lúc cả hai chân rời đất, tay đánh ngược chân.
    case "run": {
      const foot = (p) => { p %= 1; if (p < 0.4) return [9.5 - 47.5 * p, 0]; const k = (p - 0.4) / 0.6; return [-9.5 + 19 * k * k * (3 - 2 * k), Math.sin(Math.PI * Math.pow(k, 0.8)) * 9]; };
      const beat = Math.cos(4 * Math.PI * (u - 0.2)), hop = Math.max(0, -beat) * 2.2, [nx, ny] = foot(u), [ox, oy] = foot(u + 0.5), arm = (x) => [-x * 0.95 + 1, -18 - Math.max(0, -x) * 0.7];
      const [fx, fy] = arm(nx), [bx, by] = arm(ox);
      return { lean: 4.5, crouch: 1 + 1.6 * beat, ffx: nx, ffy: -4 - ny - hop, fbx: ox, fby: -4 - oy - hop, fx, fy: fy - hop, bx, by: by - hop, hy: 0.4, sweep: 0.8 + 0.12 * beat };
    }
    case "atk": return [
      { crouch: 3, lean: -3, fx: -10, fy: -29, bx: 8, by: -20, ffx: 5, fbx: -7, sweep: -2.0 }, { crouch: 4, lean: 3, fx: 8, fy: -28, bx: 3, by: -18, ffx: 9, fbx: -7, sweep: -0.7 },
      { crouch: 5, lean: 5, fx: 15, fy: -19, bx: -5, by: -18, ffx: 10, fbx: -8, sweep: 0.35 }, { crouch: 4, lean: 4, fx: 10, fy: -11, bx: -5, by: -17, ffx: 9, fbx: -7, sweep: 1.15 },
      { crouch: 2, lean: 1, fx: 3, fy: -14, bx: 2, by: -16, ffx: 5, fbx: -5, sweep: 0.7 }][i];
    case "cast": return [
      { crouch: 4, lean: -2, fx: -4, fy: -23, bx: 2, by: -23, ffx: 5, fbx: -6, sweep: -1.2 }, { crouch: 2, lean: 3, fx: 13, fy: -27, bx: 12, by: -26, ffx: 8, fbx: -7, sweep: -0.4 },
      { crouch: 3, lean: 4, fx: 14, fy: -25, bx: 13, by: -24, ffx: 9, fbx: -7, sweep: 0 }, { crouch: 2, lean: 1, fx: 7, fy: -19, bx: 6, by: -19, ffx: 5, fbx: -5, sweep: 0.4 }][i];
    case "charge": return { crouch: 5 + i, lean: -1, fx: 5, fy: -22 - i, bx: 5, by: -21 - i, ffx: 7, fbx: -7, sweep: -1.1 };
    case "hurt": return { crouch: 3 + i, lean: -5 - i, fx: -8, fy: -22, bx: 9, by: -25, ffx: 5, fbx: -7, hx: -1.5, sweep: 0.9 };
    case "air": return { crouch: 3, lean: 5, fx: -9, fy: -20 - i, bx: -6, by: -22 - i, ffx: -2, ffy: -7, fbx: -8, fby: -9, sweep: 0.6 };
    case "ko": return [{ crouch: 6, lean: -7, fx: -9, fy: -20, bx: 8, by: -24, ffx: 6, fbx: -5, sweep: 1 }, { crouch: 12, lean: -8, fx: -10, fy: -10, bx: 6, by: -12, ffx: 9, fbx: 3, fall: 0.55, sweep: 1.4 }, { crouch: 4, lean: 0, fx: -4, fy: -12, bx: 6, by: -14, ffx: 4, fbx: -4, fall: 1, sweep: 1.5 }][i];
    default: return { crouch: 1 + 0.6 * s, fx: -4, fy: -15.5 - 0.6 * s, bx: 6, by: -15.5 - 0.6 * s, ffx: 3, fbx: -3, sweep: 0.75 };
  }
}

// Hình dáng từng tướng: màu và các mảnh gắn thêm lên xương.
export const HEROES = {
  ly_chan: { hair: "#2e3448", skin: "#eec3a0", top: "#7d93a6", arm: "#7d93a6", fore: "#eec3a0", leg: "#566a80", shoe: "#e9ebee", wide: 1, vest: "#7a5a44" },
  sang_hoang: { hair: "#43307a", skin: "#f1ccb2", top: "#f3f1fa", arm: "#2b2142", fore: "#2b2142", leg: "#453163", shoe: "#eae6f4", wide: 1, jacket: "#2b2142", stripe: "#e9e4f7", weapon: "gun" },
  cao_viem: { hair: "#c62f35", skin: "#f1c7a4", top: "#5a5060", arm: "#5a5060", fore: "#e8e2de", leg: "#3a2f34", shoe: "#ece7e4", wide: 1, star: "#ffffff" },
  khien: { hair: "#22304a", skin: "#ecc3a2", top: "#39464a", arm: "#5d6d54", fore: "#3a4552", leg: "#2c333d", shoe: "#3a3f48", coat: "#5f7055", pads: "#a3b0bd", weapon: "shield", big: 1.1 },
  dryada_solari: { hair: "#ee5a24", skin: "#f3c6a2", top: "#a08a35", arm: "#f3c6a2", fore: "#f3c6a2", leg: "#f3c6a2", shoe: "#8a5a34", skirt: "#b8742c", skirt2: "#8c9a3a", braids: 1, slim: 1, flower: "#ffcf4a" },
  zuika_yasumi: { hair: "#e6eefb", skin: "#f5d3bc", top: "#f1f4fc", arm: "#3352ac", fore: "#e6ecfa", leg: "#f5d3bc", shoe: "#3b5ab4", shorts: "#f1f4fc", coat: "#3558b8", slim: 1, long: 1, weapon: "spear" },
  ngo_tu_thanh: { hair: "#30303e", skin: "#edc3a6", top: "#2f2f3d", arm: "#3c3c4d", fore: "#30303e", leg: "#363645", shoe: "#24242f", jacket: "#3c3c4d", collar: "#c8284a", streak: "#c9ccd8", weapon: "daggers" },
  bogdan: { hair: "#2c2e39", skin: "#d9ac8c", top: "#454557", arm: "#5b5a70", fore: "#3c3b4b", leg: "#383746", shoe: "#2b2a35", coat: "#5b5a70", fur: "#c9c7cf", beanie: "#33353f", beard: "#7b5b48", weapon: "scythe", big: 1.14 },
  nicolas_bioscian: { hair: "#a6b5a5", skin: "#f1c5b5", top: "#ececf0", arm: "#e4e5eb", fore: "#2b2832", leg: "#852842", shoe: "#2a2831", wide: 1, goggles: true, shortHair: true, goldTrim: true },
  kazane_arashi: { hair: "#d4dcff", skin: "#f6d6c4", top: "#eef2ff", arm: "#8fb0f2", fore: "#eef2ff", leg: "#f6d6c4", shoe: "#f2f5ff", skirt: "#86a8f0", skirt2: "#dfe8ff", slim: 1, long: 1, hat: "#a9c2fa", halo: "#8fd0ff", weapon: "saw" },
};

// Tay cầm đồ thì đánh ít lại khi chạy: khiên và súng giữ phía trước, vũ khí dài kéo sát người.
function held(h, anim, P) {
  if (anim !== "run") return P;
  if (h.weapon === "shield") { P.bx = 6 + P.bx * 0.15; P.by = -19 + (P.by + 19) * 0.3; }
  else if (h.weapon === "gun") { P.fx = 6 + P.fx * 0.25; P.fy = -20; }
  else if (h.weapon && h.weapon !== "daggers") { P.fx = -2 + P.fx * 0.45; P.fy = -16; }
  return P;
}

export function drawHero(skeleton, id, anim, frame, dir, out, ox, oy, stride) {
  const h = HEROES[id], P = held(h, anim, pose(anim, frame)), yaw = dir * Math.PI / 4, big = h.big ?? 1, slim = h.slim ? 0.84 : 1;
  const sk = skeleton({ ...P, yaw }).joints, t = (frame / ANIMS[anim]) * Math.PI * 2;
  const fwd = [Math.cos(yaw), 0, Math.sin(yaw)], right = [-Math.sin(yaw), 0, Math.cos(yaw)], up = [0, -1, 0];
  // Dáng chibi: chân ngắn lại, đầu to ra; ngã thì xoay cả người quanh gót.
  const J = {}, fall = P.fall ?? 0, fa = fall * 1.5;
  const lay = (p) => { if (!fall) return p; const f = dot(p, fwd), y = -p[1], r = dot(p, right); return add(add(mul(fwd, f * Math.cos(fa) - y * Math.sin(fa) + 6 * fall), mul(right, r)), [0, -(Math.max(0, y * Math.cos(fa) + f * Math.sin(fa)) + 2.5 * fall), 0]); };
  for (const [k, p] of Object.entries(sk)) J[k] = [p[0] * big, p[1] * 0.86 * big, p[2] * big];
  const laid = (p) => lay(p);
  const Z = new Float32Array(W * H).fill(-1e9), part = new Int16Array(W * H), tone = new Float32Array(W * H), col = new Array(W * H).fill(null), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
  let pid = 0;
  const proj = (p) => [p[0], p[1] * cp + p[2] * sp, p[2] * cp - p[1] * sp];
  const plot = (x, y, z, n, m, id2, glow) => { const X = OX + x, Y = OY + y; if (X < 1 || Y < 1 || X >= W - 1 || Y >= H - 1) return; const i = Y * W + X; if (z <= Z[i]) return; Z[i] = z; part[i] = id2; tone[i] = glow ? 1 : n; col[i] = m; };
  const ball = (p, r, m, id2 = pid, glow = 0) => { const q = proj(laid(p)); for (let y = Math.floor(q[1] - r); y <= Math.ceil(q[1] + r); y++) for (let x = Math.floor(q[0] - r); x <= Math.ceil(q[0] + r); x++) { const dx = x - q[0], dy = y - q[1], d = dx * dx + dy * dy; if (d > r * r) continue; const dz = Math.sqrt(r * r - d); plot(x, y, q[2] + dz, (dx * LIGHT[0] + dy * LIGHT[1] + dz * LIGHT[2]) / r, mat(m), id2, glow); } };
  const rod = (a, b, ra, rb, m, glow = 0) => { pid++; const n = Math.max(2, Math.ceil(len(sub(b, a)) / 0.45)); for (let k = 0; k <= n; k++) ball(add(a, mul(sub(b, a), k / n)), ra + (rb - ra) * k / n, m, pid, glow); };
  const at = (o, f, r, u) => add(o, add(add(mul(fwd, f), mul(right, r)), mul(up, u)));

  // Chân, giày
  const lw = (h.wide ? 1.25 : 1) * slim * big;
  for (const s of ["N", "F"]) {
    const hip = J["hip" + s], knee = J["knee" + s], ank = J["ankle" + s], toe = J["toe" + (s === "N" ? "N" : "F")] ?? ank;
    rod(hip, knee, 2.9 * lw, 2.3 * lw, h.shorts ?? h.leg); rod(knee, ank, (h.wide ? 2.5 : 1.9) * lw, (h.wide ? 2.7 : 1.5) * lw, h.leg);
    if (h.goldTrim) { rod(add(knee, mul(sub(ank,knee),.48)), ank,2.6,2.3,h.shoe); rod(at(ank,2.1,0,1.1),at(ank,1.8,0,4.2),.65,.65,"#cda568"); }
    if (h.long) rod(add(knee, mul(sub(ank, knee), 0.55)), ank, 1.9 * lw, 1.9 * lw, h.shoe);
    rod(at(ank, -0.8, 0, -0.6), at(ank, 3.4 * big, 0, -1), 1.9 * big, 1.6 * big, h.shoe); void toe;
  }
  // Thân
  const pelvis = J.pelvis, chest = J.chest, neck = J.neck;
  rod(pelvis, at(chest, 0, 0, -1), 3.1 * slim * big, 3.5 * slim * big, h.slim && id !== "kazane_arashi" ? h.skin : h.top);
  rod(at(chest, 0, -2.6 * slim * big, 0.6), at(chest, 0, 2.6 * slim * big, 0.6), 3.3 * slim * big, 3.3 * slim * big, h.top);
  if (h.jacket || h.vest) { const m = h.jacket ?? h.vest; for (const s of [-1, 1]) rod(at(chest, 1, s * 3.4, 2), at(pelvis, 0.8, s * 3.2, h.vest ? 4 : 0.5), 2.2, 2.2, m); rod(at(chest, -1.6, 0, 1.6), at(pelvis, -1.4, 0, 0.5), 3.2, 3.2, m); }
  if(h.goldTrim){rod(at(chest,3.5,-2.7,2.2),at(pelvis,3.3,1.1,1.4),1.2,1.1,"#81263e");rod(at(chest,0,-3.6,3.5),at(chest,0,3.6,3.5),.65,.65,"#d8b165");pid++;ball(at(chest,3.7,0,1),1.15,"#d9b76e",pid,1);ball(at(chest,4.3,0,1),.65,"#92364d");}
  if (h.star) { pid++; ball(at(chest, 3.7, 0, 0.2), 1.3, h.star, pid, 1); }
  if (h.id !== "x" && id === "sang_hoang") { pid++; rod(at(chest, 3.5, 0, 1.5), at(pelvis, 3.4, 0, 2.6), 0.6, 0.8, "#5b3fa8"); }
  rod(at(pelvis, 0, -1.6, 0.4), at(pelvis, 0, 1.6, 0.4), 3.2 * slim * big, 3.2 * slim * big, h.shorts ?? h.skirt ?? h.leg);
  // Áo choàng, váy: dải vải rủ quanh hông, đung đưa theo nhịp chạy
  const speed = anim === "run" || anim === "air" ? 1 : 0.25;
  if (h.coat || h.skirt) {
    const m = h.coat ?? h.skirt, n = 11, drop = h.coat ? 11 : 6.2, open = h.coat ? 0.95 : 0;
    for (let k = 0; k < n; k++) {
      const a = open + (k / (h.coat ? n - 1 : n)) * (Math.PI * 2 - open * 2), sway = Math.sin((anim === "run" ? 2 : 1) * t + k * 1.7) * (anim === "run" ? 1.5 : 0.9), r0 = 2.7 * slim * big, r1 = (h.coat ? 5.6 : 6.4) * slim * big;
      const f = Math.cos(a), r = Math.sin(a), back = speed * (f < 0.3 ? 4.5 : 1.2), top = at(pelvis, f * r0, r * r0, 1.6);
      rod(top, at(pelvis, f * r1 - back + sway * 0.4, r * r1 + sway * 0.5, -drop * big + speed * (f < 0 ? 2.4 : 0) + (k % 2 ? 0.9 : 0)), 1.9 * big, h.coat ? 1.5 : 1.8, h.skirt2 && k % 2 ? h.skirt2 : m);
    }
    if (h.coat) for (const s of [-1, 1]) rod(at(chest, 0.6, s * 3.2 * slim, 2.4), at(pelvis, 1, s * 3 * slim, 0), 2.2 * big, 2 * big, m);
    if (h.coat) rod(at(chest, -1.7, 0, 2), at(pelvis, -1.6, 0, 0), 3.2 * big, 3.1 * big, m);
  }
  // Tay
  for (const s of ["N", "F"]) {
    const sh = J["shoulder" + s], el = J["elbow" + s], hd = J["hand" + s];
    rod(sh, el, 2.3 * slim * big, 1.9 * slim * big, h.arm); rod(el, hd, (h.jacket || h.coat || h.long ? 2.1 : 1.6) * slim * big, 1.7 * slim * big, h.fore); pid++; ball(hd, 1.6 * big, h.skin);
    if (h.pads) { pid++; ball(at(sh, 0, 0, 0.8), 3.4, h.pads); }
    if (h.stripe) rod(add(sh, mul(sub(el, sh), 0.55)), add(sh, mul(sub(el, sh), 0.8)), 2.2, 2.2, h.stripe);
  }
  if (h.collar) rod(at(neck, -1.4, -2.6, -0.5), at(neck, -1.4, 2.6, -0.5), 1.9, 1.9, h.collar);
  if (h.fur) for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; pid = 900; ball(at(neck, Math.cos(a) * 3.8 - 0.4, Math.sin(a) * 5, -1.2 + (k % 2) * 0.6), 2.3, h.fur); }
  // Đầu, khuôn mặt và tóc riêng cho từng tướng. Tất cả hình khối vẫn đi qua
  // cùng z-buffer, cùng rig, 8 hướng; không ảnh dán 2D hay thay đổi hitbox.
  const hd = at(J.neck, 0.6 + (P.lean ?? 0) * 0.12, 0, 5.6 * big);
  const profiles = {
    // [chiều sâu đầu, nửa bề ngang, chiều cao, nửa hàm, độ rộng mắt, độ nhấc mắt]
    ly_chan:          [5.0,4.7,5.5,3.6,2.05,0.10],
    sang_hoang:       [5.1,4.5,5.8,3.25,2.0,0.20],
    cao_viem:         [5.0,4.8,5.35,3.8,2.15,0.0],
    khien:            [5.0,5.25,5.1,4.55,2.45,-0.05],
    dryada_solari:    [4.75,4.55,5.15,3.0,2.15,0.10],
    zuika_yasumi:     [4.7,4.4,5.35,2.95,2.05,0.20],
    ngo_tu_thanh:     [5.0,4.3,5.7,3.15,1.9,0.05],
    bogdan:           [5.3,5.55,5.4,4.75,2.5,-0.1],
    kazane_arashi:    [4.65,4.6,5.1,3.2,2.25,0.15],
    nicolas_bioscian: [4.8,4.35,5.65,3.15,1.95,0.05],
  };
  const [depth,width,height,jaw,eyes,eyeY] = profiles[id];
  // Ray/ellipsoid intersection in projected 3D. Axis transforms also account
  // for the existing KO fall so facial proportions survive every animation.
  const oval = (f,r,u,df,dr,du,m,group=1000,glow=0) => {
    const origin=at(hd,f,r,u),q=proj(laid(origin));
    const axes=[fwd,right,up].map(v=>{
      if(!fall)return proj(v);
      const f=dot(v,fwd),y=-v[1],r=dot(v,right);
      return proj(add(add(mul(fwd,f*Math.cos(fa)-y*Math.sin(fa)),mul(right,r)),[0,-(y*Math.cos(fa)+f*Math.sin(fa)),0]));
    });
    const inverse=[1/(df*df),1/(dr*dr),1/(du*du)];
    const A=(a,b)=>axes.reduce((sum,v,k)=>sum+v[a]*v[b]*inverse[k],0);
    const a00=A(0,0),a01=A(0,1),a02=A(0,2),a11=A(1,1),a12=A(1,2),a22=A(2,2),rad=Math.max(df,dr,du);
    for(let y=Math.floor(q[1]-rad);y<=Math.ceil(q[1]+rad);y++) for(let x=Math.floor(q[0]-rad);x<=Math.ceil(q[0]+rad);x++){
      const dx=x-q[0],dy=y-q[1],b=2*(a02*dx+a12*dy),c=a00*dx*dx+2*a01*dx*dy+a11*dy*dy-1,disc=b*b-4*a22*c;
      if(disc<0)continue;
      const dz=(-b+Math.sqrt(disc))/(2*a22),normal=unit([a00*dx+a01*dy+a02*dz,a01*dx+a11*dy+a12*dz,a02*dx+a12*dy+a22*dz]);
      plot(x,y,q[2]+dz,dot(normal,LIGHT),mat(m),group,glow);
    }
  };
  oval(-0.15,0,0.35,depth,width,height,h.skin);
  oval(0.9,0,-1.8,depth-0.65,jaw,height*0.66,h.skin);
  for(const side of [-1,1])oval(0.1,side*(width-0.15),-0.65,1.0,0.72,1.4,h.skin,1000);
  oval(depth-0.05,0,-1.0,0.65,0.65,0.95,h.skin,1000);
  const mass=(f,r,u,df,dr,du,m=h.hair)=>oval(f,r,u,df,dr,du,m,1001);
  // Tapered hair locks; each has a different direction, volume and end.
  const lock=(a,b,ra,rb,m=h.hair,bend=null)=>{
    const p0=at(hd,...a),p1=at(hd,...b),mid=bend?at(hd,...bend):mul(add(p0,p1),.5);
    const n=Math.max(5,Math.ceil(len(sub(p1,p0))*2));
    for(let k=0;k<=n;k++){const v=k/n,p=add(add(mul(p0,(1-v)**2),mul(mid,2*v*(1-v))),mul(p1,v*v));ball(p,ra+(rb-ra)*v,m,1001);}
  };
  // Distinct silhouettes: no shared spiky-hair template.
  switch(id){
    case 'ly_chan': // mềm, mái chải lệch, gáy gọn
      mass(-1.5,0,2.25,4.9,4.8,4.3);
      mass(1.2,0,4.05,3.6,4.4,2.45,'#353642');
      mass(-2.5,0,-.2,3.2,4.4,3.95);
      lock([-1.6,-2.8,4.8],[5.0,1.8,1.1],2.35,.55,'#393b47',[2,-1.9,4.9]);
      lock([-1.5,-.6,5.2],[4.2,4.1,2.0],1.7,.4,h.hair,[2.3,1.5,4.9]);
      lock([-2.5,3.2,3.6],[-2.5,4.5,-1.8],1.6,.65);
      lock([-1.6,-3.3,3.5],[1.2,-4.6,-.8],1.6,.5);
      lock([-2.7,-.5,4.9],[-4.4,-2.8,5.4],1.6,.45,'#454752');
      lock([-.7,-2.5,5.0],[2.1,-1.8,6.45],1.55,.45,'#53505a');
      break;
    case 'sang_hoang': // tím, mái xéo dài, hai lọn bật hướng đối nghịch
      mass(-1.9,0,2.6,4.7,4.65,4.4);
      mass(1.25,-.15,4.2,3.65,4.45,2.6,'#513783');
      mass(-2.9,0,-.35,3.35,4.35,3.7);
      lock([-1.1,1.4,5.5],[5.6,-2.8,.05],2.25,.45,'#513783',[2.3,.2,5.4]);
      lock([-1.4,-.6,5.8],[3.8,-4.4,3.0],1.9,.35,'#71519c',[1,-3.0,5.9]);
      lock([-2.5,2.4,5.1],[-4.7,5.7,5.6],1.8,.25);
      lock([-1.8,1.3,6.3],[.1,3.0,8.1],1.5,.3,'#5b438f');
      lock([-3.0,-2.4,3.3],[-6.1,-3.9,1.1],1.8,.30);
      lock([.4,3.65,3.0],[1.9,4.6,-1.7],1.55,.5);
      lock([.1,-2.45,5.6],[3.9,-4.8,5.0],1.8,.35,'#65478d');
      break;
    case 'cao_viem': // đỏ lửa, các ngọn mái hướng ra sau/chéo lên
      mass(-1.6,0,2.5,4.9,4.8,4.1);
      mass(1.15,0,3.8,3.6,4.45,2.35,'#c83236');
      mass(-2.8,0,-.2,3.6,4.6,3.8);
      for(const [a,b,s,m] of [
        [[-1,-2.4,4.4],[-5.6,-4.4,7.9],2.1,'#d74642'],
        [[.2,-.9,4.9],[-3.0,-.8,9.1],2.0,'#e24a40'],
        [[1,1.3,4.7],[-1.0,3.6,8.6],1.9,'#dd3a34'],
        [[-1.5,2.9,3.8],[-5.5,5.3,4.6],1.8,h.hair],
        [[1.2,-2.7,4.2],[4.8,-3.6,1.6],1.7,h.hair],
        [[2.5,1.8,3.7],[4.9,3.7,2.3],1.5,'#b42a38'],
        [[-3.1,-1.9,1.7],[-6.15,-3.2,-.6],1.8,'#9c2834'],
      ])lock(a,b,s,.25,m);
      break;
    case 'khien': // vuông, tóc ngắn quân sự, phần trán và tai rõ hơn
      mass(-1.0,0,2.5,4.75,5.1,3.25);
      mass(-2.7,0,-.1,3.15,4.65,3.1);
      for(const r of [-3.2,-1.0,1.25,3.2])lock([-2.6,r,3.9],[3.2,r+.45,4.05],1.75,.85,r<0?'#334561':h.hair);
      lock([-.75,-4.1,2.8],[.5,-4.9,.25],1.2,.55);
      lock([-.75,4.1,2.8],[.5,4.9,.25],1.2,.55);
      break;
    case 'dryada_solari': // cam đồng, tóc tầng dài tách thành hai bím và bông hoa
      mass(-1.9,0,2.5,4.7,4.6,4.4);
      mass(1.05,0,3.9,3.45,4.2,2.5,'#e95b25');
      mass(-3.0,0,-.9,3.55,4.35,4.3);
      lock([-.5,-1.7,5.7],[4.65,-3.6,.8],2.05,.45,'#f27a31',[2.6,-2.4,4.8]);
      lock([-.4,1.1,5.5],[4.6,3.7,1.2],2.05,.4,'#ec6326',[2.8,2.1,4.6]);
      for(const s of [-1,1]){
        lock([-1.8,s*3.4,3.6],[-4.2-speed*2,s*5.4,-4.8],2.4,.7,'#c64b20',[-2,s*5.0,-1]);
        for(let k=0;k<5;k++){pid=1001;ball(at(hd,-.6-speed*k*.85,s*(4.25+k*.40),-1.7-k*1.95),1.65-k*.16,k===4?h.flower:k%2?'#d24b1e':h.hair,pid);}
      }
      pid=1004;ball(at(hd,1.3,-3.7,3.9),1.85,'#ff7a3a',pid);ball(at(hd,2,-4.0,4.3),.85,h.flower,pid,1);
      break;
    case 'zuika_yasumi': // bạc xanh, mái rủ nhẹ; các đuôi tóc thuôn xanh nước
      mass(-1.8,0,2.2,4.75,4.5,4.05);
      mass(1.2,0,3.9,3.4,4.05,2.4,'#e6eefb');
      mass(-3.3,0,-.5,3.2,4.3,4.6);
      lock([-.75,-1.3,5.1],[4.5,-3.8,-.4],2.15,.35,'#f2f4ff',[2.7,-2.3,4.6]);
      lock([-.8,.6,5.25],[4.6,3.4,1.3],2,.35,'#dee8fb',[2.5,2.0,4.5]);
      lock([-2.1,0,4.9],[-3.6,-.2,7.7],1.25,.18,'#f5f7ff');
      for(const s of [-1,1]){
        const tail=[-4.8-speed*2,s*4.1,-7.9+Math.sin(t+s)*.55];
        lock([-2.0,s*3.1,2.0],tail,2.4,.45,'#e5edff',[-4.1,s*4.3,-2.9]);
        lock([-3.4-speed,s*3.9,-3.2],tail,1.52,.42,'#a4c8ed');
        lock([.7,s*3.8,2.6],[1.1-speed,s*4.2,-3.9],1.65,.35,'#d2e4f8');
      }
      lock([-3,0,.5],[-6-speed*2,0,-7.0],2.4,.5,'#c1d9f4');
      break;
    case 'ngo_tu_thanh': // đen dài bên gáy, mái bất đối xứng có vệt bạc
      mass(-1.9,0,2.55,4.7,4.45,4.5);
      mass(1.15,0,4.2,3.55,4.05,2.6,'#30303e');
      mass(-3,0,-.4,3.4,4.1,4.5);
      lock([-1.35,-1.8,5.5],[5.45,2.55,-1.1],2.45,.45,'#3b3b49',[2.1,-.6,4.7]);
      lock([-1.6,-2.55,5.25],[4.4,-3.4,1.5],1.8,.3,'#30303e',[2.4,-2.5,3.9]);
      lock([.1,-1.3,6.45],[5.25,1.75,2.1],1.3,.4,h.streak,[3.7,-.25,5.75]);
      lock([-2.45,1.3,5.9],[.5,2.8,7.4],1.35,.25,'#51515f');
      lock([-3.7,1.7,4.0],[-6.5,3.6,3.4],1.75,.25);
      lock([-2.5,-3.1,2.3],[-4.4,-4.65,-3.3],1.85,.35);
      break;
    case 'bogdan': // trưởng thành, hàm rộng, râu và mũ len có gân
      mass(-2.0,0,.9,4.55,5.05,4.4);
      oval(-.9,0,3.55,5.4,5.9,4.1,h.beanie,1002);
      for(let k=0;k<16;k++){const a=2*Math.PI*k/16;pid=1003;ball(at(hd,Math.cos(a)*5.05-.5,Math.sin(a)*5.35,2.2),1.00,k%2?'#4f5460':'#373947',pid);}
      for(const s of [-1,1]){
        lock([2.1,s*3.9,-.7],[3.35,s*2.9,-3.6],1.2,.75,h.beard);
        oval(2.45,s*2.5,-2.6,2.6,2.15,2.0,h.beard,1004);
      }
      oval(3.25,0,-3.65,2.5,3.6,1.95,'#684b40',1004);
      oval(4.9,0,-2.0,1.0,2.4,.65,'#725145',1004);
      break;
    case 'kazane_arashi': // xanh tím, tóc bob cong bên tai, giữ mũ và vòng sáng
      mass(-2,0,1.8,4.7,4.6,4);
      mass(-3,0,-.1,3.3,4.55,4.45);
      for(const s of [-1,1]){
        lock([-1.4,s*3.0,2.4],[-4.4-speed,s*5.0,-4.9],2.35,.45,'#bfcdf9',[-2.0,s*5.5,-.5]);
        lock([.4,s*3,2.7],[2.1,s*4.3,-2.9],1.65,.35,'#dfe8ff');
      }
      lock([.1,-.5,4.6],[4.5,-2.5,1.3],1.65,.35,'#c6d6ff');
      lock([-1.1,1.5,4.1],[4.6,2.8,2.0],1.55,.4,'#aab9ee');
      oval(-.65,0,4.35,5.35,5.3,2.55,h.hat,1002);
      for(let k=0;k<14;k++){const a=k/14*Math.PI*2;pid=1003;ball(at(hd,Math.cos(a)*5.1-.5,Math.sin(a)*5.1,3.45),.8,'#748edc',pid);}
      for(const s of [-1,1])rod(at(hd,-.3,s*4.65,3.8),at(hd,-3.1,s*6.65,6.0),1.40,.6,'#f4f6ff');
      for(let k=0;k<28;k++){const a=k/28*Math.PI*2;pid=1005;ball(at(hd,Math.cos(a)*4.2-1,Math.sin(a)*4.2,11),.7,h.halo,pid,1);}
      break;
    case 'nicolas_bioscian': // gọn, xám xanh, rẽ ngôi; kính nghiên cứu đồng trên trán
      mass(-1.65,0,2.25,4.65,4.4,3.55);
      mass(.55,0,4.2,3.8,4.15,2.5,'#a9b7a5');
      lock([-2.5,-.8,5.15],[.0,-1.6,6.85],1.7,.7,'#b7c5b1');
      mass(-2.65,0,-.25,3.15,4.1,3.4,'#879988');
      lock([-.9,-2.7,4.45],[3.9,1.1,2.85],1.8,.45,'#b7c2b0',[1.8,-1.8,4.6]);
      lock([-1.7,-.7,4.8],[2.8,3.1,3.2],1.45,.35,'#a9b7a5',[.7,1.4,4.8]);
      for(const s of [-1,1])lock([-1.4,s*3.4,2.55],[-.2,s*4.25,-.25],1.2,.45,'#798d81');
      rod(at(hd,-1.65,-4.15,4.75),at(hd,-1.65,4.15,4.75),.65,.65,'#6c5141');
      for(const s of [-1,1]){
        oval(2.0,s*2.5,5.05,1.65,1.9,1.7,'#d4a65d',1006);
        oval(3.05,s*2.5,5.2,.85,1.35,1.12,'#a83e68',1007);
        pid=1008;ball(at(hd,3.75,s*2.5-.3,5.65),.45,'#f0b5ca',pid,1);
      }
      break;
  }
  // Vũ khí
  const hand = J.handN, off = J.handF, sw = P.sweep ?? 0.7, ax = add(mul(fwd, Math.cos(sw)), mul(up, -Math.sin(sw))), axR = unit(add(ax, mul(right, 0.12)));
  const along = (o, d) => add(o, mul(axR, d)), side = unit(cross(axR, right));
  if (h.weapon === "gun") { const g = unit(add(fwd, mul(up, anim === "idle" || anim === "run" ? -0.5 : 0))); rod(hand, add(hand, mul(g, 7.5)), 1.6, 1.3, "#6b4bb8"); rod(add(hand, mul(g, 6)), add(hand, mul(g, 8.5)), 0.9, 0.9, "#c79bff", 1); rod(hand, at(hand, -0.4, 0, -2.4), 1.2, 1.1, "#2b2142"); }
  if (h.weapon === "shield") { const c = at(off, 3.2, 0.6, 1.5), f = unit(add(fwd, mul(up, 0.12))), u2 = unit(sub(up, mul(f, dot(up, f)))), r2 = cross(f, u2);
    pid = 800; for (let a = -9; a <= 9; a += 0.6) for (let b = -10.5; b <= 10.5; b += 0.6) { const e = Math.max(Math.abs(a) / 8.4, (Math.abs(a) * 0.5 + Math.abs(b)) / 10.6); if (e > 1) continue; const rim = e > 0.8 || Math.abs(Math.abs(a) * 1.15 - Math.abs(b)) < 0.8; ball(add(c, add(add(mul(r2, a), mul(u2, b)), mul(f, (1 - e) * 1.6))), 0.9, rim ? "#aab6c6" : "#33405a", rim ? 801 : 800); }
    pid = 802; for (let b = -3.4; b <= 3.4; b += 0.5) ball(add(c, add(mul(u2, b), mul(f, 2.4))), Math.max(0.6, 2 - Math.abs(b) * 0.45), "#7fe0ff", 802, 1); }
  if (h.weapon === "spear") { rod(along(hand, -13), along(hand, 14), 0.75, 0.75, "#33448c"); rod(along(hand, 13), along(hand, 21), 2, 0.4, "#dbe8ff"); pid++; ball(along(hand, 12.6), 1.5, "#e8b84a"); }
  if (h.weapon === "daggers") for (const [o, k] of [[hand, 1], [off, -0.7]]) { const d = unit(add(mul(fwd, Math.cos(sw * k)), mul(up, -Math.sin(sw * k)))); rod(o, add(o, mul(d, 2.4)), 1, 1, "#1b1b24"); rod(add(o, mul(d, 2.4)), add(o, mul(d, 9)), 1.25, 0.35, "#ff5a72"); }
  if (h.weapon === "scythe") { rod(along(hand, -9), along(hand, 14), 0.95, 0.95, "#6d5646"); let a = along(hand, 13.5); for (let k = 1; k <= 7; k++) { const u = k / 7, b = add(along(hand, 13.5 - u * u * 6.5), mul(side, -u * 11)); rod(a, b, 2.1 * (1 - u) + 0.6, 2.1 * (1 - u) + 0.3, k > 3 ? "#c8e8ff" : "#8ca6bf"); a = b; } rod(along(hand, 13.5), add(along(hand, 14), mul(side, 4)), 1.5, 0.6, "#8ca6bf"); }
  if (h.weapon === "saw") { rod(along(hand, -2.5), along(hand, 3), 1.2, 1.2, "#f2f5ff"); rod(along(hand, 3), along(hand, 16), 2.7, 2.2, "#6f95f2"); for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { pid = 700; ball(add(along(hand, 4 + k * 2), mul(side, s * 2.8)), 0.8, "#ffffff"); } pid++; ball(along(hand, 3.6), 2.6, "#3f66d8"); for (const s of [-1, 1]) rod(along(hand, 2), add(along(hand, -2.5), mul(right, s * 5)), 1.5, 0.6, "#ffffff"); }

  // Tô phẳng 4 bậc sáng, đường mực giữa các mảnh, viền ngoài một điểm ảnh
  const put = (i, c) => { const d = ((oy + (i / W | 0)) * stride + ox + (i % W)) * 4; out[d] = c[0]; out[d + 1] = c[1]; out[d + 2] = c[2]; out[d + 3] = 255; };
  const lv = (i) => { const v = tone[i]; return v > 0.78 ? 0 : v > 0.3 ? 1 : v > -0.12 ? 2 : 3; };
  const INK = [20, 14, 30];
  for (let i = W; i < W * H - W; i++) {
    if (col[i]) {
      let ink = false, votes = [0, 0, 0, 0], same = false;
      for (const d of [-1, 1, -W, W]) { const j = i + d; if (!col[j]) continue; if (part[j] !== part[i] && Z[j] - Z[i] > 2.6) ink = true; if (part[j] === part[i]) { votes[lv(j)]++; if (lv(j) === lv(i)) same = true; } }
      const l = !same && votes.some(Boolean) ? votes.indexOf(Math.max(...votes)) : lv(i);
      put(i, ink ? mix(col[i][3], INK, 0.55) : col[i][l]);
    } else if (col[i - 1] || col[i + 1] || col[i - W] || col[i + W]) put(i, INK);
  }
  // Chi tiết mặt raster theo độ sâu: không vẽ mắt xuyên qua tóc hoặc phụ kiện.
  if (fwd[2] > -0.5 && !fall) {
    const iris={ly_chan:[59,58,71],sang_hoang:[139,92,246],cao_viem:[186,68,47],khien:[68,100,136],dryada_solari:[66,151,57],zuika_yasumi:[52,128,220],ngo_tu_thanh:[230,40,70],bogdan:[88,102,115],kazane_arashi:[92,115,221],nicolas_bioscian:[82,119,110]};
    const facePixel=(f,r,u,color)=>{
      const q=proj(at(hd,f,r,u)),X=Math.round(OX+q[0]),Y=Math.round(OY+q[1]),i=Y*W+X;
      if(X<1||X>=W-1||Y<1||Y>=H-1||part[i]!==1000||q[2]<Z[i]-1.65)return;
      put(i,color);
    };
    for(const side of [-1,1]){
      const f=depth*Math.sqrt(1-(eyes/width)**2)+.3;
      facePixel(f,eyes*side,eyeY,[27,20,34]);
      facePixel(f,eyes*side,eyeY-.95,anim==="hurt"?[27,20,34]:(id==="zuika_yasumi"&&side===1?[205,169,64]:iris[id]));
      const severe=['cao_viem','khien','ngo_tu_thanh','bogdan'].includes(id);
      facePixel(f-.1,(eyes+(severe?.4:0))*side,eyeY+1.35,severe?[49,33,43]:[80,59,63]);
    }
    if(id!=='bogdan')facePixel(depth-.05,0,-2.75,[123,77,70]);
  }
}

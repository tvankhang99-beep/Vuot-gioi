// Nền sân và vật thể nhìn chéo từ trên xuống, dùng nhiễu và bảng màu của pixelfx.
// 1 điểm ảnh = 2 đơn vị thế giới; trục y của sân bị nén theo tilt (index.html dùng đúng hằng này).
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const layout = JSON.parse(html.match(/const ARENA_LAYOUT = (\{[\s\S]*?\});/)[1]);
const { width: WW, height: WH, cabins, spawnOffset, riverRise, riverWidth } = layout;
const CX = WW / 2, CY = WH / 2, INK = [20, 14, 30];
export const GROUND = { x: -700, y: -1000, w: Math.ceil((WW + 1400) / 2), h: Math.ceil((WH + 2000) * .78 / 2), s: 2, tilt: 0.78 };
const river = x => CY + riverRise * Math.sin(2 * Math.PI * x / WW);
const courtDistance = (x, y) => Math.hypot(Math.max(0, Math.abs(x - CX) - 410), Math.max(0, Math.abs(y - CY) - 225));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), ramp = (s) => s.split(" ").map((h) => rgb("#" + h));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (a, b) => ((a % b) + b) % b;

const WOOD = ramp("2c1a16 4a2c20 6d4229 90603a b28552 d6b07a"), ROOF = ramp("1e2233 2d3348 414a64 5a6684 7988a6 a3b2c8"), ROCK = ramp("22242f 363a4a 4d5468 6b7489 8f9aae bcc7d4");
const MOSS = ramp("1c3324 2b4c2e 44703a 6b9a48 a0c868"), LEAF = ramp("12261f 1c3d2c 2a5a38 3f7d42 66a34c a2cc62"), BLOOM = ramp("173324 24563a 389050 5fc065 a6e878 f4ffc0"), DIRT = ramp("2a1c18 453026 654838 86644a a8835e ccaa7e");

// Bộ dựng khối nhỏ: mỗi mảnh ghi vào z-buffer rồi viền mực như tướng.
function scene(w, h, ox, oy) {
  const Z = new Float32Array(w * h).fill(-1e9), P = new Int32Array(w * h), C = new Array(w * h).fill(null), S = new Uint8Array(w * h);
  let part = 0;
  const put = (x, y, z, c) => { const X = Math.round(ox + x), Y = Math.round(oy + y * 0.78 - z * 0.9), d = y * 0.62 + z * 0.78; if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) return; const i = Y * w + X; if (d >= Z[i]) { Z[i] = d; C[i] = c; P[i] = part; } };
  const api = {
    put, next: () => ++part,
    shadow(rx, ry, dx = 5, dy = 2) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) { const X = Math.round(ox + x + dx), Y = Math.round(oy + y + dy); if (X >= 0 && Y >= 0 && X < w && Y < h) S[Y * w + X] = 1; } },
    ball(x, y, z, r, R, hard = 0) { const cy = y * 0.78 - z * 0.9; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const q = u * u + v * v; if (q > r * r) continue; const n = Math.sqrt(r * r - q) / r, l = (-u * 0.5 - v * 0.8) / r + n * 0.45 + hard, X = Math.round(ox + x + u), Y = Math.round(oy + cy + v), d = y * 0.62 + z * 0.78 + n * r; if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) continue; const i = Y * w + X; if (d < Z[i]) continue; Z[i] = d; P[i] = part; C[i] = R[clamp(Math.round((l + 0.75) * (R.length - 1) / 1.75), 1, R.length - 1)]; } },
    // hộp: chỉ mặt trước và mặt trên nhìn thấy được
    box(x0, x1, y0, y1, z0, z1, front, top) { part++; for (let z = z0; z <= z1; z += 0.5) for (let x = x0; x <= x1; x++) put(x, y1, z, front(x - x0, z - z0, x1 - x0, z1 - z0)); part++; for (let y = y0; y <= y1; y += 0.5) for (let x = x0; x <= x1; x++) put(x, y, z1, top(x - x0, y - y0, x1 - x0, y1 - y0)); },
    done() { const px = new Uint8ClampedArray(w * h * 4), set = (i, c, a = 255) => { px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = a; };
      for (let i = 0; i < w * h; i++) { if (C[i]) { let ink = false; for (const d of [-1, 1, -w, w]) { const j = i + d; if (C[j] && P[j] !== P[i] && Z[j] - Z[i] > 3) ink = true; } set(i, ink ? C[i].map((v, k) => Math.round(v * 0.45 + INK[k] * 0.55)) : C[i]); } else if ((i % w && C[i - 1]) || C[i + 1] || C[i - w] || C[i + w]) set(i, INK); else if (S[i]) set(i, [12, 14, 34], 96); }
      return { w, h, ox, oy, px }; },
  };
  return api;
}

export function drawProps(core) {
  const out = {}, H = (...n) => (core.hash(...n) % 1000) / 1000, N = (x, y, s, o = 3) => 0.5 + core.fbm(x, y, s, o) * 0.8;
  const planks = (R, seed) => (u, v, w, h) => { const row = Math.floor(v / 5), e = mod(v, 5) < 1; return e ? R[1] : u < 1 || u > w - 1 ? R[1] : H(row, seed, Math.floor((u + row * 7) / 13)) > 0.86 && mod(u + row * 7, 13) < 1 ? R[1] : R[2 + (H(row, seed) > 0.5 ? 1 : 0) + (mod(v, 5) > 3.9 ? 1 : 0)]; };

  const cabin = (hurt) => { const s = scene(80, 88, 38, 66), L = 27, D = 15, HT = 19; s.shadow(33, 17, 6, 2);
    s.box(-L, L, -D, D, 0, HT, (u, v, w, h) => { const door = u > 21 && u < 33 && v < 14, frame = u > 19 && u < 35 && v < 16, win = (u > 5 && u < 15 || u > 39 && u < 49) && v > 6 && v < 14, wf = (u > 3 && u < 17 || u > 37 && u < 51) && v > 4 && v < 16; if (door) return u === 31 || v > 12.5 ? WOOD[0] : u === 30 && Math.abs(v - 6) < 1 ? rgb("#ffd36b") : WOOD[mod(u, 4) < 1 ? 0 : 1]; if (win) return hurt && u < 20 ? INK : Math.abs(u - 10) < 1 || Math.abs(u - 44) < 1 || Math.abs(v - 10) < 0.6 ? WOOD[1] : v > 10 ? rgb("#ffe7a0") : rgb("#ffc45e"); if (frame || wf) return WOOD[4]; return planks(WOOD, 3)(u, v, w, h); }, () => WOOD[1]);
    const mid = -2, rh = 15; s.next();
    for (let k = 0; k <= 1; k += 0.02) for (let x = -L - 4; x <= L + 4; x++) { const v = k * 24, row = Math.floor(v / 4), edge = mod(v, 4) < 1.1, j = mod(x + (row % 2) * 4, 8) < 1; if (hurt && Math.hypot((x - 11) / 1.3, v - 12) < 6 + H(x, row) * 2) continue; const moss = N(x / 9, v / 9, 5) > 0.63; s.put(x, D + 4 + (mid - D - 4) * k, HT - 2 + (rh + 2) * k, k > 0.95 ? ROOF[5] : moss ? MOSS[edge || j ? 1 : 2 + (H(x, row) > 0.7 ? 1 : 0)] : ROOF[edge ? 1 : j ? 2 : 3 + (H(Math.floor((x + (row % 2) * 4) / 8), row) > 0.6 ? 1 : 0)]); }
    s.next(); for (let k = 0; k <= 1; k += 0.03) for (let x = -L - 4; x <= L + 4; x++) s.put(x, mid + (-D - 4 - mid) * k, HT + rh - (rh + 2) * k, ROOF[2]);
    s.box(12, 18, -7, -2, HT + 6, HT + 21, (u, v) => ROCK[mod(v, 4) < 1 || mod(u + (Math.floor(v / 4) % 2) * 3, 6) < 1 ? 1 : 3], (u, v) => (u > 1 && u < 5 && v > 1 && v < 4 ? INK : ROCK[4]));
    return s.done(); };
  out.cabin = cabin(false); out.cabinHurt = cabin(true);
  { const s = scene(80, 60, 38, 38); s.shadow(31, 15, 3, 1); for (let i = 0; i < 46; i++) { s.next(); const x = (H(i, 1) - 0.5) * 50, y = (H(i, 2) - 0.5) * 26, a = H(i, 3) * 3.1, l = 4 + H(i, 4) * 7, z = H(i, 5) * 5, R = i % 4 === 0 ? ROOF : i % 7 === 0 ? ROCK : WOOD; for (let k = -l; k <= l; k += 0.5) for (let j = 0; j < 3; j++) s.put(x + Math.cos(a) * k, y + Math.sin(a) * k, z + j * 0.8, R[j === 2 ? 4 : 2 + (i % 2)]); } out.cabinDead = s.done(); }
  { const s = scene(36, 44, 16, 30), f = (u, v, w, h) => (u < 3 || u > w - 3 || v < 3 || v > h - 3 ? WOOD[u < 1 || v < 1 ? 2 : v > h - 1.5 ? 5 : 4] : Math.abs(u - (v / h) * w) < 2 ? WOOD[4] : WOOD[mod(u, 5) < 1 ? 1 : 2]); s.shadow(12, 9, 4, 1); s.box(-10, 10, -10, 10, 0, 17, f, (u, v, w, h) => (u < 2 || u > w - 2 || v < 2 || v > h - 2 ? WOOD[5] : mod(v, 5) < 1 ? WOOD[2] : WOOD[4])); out.crate = s.done(); }
  { const s = scene(56, 56, 26, 36); s.shadow(22, 12, 4, 2); for (const [x, y, z, r] of [[0, 0, 11, 17], [-9, 4, 6, 11], [10, 3, 7, 12]]) s.ball(x, y, z, r, ROCK); const b = s.done(); for (let i = 0; i < b.w * b.h; i++) if (b.px[i * 4 + 3] === 255) { const x = i % b.w, y = (i / b.w) | 0, n = N(x / 7, y / 7, 9), up = clamp((22 - y) / 16, -0.6, 0.6); if (n + up * 0.55 > 0.66 && b.px[i * 4] > 30) { const t = clamp(Math.floor((b.px[i * 4] - 34) / 34), 0, 4); b.px.set(MOSS[t], i * 4); } else if (N(x / 4, y / 9, 31, 2) > 0.7) b.px.set(ROCK[1], i * 4); } out.stone = b; }
  const tree = (R, seed, w, h, balls, trunk, bloom) => { const s = scene(w, h, w >> 1, h - 14); s.shadow(w * 0.36, w * 0.17, 5, 2); s.next(); for (let z = 0; z < trunk; z += 0.5) { const r = 3.4 + (z < 5 ? (5 - z) * 0.7 : 0) + (w > 90 ? 3 : 0); for (let x = -r; x <= r; x += 0.5) s.put(x + Math.sin(z * 0.2) * 1.2, Math.sqrt(Math.max(0, r * r - x * x)) * 0.8, z, WOOD[x < -r * 0.4 ? 4 : x > r * 0.35 ? 1 : mod(Math.round(x * 2 + z), 5) < 1 ? 2 : 3]); }
    for (let i = 0; i < balls; i++) { s.next(); const a = i * 2.4 + seed, q = Math.sqrt(i / balls), rr = (w / 2 - 14) * q; s.ball(Math.cos(a) * rr, Math.sin(a) * rr * 0.5 + 1, trunk + 8 + (1 - q) * (h - trunk) * 0.42 + H(i, seed) * 5, 9 + H(i, seed, 2) * 5, R); }
    const t = s.done(); for (let i = 0; i < t.w * t.h; i++) { const p = i * 4; if (t.px[p + 3] !== 255) continue; const x = i % t.w, y = (i / t.w) | 0, k = R.findIndex((c) => c[0] === t.px[p] && c[1] === t.px[p + 1]); if (k > 0) { const g = H(x >> 1, y >> 1, seed); if (g > 0.8 && k < R.length - 1) t.px.set(R[k + 1], p); else if (g < 0.16) t.px.set(R[Math.max(1, k - 1)], p); if (bloom && H(x >> 1, (y >> 1) + 9, seed) > 0.95) t.px.set(rgb(k > 3 ? "#ffd9ec" : "#f58ac0"), p); } } return t; };
  out.tree0 = tree(LEAF, 1, 72, 84, 26, 18); out.tree1 = tree(LEAF.map(([r, g, b]) => [Math.min(255, r + 14), g, Math.max(0, b - 12)]), 4, 64, 74, 22, 15); out.realm = tree(BLOOM, 7, 124, 128, 58, 34, true);
  { const pine = (sd) => { const s = scene(48, 84, 23, 72); s.shadow(17, 9, 4, 1); s.next(); for (let z = 0; z < 14; z += 0.5) for (let x = -2; x <= 2; x++) s.put(x, 1, z, WOOD[x < 0 ? 3 : 1]); for (let t = 0; t < 5; t++) { s.next(); const z0 = 9 + t * 11, R0 = 18 - t * 3.1; for (let v = 0; v <= 17; v += 0.5) { const r = R0 * (1 - v / 18); for (let x = -r; x <= r; x += 0.5) { if (v < 3 && mod(Math.round(x) + t + sd, 4) < 1.4) continue; const l = -x / (r + 1) * 0.6 + v / 34 + H(Math.round(x), Math.round(v), t + sd) * 0.4; s.put(x, r * 0.35 * (1 - Math.abs(x) / (r + 0.1)), z0 + v, LEAF[clamp(Math.round(1.4 + l * 3), 1, 4)]); } } } return s.done(); }; out.pine0 = pine(0); out.pine1 = pine(5); }
  { const s = scene(30, 58, 14, 46); s.shadow(11, 6, 3, 1); for (let z = 0; z <= 32; z += 0.5) { if (z % 8 === 0) s.next(); const r = 8.5 - z * 0.07 + (H(Math.floor(z / 8), 3) - 0.5) * 2.4; for (let x = -r; x <= r; x += 0.5) { const v = mod(z, 8) < 1 ? 1 : x < -r * 0.45 ? 4 : x > r * 0.4 ? 2 : 3; s.put(x, Math.sqrt(Math.max(0, r * r - x * x)) * 0.8, z, DIRT[N(x / 4, z / 6, 2) > 0.66 ? 1 : v]); } } s.next(); for (let y = -6; y <= 6; y += 0.5) for (let x = -7; x <= 7; x += 0.5) if (x * x + y * y < 46) s.put(x, y, 32.5, DIRT[N(x / 3, y / 3, 8) > 0.6 ? 4 : 5]); out.pillar = s.done(); }
  { const s = scene(40, 62, 19, 52); s.shadow(12, 6, 3, 1); s.next(); for (let z = 0; z < 20; z += 0.5) for (let x = -2; x <= 2; x++) s.put(x, 1, z, WOOD[x < 0 ? 4 : 2]); s.next(); for (let x = -13; x <= 13; x += 0.5) for (let j = 0; j < 4; j++) s.put(x, 2, 27 + j, WOOD[j > 2 ? 5 : 3]); const straw = ramp("5a3c18 8a6226 b98a38 ddb558 f2d888"); s.next(); s.ball(0, 2, 24, 9, straw); s.ball(0, 2, 17, 8, straw); s.next(); s.ball(0, 3, 38, 7, straw); s.next(); for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const r = Math.hypot(x, y); if (r < 5.4) s.put(x, 14, 23.5 + y, r < 1.8 || (r > 3.4 && r < 4.6) ? rgb("#e04848") : rgb("#fff3dc")); } out.dummy = s.done(); }
  { const s = scene(44, 30, 21, 19); for (let i = 0; i < 26; i++) { s.next(); const a = i * 2.4, q = i / 26; s.ball(Math.cos(a) * 14 * q, Math.sin(a) * 9 * q, (1 - q) * 7, 3 + H(i, 4) * 3, i % 5 === 0 ? ROCK : DIRT); } out.mound = s.done(); }
  { const s = scene(26, 38, 12, 30), T = ramp("1c1a14 3a2c1c 5c4426 7d8a34 a8d04a e4ff9a"); for (const [x0, l, b] of [[-4, 15, -4], [4, 18, 4], [0, 26, 1]]) { s.next(); for (let z = 0; z < l; z += 0.4) { const r = 3 * (1 - z / l) + 0.4; for (let x = -r; x <= r; x += 0.5) s.put(x0 + x + b * (z / l) ** 2, 1, z, T[x < -r * 0.3 ? 4 : x > r * 0.4 ? 1 : z > l * 0.6 ? 3 : 2]); } } out.spike = s.done(); }
  for (const [name, big] of [["icicle0", 1], ["icicle1", 0.66]]) { const s = scene(34, 50, 16, 41), T = ramp("1c2f6b 2c58aa 3a8bd8 62c8f4 a6ecff f2fdff"); for (const [x0, l, b, w0] of [[-7, 17, -5, 3], [7, 20, 5, 3.4], [0, 36, 2, 5]]) { s.next(); for (let z = 0; z < l * big; z += 0.4) { const k = z / (l * big), r = w0 * big * (k < 0.25 ? 0.75 + k : 1 - (k - 0.25) * 1.3) + 0.3; for (let x = -r; x <= r; x += 0.5) s.put(x0 * big + x + b * k, 1, z, T[x < -r * 0.5 ? 4 : x < 0 ? 5 : x < r * 0.55 ? 3 : 1]); } } out[name] = s.done(); }
  { const s = scene(22, 46, 10, 38); s.shadow(6, 3, 2, 1); s.box(-3, 3, -3, 3, 0, 4, () => ROCK[2], () => ROCK[4]); s.box(-1, 1, -1, 1, 4, 24, (u) => ROCK[u < 1 ? 4 : 2], () => ROCK[4]); s.next(); s.ball(0, 0, 29, 5, ramp("1a5a78 2f9cc0 7ef9ff c8fdff ffffff")); s.box(-4, 4, -3, 3, 33, 35, () => ROCK[2], () => ROCK[4]); out.lamp = s.done(); }

  // Vệt trên mặt đất (không có chiều cao)
  const flat = (w, h, fn) => { const px = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x - w / 2) / (w / 2), v = (y - h / 2) / (h / 2), c = fn(Math.hypot(u, v), Math.atan2(v, u), x, y); if (c) { px.set(c, (y * w + x) * 4); px[(y * w + x) * 4 + 3] = c[3] ?? 255; } } return { w, h, ox: w >> 1, oy: h >> 1, px }; };
  const wob = (a, s) => N(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5, s) - 0.5;
  out.crater = flat(76, 58, (r, a, x, y) => { const e = r + wob(a, 3) * 0.42; if (e < 0.5) return e < 0.3 ? DIRT[0] : DIRT[Math.sin(a) > 0 ? 2 : 1]; if (e < 0.66) return DIRT[Math.sin(a) > 0 ? 4 : 2]; return e < 1 && mod(Math.round(a * 5.2 + wob(r * 6, 4) * 5), 6) === 0 ? DIRT[0] : e < 0.95 && H(x >> 1, y >> 1, 1) > 0.88 ? DIRT[3] : null; });
  out.scorch = flat(64, 50, (r, a, x, y) => { const e = r + wob(a, 6) * 0.7 + (H(x, y, 3) - 0.5) * 0.22; return e < 0.4 ? [24, 14, 18, 215] : e < 0.62 ? [34, 20, 22, 160] : e < 0.86 ? [40, 26, 26, 90] : null; });
  out.ice = flat(72, 56, (r, a, x, y) => { const e = r + wob(a, 9) * 0.5; if (e > 0.92) return null; if (e > 0.82) return [232, 250, 255, 235]; const c = mod(x + y * 2, 23) < 1 || mod(x * 2 - y, 31) < 1; return c ? [214, 243, 255, 225] : N(x / 9, y / 7, 12) > 0.55 ? [150, 210, 244, 205] : [112, 178, 228, 205]; });
  out.planks = flat(80, 56, () => null); { const p = out.planks; for (let i = 0; i < 13; i++) { const cx = 40 + (H(i, 1) - 0.5) * 60, cy = 28 + (H(i, 2) - 0.5) * 40, a = H(i, 3) * 3.1, l = 3 + H(i, 4) * 6; for (let j = -1; j <= 3; j++) for (let k = -l - 1; k <= l + 1; k += 0.4) { const n = j - 1, x = Math.round(cx + Math.cos(a) * k - Math.sin(a) * n), y = Math.round(cy + (Math.sin(a) * k + Math.cos(a) * n) * 0.85); if (x >= 0 && y >= 0 && x < 80 && y < 56) p.px.set([...(Math.abs(k) > l || j === 3 || j === -1 ? INK : WOOD[j === 0 ? 5 : 3]), 255], (y * 80 + x) * 4); } } }

  // Xếp các hình vào một tờ
  const list = Object.entries(out).sort((a, b) => b[1].h - a[1].h), SW = 512, rects = {}; let x = 0, y = 0, row = 0;
  for (const [k, s] of list) { if (x + s.w > SW) { x = 0; y += row; row = 0; } rects[k] = [x, y, s.w, s.h, s.ox, s.oy]; x += s.w; row = Math.max(row, s.h); }
  const h = y + row, px = new Uint8ClampedArray(SW * h * 4);
  for (const [k, s] of list) for (let j = 0; j < s.h; j++) px.set(s.px.subarray(j * s.w * 4, (j + 1) * s.w * 4), ((rects[k][1] + j) * SW + rects[k][0]) * 4);
  drawProps.last = out;
  return { w: SW, h, px, rects };
}

export function drawGround(core) {
  const { w, h, s, tilt, x: GX, y: GY } = GROUND, px = new Uint8ClampedArray(w * h * 4), H = (...n) => (core.hash(...n) % 1000) / 1000, N = (x, y, sd, o = 3) => 0.5 + core.fbm(x, y, sd, o) * 0.8;
  const WILD = ramp("16281f 1d3527 264430 31553a 41683f"), LAWN = ramp("2f5a36 3b6c3c 488044 589450 72ac5a 93c66a"), TILE = ramp("2a3040 3b4358 4a546c 58637d 67738e 7d8aa4 b4c6da e4f2ff"), WATER = ramp("16406e 1d5a92 2a7ab4 3f9ccc 68bfe0 a4e2f2 e6fbff"), SAND = ramp("4a3a2e 6b543e 8a6e4e a88b62 c6aa7c");
  // Two paths connect the outer cabins with the paved central court.
  const trail = (x, y) => {
    const u = Math.abs(x - CX);
    const v = Math.abs(y - CY);
    const path = Math.abs(v - (230 + (u - 380) * .45 + 20 * Math.sin(u / 51)));
    return Math.min(Math.max(path, u - 746, 360 - u),
                    Math.max(Math.abs(u - 747 + 32 * Math.cos(v / 76)), v - 390));
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i * s + GX, y = (j * s) / tilt + GY, g = H(i, j, 1), big = N(x / 170, y / 170, 11), fine = N(x / 26, y / 26, 23, 2);
    const inA = x > 0 && x < WW && y > 0 && y < WH, edge = Math.min(x, WW - x, y, WH - y), rd = Math.abs(y - river(x)) + (N(x / 40, y / 40, 7, 2) - 0.5) * 9;
    let c;
    // sân đá: chữ nhật bo góc, mép vỡ
    const court = courtDistance(x, y) - 90 + (N(x / 46, y / 46, 41) - 0.5) * 70;
    let dirt = 1e9; for (const [cx, cy] of cabins) dirt = Math.min(dirt, Math.hypot((x - cx) * 0.75, y - cy - 12)); dirt = Math.min(dirt - 62 + (big - 0.5) * 90, trail(x, y) - 24 + (fine - .5) * 18);
    if (!inA) c = WILD[clamp(Math.floor(big * 5 + (fine - 0.5) * 2.4 + (g > 0.93 ? 1 : 0)), 0, 4)];
    else if (court < 0) {
      const T = 58, row = Math.floor(y / T), ox = x + (row % 2) * T * 0.5, col = Math.floor(ox / T), u = mod(ox, T), v = mod(y, T), n = H(col, row, 5), crack = Math.abs(N(x / 34, y / 34, 60, 3) - 0.5) < 0.012 && N(x / 120, y / 120, 61, 2) > 0.5;
      let t = 2 + Math.floor(n * 2.6) + (fine > 0.62 ? 1 : 0) - (big < 0.4 ? 1 : 0);
      if (u < 2 || v < 2.6) c = N(x / 60, y / 60, 77, 2) > 0.52 ? TILE[6] : TILE[0]; else if (crack) c = big > 0.52 ? TILE[7] : TILE[0]; else if (u < 4.5 || v < 5.4) c = TILE[clamp(t + 1, 1, 5)]; else if (u > T - 3 || v > T - 3) c = TILE[clamp(t - 1, 1, 5)]; else c = TILE[clamp(t, 1, 5)];
      // vạch sân: vòng giữa, đường giữa, hai vòng cấm
      const r0 = Math.hypot(x - CX, y - CY), m = Math.min(Math.abs(r0 - 104), Math.abs(r0 - 24), r0 > 104 ? Math.abs(x - CX) : 99, Math.abs(Math.hypot(x - CX + spawnOffset, y - CY) - 58), Math.abs(Math.hypot(x - CX - spawnOffset, y - CY) - 58));
      if (m < 3.2 && N(x / 22, y / 22, 90, 2) > 0.36) c = g > 0.86 ? TILE[5] : m < 1.8 ? TILE[7] : TILE[6];
      if (fine > 0.7 && N(x / 90, y / 90, 33, 2) > 0.56) c = MOSS[g > 0.6 ? 2 : 1];
    } else if (court < 16 || dirt < 0) c = SAND[clamp(Math.floor(1 + fine * 3.4 + (g > 0.94 ? 1 : 0) - (court > 0 && court < 4 ? 1 : 0)), 0, 4)];
    else { const st = mod(Math.floor((x + y * 0.35) / 74), 2); c = LAWN[clamp(1 + st + Math.floor((fine - 0.4) * 3) + (g > 0.95 ? 1 : g < 0.05 ? -1 : 0), 0, 4)]; if (dirt < 8 || court < 24) c = LAWN[0]; }
    if (rd < 78) { const inC = inA && court < 0; if (rd < riverWidth / 2) { const d = riverWidth / 2 - rd, wv = N(x / 60, y / 11, 101, 2); c = d < 2.6 ? WATER[6] : d < 7 ? WATER[4] : WATER[clamp(Math.floor(3.5 - d / 15 + (wv - 0.5) * 2), 0, 3)]; if (wv > 0.84 && d > 8) c = WATER[4]; } else if (inC) c = rd < 62 ? TILE[0] : rd < 71 ? TILE[mod(Math.floor(x / 22), 2) ? 5 : 4] : rd < 74 ? TILE[1] : c; else c = rd < 62 ? SAND[0] : rd < 72 ? (H(Math.floor(x / 9), Math.floor(y / 7), 4) > 0.7 ? ROCK[3 + (g > 0.5 ? 1 : 0)] : SAND[g > 0.7 ? 2 : 1]) : SAND[0]; }
    // gờ đá quanh sân đấu
    if (inA && edge < 12) c = rd < riverWidth / 2 ? (edge < 3 ? WATER[6] : c) : edge < 2.5 ? INK : edge < 9 ? ROCK[mod(Math.floor((edge === Math.min(x, WW - x) ? y : x) / 30), 2) ? 4 : 3] : ROCK[1];
    px.set(c, (j * w + i) * 4); px[(j * w + i) * 4 + 3] = 255;
  }
  // cỏ và hoa trong sân, rồi rừng bao quanh
  const wx = (X) => Math.round((X - GX) / s), wy = (Y) => Math.round(((Y - GY) * tilt) / s), dot = (X, Y, c) => { if (X >= 0 && Y >= 0 && X < w && Y < h) px.set(c, (Y * w + X) * 4); };
  for (let i = 0; i < w * h / 630; i++) { const X = H(i, 1) * w * s + GX, Y = H(i, 2, 9) * h * s / tilt + GY;
    if (Math.abs(Y - river(X)) < 86 || courtDistance(X, Y) < 115 || trail(X, Y) < 30) continue;
    const a = wx(X), b = wy(Y), G = X > 0 && X < WW && Y > 0 && Y < WH ? LAWN : WILD, f = i % 9 === 0 ? rgb(["#ffe08a", "#f7f3e6", "#ff9d8a", "#c8b4ff"][(i / 9 | 0) % 4]) : null; dot(a, b, G[4]); dot(a - 1, b - 1, G[4]); dot(a + 1, b - 2, G[G.length - 1]); dot(a, b + 1, G[0]); if (f) { dot(a, b - 2, f); dot(a + 1, b - 3, f); dot(a - 1, b - 3, f); dot(a, b - 4, f); } }
  const props = drawProps.last ?? (drawProps(core), drawProps.last), trees = [];
  for (let gy = GY - 58; gy < WH - GY + 100; gy += 74) for (let gx = -720; gx < WW + 720; gx += 82) { const X = gx + H(gx, gy, 1) * 60, Y = gy + H(gx, gy, 2) * 50; if (X > -52 && X < WW + 52 && Y > -34 && Y < WH + 118) continue; if (Math.abs(Y - river(X)) < 96) continue; if (H(gx, gy, 3) < 0.14) continue; trees.push([X, Y, ["pine0", "tree0", "pine1", "tree1"][core.hash(gx, gy, 4) % 4]]); }
  for (const [X, Y, k] of trees.sort((a, b) => a[1] - b[1])) { const t = props[k], a = wx(X) - t.ox, b = wy(Y) - t.oy; for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const p = (y * t.w + x) * 4, A = t.px[p + 3] / 255; if (!A || a + x < 0 || b + y < 0 || a + x >= w || b + y >= h) continue; const q = ((b + y) * w + a + x) * 4; for (let n = 0; n < 3; n++) px[q + n] = Math.round(px[q + n] * (1 - A) + t.px[p + n] * 0.86 * A); } }
  return px;
}

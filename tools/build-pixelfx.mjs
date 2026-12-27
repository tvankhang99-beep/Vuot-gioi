// Nướng toàn bộ hình pixel của game bằng pixelfx (MIT): tướng, hiệu ứng, vật thể, nền sân.
//   node tools/build-pixelfx.mjs <thư mục pixelfx> [heroes|fx|props|ground ...] [tên hiệu ứng ...]
// Kết quả: assets/pixelfx/*.png và atlas.js. Không ghi phần nào thì làm tất cả.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateSync } from "node:zlib";
import { ANIMS, COLS, H, HEROES, OX, OY, W, drawHero } from "./pixelfx-heroes.mjs";
import { GROUND, drawGround, drawProps } from "./pixelfx-world.mjs";

const [root, ...want] = process.argv.slice(2);
// A ground-only build just needs PixelFX's deterministic math module.
const groundOnly = want.length === 1 && want[0] === "ground";
if (!root || !existsSync(join(root, groundOnly ? "src/core/math.js" : "tools/lib/fxlib.mjs"))) throw new Error("Cần đường dẫn tới thư mục pixelfx");
const { loadEffect, renderFrames } = groundOnly ? {} : await import(pathToFileURL(resolve(root, "tools/lib/fxlib.mjs")).href);
const core = await import(pathToFileURL(resolve(root, groundOnly ? "src/core/math.js" : "src/core/index.js")).href), PAL = core.PAL ?? {};
const OUT = fileURLToPath(new URL("../assets/pixelfx/", import.meta.url)), ATLAS = join(OUT, "atlas.js");
mkdirSync(OUT, { recursive: true });
const atlas = existsSync(ATLAS) ? JSON.parse(readFileSync(ATLAS, "utf8").match(/=(\{[\s\S]*\});/)[1]) : {};
const parts = ["heroes", "fx", "props", "ground"], only = want.filter((w) => !parts.includes(w));
const todo = (p) => (want.length ? want.includes(p) : true);

// PNG bảng màu, nhỏ hơn RGBA nhiều lần: gom quầng sáng mờ về ít mức, giữ 256 màu gặp nhiều nhất, màu hiếm về màu gần nhất.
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
const save = (name, w, h, px) => { const b = png(w, h, px); writeFileSync(join(OUT, name + ".png"), b); console.log(name, `${w}x${h}`, (b.length / 1024).toFixed(0) + "KB"); };

const VOLT = ["#2a1c08", "#6e4210", "#b87a18", "#f0b42e", "#ffd84a", "#fff09a", "#ffffff"], WIND = ["#141a3e", "#2c3f8c", "#5a78d8", "#8fb0f2", "#c4d6ff", "#e8f1ff", "#ffffff"];
const PINK = ["#12060e", "#3a0c22", "#7a1438", "#c0244e", "#f43f5e", "#ff8a9e", "#ffdce2", "#ffffff"], TEAL = ["#04201e", "#0b4a44", "#12806f", "#26b89a", "#5eead4", "#b6fff0", "#ffffff"];
// tên: [hiệu ứng pixelfx, từ giây, đến giây, khung/giây, tùy chọn, tẩy về trắng (hơi nước)]
const FX = {
  fire: ["fire/fireball", 0, 1.2, 12], water: ["fire/fireball", 0, 1.2, 12, { palette: ["#081830", "#0e2e5a", "#14508c", "#1c76bc", "#36a2e0", "#78ccf4", "#a8e4ff", "#dcf6ff", "#ffffff"] }],
  shotE: ["projectiles/plasma-shot", 0, 0.8, 12, { palette: ["#061530", "#0d2f66", "#1a66b0", "#2fa6e8", "#7ef9ff", "#c8fdff", "#f0ffff", "#ffffff"] }], shotG: ["projectiles/plasma-shot", 0, 0.8, 12],
  shotY: ["projectiles/plasma-shot", 0, 0.8, 12, { palette: ["#2a1c08", "#5e3a0c", "#a8680f", "#e8a218", "#ffd23c", "#fff08a", "#fffbe6", "#ffffff"], size: 8 }],
  bolt: ["projectiles/laser-bolt", 0, 0.5, 12, { palette: PAL.arcane }], boltY: ["projectiles/laser-bolt", 0, 0.5, 12, { palette: [...VOLT, "#ffffff"] }], boltT: ["projectiles/laser-bolt", 0, 0.5, 12, { palette: [...TEAL, "#ffffff"] }],
  disc: ["projectiles/energy-disc", 0, 0.5, 16], saw: ["projectiles/energy-disc", 0, 0.5, 16, { palette: WIND, size: 14, teeth: 10 }],
  hit: ["impacts/hit-spark", 0, 0.42, 20], crit: ["impacts/crit-hit", 0, 0.6, 16], parry: ["impacts/parry", 0, 0.7, 16], zap: ["lightning/zap-hit", 0, 0.7, 16],
  boom: ["explosions/small-explosion", 0, 1.7, 12], steam: ["explosions/small-explosion", 0.1, 2.2, 10, {}, true], clash: ["explosions/plasma-explosion", 0, 1.2, 14],
  dust: ["explosions/dirt-explosion", 0, 1.8, 12], slam: ["impacts/ground-slam", 0, 1.5, 12], land: ["impacts/heavy-landing", 0, 1.2, 14], smoke: ["explosions/smoke-bomb", 1, 3.6, 8],
  splash: ["water/splash", 0, 1.3, 14], wave: ["water/wave-crash", 0.5, 2.3, 10], whirl: ["water/whirlpool", 0, 3, 8], frost: ["ice/frost-nova", 0.25, 2.2, 10], freeze: ["ice/freeze", 1, 1.6, 10],
  strike: ["lightning/lightning-strike", 0.77, 1.5, 14], thunder: ["lightning/thunderclap", 0, 1.3, 14], ball: ["lightning/ball-lightning", 0, 1.6, 12], ring: ["fire/fire-ring", 0, 1.8, 10],
  spike: ["nature/earth-spike", 0, 2.6, 10], root: ["nature/root-snare", 0.2, 1.8, 10], tornado: ["nature/tornado", 0, 1.2, 12, { palette: ["#1c2450", "#2f4080", "#4a62b4", "#6f8cdc", "#98b4f4", "#c0d4ff", "#e2ecff", "#ffffff"] }], leaves: ["nature/leaf-storm", 0, 2.4, 8, { palette: ["#14301c", "#235a2c", "#3a8a3c", "#74c24a", "#b8ec70", "#f0ffc8"] }],
  dark: ["shadow/dark-explosion", 0.5, 1.8, 11, { palette: PINK }], mana: ["arcane/mana-burst", 0.25, 1.1, 14], poof: ["spawn/poof", 0, 1, 14],
  shield: ["holy/divine-shield", 0, 2.4, 8, { palette: ["#12203a", "#23406c", "#3a6ca4", "#5fa4d8", "#7dd3fc", "#c4eeff", "#f0fbff", "#ffffff"], radius: 27 }], bless: ["holy/blessing", 0, 3, 8],
  burning: ["status/burning", 0.1, 0.55, 10], stunned: ["status/stunned", 0, 2, 8], heart: ["pickups/heart-pickup", 0, 1.2, 8], orb: ["pickups/xp-orb", 0, 1.8, 8, { palette: ["#081830", "#0e2e5a", "#14508c", "#1c76bc", "#36a2e0", "#78ccf4", "#c4ecff", "#ffffff"] }],
};

if (todo("heroes") && !only.length) for (const id of Object.keys(HEROES)) {
  const w = W * COLS, px = new Uint8ClampedArray(w * H * 8 * 4);
  for (let d = 0; d < 8; d++) { let c = 0; for (const [a, n] of Object.entries(ANIMS)) for (let i = 0; i < n; i++) drawHero(core.skeleton, id, a, i, d, px, c++ * W, d * H, w); }
  save("hero-" + id, w, H * 8, px);
  atlas["hero-" + id] = { w: W, h: H, ox: OX, oy: OY, cols: COLS, anims: ANIMS };
}
if (todo("fx") || only.length) for (const [name, [id, t0, t1, fps, options, white]] of Object.entries(FX)) {
  if (only.length && !only.includes(name)) continue;
  const fx = await loadEffect(id), k = Math.max(1, Math.round(30 / fps)), r = renderFrames(fx, { fps: fps * k, options, actor: false, bg: "none" });
  const fs = r.frames.filter((f, i) => i % k === 0 && f.t >= t0 - 1e-6 && f.t < t1 - 1e-6).map((f) => f.clear);
  if (white) for (const f of fs) for (let i = 0; i < f.length; i += 4) if (f[i + 3]) { const l = Math.min(1, (f[i] * 0.4 + f[i + 1] * 0.45 + f[i + 2] * 0.15) / 255 + 0.25); f[i] = 104 + 151 * l; f[i + 1] = 126 + 129 * l; f[i + 2] = 156 + 99 * l; }
  let x0 = r.w, y0 = r.h, x1 = 0, y1 = 0;
  for (const f of fs) for (let i = 0; i < r.w * r.h; i++) if (f[i * 4 + 3] > 8) { const x = i % r.w, y = (i / r.w) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  const w = x1 - x0, h = y1 - y0, cols = Math.max(1, Math.min(fs.length, Math.floor(2048 / w), Math.ceil(Math.sqrt((fs.length * h) / w)))), px = new Uint8ClampedArray(w * cols * h * Math.ceil(fs.length / cols) * 4);
  fs.forEach((f, i) => { for (let y = 0; y < h; y++) px.set(f.subarray(((y + y0) * r.w + x0) * 4, ((y + y0) * r.w + x1) * 4), (((((i / cols) | 0) * h + y) * w * cols) + (i % cols) * w) * 4); });
  save(name, w * cols, h * Math.ceil(fs.length / cols), px);
  atlas[name] = { w, h, ox: r.frames && fx.meta.origin[0] - x0, oy: fx.meta.origin[1] - y0, fps, n: fs.length, cols, ...(fx.meta.loop ? { loop: true } : {}) };
}
if (todo("props") && !only.length) { const p = drawProps(core); save("props", p.w, p.h, p.px); atlas.props = { rects: p.rects }; }
if (todo("ground") && !only.length) { save("ground", GROUND.w, GROUND.h, drawGround(core)); atlas.ground = GROUND; }
writeFileSync(ATLAS, "// Sinh bởi tools/build-pixelfx.mjs, không sửa tay (PixelFX, MIT: github.com/patch-gg/pixelfx)\nwindow.PixelFXAtlas=" + JSON.stringify(atlas) + ";\n");

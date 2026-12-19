// 화면 공용: 장면 묶음, 술집 배경, 판, 잔 움직임, 마시고 채우는 장면
import { tr } from './lang.js';
import { C, DRINK, MARK, TAU, lerp, clamp, ease, drawPiece, glass, vessel, GLASS, REST, UP, bottle, strip, printsReady } from './draw.js';
export { C, DRINK, MARK, drawPiece };
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const sizeOf = (wide) => (wide ? [480, 270] : [194, 312]);
const rand = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

/** 뒤쪽 술 진열창 하나 */
export function shelf(c, x, y, w, h, seed) {
  const r = rand(seed); c.save(); const arch = new Path2D(); arch.moveTo(x, y + h); arch.lineTo(x, y + w / 2); arch.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); arch.lineTo(x + w, y + h); arch.closePath();
  c.save(); c.clip(arch); c.fillStyle = '#38204f'; c.fillRect(x, y, w, h); for (let i = 0; i < w; i += 9) { c.fillStyle = r() < 0.4 ? '#8d3a7a' : r() < 0.5 ? '#5d3486' : '#b04a86'; c.fillRect(x + i, y, 6, h); }
  for (let sy = y + h - 4; sy > y + 14; sy -= 36) { for (let bx = x + 3; bx < x + w - 6;) { const bw = 6 + r() * 5, bh = 14 + r() * 13; c.fillStyle = r() < 0.5 ? '#22122b' : '#3a1730'; c.beginPath(); c.roundRect(bx, sy - bh, bw, bh, 2); c.rect(bx + bw / 2 - 1.5, sy - bh - 5, 3, 6); c.fill(); bx += bw + 2 + r() * 3; } c.fillStyle = C.ink; c.fillRect(x, sy, w, 3); }
  c.restore(); c.strokeStyle = C.ink; c.lineWidth = 5; c.stroke(arch); c.strokeStyle = '#5a3b4c'; c.lineWidth = 1.2; c.stroke(arch); c.restore();
}
export function dots(c, x, y, cols, rows, gap, col, flip = 1) { c.fillStyle = col; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const r = gap * 0.42 * (1 - (i + j) / (cols + rows)); if (r > 0.2) { c.beginPath(); c.arc(x + flip * (i * gap + (j % 2) * gap / 2), y - j * gap * 0.86, r, 0, TAU); c.fill(); } } }
export function bar(c, W, H) {
  c.fillStyle = C.night; c.fillRect(0, 0, W, H);
  for (const [x, w, s] of W > H ? [[18, 112, 7], [350, 112, 23]] : [[-20, 100, 7], [114, 100, 23]]) shelf(c, x, -22, w, W > H ? 222 : 200, s);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(20,10,17,.72)'); g.addColorStop(1, 'rgba(20,10,17,.86)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const cy = W > H ? 203 : 200; c.fillStyle = '#26151d'; c.fillRect(0, cy, W, H - cy); c.fillStyle = C.wine; c.fillRect(0, cy, W, 2.5);
  dots(c, 0, H, 14, 9, 7, 'rgba(255,31,107,.55)'); dots(c, W, H, 14, 9, 7, 'rgba(11,224,122,.4)', -1);
}
/** 판 바닥 */
export function slab(c, x, y, w, h) { c.beginPath(); c.roundRect(x + 3, y + 5, w, h, 7); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill(); c.beginPath(); c.roundRect(x, y, w, h, 7); c.fillStyle = C.ink; c.fill(); c.strokeStyle = C.mauve; c.lineWidth = 1.3; c.stroke(); }
export function well(c, x, y, w, h, fill, line) { c.beginPath(); c.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 4); c.fillStyle = fill; c.fill(); c.strokeStyle = line; c.lineWidth = 1; c.stroke(); }
export function corners(c, x, y, w, h, col, len) {
  c.beginPath(); for (const [a, b, u, v] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.moveTo(a + u * len, b + v); c.lineTo(a + u * 4, b + v); c.quadraticCurveTo(a + u, b + v, a + u, b + v * 4); c.lineTo(a + u, b + v * len); }
  c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = 4.2; c.stroke(); c.strokeStyle = col; c.lineWidth = 2.2; c.stroke();
}
export function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = MARK.gold; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.6; c.stroke(); }

// ---- 마시고 채우는 장면의 때(틱): 잡힘 → 가운데로 → 마심 → 세움 → 채움 → 손으로
const AT = { go: 14, center: 32, drunk: 76, up: 86, full: 120, end: 142 };
function drinkScene(c, W, H, a, t) {
  const q = a.t, span = (u, v) => clamp((q - u) / (v - u)), P = a.piece, loser = P.p, winner = 1 - loser, wine = a.tone ?? loser, G = GLASS[P.kind], rest = REST[P.kind] || REST.k, home = P.size / 40 * rest;
  const inn = ease(span(AT.go, AT.center)), drink = span(AT.center + 8, AT.drunk - 8), back = ease(span(AT.drunk, AT.up)), fill = span(AT.up + 6, AT.full), out = a.back ? ease(span(AT.up + 12, AT.up + 34)) : ease(span(AT.full + 2, AT.end)), veil = Math.min(inn, 1 - out);
  const big = 2.5, gx = W / 2 - (W > H ? 34 : 18), tip = ease(clamp(span(AT.center, AT.drunk - 12))) * (1 - back), gy = H / 2 + 14, done = a.refill || a.back ? out : 0;
  if (veil > 0) {
    c.fillStyle = `rgba(15,9,12,${0.72 * veil})`; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.rotate(-0.07); const w = W * 1.3; c.scale(1, veil); strip(c, -w / 2, -66, w, 132, C.ink, 3); strip(c, -w / 2, -62, w, 124, q < AT.drunk + 5 ? DRINK[wine].dark : DRINK[winner].dark, 5); dots(c, -W * 0.5, 58, 20, 12, 7, 'rgba(15,9,12,.5)'); c.restore();
  }
  const x = lerp(lerp(a.x0 + P.size / 2, gx, inn), done ? a.x1 + a.size / 2 : gx, done), y = lerp(lerp(a.y0 + P.size * REST.y / 40, gy + 40, inn), done ? a.y1 + a.size * REST.y / 40 : gy + 40, done), k = lerp(lerp(home, big, inn), done ? a.size / 40 * rest : big, done);
  if (a.refill && q > AT.up && out < 1) {                         // 잡은 쪽 술병이 들어와 붓는다
    const b = ease(span(AT.up, AT.up + 8)) * (1 - ease(span(AT.full - 4, AT.full + 6))), bx = gx + 8 + (1 - b) * 120, by = gy + 40 - big * G.h - 10 - (1 - b) * 60;
    if (fill > 0 && fill < 1) { c.beginPath(); c.moveTo(bx - 1, by); c.lineTo(gx + 4, gy + 40 - big * 6); c.strokeStyle = C.ink; c.lineWidth = 8; c.stroke(); c.strokeStyle = DRINK[winner].main; c.lineWidth = 5.5; c.stroke(); }
    if (b > 0) bottle(c, bx, by, 0.95, winner, 0.95);
  }
  if (a.refill || a.back || q < AT.up + 14) {
    const filling = q >= AT.drunk, kind = P.kind === 'deluxe' && filling ? 'shot' : P.kind, art = P.art === 'qilin' && filling ? 'horse' : P.art; c.save(); c.globalAlpha = a.refill || a.back ? 1 : 1 - span(AT.up, AT.up + 14);
    if (tip > 0.01) vessel(c, x, lerp(y - big * G.h / 2, H / 2 - (loser ? 6 : 0), tip), kind, art, filling ? winner : wine, { k: big * (1 + (loser ? 0.1 : 0.25) * tip), phi: lerp(UP, loser ? -1.36 : 1.36, tip), level: filling ? 0 : (1 - drink) * 0.86 });   // 아래쪽 편은 보는 쪽으로, 위쪽 편은 맞은편으로 꺾어 비운다
    else glass(c, x, y, kind, art, filling ? winner : wine, { k, t, level: filling ? fill * 0.86 : 0.86 });
    c.restore();
  }
  if (veil > 0.6) {                                               // 외침
    const s1 = q < AT.drunk + 5, pop = s1 ? span(AT.center + 4, AT.center + 12) : span(AT.up, AT.up + 8), text = s1 ? tr('원샷!', 'Shot!') : a.label || (a.refill ? tr('한 잔 더!', 'Refill!') : tr('끝!', 'Empty!'));
    c.save(); c.translate(W / 2 + (W > H ? 92 : 50), H / 2 + (W > H ? -40 : s1 ? -66 : 46)); c.rotate(-0.12); const z = pop < 1 ? pop * (1.5 - 0.5 * pop) : 1; c.scale(z, z); c.font = `${W > H ? 34 : 25}px "Black Han Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = C.ink; c.lineWidth = 9; c.strokeText(text, 0, 0); c.fillStyle = C.cream; c.fillText(text, 0, 0); c.restore();
  }
}

/** 장면들을 한 캔버스에 올린다. def = { id, paint(c), render(c, t), ui(c, blink, t), tick() } */
export async function createTable({ canvas, wide, defs, sfx }) {
  const [W, H] = sizeOf(wide), c = canvas.getContext('2d'), back = document.createElement('canvas'), anims = []; let cur = defs[0], scale = 1, tick = 0, veil = 0, last = 0, acc = 0, dirty = true, fast = false;
  await Promise.race([printsReady(), new Promise((ok) => setTimeout(ok, 4000))]);
  await Promise.all(['400 20px "Black Han Sans"'].map((f) => document.fonts.load(f, '원샷')).map((p) => p.catch(() => 0)));
  function step() {
    tick++;
    for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t++;
      if (a.kind === 'drink') { const q = a.t; if (q === AT.go) sfx('swoosh'); if (q > AT.center + 8 && q < AT.drunk - 6 && (q - AT.center - 9) % 11 === 0) sfx('gulp', (q - AT.center - 9) / 11);
        if (a.refill && q > AT.up + 5 && q < AT.full && (q - AT.up) % 5 === 1) sfx('pour', (q - AT.up - 6) / (AT.full - AT.up - 6)); if (a.refill && q === AT.full) sfx('full'); }
      if (a.t >= a.dur) { anims.splice(i, 1); a.done?.(); } }
    if (!anims.length) fast = false; document.body.classList.toggle('drinking', anims.some((a) => a.kind === 'drink' && a.t > AT.go && a.t < a.dur - 10)); cur.tick();
  }
  function draw() {
    if (dirty) { back.width = canvas.width; back.height = canvas.height; const b = back.getContext('2d'); b.setTransform(scale, 0, 0, scale, 0, 0); cur.paint(b); dirty = false; }
    const t = still ? 0 : tick / 60; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); c.setTransform(scale, 0, 0, scale, 0, 0);
    cur.render(c, t); cur.ui(c, Math.floor(tick / 24) % 2 === 0, t);
    for (const a of [...anims].sort((p, q) => (p.kind === 'drink') - (q.kind === 'drink'))) {
      if (a.kind === 'drink') { if (a.t < AT.go) continue; drinkScene(c, W, H, a, t); continue; }
      const e = ease(clamp(a.t / a.dur)); if (a.draw) { a.draw(c, lerp(a.x0, a.x1, e), lerp(a.y0, a.y1, e), Math.sin(Math.PI * e) * 8); continue; } drawPiece(c, lerp(a.x0, a.x1, e), lerp(a.y0, a.y1, e), a.piece, Math.sin(Math.PI * e) * 10, t);
    }
    if (veil > 0) { c.fillStyle = `rgba(15,9,12,${veil})`; c.fillRect(0, 0, W, H); }
  }
  let fade = 0; const loop = (now) => { requestAnimationFrame(loop); acc = Math.min(acc + now - last, 90); last = now; while (acc >= 16.6) { acc -= 16.6; for (let i = fast ? 5 : 1; i--;) step(); veil = clamp(veil + fade); } if (canvas.width > 1) draw(); };
  requestAnimationFrame((n) => { last = n; loop(n); });
  return { W, H, anims, busy: () => anims.length > 0,
    /** 지금 마시는 장면: 누가(p), 어디까지(phase), 왕의 병인가(king) */
    sip() { const a = anims.find((q) => q.kind === 'drink' && q.t > AT.center); return a ? { p: a.piece.p, phase: a.t < AT.drunk ? 'gulp' : 'after', king: a.piece.kind === 'king' } : {}; }, hurry() { if (anims.some((a) => a.kind === 'drink' && a.t > AT.go)) fast = true; },
    resize(s) { scale = s; canvas.width = Math.round(W * s); canvas.height = Math.round(H * s); dirty = true; },
    async switchTo(id) { fade = still ? 1 : 0.09; await new Promise((ok) => setTimeout(ok, 220)); anims.length = 0; cur = defs.find((d) => d.id === id); dirty = true; fade = still ? -1 : -0.08; await new Promise((ok) => setTimeout(ok, 220)); },
    /** 잔을 옮긴다: { piece, x0, y0, x1, y1, dur, hide, done } */
    fly(a) { anims.push({ ...a, t: 0, dur: still ? 2 : a.dur }); },
    /** 잡힌 잔을 비운다. refill이면 잡은 쪽 술로 채워 (x1, y1)로 보낸다 */
    drink(a) { if (a.back) a = { x1: a.x0, y1: a.y0, size: a.piece.size, ...a }; anims.push({ ...a, kind: 'drink', t: still ? (a.refill ? AT.full : AT.up) : 0, dur: a.refill ? AT.end : a.back ? AT.up + 36 : AT.up + 24 }); } };
}
/** 이긴 칸의 바닥 빛. (x, y, w, h)는 칸, gy는 잔이 선 높이. k는 밝기 */
export function glow(c, x, y, w, h, gy, p, k = 1) {
  const d = DRINK[p]; c.save(); c.beginPath(); c.roundRect(x, y, w, h, 4); c.globalAlpha = k; const g = c.createLinearGradient(0, gy + 5, 0, y); g.addColorStop(0, d.main); g.addColorStop(0.35, d.dark); g.addColorStop(1, d.deep); c.fillStyle = g; c.fill();
  c.shadowColor = d.main; c.shadowBlur = 14; c.strokeStyle = d.main; c.lineWidth = 1.8; c.stroke(); c.shadowBlur = 0; c.clip(); c.translate(x + w / 2, gy - 1); c.scale(1, 0.34); const r = w * 0.62, q = c.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, '#fff'); q.addColorStop(0.35, d.light); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
}
/** 네온 점수판 "1 : 2". 왼쪽이 초록, 오른쪽이 분홍, 콜론은 흰색. (x, y)는 한가운데, z는 글자 크기 */
export function scoreboard(c, x, y, z, pts) {
  const k = c.getTransform().a, put = (text, px, py, core, halo) => { c.shadowColor = halo; for (const b of [z * 0.55, z * 0.22]) { c.shadowBlur = b * k; c.fillStyle = halo; c.fillText(text, px, py); } c.shadowBlur = 0; c.fillStyle = core; c.fillText(text, px, py); };
  c.save(); c.font = `${z}px "Black Han Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  put(pts[0], x - z * 0.72, y + z * 0.05, DRINK[0].light, DRINK[0].main); put(pts[1], x + z * 0.72, y + z * 0.05, DRINK[1].light, DRINK[1].main); put(':', x, y + z * 0.14, '#fff', '#fff'); c.restore();
}
/** 매치포인트 판정 앞의 뜸: 180틱(3초) 동안 양쪽이 번갈아 깜빡인다. 한쪽이 1초에 2.5번을 넘지 않게 한다 */
export const DRUM = 180, beat = (wait) => Math.floor(wait / 12) % 2;
/** 아직 자리에 남아 보일 잡힌 잔 */
export const waiting = (a) => a.kind === 'drink' && a.t < AT.go;

// 선 뽑기: 우윳빛 소주병을 7초 돌린다. 위 절반은 분홍, 아래 절반은 초록 조명이 게임 화면 위에 반투명하게 깔리고 병은 놓인 자리의 빛을 받는다.
// 병목이 가리키는 쪽이 선. 멈추면 그쪽 조명만 남는다. 누르면 건너뛰고, 결과에서 한 번 더 누르면 바로 시작한다
import { C, DRINK, TAU, stamp } from './draw.js';
import { tr } from './lang.js';
const TIME = 7000, HOLD = 1800, TURNS = 8, still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function shape(c) {                                               // 병은 x축을 따라 눕고 병목이 +x를 본다
  c.beginPath(); c.moveTo(-96, -31); c.lineTo(28, -31); c.bezierCurveTo(56, -31, 54, -12, 76, -11); c.lineTo(98, -11); c.lineTo(98, 11); c.lineTo(76, 11); c.bezierCurveTo(54, 12, 56, 31, 28, 31); c.lineTo(-96, 31); c.quadraticCurveTo(-104, 31, -104, 23); c.lineTo(-104, -23); c.quadraticCurveTo(-104, -31, -96, -31); c.closePath();
}
const cap = (c) => { c.beginPath(); c.roundRect(96, -13.5, 17, 27, 4); };
function milk(c) {
  const g = c.createLinearGradient(0, -31, 0, 31); for (const [k, v] of [[0, '#b9b0c2'], [0.16, '#f4eff7'], [0.34, '#ffffff'], [0.7, '#ebe4ef'], [1, '#a79db2']]) g.addColorStop(k, v);
  shape(c); c.fillStyle = g; c.fill(); cap(c); c.fillStyle = '#d9d0df'; c.fill();
  c.fillStyle = '#fff'; c.fillRect(-66, -31, 72, 62); c.fillStyle = 'rgba(15,9,12,.16)'; c.fillRect(-66, 19, 72, 12); c.save(); c.translate(-30, 0); c.rotate(Math.PI / 2); stamp(c, 'imp', 0, 0, 46); c.restore();
  c.strokeStyle = C.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-66, -31); c.lineTo(-66, 31); c.moveTo(6, -31); c.lineTo(6, 31); c.stroke();
  c.lineWidth = 4; c.lineJoin = 'round'; shape(c); c.stroke(); cap(c); c.stroke();
}
/** first(0 초록, 1 분홍)가 선이 되게 돌린다. 끝나면 풀린다 */
export function spin({ first, names, sfx, hush }) {
  const d = document.getElementById('spin'), cv = d.querySelector('canvas'), c = cv.getContext('2d'), off = document.createElement('canvas'), o = off.getContext('2d');
  const end = (first ? -0.25 : 0.25) * TAU + (Math.random() - 0.5) * 1.5;   // 위아래에서 43도 안쪽으로 멈춰 어느 쪽인지 헷갈리지 않는다
  return new Promise((ok) => {
    let t0 = performance.now(), stopped = 0, beat = 0, over = false, S = 0;
    const stop = () => { if (stopped) return; stopped = performance.now(); sfx('hit'); sfx('full'); d.querySelector('output').textContent = text(); d.querySelector('span').textContent = tr('눌러서 시작', 'Tap to start'); };
    const text = () => tr(`${names[first]} 먼저!`, names[first] === 'You' ? 'You go first!' : `${names[first]} goes first!`);
    const close = () => { if (over) return; over = true; d.onclick = d.oncancel = null; d.close(); ok(); };
    const press = (e) => { e.preventDefault(); if (!stopped) stop(); else if (performance.now() - stopped > 250) close(); };
    const lamp = (x, y, r, p, k) => { const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [z, v] of [[0, '88'], [0.5, '55'], [1, '33']]) g.addColorStop(z, DRINK[p].main + v); c.globalAlpha = k; c.fillStyle = g; c.fillRect(0, p ? 0 : cv.height / 2, cv.width, cv.height / 2); c.globalAlpha = 1; };
    const m2 = document.createElement('canvas'), mc = m2.getContext('2d');
    const mask = (a) => { m2.width = cv.width; m2.height = cv.height; mc.setTransform(S, 0, 0, S, cv.width / 2, cv.height / 2); mc.rotate(a); mc.lineWidth = 4; mc.lineJoin = 'round'; shape(mc); mc.fill(); mc.stroke(); cap(mc); mc.fill(); mc.stroke(); return m2; };
    function frame(now) {
      if (over) return; requestAnimationFrame(frame);
      const r = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * r), H = Math.round(innerHeight * r); if (off.width !== W || off.height !== H) { cv.width = off.width = W; cv.height = off.height = H; } S = Math.min(W / 300, H / 330);
      const k = Math.min(1, (now - t0) / TIME); if (k >= 1) stop(); if (stopped && now - stopped > HOLD) return close();
      const a = stopped ? end : end - TURNS * TAU * (1 - k) ** 2.2, n = Math.floor(a / Math.PI); if (n !== beat) { if (!stopped && beat) sfx('tick'); beat = n; }
      const on = (p) => !stopped ? 0.8 : p === first ? 1 : Math.max(0, 0.8 - (now - stopped) / 250);   // 멈추면 진 쪽 조명이 꺼진다
      c.clearRect(0, 0, W, H); lamp(W / 2, 0, Math.max(W, H) * 0.62, 1, on(1)); lamp(W / 2, H, Math.max(W, H) * 0.62, 0, on(0));
      const place = (q) => { q.setTransform(S, 0, 0, S, W / 2, H / 2); q.rotate(a); };
      c.save(); c.setTransform(S, 0, 0, S, W / 2 + 5 * S, H / 2 + 8 * S); c.rotate(a); c.fillStyle = 'rgba(15,9,12,.45)'; shape(c); c.fill(); cap(c); c.fill(); c.restore();
      // 병: 하얗게 그리고, 화면에서의 자리대로 빛을 곱한 뒤, 병 모양만 남긴다
      o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W, H); place(o); milk(o);
      const tint = (p) => (stopped ? DRINK[first].main : DRINK[p].main); o.setTransform(1, 0, 0, 1, 0, 0);
      const l = c.createLinearGradient(0, H / 2 - 24 * S, 0, H / 2 + 24 * S); l.addColorStop(0, tint(1)); l.addColorStop(1, tint(0)); o.globalCompositeOperation = 'multiply'; o.globalAlpha = 0.68; o.fillStyle = l; o.fillRect(0, 0, W, H); o.globalAlpha = 1;
      o.globalCompositeOperation = 'destination-in'; o.drawImage(mask(a), 0, 0);
      c.drawImage(off, 0, 0);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      for (const p of [0, 1]) { const win = stopped && p === first, z = (win ? 34 : 19) * S, y = p ? Math.max(26 * S, H * 0.1) : H - Math.max(26 * S, H * 0.1); c.globalAlpha = stopped && !win ? 0.25 : 1; c.font = `${z}px "Black Han Sans", sans-serif`; const s = win ? text() : names[p], m = Math.min(1, W * 0.92 / c.measureText(s).width); c.save(); c.translate(W / 2, y); c.scale(m, m); c.strokeStyle = C.ink; c.lineWidth = z * 0.26; c.strokeText(s, 0, 0); c.fillStyle = win ? C.white : DRINK[p].light; c.fillText(s, 0, 0); c.restore(); c.globalAlpha = 1; }
    }
    d.querySelector('output').textContent = ''; d.querySelector('span').textContent = tr('눌러서 건너뛰기', 'Tap to skip'); d.onclick = press; d.oncancel = press; d.showModal(); hush(still ? 600 : TIME); sfx('swoosh'); if (still) stop(); requestAnimationFrame(frame);
  });
}

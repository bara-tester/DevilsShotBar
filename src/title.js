// 첫 화면: 술집 카운터 너머의 마스코트와 두 가지 모드. 그림, 제목, 단추는 index.html의 #title에 있다
import { C, bar, sizeOf } from './table.js';
import { TAU, glass } from './draw.js';
export function createTitle(sh) {
  const [W, H] = sizeOf(sh.wide), cy = sh.wide ? 246 : 238;
  return { id: 'title', title: "Devil's Shot Bar", spots: [], tap() {}, tick() {}, start() {}, stop() {},
    paint(c) {
      bar(c, W, H); const [x, y, r] = sh.wide ? [96, 146, 100] : [97, 156, 74];
      for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 2.6, a, a + TAU / 44); c.closePath(); c.fillStyle = 'rgba(255,31,107,.1)'; c.fill(); }
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = C.hot; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 5; c.stroke(); c.beginPath(); c.arc(x, y, r - 7, 0, TAU); c.strokeStyle = C.cream; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = C.ink; c.fillRect(0, cy - 2, W, H); c.fillStyle = C.wine; c.fillRect(0, cy, W, 7); c.fillStyle = '#26151d'; c.fillRect(0, cy + 8.5, W, H);
    },
    render(c, t) { if (sh.wide) [['king', 'red', 1, 254], ['shot', 'tiger', 0, 286], ['shot', 'phoenix', 1, 316]].forEach(([k, a, p, x]) => glass(c, x, cy + 5, k, a, p, { k: 0.9, t })); },
    ui() {} };
}

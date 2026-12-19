// 게임 고르기: 타일 하나가 게임 하나. 빈 타일은 앞으로 들어올 게임 자리다
import { C, DRINK, MARK, bar, corners, sizeOf } from './table.js';
import { tr } from './lang.js';
import { pawn, stamp, glass, vessel, cup, shaker, liquor, track, UP, TAU } from './draw.js';
const LOOK = { twelve: { trim: C.hot, dark: '#9d1753' }, card: { trim: C.green, dark: '#067a45' }, duel: { trim: '#f3dfea', dark: '#6d5566' }, fade: { trim: '#a98bff', dark: '#49286f' }, cover: { trim: C.gold, dark: '#7a4a08' }, rack: { trim: '#62cdf0', dark: '#164a63' }, rail: { trim: '#ff8a3d', dark: '#6b2a0c' }, wall: { trim: '#c4ec45', dark: '#41580c' }, road: { trim: '#ff8f8f', dark: '#6b1f2c' }, insh: { trim: '#f5b8e6', dark: '#5b2a5c' } }, SLOTS = 10;

export function createLobby(sh, games) {
  const [W, H] = sizeOf(sh.wide), n = sh.wide ? 5 : 2, tw = sh.wide ? 88 : 88, th = sh.wide ? 92 : 41, gx = sh.wide ? 6 : 6, gy = sh.wide ? 9 : 3, x0 = (W - n * tw - (n - 1) * gx) / 2, y0 = sh.wide ? 48 : 66, bar0 = sh.wide ? 18 : 15;
  const list = Array.from({ length: SLOTS }, (_, i) => games[i] || null), tile = (i) => [x0 + (i % n) * (tw + gx), y0 + (i / n | 0) * (th + gy)];
  const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const ART = {                                                   // 타일 속 그림. (0, 0)은 그림 칸 가운데, 칸은 tw × (th - bar0)
    twelve(c, t, k) { const b = 25; [['king', 'blue', 0, -42], ['shot', 'tiger', 0, -14], ['shot', 'phoenix', 1, 14], ['king', 'red', 1, 42]].forEach(([g, a, p, x], i) => glass(c, x, b - (k === i ? 4 : 0), g, a, p, { k: 1.06, t })); },
    card(c, t, k) { ['mouse', 'giraffe', 'elephant'].forEach((a, i) => { c.save(); c.translate(0, 62); c.rotate((i - 1) * 0.36); c.translate(0, -62 - (k === i ? 5 : 0)); round(c, -18, -27, 36, 52, 4); c.fillStyle = C.white; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(); c.strokeStyle = C.green; c.lineWidth = 1.5; c.stroke(); stamp(c, a, 0, -3, 33); c.restore(); }); },
    duel(c, t, k) { [['#17101a', C.white, '8', -1], [C.white, C.ink, '3', 1]].forEach(([bg, fg, d, u], p) => { round(c, u * 17 - 14, -21, 28, 38, 4); c.fillStyle = bg; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke(); c.strokeStyle = DRINK[p].main; c.lineWidth = 1.6; c.stroke(); c.fillStyle = fg; c.font = '25px "Black Han Sans"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k > 1 ? d : '?', u * 17, -1); glass(c, u * 46, 19, 'shot', 'imp', p, { k: 0.95, t, level: p && k > 1 ? 0 : 0.86 }); }); },
    fade(c, t, k) { for (let i = 0; i < 7; i++) glass(c, (i - 3) * 16.5, (i % 2 ? 12 : 26) - (k === i % 4 ? 3 : 0), 'tone' + Math.min(i, 6 - i), null, i % 2, { k: 0.86 }); },
    cover(c, t, k) { const d = [13, 5, 0, 5][k]; cup(c, -40, 24, 1, 1, { k: 1 }); cup(c, 40, 24, 1, 0, { k: 1 }); cup(c, 0, 26, 0, 1, { k: 1 }); cup(c, 0, 26, 2, 0, { k: 1, lift: d }); },
    rack(c, t, k) { [[-46, 1], [46, 2]].forEach(([x, g]) => liquor(c, x, 26, g, 1.15)); liquor(c, 20, 26, 0, 1.25); shaker(c, -14 + (k % 2 ? 1.5 : -1.5), 26, 1, 1.05, 0); },
    wall(c, t, k) { for (let i = 0; i < 12; i++) { c.beginPath(); c.roundRect(-52 + (i % 4) * 26, -38 + (i / 4 | 0) * 26, 24, 24, 3); c.fillStyle = i % 4 > 1 ? DRINK[1].deep : DRINK[0].deep; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.5; c.stroke(); } [0, 1, 2].forEach((i) => { if (i > k && k < 3) return; c.beginPath(); c.roundRect(-4, -38 + i * 26, 6, 24, 2); c.fillStyle = DRINK[i % 2].main; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2; c.stroke(); }); glass(c, -27, 30, 'shot', 'imp', 0, { k: 0.95, t }); glass(c, 26, 12, 'rocks', 'imp', 1, { k: 0.85, t }); },
    insh(c, t, k) { const lid = (x, y, p, q) => { const d = DRINK[p]; c.save(); c.translate(x, y); c.scale(1, q); c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, r = 10.5 + Math.cos(a * 12); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = d.main; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2.6; c.stroke(); c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fillStyle = d.dark; c.fill(); c.restore(); }; for (let i = 0; i < 5; i++) lid(-48 + i * 24, 14 - Math.abs(i - 2) * 2, i <= k ? 0 : 1, i === k ? 0.45 : 1); glass(c, -48 + k * 24 + 8, 2, 'shot', null, 0, { k: 0.95, t }); },
    road(c, t, k) { for (let i = 0; i < 10; i++) { c.beginPath(); c.roundRect(-65 + (i % 5) * 26, -18 + (i / 5 | 0) * 26, 24, 24, 3); c.fillStyle = i % 5 ? i % 5 > 3 ? DRINK[0].deep : i % 2 ? C.plum2 : C.plum : DRINK[1].deep; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.5; c.stroke(); } [[-14, 0], [12, 1]].forEach(([x, p], i) => { if (k <= i && k < 3) return; c.beginPath(); c.roundRect(x - 2.5, i ? 8 : -20, 5, 28, 2); c.fillStyle = DRINK[p].main; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2; c.stroke(); }); pawn(c, -40 + k * 5, 31, 0, 56); pawn(c, 40 - k * 5, 31, 1, 56); },
    rail(c, t, k) { const L = [[0, 0, 3], [1, 0, 5], [2, 0, 5], [3, 0, 6], [3, 1, 12], [2, 1, 5], [1, 1, 5], [0, 1, 9]], h = Math.floor(t * 5) % 8; L.forEach(([x, y, v], i) => track(c, -56 + x * 28, -28 + y * 28, 28, v, (h - i + 8) % 8 < 3 ? { tone: '#8dffc4', halo: 0.9, face: '#067a45', edge: '#0be07a' } : undefined)); glass(c, 0, 22, 'king', 'crown', 2, { k: 1.05, t }); },
  };
  return {
    id: 'lobby', title: "Devil's Shot Bar",
    spots: list.map((g, i) => ({ key: i, at: [...tile(i), tw, th], cols: n, sign: [0, 0, tw, bar0] })),
    describe: (i) => ({ on: true, soon: !list[i], sign: list[i] ? list[i].title : 'Coming soon', label: list[i] ? tr(list[i].title + ' 하기', 'Play ' + list[i].title) : tr('준비 중인 게임', 'Game coming soon') }),
    tap(i) { if (list[i]) sh.open(list[i].id); else sh.toast('Coming soon'); },
    tick() {}, start() {}, stop() {},
    paint(c) {
      bar(c, W, H);
      list.forEach((g, i) => {
        const [x, y] = tile(i), L = g ? LOOK[g.id] : { trim: C.plum2, dark: '#1d1219' };
        round(c, x + 3, y + 4, tw, th, 8); c.fillStyle = 'rgba(0,0,0,.55)'; c.fill(); round(c, x, y, tw, th, 8); c.fillStyle = L.dark; c.fill(); c.save(); c.clip();
        if (g) { c.translate(x + tw / 2, y + bar0 + (th - bar0) / 2); for (let q = 0; q < 16; q++) { const a = q / 16 * TAU; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 120, a, a + TAU / 32); c.closePath(); c.fillStyle = 'rgba(15,9,12,.28)'; c.fill(); } c.translate(-x - tw / 2, -y - bar0 - (th - bar0) / 2); }
        c.fillStyle = L.trim; c.fillRect(x, y, tw, bar0); c.fillStyle = C.ink; c.fillRect(x, y + bar0, tw, 2); c.restore();
        round(c, x, y, tw, th, 8); c.strokeStyle = C.ink; c.lineWidth = 4; c.stroke(); c.strokeStyle = g ? L.trim : '#5a4252'; c.lineWidth = 1.8; c.stroke();
        if (!g) { c.save(); c.globalAlpha = 0.3; vessel(c, x + tw / 2, y + bar0 + (th - bar0) / 2 + 1, 'shot', 'imp', 0, { k: sh.wide ? 1.5 : 0.7, phi: UP, level: 0 }); c.restore(); }
      });
    },
    render(c, t) {
      const k = Math.floor(t / 0.8) % 4, z = sh.wide ? 0.84 : 0.47;
      list.forEach((g, i) => { if (!g) return; const [x, y] = tile(i); c.save(); round(c, x + 1, y + bar0 + 2, tw - 2, th - bar0 - 3, 6); c.clip(); c.translate(x + tw / 2, y + bar0 + 2 + (th - bar0) / 2); c.scale(z, z); ART[g.id](c, t, k); c.restore(); });
    },
    ui(c) { if (list[sh.hover] !== undefined) corners(c, ...tile(sh.hover).map((v) => v - 4), tw + 8, th + 8, list[sh.hover] ? MARK.gold : MARK.last, 14); },
  };
}

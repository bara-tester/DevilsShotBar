// 온라인에 함께 있는 사람들: 로비 바닥에 선 손님, 대국 상대 이름표, 스티커 네 가지
import { tr } from './lang.js';
import { stamp, glass } from './draw.js';
import { nickText, unpack, ICON, DRINK } from './nick.js';
const EMOTES = [['glass', '건배', 'Cheers'], ['imp', '씨익', 'Grin'], ['tiger', '어흥', 'Roar'], ['crown', '인정', 'Respect']];
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function sticker(key) {
  const e = document.createElement('canvas'), c = e.getContext('2d'); e.width = e.height = 96; e.setAttribute('aria-hidden', 'true');
  if (key === 'glass') { c.translate(48, 88); c.rotate(0.12); c.scale(2.3, 2.3); glass(c, 0, 0, 'shot', null, 0, {}); } else stamp(c, key, 48, 48, 88); return e;
}
const INK = '#0f090c', SHAPE = {                                  // 잔의 옆모습(96×96). 각 값: [몸통 꼭짓점, 술이 차는 윗선 y, 다리가 있으면 [목 y, 받침 y]]
  tall: [[[30, 14], [66, 14], [62, 84], [34, 84]], 30], rocks: [[[24, 36], [72, 36], [67, 82], [29, 82]], 52], shot: [[[32, 30], [64, 30], [58, 80], [38, 80]], 44],
  bowl: [[[14, 44], [82, 44], [66, 76], [30, 76]], 52], mug: [[[22, 22], [64, 22], [64, 82], [22, 82]], 36], sake: [[[28, 44], [68, 44], [60, 76], [36, 76]], 52],
  wine: [[[28, 12], [68, 12], [66, 36], [48, 54], [30, 36]], 26, [54, 84]], flute: [[[36, 8], [60, 8], [58, 42], [48, 56], [38, 42]], 18, [56, 86]], cone: [[[18, 20], [78, 20], [48, 52]], 28, [52, 84]],
  jar: [[[36, 10], [60, 10], [60, 22], [74, 34], [74, 84], [22, 84], [22, 34], [36, 22]], 40],
};
/** 술 번호의 아이콘 */
export function drinkIcon(b) {
  const e = document.createElement('canvas'), c = e.getContext('2d'), [kind, color] = ICON[b] || ICON[0]; e.width = e.height = 96; e.setAttribute('aria-hidden', 'true');
  if (kind === 'imp') { c.fillStyle = color; c.fillRect(0, 0, 96, 96); stamp(c, 'imp', 48, 50, 84); return e; }
  const [pts, top, stem] = SHAPE[kind], body = () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 5;
  if (stem) { c.beginPath(); c.moveTo(48, stem[0]); c.lineTo(48, stem[1]); c.moveTo(32, stem[1]); c.lineTo(64, stem[1]); c.lineWidth = 9; c.stroke(); c.strokeStyle = '#fff4e2'; c.lineWidth = 4; c.stroke(); c.strokeStyle = INK; c.lineWidth = 5; }
  if (kind === 'mug') { c.beginPath(); c.roundRect(62, 34, 20, 32, 8); c.lineWidth = 11; c.stroke(); c.strokeStyle = '#fff4e2'; c.lineWidth = 4; c.stroke(); c.strokeStyle = INK; c.lineWidth = 5; }
  body(); c.fillStyle = 'rgba(255,244,226,.22)'; c.fill(); c.save(); body(); c.clip(); c.fillStyle = color; c.fillRect(0, top, 96, 96);
  if (kind === 'mug') { c.fillStyle = '#fff8ea'; c.fillRect(0, top - 12, 96, 14); for (const x of [30, 44, 58]) { c.beginPath(); c.arc(x, top + 2, 7, 0, 7); c.fill(); } }
  if (kind === 'tall' || kind === 'rocks') { c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(38, top + 6, 12, 12); c.fillRect(50, top + 16, 11, 11); }
  if (kind === 'jar') { c.strokeStyle = 'rgba(15,9,12,.55)'; c.lineWidth = 4; c.beginPath(); c.moveTo(34, 76); c.bezierCurveTo(30, 58, 62, 66, 52, 46); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(pts[0][0] + 6, 0, 5, 96); c.restore(); c.strokeStyle = INK; c.lineWidth = 5; body(); c.stroke();
  if (kind === 'jar') { c.fillStyle = '#b5651d'; c.fillRect(33, 6, 30, 9); c.strokeRect(33, 6, 30, 9); }
  if (kind === 'cone') { c.fillStyle = '#7fbf3f'; c.beginPath(); c.arc(60, 30, 5, 0, 7); c.fill(); c.lineWidth = 3; c.stroke(); }
  return e;
}
/** 사진은 쓰지 않는다. 별명의 술을 그리고, 별명이 없는 옛 판 손님은 id로 술 하나를 정한다 */
export const drinkOf = (id) => hash(String(id)) % (DRINK.length - 1);
const face = (p) => drinkIcon(unpack(p.n)?.[1] ?? drinkOf(p.id));
export function createPeople({ box, foe, bar, wide, net, spotOf, onPick, sfx }) {
  const els = new Map(), W = wide ? 480 : 194, gap = wide ? 50 : 23.5; let foeId = '', last = 0;
  function pop(el, i) { const b = document.createElement('span'); b.className = 'pop'; b.append(sticker(EMOTES[i][0])); el.querySelector('.pop')?.remove(); el.append(b); setTimeout(() => b.remove(), 2200); }
  const btns = EMOTES.map(([key], i) => { const b = document.createElement('button'); b.type = 'button'; b.append(sticker(key)); bar.append(b);
    b.onclick = () => { if (Date.now() - last < 900) return; last = Date.now(); net.emote(i); sfx('tick'); pop(net.foe ? bar : els.get(net.me.id)?.el || bar, i); }; return b; });
  function guest(p) {
    const el = document.createElement('button'), n = document.createElement('b'), f = document.createElement('span'); el.type = 'button'; el.className = 'guest'; f.className = 'face'; f.append(face(p)); el.append(n, f);
    el.onclick = () => onPick(els.get(p.id)?.p); box.append(el); return { el, n, p, f, icon: p.n };
  }
  return {
    update() {
      bar.hidden = !net.online || (net.g !== '' && !net.foe); btns.forEach((b, i) => b.setAttribute('aria-label', tr(EMOTES[i][1], EMOTES[i][2])));
      const me = net.me, list = net.online ? [...net.peers.filter((p) => p.a !== 1 && !(p.a === 0 && p.g)), { ...me, n: net.nick, g: net.g, a: 0, me: true }] : [];   // 혼자 두거나 둘이서 두는 손님, 시작 창을 보는 손님은 세우지 않는다
      for (const [id, g] of els) if (!list.some((p) => p.id === id)) { g.el.remove(); els.delete(id); }
      const want = list.map((p) => [spotOf(p.g), p]).sort((a, b) => a[0] - b[0] || (a[1].id < b[1].id ? -1 : 1)), xs = [];   // 가고 싶은 곳 둘레에, 이름이 겹치지 않게 선다
      want.forEach(([x], i) => { xs[i] = Math.max(x, i ? xs[i - 1] + gap : 0); }); let lim = W - gap / 2; for (let i = xs.length - 1; i >= 0; i--) { xs[i] = Math.min(xs[i], lim); lim = xs[i] - gap; }
      want.forEach(([, p], i) => {
        let g = els.get(p.id); if (!g) els.set(p.id, g = guest(p)); g.p = p; if (g.icon !== p.n) { g.icon = p.n; g.f.replaceChildren(face(p)); } g.n.textContent = p.me ? tr('나', 'You') : nickText(p.n) || p.name || '?'; g.el.style.setProperty('--x', xs[i].toFixed(1));
        g.el.classList.toggle('me', !!p.me); g.el.classList.toggle('wait', p.a === 2); g.el.disabled = p.a !== 2;
        g.el.setAttribute('aria-label', (p.me ? tr('나', 'You') : [nickText(p.n), p.name].filter(Boolean).join(', ')) + (p.a === 2 ? tr(', 상대를 찾는 중. 누르면 같은 게임으로', ', looking for a match. Press to join') : p.a === 3 ? tr(', 대국 중', ', in a match') : ''));
      });
      const f = net.foe; foe.hidden = !f;
      if (f) { if (foeId !== f.id + '/' + f.n) { foeId = f.id + '/' + f.n; foe.querySelector('.face').replaceChildren(face(f)); } const nk = nickText(f.n); foe.querySelector('b').textContent = nk || f.name || '?';
        foe.querySelector('i').textContent = net.status !== 'online' ? tr('다시 연결하는 중', 'Reconnecting') : net.awayLeft ? tr(`자리 비움 ${net.awayLeft}초`, `Away ${net.awayLeft}s`) : nk ? f.name : ''; } else foeId = '';
    },
    event({ from, kind, data }) { if (kind !== 'emote' || !EMOTES[data]) return; if (net.foe?.id === from) { pop(foe, data); sfx('tick'); } else if (!net.foe && els.get(from)) pop(els.get(from).el, data); },
  };
}

// Another Round 화면과 진행. 잔 받침에 그린 선로를 역의 술병에서 시작해 술병으로 잇는다. 진 쪽이 역의 술병을 뽑아 마신다
import * as R from './rules.js';
import { think, deal } from './ai.js';
import { tr } from '../lang.js';
import { C, DRINK, MARK, bar, slab, corners, sizeOf, waiting } from '../table.js';
import { glass, track, REST } from '../draw.js';

const RUN = 96, LAY = 16, GOLD = 2;                                // 불이 한 바퀴 도는 시간, 완성해 보일 때 한 장 놓는 간격(틱). 역의 술은 금색
const NAME = { 5: ['가로', 'horizontal'], 10: ['세로', 'vertical'], 3: ['오른쪽과 아래', 'right and down'], 6: ['왼쪽과 아래', 'left and down'], 12: ['왼쪽과 위', 'left and up'], 9: ['오른쪽과 위', 'right and up'] };
export const meta = { id: 'rail', title: 'Another Round', blurb: () => tr('술병이 선 역에서 나와 다시 역으로 돌아오는 순환선을 잇습니다. 마지막 조각을 놓은 쪽이 이기고, 진 쪽이 역의 술병을 비웁니다.', 'Build a loop that leaves the station and comes back. Whoever lays the last piece wins, and the loser drinks the station bottle.'), match: true, dealt: true, diagrams: () => [],
  rules: () => tr(['가운데 역에서 시작합니다. 선로 타일 16개를 둘이 함께 씁니다.', '한 차례에 타일을 1~3개 놓습니다. 곧은 선로와 굽은 선로 중 마음대로 고릅니다.', '이미 놓인 타일의 옆에 붙여 놓습니다. 2개 이상이면 나란히 한 줄로 이어 놓습니다. 선로가 서로 이어질 필요는 없습니다.', '역에서 나가 역으로 돌아오는 순환선을 완성하면 이깁니다. 놓인 타일이 모두 순환선에 들어 있어야 합니다.', '남은 타일로는 완성할 수 없다고 보면 내 차례에 불가능을 선언합니다.', '정말 길이 없으면 선언한 쪽이 이깁니다. 길이 있으면 상대가 완성해 보이고 이깁니다.', '진 쪽이 역의 술병을 뽑아 마십니다.', '어려움에서는 에타노르가 무작위로 먼저 놓습니다. 그래도 나에게는 반드시 이기는 길이 있습니다.'], [
    'Start from the station in the middle. Both players share 16 track tiles.', 'Lay 1 to 3 tiles on your turn. Each can be straight or curved, your choice.', 'Tiles go next to tiles already on the table. Two or more must form one unbroken straight row. The tracks do not have to connect yet.', 'Complete a loop that leaves the station and returns to it, and you win. Every tile on the table must be part of the loop.', 'If you think the loop can no longer be finished with the tiles left, call No way on your turn.', 'If there really is no way, the caller wins. If there is one, the other side finishes the loop and wins.', 'The loser drinks the station bottle.', "On Hard, Eth'anor opens at random. There is always a way for you to win."]) };
/** 온라인 기록: 타일마다 칸(36진수 두 자리)과 모양(0~5), 불가능 선언은 no. 두 화면의 판은 같은 방향이다 */
const enc = (mv) => mv.map(([i, v]) => i.toString(36).padStart(2, '0') + R.SHAPES.indexOf(v)).join('');
const dec = (tok) => (/^([0-9a-z]{2}[0-5]){1,3}$/.test(tok) ? tok.match(/.{3}/g).map((t) => [parseInt(t.slice(0, 2), 36), R.SHAPES[+t[2]]]) : null);

export function create(sh) {
  const [CW, CH] = sizeOf(sh.wide), Z = sh.wide ? { x: 62, y: 9, w: 268, h: 252, max: 31 } : { x: 2, y: 2, w: 190, h: 268, max: 25 };   // 판이 들어가는 자리
  const PILE = sh.wide ? [9, 9, 46, 118] : [4, 274, 52, 34], BTN = sh.wide ? { undo: [9, 137, 46, 30], no: [9, 175, 46, 38] } : { undo: [62, 276, 56, 30], no: [124, 276, 66, 30] };
  let s = R.initial(0), pend = [], calling = false, ticket = null, wait = 0, over = false, live = false, stage = '', shown = [], dealt = false, bare = false, view = null, cam = null;
  const human = () => sh.cfg.mode === 'two' || s.turn === 0, ready = () => live && s.winner < 0 && human() && !sh.table.busy(), open = () => (live && s.winner < 0 && human() && !calling ? R.spots(s, pend.map((p) => p[0])) : []);
  const pos = (i, v = view) => [v.x + (i % R.W) * v.z, v.y + (i / R.W | 0) * v.z], shapeAt = (i) => pend.find((p) => p[0] === i)?.[1] || shown.find((p) => p[0] === i)?.[1] || s.b[i];
  const spots = [...Array.from({ length: R.W * R.H }, (_, i) => ({ key: i, at: [0, 0, 0, 0], cols: R.W })), ...Object.entries(BTN).map(([key, at]) => ({ key, at, sign: [0, 0, at[2], at[3]] }))];
  /** 놓인 타일 둘레로 세 칸이 보이게 배율을 맞춘다. 차례가 끝날 때만 바꾼다 */
  function frame(now) {
    const on = s.b.flatMap((v, i) => (v || shown.some((p) => p[0] === i) ? [i] : [])), xs = on.map((i) => i % R.W), ys = on.map((i) => i / R.W | 0), x0 = Math.max(0, Math.min(...xs) - 3), x1 = Math.min(R.W, Math.max(...xs) + 4), y0 = Math.max(0, Math.min(...ys) - 3), y1 = Math.min(R.H, Math.max(...ys) + 4), z = Math.min(Z.max, (Z.w - 6) / (x1 - x0), (Z.h - 6) / (y1 - y0));
    view = { z, x: Z.x + Z.w / 2 - (x0 + x1) / 2 * z, y: Z.y + Z.h / 2 - (y0 + y1) / 2 * z }; if (now || !cam) cam = { ...view };
    for (let i = 0; i < R.W * R.H; i++) { const [x, y] = pos(i); spots[i].at = inside(x, y, z) ? [x, y, z, z] : [0, 0, 0, 0]; } sh.relayout?.();
  }
  const inside = (x, y, z) => x >= Z.x + 1 && y >= Z.y + 1 && x + z <= Z.x + Z.w - 1 && y + z <= Z.y + Z.h - 1;
  /** 처음 나오는 모양: 이웃 선로와 가장 잘 이어지는 것 */
  function best(i) { const fit = (v) => [0, 1, 2, 3].reduce((n, d) => { const j = R.step(i, d), w = j < 0 ? 0 : shapeAt(j); if (!w) return n; const a = v >> d & 1, b = w >> (d + 2) % 4 & 1; return n + (a && b ? 2 : a !== b ? -1 : 0); }, 0); return R.SHAPES.reduce((a, b) => (fit(b) > fit(a) ? b : a)); }
  function fling(mv) { mv.forEach(([i, v], k) => { const [x1, y1] = pos(i), z = view.z; sh.table.fly({ dur: 18 + k * 7, x0: PILE[0] + PILE[2] / 2 - z / 2, y0: PILE[1] + PILE[3] / 2 - z / 2, x1, y1, hide: i, draw: (c, x, y, lift) => track(c, x, y - lift, z, v), done: () => sh.sfx('place') }); }); }
  function commit(mv) {
    const p = s.turn, mine = human(); if (sh.cfg.mode === 'net' && p === 0) sh.net.send(enc(mv));
    s = R.play(s, mv); pend = []; calling = false; ticket = null; wait = 0; dealt = false; frame(); if (mine) sh.sfx('place'); else fling(mv); if (s.loop) stage = 'loop'; refresh();
  }
  function call() {
    if (sh.cfg.mode === 'net' && s.turn === 0) sh.net.send('no'); s = R.declare(s); pend = []; calling = false; ticket = null; wait = 0; stage = s.why === 'proof' ? 'proof' : 'dead'; sh.toast(tr('불가능!', 'No way!'), true); sh.sfx('thud'); sh.hush(2500); refresh();
  }
  /** 진 쪽이 역의 술병을 뽑아 마신다 */
  function serve() { const [x, y, k] = spot(view), size = 40 * k / REST.king; stage = 'done'; wait = 0; sh.table.drink({ piece: { p: 1 - s.winner, kind: 'king', art: 'crown', size }, tone: GOLD, x0: x - size / 2, y0: y - size * REST.y / 40, label: tr('한 병 끝!', 'Bottoms up!'), station: true }); bare = true; refresh(); }
  const spot = (v) => { const [x, y] = pos(R.STATION[1], v); return [x, y + v.z * 0.95, v.z / 49]; };   // 역 칸을 넘지 않는 크기: 윗칸에 놓을 자리를 가리지 않는다
  function refresh() {
    const p = s.turn, me = (q) => sh.cfg.mode !== 'two' && q === 0; sh.confirm(null);
    if (s.winner >= 0) {
      if (stage === 'proof' || stage === 'dead') return sh.status(tr('불가능 선언', 'No way called'), s.caller, tr('완성할 길이 있는지 확인합니다.', 'Checking whether a loop is possible.'), '');
      return sh.status(sh.wins(s.winner), s.winner, s.why === 'loop' ? tr('순환선을 완성했습니다.', 'The loop is complete.') : s.why === 'dead' ? tr('남은 타일로는 길이 없었습니다.', 'There was no way to finish it.') : me(s.caller) ? tr('길이 있었습니다. 상대가 완성했습니다.', 'There was a way, and they found it.') : tr('길이 있었습니다. 선언이 틀렸습니다.', 'There was a way. The call was wrong.'));
    }
    if (!human()) return sh.status(sh.turnText(p), p, tr('길을 살피는 중입니다.', 'Studying the tracks...'), tr('상대가 끝낼 수 있는 길을 남기지 마세요.', 'Do not leave a loop they can finish.'));
    if (calling) sh.confirm(tr('선언하기', 'Call it'), call); else if (pend.length) sh.confirm(tr(`${pend.length}개 놓기`, pend.length > 1 ? `Lay ${pend.length} tiles` : 'Lay 1 tile'), () => commit(pend)); else sh.confirm(tr('놓기', 'Lay tiles'), null);
    sh.status(sh.turnText(p), p, calling ? tr('길이 남아 있으면 집니다. 선언할까요?', 'If a way exists, you lose. Call it?') : !s.left ? tr('타일이 없습니다. 불가능을 선언하세요.', 'No tiles left. Call No way.') : pend.length ? tr('놓은 타일을 누르면 모양이 바뀝니다.', 'Tap a new tile to change its shape.') : dealt ? tr('무작위로 시작했습니다. 이기는 길이 반드시 있습니다.', 'Random opening. You can always win from here.') : tr('점이 있는 칸에 1~3개를 놓으세요.', 'Lay 1 to 3 tiles on the dots.'),
      tr('다음 차례에 상대가 끝낼 수 있는지 살펴보세요.', 'Check whether they could finish on the next turn.'));
  }
  // 타일이 날아오는 동안에도 켜 둔다. 그때 꺼 두면 도착한 뒤 다시 켤 계기가 없다(누르는 것은 tap이 막는다)
  const mine = () => live && s.winner < 0 && human(), btn = (k) => (k === 'undo' ? [tr('되돌리기', 'Undo'), mine() && (pend.length > 0 || calling)] : [tr('불가능', 'No way'), mine() && !calling]);
  frame(true);
  return {
    ...meta, spots, who: () => '', waits: () => ready(), ahead: (q = 1) => s.winner === q, refresh,
    start() {
      s = R.initial(sh.cfg.first); pend = []; calling = false; ticket = null; wait = 0; over = false; live = true; stage = ''; shown = []; dealt = false; bare = false;
      if (sh.cfg.mode === 'ai' && sh.cfg.level === 'hard') { s = R.initial(1); const mv = deal(s); s = R.play(s, mv); dealt = true; frame(true); fling(mv); } else frame(true); refresh();
    },
    stop() { live = false; s = R.initial(0); pend = []; shown = []; calling = false; stage = ''; dealt = false; bare = false; frame(true); },
    tap(key) {
      if (!ready()) return;
      if (key === 'undo') { if (calling) calling = false; else pend.pop(); sh.sfx('tick'); return refresh(); }
      if (key === 'no') { calling = true; pend = []; sh.sfx('pick'); return refresh(); }
      const p = pend.find((q) => q[0] === key); if (p) { p[1] = R.SHAPES[(R.SHAPES.indexOf(p[1]) + 1) % 6]; sh.sfx('tick'); return refresh(); }
      if (open().includes(key)) { pend.push([key, best(key)]); sh.sfx('pick'); refresh(); }
    },
    describe(key) {
      if (typeof key === 'string') { const [t, on] = btn(key); return { on, off: !on, sign: t, label: key === 'no' ? tr('불가능 선언', 'Call No way') : t }; }
      const [x, y] = R.xy(key), v = s.b[key], p = pend.find((q) => q[0] === key), go = open().includes(key), hid = !spots[key].at[2], shape = (k) => tr(...NAME[k]);
      return { on: go || !!p, off: hid || !(go || p), label: tr(`역에서 가로 ${x}, 세로 ${y}칸, `, `${x} across, ${y} down from the station, `) + (R.STATION.includes(key) ? tr('역', 'station') : p ? tr(`새 타일, ${shape(p[1])}, 누르면 모양 바꾸기`, `new tile, ${shape(p[1])}, press to change shape`) : v ? tr(`선로, ${shape(v)}`, `track, ${shape(v)}`) : tr('빈칸', 'empty')) + (go ? tr(', 놓을 수 있음', ', can place here') : '') };
    },
    tick() {
      for (const k of ['x', 'y', 'z']) cam[k] += (view[k] - cam[k]) * 0.18; if (!live || sh.table.busy()) return;
      if (s.winner >= 0) {
        wait++;
        if (stage === 'proof') { if (wait > 50 && (wait - 50) % LAY === 0) { if (shown.length < s.show.length) { shown = s.show.slice(0, shown.length + 1); frame(); sh.sfx('place'); } else { const b = s.b.slice(); for (const [i, v] of shown) b[i] = v; s = { ...s, loop: R.circuit(b) }; stage = 'loop'; wait = 0; refresh(); } } return; }
        if (stage === 'loop') { const n = s.loop.length, a = Math.floor((wait - 1) * n / RUN), b = Math.floor(wait * n / RUN); if (b > a && wait <= RUN) sh.sfx('tick'); if (wait > RUN + 24) serve(); return; }
        if (stage === 'dead') { if (wait % 10 === 1 && wait < 60) sh.sfx('drum', wait / 60); if (wait > 80) serve(); return; }
        if (!over && wait > 30) { over = true; sh.finish(s.winner, s.ply); } return;
      }
      if (human()) return;
      if (sh.cfg.mode === 'net') { const tok = sh.net.next(); if (tok === undefined) return; if (tok === 'no') return call(); const mv = dec(tok); return mv && R.legal(s, mv) ? commit(mv) : sh.net.drop(); }
      wait++; ticket ??= sh.ask('rail', 'think', [s, sh.cfg.level], () => think(s, sh.cfg.level)); const m = ticket(); if (m && wait > 50) { if (m === 'no') call(); else commit(m); }
    },
    paint(c) { bar(c, CW, CH); slab(c, Z.x, Z.y, Z.w, Z.h); slab(c, ...PILE); },
    render(c) {
      const A = sh.table.anims, v = cam, z = v.z, can = open(), [px, py, pw, ph] = PILE; c.save(); c.beginPath(); c.roundRect(Z.x + 1, Z.y + 1, Z.w - 2, Z.h - 2, 6); c.clip();
      for (let i = 0; i < R.W * R.H; i++) { const [x, y] = pos(i, v); if (!inside(x, y, z)) continue; c.beginPath(); c.roundRect(x + 1, y + 1, z - 2, z - 2, z * 0.14); c.fillStyle = (i % R.W + (i / R.W | 0)) % 2 ? C.plum : C.plum2; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1; }
      const lit = s.loop && stage !== 'proof' ? (stage === 'loop' ? wait / RUN * s.loop.length : 99) : -1, win = DRINK[s.winner] || null, dead = s.why === 'dead' && s.winner >= 0;
      for (let i = 0; i < R.W * R.H; i++) {
        const w = shapeAt(i); if (!w || A.some((a) => a.hide === i)) continue; const [x, y] = pos(i, v), n = s.loop ? s.loop.indexOf(i) : -1, on = lit >= 0 && n >= 0 && n <= lit, fresh = pend.some((p) => p[0] === i), st = R.STATION.includes(i);
        track(c, x, y, z, w, on ? { tone: win.light, halo: lit - n < 2 ? 0.95 : 0.5, face: win.dark, edge: win.main } : dead ? { tone: '#8d6a7e', face: '#2c1822', edge: '#5a4252' } : fresh ? { tone: '#fff', face: DRINK[s.turn].dark, edge: DRINK[s.turn].light } : shown.some((p) => p[0] === i) ? { face: win.dark, edge: win.main } : st ? { face: '#7a4a08', edge: C.gold } : undefined);
      }
      if (!bare || A.some((a) => a.station && waiting(a))) { const [x, y, k] = spot(v); c.beginPath(); c.ellipse(x, y, 15 * k, 4.5 * k, 0, 0, 7); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill(); glass(c, x, y, 'king', 'crown', GOLD, { k }); }
      for (const i of can) { const [x, y] = pos(i, v); c.beginPath(); c.arc(x + z / 2, y + z / 2, z * (sh.hover === i ? 0.2 : 0.1), 0, 7); c.fillStyle = MARK.gold; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.2; c.stroke(); } c.restore();
      const left = s.left - pend.length - shown.length, t = sh.wide ? 26 : 22, cx = sh.wide ? px + pw / 2 : px + 15, by = sh.wide ? py + 76 : py + 8; for (let k = 0; k < left; k++) track(c, cx - t / 2 + (k % 2) * 1.2, by - k * (sh.wide ? 3.2 : 0.45), t, k % 2 ? 5 : 3);   // 남은 타일 더미
      c.font = `${sh.wide ? 20 : 17}px "Black Han Sans", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = left > 3 ? C.cream : C.hot; c.fillText(left, sh.wide ? cx : px + 39, sh.wide ? py + ph - 9 : py + ph / 2 + 1);
    },
    ui(c) {
      if (s.winner < 0) for (const i of s.last) { if (sh.table.anims.some((a) => a.hide === i)) continue; corners(c, ...pos(i, cam), cam.z, cam.z, MARK.last, cam.z * 0.2); } for (const [i] of pend) corners(c, ...pos(i, cam), cam.z, cam.z, MARK.gold, cam.z * 0.28);
      for (const k of ['undo', 'no']) { const [x, y, w, h] = BTN[k], on = btn(k)[1], no = k === 'no'; c.globalAlpha = on ? 1 : 0.4; c.beginPath(); c.roundRect(x, y, w, h, 5); c.fillStyle = no ? '#8c1238' : C.plum2; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = on && sh.hover === k ? MARK.gold : no ? C.hot : C.lilac; c.lineWidth = 1.2; c.stroke(); c.globalAlpha = 1; }
    },
    debug: { get s() { return s; }, set s(v) { s = v; over = false; ticket = null; wait = 0; pend = []; shown = []; stage = ''; bare = false; calling = false; frame(true); refresh(); }, R, get live() { return live; }, get judging() { return s.winner >= 0 && stage !== 'done' ? 1 : undefined; }, get pend() { return pend; }, get view() { return view; } },
  };
}

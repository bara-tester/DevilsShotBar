// 짝짓기와 기록 전달: 지연, 순서가 다른 도착, 자리 비움을 흉내 낸다
import { createNet, GRACE } from '../src/net.js';
import assert from 'node:assert';
let T = 1e6; const Q = [], at = (d, f) => Q.push([T + d, f]);
const run = (ms) => { const end = T + ms; while (T < end) { T += 20; for (const e of Q.filter((q) => q[0] <= T).sort((a, b) => a[0] - b[0])) { Q.splice(Q.indexOf(e), 1); e[1](); } if (T % 500 < 20) all.forEach((c) => c.net.tick()); } };
let all = [], bytes = 0, sends = 0;
function world(n) {
  all = []; Q.length = 0; const ids = Array.from({ length: n }, () => Math.random().toString(36).slice(2, 12));
  for (const id of ids) {
    const h = { peers: [], status: [] }, seen = new Map(); let pend = null, timer = false;
    const c = { id, log: [], lefts: 0, matches: 0, up: true, state: null, seen };
    const tell = (o) => { const lag = 30 + Math.random() * 500, s = c.up ? c.state : undefined; at(lag, () => { const v = (o.ver[id] ??= 0); if (c.n < v) return; if (s === undefined) o.seen.delete(id); else o.seen.set(id, { id, name: id, photo: '', state: s && JSON.parse(s) }); o.emit(); }); };
    c.ver = {}; c.n = 0; c.emit = () => { if (c.up) h.peers.forEach((f) => f([...seen.values()])); };
    c.push = () => all.forEach((o) => o !== c && tell(o));
    const mp = { me: { id, name: id }, status: 'online', peers: [], on: (k, f) => h[k].push(f), emit() {}, setState(s) { pend = JSON.stringify(s); bytes = Math.max(bytes, pend.length); sends++; if (!timer) { timer = true; at(340, () => { timer = false; c.state = pend; if (c.up) c.push(); }); } } };
    c.sleep = (v) => { c.up = !v; mp.status = v ? 'idle' : 'online'; if (v) { h.peers.forEach((f) => f([])); } else c.emit(); h.status.forEach((f) => f()); c.push(); };
    c.net = createNet({ change() {}, match: (f) => { c.matches++; c.first = f; c.log = []; }, left: () => { c.lefts++; }, again() { c.back = (c.back || 0) + 1; } }, { now: () => T }); c.net.attach(mp); c.net.at('duel'); all.push(c);
  }
}
// 같은 길의 소식은 순서가 바뀌지 않게 한다(파이어베이스와 같다)
const order = at; 
for (const n of [2, 3, 4, 5, 7, 8]) for (let k = 0; k < 60; k++) {
  world(n); for (const c of all) at(Math.random() * 3000, () => c.net.seek('0')); run(60000);
  const on = all.filter((c) => c.net.phase === 'match'); assert.equal(on.length, n - n % 2, `${n}명 중 ${on.length}명만 짝`);
  for (const c of on) { const o = all.find((x) => x.id === c.net.foe.id); assert.equal(o.net.foe.id, c.id); assert.equal(o.first, 1 - c.first); }
}
console.log('짝짓기: 2~8명 360번 모두 둘씩 맺어지고 선이 서로 맞는다');
world(2); const [a, b] = all; a.net.seek('0'); b.net.seek('1'); run(10000); assert.equal(a.net.phase, 'find'); b.net.seek('0'); run(15000); assert.equal(a.net.phase, 'match');
const pull = (c) => { let t; while ((t = c.net.next()) !== undefined) c.log.push(t); };
for (let i = 0; i < 100; i++) { a.net.send('a' + i); if (i === 50) b.sleep(true); if (i === 55) b.sleep(false); run(i > 49 && i < 56 ? 5000 : 900); pull(b); b.net.send('b' + i); run(900); pull(a); }
run(5000); pull(a); pull(b); assert.deepEqual(b.log, Array.from({ length: 100 }, (_, i) => 'a' + i)); assert.deepEqual(a.log, Array.from({ length: 100 }, (_, i) => 'b' + i));
const f0 = a.first; a.net.rematch(); run(3000); assert.ok(b.net.foeWants); assert.equal(a.net.phase, 'want'); b.net.rematch(); run(3000); assert.equal(a.matches, 2); assert.equal(b.matches, 2); assert.equal(a.first, 1 - f0); assert.equal(b.first, f0);
const n0 = sends; run(60000); assert.equal(sends, n0, '가만히 있을 때 보냈다');
b.sleep(true); run(GRACE - 10000); assert.equal(a.lefts, 0); run(20000); assert.equal(a.lefts, 1); b.sleep(false); run(5000); assert.equal(b.lefts, 1);
a.net.seek('0'); b.net.seek('0'); run(15000); a.net.send('x'); run(2000); b.net.send('y'); run(2000); b.net.stop(); run(2000); assert.equal(a.lefts, 2);
console.log('기록 100수, 자리 비움 뒤 이어 받기, 다시 두기, 나가기 통과. 가장 큰 상태', bytes, '바이트');

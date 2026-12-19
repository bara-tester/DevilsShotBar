// 온라인: 한 술집(최대 8명) 안에서 상대를 찾아 둘씩 맞붙는다. 화면과 무관하다.
// 수는 일어난 일(emit)이 아니라 상태에 기록으로 쌓아 보낸다. 잠깐 끊겼다 돌아와도 빠진 수를 이어 받는다.
// 상태: g 게임, a 0 구경 1 혼자 두는 중 2 상대 찾는 중 3 대국 중, k 규칙, r 내 표, t 상대 id, q 상대의 표, o 앞에서 버린 기록 수, m 기록, n 별명 번호
export const CAPACITY = 8, KEEP = 40, HOLD = 4000, GRACE = 90000;
const str = (x, n) => (typeof x === 'string' && x.length <= n ? x : ''), num = (x) => (Number.isSafeInteger(x) && x >= 0 ? x : 0);
/** 남이 보낸 값은 믿지 않고 꼴을 맞춘다 */
export function read(p) {
  const s = p.state && typeof p.state === 'object' ? p.state : {};
  return { id: String(p.id), name: String(p.name || '').slice(0, 40), photo: /^https:\/\//.test(p.photo || '') ? p.photo : '', g: str(s.g, 12), a: num(s.a), k: str(s.k, 4), r: num(s.r), t: str(s.t, 128), q: num(s.q), o: num(s.o), m: str(s.m, 600), n: num(s.n) };
}
/** on: { change(), match(first), left(), again() } */
export function createNet(on, { now = Date.now, rnd = Math.random } = {}) {
  let mp = null, peers = [], g = '', solo = false, find = null, m = null, sent = '', state = 'connecting', nick = 0;
  const online = () => state === 'online', myId = () => mp?.me.id || '', ticket = () => 1 + Math.floor(rnd() * 999998);
  function publish() {                                            // 바뀐 때만 보낸다
    const s = { g, a: m ? 3 : find ? 2 : solo ? 1 : 0 }, x = m || find; if (nick) s.n = nick;
    if (find) s.k = find.k; if (x) { s.r = x.r; if (x.t) { s.t = x.t; s.q = x.q; } }
    if (m && m.out.length) { s.o = Math.max(0, m.out.length - KEEP); s.m = m.out.slice(s.o).join(); }
    const j = JSON.stringify(s); if (!mp || j === sent) return; sent = j; mp.setState(s);
  }
  function seek(k) { m = null; solo = false; find = { k, r: ticket(), t: '', q: 0, at: 0 }; step(); publish(); on.change(); }
  function pair() {
    const me = myId(), mine = (p) => p.t === me && p.q === find.r;
    const open = peers.filter((p) => p.g === g && p.r && (p.a === 2 ? p.k === find.k : p.a === 3 && mine(p))), cur = open.find((p) => p.id === find.t && p.r === find.q);
    if (!cur || (!mine(cur) && now() > find.at)) {                // 나를 고른 사람을 먼저, 없으면 id가 가장 앞선 사람을 고른다. 고르면 잠시 바꾸지 않는다
      const p = open.find(mine) || open.filter((p) => p !== cur).sort((a, b) => (a.id < b.id ? -1 : 1))[0] || cur;
      find.t = p ? p.id : ''; find.q = p ? p.r : 0; find.at = now() + HOLD + rnd() * 2000; publish();
    }
    const p = open.find((p) => p.id === find.t && p.r === find.q); if (!p || !mine(p)) return;
    const host = me < p.id, flip = (find.r + p.r) % 2;            // 서로를 골랐다. 선은 두 표의 합으로 정해 양쪽이 같은 답을 얻는다
    m = { t: p.id, q: p.r, r: find.r, k: find.k, foe: p, first: host === !flip ? 0 : 1, out: [], got: [], at: 0, away: 0, since: now(), want: false }; find = null; publish(); on.match(m.first);
  }
  function follow() {
    if (!online()) { m.away = 0; return; }
    const p = peers.find((x) => x.id === m.t);
    if (!p) { m.away ||= now(); if (now() - m.away > GRACE) lose(); return; }
    if (p.t !== myId() || p.q !== m.r || p.r !== m.q) {
      if (m.got.length) return lose();                            // 다른 곳으로 갔다
      if (p.a === 2 && now() - m.since < HOLD * 2) return;        // 아직 내 답을 못 봤을 수 있다
      seek(m.k); on.again(); return;
    }
    m.away = 0; m.foe = p; const list = p.m ? p.m.split(',') : [];
    if (p.o > m.got.length) return lose();
    m.got.push(...list.slice(m.got.length - p.o));
    if (m.want && m.got[m.at] === 'R') { m.at++; m.want = false; m.first = 1 - m.first; on.match(m.first); }
  }
  function lose() { m = null; solo = false; publish(); on.left(); }
  function step() { if (find && online()) pair(); if (m) follow(); }
  return {
    /** mp는 실시간 방 연결(me, peers, status, setState, emit, on). 없으면 혼자 두는 게임으로 남는다 */
    attach(x) {
      mp = x; const st = () => { state = mp ? mp.status : 'offline'; if (online()) { sent = ''; publish(); } else if (state === 'offline' || state === 'limit' || state === 'preview') { if (find) { find = null; on.left(); } else if (m) lose(); } };
      if (mp) { mp.on('peers', (l) => { peers = l.filter((p) => p && p.id !== myId()).map(read); step(); on.change(); }); mp.on('status', () => { st(); step(); on.change(); }); peers = (mp.peers || []).map(read); }
      st(); on.change();
    },
    tick() { step(); if (m?.away) on.change(); },
    at(id) { g = id; find = m = null; solo = false; publish(); on.change(); },
    play() { find = m = null; solo = true; publish(); on.change(); },
    stop() { find = m = null; solo = false; publish(); on.change(); },
    seek, drop: lose,
    send(tok) { if (m) { m.out.push(tok); publish(); } },
    /** 아직 안 읽은 상대의 다음 기록 */
    next() { if (!m || m.at >= m.got.length || m.got[m.at] === 'R') return undefined; return m.got[m.at++]; },
    rematch() { if (!m || m.want) return; m.want = true; m.out.push('R'); publish(); step(); on.change(); },
    /** 별명 번호(0이면 없음) */ set nick(v) { nick = v; publish(); on.change(); }, get nick() { return nick; },
    emote(i) { if (online()) mp.emit('emote', i); },
    get online() { return online(); }, get status() { return state; }, get peers() { return peers; }, get me() { return { id: myId(), name: mp?.me.name || '' }; },
    get phase() { return m ? (m.want ? 'want' : 'match') : find ? 'find' : ''; }, get foe() { return m && m.foe; },
    get foeWants() { return !!m && !m.want && m.got[m.at] === 'R'; }, get awayLeft() { return m?.away ? Math.max(0, Math.ceil((GRACE - now() + m.away) / 1000)) : 0; }, get g() { return g; },
    waiting: (id) => peers.filter((p) => p.a === 2 && p.g === id).length,
  };
}
/** 실시간 방에 들어간다. 이 버전에는 서버가 없어 null이고, 온라인 선택지는 화면에 나오지 않는다 */
export const loadMp = async () => null;

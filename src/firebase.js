// Firebase 어댑터: backend.js 위쪽에 적힌 꼴을 Firebase Authentication(Google)과 Firestore로 채운다.
// config.js의 firebase에 웹 앱 설정이 있을 때만 backend.js의 connect()가 이것을 돌려준다.
// 저장 위치: players/{uid} = { nick, score, badges, tale, eggs, stats, updatedAt }. 규칙은 firestore.rules.
// Google 이름, 사진, 이메일은 user에도 Firestore에도 넣지 않는다.
// SDK는 번들에 넣지 않고 설정이 있을 때만 공식 CDN에서 받는다(게스트와 설정 없는 배포는 받지 않는다)
const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const sdk = (name) => import(/* @vite-ignore */ SDK + name + '.js');
import { LEVELS, POINTS, TALE } from './badge.js';

const MAX = { score: 5000, badges: 24, eggs: 64, stats: 32 }, TOP = 10;
const CLOSED = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);
const list = (v) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string') : []);
const count = (v) => Math.max(0, Math.floor(Number(v)) || 0);
const union = (a, b, max) => [...new Set([...list(a), ...list(b)])].slice(0, max);

/** 랭킹 점수: 게임마다 가장 높은 난이도의 점수만 더한다(badge.js의 points와 같은 셈) */
function points(badges) {
  const best = {};
  for (const b of badges) { const [g, l] = b.split(':'), i = LEVELS.indexOf(l); if (i > (best[g] ?? -1)) best[g] = i; }
  return Math.min(MAX.score, Object.values(best).reduce((s, i) => s + POINTS[LEVELS[i]], 0));
}

/** 게임마다 끝낸 판 수: 두 기기 중 큰 값 */
function stats(a, b) {
  const out = {};
  for (const s of [a, b]) for (const [k, v] of Object.entries(s && typeof s === 'object' ? s : {})) if (count(v)) out[k] = Math.max(out[k] || 0, count(v));
  return Object.fromEntries(Object.entries(out).slice(0, MAX.stats));
}

export function firebase(conf) {
  // 미리 받아 둔다. 로그인 단추를 누를 때 이미 받아져 있어야 팝업을 바로 열 수 있다
  let F = null;
  const ready = Promise.all([sdk('app'), sdk('auth'), sdk('firestore')]).then(([a, au, fs]) => {
    const app = a.initializeApp(conf), google = new au.GoogleAuthProvider();
    google.setCustomParameters({ prompt: 'select_account' });
    const db = fs.getFirestore(app), players = fs.collection(db, 'players');
    return (F = { ...au, ...fs, auth: au.getAuth(app), google, db, players, ref: (id) => fs.doc(players, id) });
  });
  ready.catch(() => {});
  const row = (d, me) => ({ nick: d.nick, score: count(d.score), badges: list(d.badges), eggs: list(d.eggs), me });
  return {
    user: null,
    async restore() { const { auth } = await ready; await auth.authStateReady(); return (this.user = auth.currentUser ? { id: auth.currentUser.uid } : null); },
    // 앞에 await를 두지 않는다. 누른 순간 바로 팝업을 열어야 브라우저가 막지 않는다
    signIn() {
      const go = (f) => f.signInWithPopup(f.auth, f.google);
      return (F ? go(F) : ready.then(go)).then((r) => (this.user = { id: r.user.uid }), (e) => { if (CLOSED.has(e?.code)) return null; throw e; });
    },
    async signOut() { const f = await ready; await f.signOut(f.auth); this.user = null; },
    // 읽지 못하면 던진다. null은 '새 계정'이라는 뜻이라 실패를 null로 돌려주면 기존 기록을 덮는다
    async load() {
      const id = this.user?.id; if (!id) return null;
      const { getDoc, ref } = await ready, s = await getDoc(ref(id)); if (!s.exists()) return null;
      const { updatedAt, ...d } = s.data(); return d;
    },
    // 별명은 한 번 정하면 바꾸지 않는다(규칙에서도 막는다). 기록이 없을 때만 만든다
    async setNick(nick) {
      const id = this.user?.id; if (!id) return;
      const { runTransaction, serverTimestamp, db, ref } = await ready;
      await runTransaction(db, async (t) => {
        if ((await t.get(ref(id))).exists()) return;
        t.set(ref(id), { nick, score: 0, badges: [], updatedAt: serverTimestamp() });
      });
    },
    // 저장된 기록과 합친다. 뱃지와 이스터에그는 합집합, 판 수는 큰 값. 두 기기에서 동시에 이겨도 사라지지 않는다
    async save(r) {
      const id = this.user?.id; if (!id) return;
      const { runTransaction, serverTimestamp, db, ref } = await ready;
      await runTransaction(db, async (t) => {
        const s = await t.get(ref(id)); if (!s.exists()) return;   // 별명이 없는 계정의 기록은 저장하지 않는다
        const old = s.data(), badges = union(old.badges, r.badges, MAX.badges);
        t.set(ref(id), {
          nick: old.nick, score: points(badges), badges,
          tale: Math.min(TALE - 1, count(r.tale ?? old.tale)),   // 장부에서 처음부터 다시 하면 줄어들 수 있다
          eggs: union(old.eggs, r.eggs, MAX.eggs), stats: stats(old.stats, r.stats),
          updatedAt: serverTimestamp(),
        });
      });
    },
    // 탈퇴: 기록(players/{uid})과 Google 로그인 연결(Firebase 계정)을 함께 지운다. 사용자가 창을 닫으면 null
    // 로그인한 지 오래됐으면 Firebase가 계정 삭제를 막으므로 먼저 다시 로그인을 받는다. 앞에 await를 두지 않는다(팝업)
    remove() {
      const go = (f) => {
        const u = f.auth.currentUser; if (!u) return null;
        const fresh = Date.now() - Date.parse(u.metadata.lastSignInTime) < 4 * 60e3;
        return (fresh ? Promise.resolve() : f.reauthenticateWithPopup(u, f.google)).then(async () => {
          await f.deleteDoc(f.ref(u.uid));
          await f.deleteUser(u).catch(() => f.signOut(f.auth));   // 기록은 이미 지웠다. 계정 삭제가 막히면 로그아웃만 한다
          this.user = null; return true;
        });
      };
      return (F ? go(F) : ready.then(go)).catch((e) => { if (CLOSED.has(e?.code)) return null; throw e; });
    },
    async top() {
      const id = this.user?.id, { getDocs, getDoc, getCountFromServer, query, where, orderBy, limit, players, ref } = await ready;
      const snap = await getDocs(query(players, where('score', '>', 0), orderBy('score', 'desc'), limit(TOP)));
      const top = snap.docs.map((s, i) => ({ ...row(s.data(), s.id === id), rank: i + 1 }));
      let me = top.find((p) => p.me) || null;
      if (id && !me) {
        const s = await getDoc(ref(id)), d = s.exists() ? s.data() : null;
        if (count(d?.score) > 0) me = { ...row(d, true), rank: (await getCountFromServer(query(players, where('score', '>', d.score)))).data().count + 1 };
      }
      return { top, me };
    },
  };
}

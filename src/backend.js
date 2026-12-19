// 로그인과 계정 기록의 이음새. 화면(main.js, rank.js)은 아래 꼴만 알고, 어디에 저장되는지는 모른다.
//   user                      지금 계정 { id } 또는 null(게스트). Google 이름, 사진, 이메일은 담지 않는다
//   restore()                 지난번 로그인을 되살린다. 없으면 null
//   signIn() / signOut()      Google 로그인. 사용자가 창을 닫으면 null, 실패하면 던진다
//   load()                    내 기록 { nick(별명 번호, nick.js의 pack 값), eggs, stats, score, badges: ['twelve:hard', ...], tale } 또는 null(새 계정). 읽지 못하면 반드시 던진다(빈 기록으로 덮지 않게)
//   setNick(nick)             별명 번호를 저장한다. 같은 별명을 여럿이 쓸 수 있다. 새 계정이면 기록도 만든다
//   save({ score, badges, tale, eggs, stats })   점수, 뱃지, 스토리 진행(tale, 0~342), 찾은 이스터에그(eggs, 이름 목록), 게임마다 끝낸 판 수(stats)를 저장한다. 별명은 건드리지 않고, 뱃지는 늘기만 한다
//   remove()                  탈퇴. 계정 기록을 지우고 로그아웃한다. 지웠으면 true, 사용자가 창을 닫으면 null, 실패하면 던진다
//   top()                     { top: [{ rank, nick, score, badges, eggs(체스왕이면 꾸밈말을 바꿔 보이는 데 쓴다), me }] 열 명까지(0점은 뺀다), me: 같은 꼴 또는 null }. 게스트도 부른다
import { firebase } from './firebase.js';

export const cfg = window.DSB_CONFIG || {};
/** 내 컴퓨터에서 열었는가(더블클릭 또는 로컬 서버) */
export const local = ['', 'localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

/** Firebase를 연결하는 곳. config.js에 firebase 설정이 있으면 시험용 계정 대신 쓰인다(HANDOFF.md 참고) */
function connect() { return cfg.firebase?.apiKey ? firebase(cfg.firebase) : null; }

/** 연결 전 시험용 계정. 내 컴퓨터에서만 쓰이고 기록은 이 브라우저에만 남는다. 실제 Google 로그인이 아니다 */
function trial(pref) {
  const ME = { id: 'trial' }, others = [[2, 1700, ['twelve:hard', 'duel:hard', 'fade:hard', 'card:normal']], [517, 900, ['twelve:hard', 'cover:normal', 'rack:normal']], [3585, 300, ['card:normal', 'duel:easy']]];
  const read = () => JSON.parse(pref.get('trial', 'null'));
  return {
    trial: true, user: null,
    async restore() { return (this.user = pref.get('trial-in', '') ? ME : null); },
    async signIn() { pref.set('trial-in', '1'); return (this.user = ME); },
    async signOut() { pref.set('trial-in', ''); this.user = null; },
    async load() { return read(); },
    async setNick(nick) { pref.set('trial', JSON.stringify({ score: 0, badges: [], ...read(), nick })); },
    async save(r) { pref.set('trial', JSON.stringify({ ...read(), ...r })); },
    async remove() { pref.set('trial', 'null'); pref.set('trial-in', ''); this.user = null; return true; },
    async top() {
      const r = this.user && read(), all = others.map(([nick, score, badges]) => ({ nick, score, badges, me: false })); if (r?.score) all.push({ ...r, me: true });
      const top = all.sort((a, b) => b.score - a.score).map((p, i) => ({ ...p, rank: i + 1 })); return { top, me: top.find((p) => p.me) || null };
    },
  };
}
/** 아직 연결되지 않은 공개 주소: 로그인 단추가 '준비 중'이 되고 게스트로만 논다 */
const none = { user: null, off: true, async restore() { return null; }, async signIn() { return null; }, async signOut() {}, async load() { return null; }, async setNick() {}, async save() {}, async remove() { return null; }, async top() { return null; } };
export const createBackend = (pref) => connect() || (local ? trial(pref) : none);

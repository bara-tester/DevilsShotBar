// 이스터에그: 숨은 조건을 채우면 발견한다. 점수와 랭킹에는 들어가지 않고 컬렉션에만 보인다. 이 버전에만 있다
// 저장: 게스트는 이 브라우저에만, 로그인하면 계정 기록의 eggs(찾은 이름)와 stats(게임마다 끝낸 판 수)에도 남는다. 둘 다 늘기만 한다
import { tr } from './lang.js';
import { king } from './nick.js';
/** 조건의 숫자. 이름은 저장 값이라 바꾸지 않는다 */
export const LONG = 100, MANY = 100, TAPS = 3, MOST = 1e6;
export const EGGS = [
  { id: 'long', name: ['끝나지 않는 술자리', 'The Endless Round'], how: [`Frenemy Shots 한 판을 ${LONG}수 넘게 두었습니다.`, `Played a single game of Frenemy Shots past ${LONG} moves.`] },
  { id: 'regular', name: ['단골 인증', 'Certified Regular'], how: [`같은 게임을 ${MANY}판 끝냈습니다.`, `Finished ${MANY} rounds of the same game.`] },
  { id: 'chess', name: ['체스왕', 'Chess King'], how: ['에타노르를 체스로 이겼습니다.', "Beat Eth'anor at chess."] },
];
/** 보이는 별명 [꾸밈말, 술]. 체스왕을 찾았으면 꾸밈말 자리를 체스왕이 대신한다(저장된 별명 번호는 그대로). eggs는 찾은 이름 목록 */
export const crown = (eggs, p) => (p && Array.isArray(eggs) && eggs.includes('chess') ? king(p) : p);
/** 숨은 체스의 대사. 표정은 days.js의 FACES */
const e = (face, ko, en) => ({ face, ko, en });
export const CHESS = {
  ask: [e('startle', '체스? 나와 체스가 하고 싶은거야?', 'Chess? You want to play chess with me?'), e('away', '흠...너무 고전이라 아무도 안 찾았는데.', 'Hm... It is such an old classic that nobody ever asks.'), e('tease', '이기면 선물은 주겠지만, 점수에는 안 들어간다?', 'Win and you get a gift, but it will not count toward your score. All right?')],
  again: [e('laugh', '체스왕께서 또 오셨네.', 'The Chess King returns.'), e('tease', '한 판 더? 이번에도 점수에는 안 들어가.', 'Another game? It still will not count toward your score.')],
  opts: [['상관없어, 해보자', 'I do not mind. Let us play.'], ['다음에 할래', 'Maybe next time.']],
  win: [e('hurt', '...졌네. 고전은 자신 있었는데.', '...I lost. And I thought I was good at the classics.'), e('soft', '약속한 선물이야. 오늘부터 체스왕이라고 불러 줄게.', 'Your gift, as promised. From today I will call you the Chess King.')],
  win2: [e('laugh', '또 졌어. 체스왕 자리는 당분간 네 거네.', 'Lost again. The crown stays with you for now.')],
  lose: [e('laugh', '고전은 내가 좀 하거든. 생각나면 또 와.', 'I am rather good at the classics. Come back whenever you like.')],
  draw: [e('smirk', '비겼네. 선물은 이겨야 줘.', 'A draw. The gift is for winners only.')] };
const count = (v) => Math.min(MOST, Math.max(0, Math.floor(Number(v)) || 0));
/** found(egg): 처음 찾았을 때 한 번 부른다 */
export function createEggs({ pref, ids, box, found }) {
  let got = new Set(), plays = {}, who = '', taps = 0; const slot = () => 'eggs' + (who && ':' + who);
  const add = (list, stats) => { for (const e of Array.isArray(list) ? list : []) if (typeof e === 'string' && e.length <= 24) got.add(e); for (const g of ids) plays[g] = Math.max(plays[g] || 0, count(stats?.[g])); };
  /** 다른 창에서 쌓인 것을 잃지 않게 저장된 것과 합친다 */
  function load() { try { const v = JSON.parse(pref.get(slot(), '{}')); add(v.eggs, v.stats); } catch { /* 깨진 기록은 버린다 */ } }
  const keep = () => pref.set(slot(), JSON.stringify(api.record()));
  function find(id) { load(); if (got.has(id)) return; got.add(id); keep(); found(EGGS.find((e) => e.id === id)); }
  const api = {
    /** 계정을 바꾼다. id가 없으면 게스트 */
    use(id) { who = id || ''; got = new Set(); plays = {}; taps = 0; load(); },
    /** 계정 기록을 합친다. 찾은 것은 합집합, 판 수는 큰 쪽 */
    link(r) { load(); add(r?.eggs, r?.stats); keep(); },
    /** 계정에 저장할 값. 이 버전이 모르는 이름도 지우지 않는다 */
    record() { return { eggs: [...got].sort(), stats: Object.fromEntries(ids.filter((g) => plays[g]).map((g) => [g, plays[g]])) }; },
    /** 계정 기록 r보다 새 것이 있는가 */
    ahead(r) { load(); const old = new Set(Array.isArray(r?.eggs) ? r.eggs : []); return [...got].some((e) => !old.has(e)) || ids.some((g) => (plays[g] || 0) > count(r?.stats?.[g])); },
    /** 한 판이 끝났다(중간에 나간 판은 세지 않는다). ply는 그 판의 수 */
    over(g, result, ply) { if (result === 'quit' || !ids.includes(g)) return; load(); plays[g] = count((plays[g] || 0) + 1); keep(); if (g === 'twelve' && ply >= LONG) find('long'); if (plays[g] >= MANY) find('regular'); },
    /** 로비의 나이트를 눌렀다. 연달아 TAPS번째면 true. 다른 곳을 누르면 miss()로 처음부터 */
    tap() { if (++taps < TAPS) return false; taps = 0; return true; }, miss() { taps = 0; },
    /** 조건을 화면 쪽에서 판단하는 것(체스 승리)을 찾았다고 적는다 */
    win: (id) => find(id),
    has: (id) => (load(), got.has(id)), plays: (g) => (load(), plays[g] || 0),
    /** 컬렉션 창의 목록. 못 찾은 것은 이름도 조건도 가린다 */
    fill() {
      load(); const n = EGGS.filter((e) => got.has(e.id)).length, h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = tr(`숨은 기록 ${n} / ${EGGS.length}`, `Secrets ${n} / ${EGGS.length}`);
      ul.append(...EGGS.map((e) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), on = got.has(e.id); if (!on) li.className = 'none'; b.textContent = on ? tr(...e.name) : '???'; s.textContent = on ? tr(...e.how) : tr('아직 찾지 못했습니다.', 'Not found yet.'); li.append(b, s); return li; }));
      box.replaceChildren(h, ul);
    },
  };
  return api;
}

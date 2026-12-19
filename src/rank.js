// 랭킹: 계정 기록을 읽어 합치고, 저장하고, 순위를 그린다. 저장하는 곳은 backend.js가 안다
import { tr } from './lang.js';
import { drinkIcon } from './people.js';
import { unpack, pairText } from './nick.js';
import { crown } from './egg.js';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
/** 얼굴 자리: 별명 번호의 술 아이콘. 별명이 없으면 물음표 */
export const face = (n) => { const f = el('span', 'face'), p = unpack(Number(n)); f.append(p ? drinkIcon(p[1]) : el('b', '', '?')); return f; };
function row(p, me, badges) {
  const li = el('li', me ? 'me' : ''), name = pairText(crown(p.eggs, unpack(Number(p.nick)))) || (me ? tr('나', 'You') : '?');
  const m = el('span', 'medals'); m.append(...badges.medals(p.badges));
  li.append(el('i', '', p.rank), face(p.nick), el('span', 'name', name), el('strong', '', Math.floor(p.score).toLocaleString('en-US')), m); if (me) li.setAttribute('aria-current', 'true'); return li;
}
export function createRank(backend, badges, eggs) {
  /** 계정의 기록을 먼저 읽어 합치고, 새로 얻은 것이 있으면 저장한다. 별명이 없는 계정은 저장하지 않는다. 읽지 못하면 던져서 저장하지 않는다. 그 사이 계정이 바뀌면 버린다 */
  async function pull() {
    const u = backend.user; if (!u) return; const r = await backend.load(); if (backend.user?.id !== u.id) return;
    badges.link(r); eggs.link(r); if (!r?.nick) return; const want = { ...badges.record(), ...eggs.record() }; if (want.badges.length > (r?.badges?.length || 0) || want.tale !== (r?.tale | 0) || eggs.ahead(r)) { await backend.save(want); if (backend.user?.id === u.id) badges.link(want); }
  }
  /** 열 명까지 보이고 나를 돋보이게 한다. 내가 열 명 밖이면 맨 아래에 따로 붙인다 */
  function draw(box, board) {
    if (!board) return box.replaceChildren(el('p', 'dim', backend.off ? tr('랭킹은 준비 중입니다.', 'The ranking is coming soon.') : tr('랭킹을 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.', 'Could not load the ranking. Please try again later.')));
    const top = (board.top || []).slice(0, 10), kids = [el('p', 'my', !backend.user ? tr('게스트 기록은 랭킹에 저장되지 않습니다.', 'Guest scores are not saved to the ranking.') : board.me ? tr(`내 순위 ${board.me.rank}위`, `Your rank: #${board.me.rank}`) : tr('아직 순위가 없습니다. 에타노르를 이기면 올라갑니다.', "Not ranked yet. Beat Eth'anor to get on the board."))];
    if (top.length) { const ol = el('ol'); ol.append(...top.map((p) => row(p, !!p.me, badges))); if (board.me && !top.some((p) => p.me)) { const li = row(board.me, true, badges); li.classList.add('gap'); ol.append(li); } kids.push(ol); }
    box.replaceChildren(...kids);
  }
  const turn = new WeakMap(), next = (box) => { const t = (turn.get(box) || 0) + 1; turn.set(box, t); return t; };
  let line = Promise.resolve(); const sync = () => (line = line.catch(() => {}).then(pull));   // 읽고 저장하는 일은 한 번에 하나씩
  return {
    sync,
    /** box에 랭킹을 채운다. 늦게 온 답이 새 답을 덮지 않는다 */
    show(box) { const t = next(box); box.hidden = false; box.replaceChildren(el('p', 'dim', tr('랭킹을 불러오는 중입니다.', 'Loading the ranking...'))); return sync().then(() => backend.top()).catch(() => null).then((b) => { if (turn.get(box) === t) draw(box, b); }); },
    hide(box) { next(box); box.hidden = true; box.replaceChildren(); },
  };
}

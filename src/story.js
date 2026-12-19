// 스토리 모드: 하루에 게임 하나. 이겨야 다음 날로 간다. 대화 창, 장부, 대국 중 말풍선과 컷씬을 맡는다. 대본은 days.js, 기획은 docs/story.md
import { tr } from './lang.js';
import { stamp } from './draw.js';
import { still } from './table.js';
import { FACES, ASK, AGAIN, DRAW, DAYS, LAST, ENDS, REDO, FINAL } from './days.js';
const $ = (id) => document.getElementById(id), make = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text !== undefined) x.textContent = text; return x; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LEVEL = ['easy', 'normal', 'hard'], IDLE = 15000, SAY = 3000, MOST = 5;   // 말풍선은 한 판에 다섯 번까지, 긴 대사는 글자 수만큼 더 오래 보인다
/** 저장 값(0~327): 이긴 날 수 d. 여섯 날이 끝나면 63 + 본 결말 × 64. 7일째를 끝내면(last) 320 + 본 결말이고, 거기에 엔딩 3(모두 금색, 함께 나서는 문)만 봤으면 0, 엔딩 4(은색이 섞임, Devils' Shot Bar)만 봤으면 4, 둘 다 봤으면 8을 더한다(three, four). 값은 커지기만 한다.
 * 도장 색은 여기 적지 않고 그날 게임의 최고 뱃지에서 읽는다(2026-12-19). gold는 옛 기록에 남은 금색 비트로, 이제 읽기만 하고 쓰지 않는다 */
export const readTale = (v) => { if (v >= 320) { const k = v - 320 >> 2; return { d: 6, gold: 63, seen: v - 320 & 3, last: 1, three: k === 1 ? 0 : 1, four: k ? 1 : 0 }; } if (v >= 63) return { d: 6, gold: (v - 63) % 64, seen: (v - 63) >> 6, last: 0, three: 0, four: 0 }; const d = 31 - Math.clz32(v + 1); return { d, gold: v + 1 - 2 ** d, seen: 0, last: 0, three: 0, four: 0 }; };
export const winTale = (v, day, hard) => { const { d, gold } = readTale(v), g = hard ? 1 << day : 0; if (day > d || d === 6 && day > 5) return v; if (day < d) return v + (g & ~gold); return 2 ** (d + 1) - 1 + (gold | g); };
/** 결말 k(0 떠난다, 1 남는다)를 본 것을 더한다 */
export const seeEnd = (v, k) => (v < 63 || readTale(v).seen >> k & 1 ? v : v + (v >= 320 ? 1 << k : 64 << k));
/** 숨겨진 7일째를 끝내고 엔딩 3을 봤다 */
export const seeLast = (v) => { const t = readTale(v); return t.d < 6 || t.three ? v : (t.four ? 328 : 320) + t.seen; };
/** 숨겨진 7일째를 끝내고 엔딩 4를 봤다 */
export const seeFour = (v) => { const t = readTale(v); return t.d < 6 || t.four ? v : (t.three ? 328 : 324) + t.seen; };
/** 손님이 둔 직후, 거의 이긴 판인가(docs/story.md 7절). 첫 두 수는 보지 않는다. 잔 두 개가 나란한 것은 시작하자마자 나오기 때문이다 */
export const NEAR = {
  cover: (R, s) => { const t = { ...s, turn: 0 }; return R.moves(t).some((m) => R.play(t, m).winner === 0); },
  twelve: (R, s) => R.attacked(s.b, R.kingAt(s.b, 1), 1),
  card: (R, s) => R.danger(s, 1) >= 0,                              // 내 다음 공개 카드로 왕을 잡거나 왕의 시작 칸에 들어간다. 묶음을 다 썼으면 다음 카드가 없어 아니다
  road: (R, s) => Math.abs(R.row(s.p[0]) - R.GOAL[0]) === 1,        // 7일째 넷째 판: 문까지 한 걸음
  duel: (R, s) => brink(s, R.ROUNDS), fade: (R, s) => brink(s, R.CUPS), rack: (R, s) => s.chips[0] >= 45,
};
/** 라운드로 겨루는 게임: 앞서 있고, 한 라운드만 더 이기면 끝나는가 */
function brink(s, n) { const lead = s.pts[0] - s.pts[1], left = n - s.log.length; return !s.tie && lead > 0 && left > 0 && lead + 1 > left - 1; }
/** 수가 진행됐는지 견줄 값. ply가 없는 게임은 라운드와 낸 것으로 본다 */
const beat = (s) => s.ply ?? [s.log.length, s.on, s.turn, s.phase, s.acts?.length].join();

/** 바깥에서 받는 것: enter(게임) 화면 옮기기, play(난이도) 대국 시작, leave() 첫 화면으로, guide 게임 화면 위 규칙 안내(steps, on, draw), save() 계정 저장, ready 계정을 읽어 온 때 */
export function createStory({ sh, games, badges, audio, sfx, enter, play, leave, guide, save, ready }) {
  const box = $('tale'), say = $('say'), cutBox = $('cut'), pics = ['faces', 'faces2', 'bar', 'alley', 'cut', 'props'], late = ['tab', 'morning', 'leave', 'stay'], last = ['wall', 'flip', 'mend', 'out', 'duo'];
  let run = 0, on = false, day = 0, fresh = false, level = 'normal', lost = 0, cutSeen = -1, skip = false, press = null, warm = null, playing = false, held = false, redo = false, teased = false, stage = 0, chain = false, lesson = null;   // chain: 7일째 첫 판 시작부터 셋째 판 끝까지는 대화 중에도 곡을 끊지 않는다
  const line = { last: null, said: 0, used: new Set(), idle: 0, at: 0, moves: 0, mine: 0, quiet: 0, sip: false }, turnOf = {}; let sayT = 0;
  const D = () => (day > 5 ? FINAL : DAYS[day]), game = () => games.find((g) => g.id === (day > 5 ? FINAL.games[stage] : DAYS[day].game)), done = () => readTale(badges.tale).d;
  /** 도장 색: 그날 게임의 최고 뱃지(1 연필, 2 은색, 3 금색). low는 여섯 날 가운데 가장 낮은 색, under(n)은 n보다 낮은 날 수 */
  const tier = (i) => badges.top(DAYS[i].game), low = () => Math.min(...DAYS.map((_, i) => tier(i))), under = (n) => DAYS.filter((_, i) => tier(i) < n).length;

  // ---- 대화 창
  const show = (mode) => { box.dataset.mode = mode; guide.on(mode === 'guide'); if (!box.open) box.showModal(); };
  box.oncancel = (e) => e.preventDefault(); box.onclose = () => { if (on && box.dataset.mode !== 'off') box.showModal(); };
  const hide = () => { box.dataset.mode = 'off'; guide.on(false); box.close(); };
  const scene = $('taleScene'), next = () => press?.();
  scene.onclick = (e) => { if (!e.target.closest('button')) next(); };
  box.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { e.preventDefault(); next(); } };
  $('taleSkip').onclick = () => { skip = true; next(); }; $('taleExit').onclick = () => quit();
  const choose = (opts) => new Promise((ok) => { $('taleMore').hidden = true; const l = $('taleOpts'); l.replaceChildren(...opts.map(([ko, en], i) => { const b = make('button', 'act', tr(ko, en)); b.type = 'button'; b.onclick = () => { sfx('pick'); l.replaceChildren(); $('taleText').focus({ preventScroll: true }); ok(i); }; return b; })); l.firstChild.focus({ preventScroll: true }); });
  async function speak(s, id) {                                    // 한 줄을 또박또박 적는다. 누르면 끝까지 나오고, 한 번 더 누르면 넘어간다
    const text = tr(s.ko, s.en), t = $('taleText'); scene.classList.toggle('narr', !!s.n); scene.classList.toggle('shard', !!s.shard); if (s.face) { const f = FACES.indexOf(s.face); $('taleFace').style.background = `url(art/faces${f > 5 ? 2 : ''}.webp) ${f % 3 * 50}% ${(f / 3 | 0) % 2 * 100}% / 300% 200% no-repeat`; scene.classList.add('here'); }
    $('taleName').textContent = s.n ? '' : tr('에타노르', "Eth'anor"); $('taleRead').textContent = (s.n ? '' : $('taleName').textContent + ': ') + text; $('taleMore').hidden = true;
    let full = still || skip; press = () => { full = true; };
    for (let i = 1; i <= text.length && !full && id === run; i++) { t.textContent = text.slice(0, i); if (!s.n && i % 3 === 1) sfx('talk'); await wait(/[.?!]/.test(text[i - 1]) && i < text.length ? 110 : 26); }
    t.textContent = text; if (skip || id !== run) return; $('taleMore').hidden = !!s.ask; if (!s.ask) await new Promise((ok) => { press = ok; }); press = null;
  }
  /** 장면을 차례로 보인다. 나가면 false */
  async function act(steps, id) {
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i]; if (id !== run) return false;
      if (s.bg) { scene.dataset.bg = s.bg; scene.classList.remove('here'); $('taleText').textContent = ''; $('taleName').textContent = ''; if (!skip && !still) await wait(350); }
      else if (s.pick) { const k = skip ? 0 : await choose(s.pick); if (!await act(s.pick[k].slice(2), id)) return false; }
      else await speak(steps[i + 1]?.pick ? { ...s, ask: 1 } : s, id);
    }
    return id === run;
  }
  const ask = async (s, opts, id) => { skip = false; await speak({ ...s, ask: 1 }, id); return id === run ? choose(opts) : -1; };   // 꼭 골라야 하는 물음은 건너뛰지 않는다
  function open(where) { skip = false; scene.dataset.bg = where; scene.classList.remove('here', 'narr', 'shard'); $('taleText').textContent = ''; $('taleName').textContent = ''; $('taleOpts').replaceChildren(); $('taleMore').hidden = true; audio.music(chain ? 'final' : 'lobby'); show('scene'); }

  // ---- 하루
  const INK = [ASK.pencil, ASK.silver, ASK.gold], load = (l) => l.map((p) => { const i = new Image(); i.src = `art/${p}.webp`; return i; });
  /** 대국 앞의 규칙 물음. 나가면 false */
  const deal = async (q, id) => {                                  // 물을 때부터 게임 화면을 보이고, 알려 달라면 그 위에 짚어 가며 설명한다
    scene.classList.remove('here', 'narr', 'shard'); show('guide'); const k = await ask(q, [ASK.known, ASK.tell], id); if (k < 0) return false;
    if (k) await teach(game(), id); return id === run;
  };
  const teach = async (g, id) => { for (const st of guide.steps(g)) { if (skip || id !== run) break; guide.draw(st); await speak({ ko: st.say[0], en: st.say[1] }, id); } guide.draw(null); };
  async function begin(k, again = false) {
    const id = ++run; on = true; day = k; lost = 0; playing = false; redo = again; stage = 0; chain = false; sh.spill = false; if (k > 5) load(last); warm ??= load(pics); if (k > 2) load(late); open(again ? 'bar' : 'alley'); await enter(game()); if (id !== run) return; audio.music('lobby');
    if (again) {                                                    // 장부에서 고른 날: 짧은 인사만 한다. 연필 줄은 은색과 금색 가운데 고르고, 은색 줄은 금색으로만 둔다
      const t = tier(k), hi = t < 2 && under(2) === 1 ? REDO.final : t === 2 && under(3) === 1 ? REDO.crown : teased ? REDO.day[k] : REDO.first; teased = true; level = 'hard'; if (!await act(hi, id)) return;
      if (t < 2) { const n = await ask(REDO.pour, ASK.levels.slice(1).map((l) => l.slice(1)), id); if (n < 0) return; level = LEVEL[n + 1]; }
      if (await deal(level === 'hard' ? REDO.deal : REDO.deal2, id)) start(); return;
    }
    if (k > 5) { level = 'hard'; if (await act(FINAL.intro, id) && await deal(ASK.rules, id)) start(); return; }
    if (!await act(DAYS[k].intro, id)) return; const pickLevel = await ask(ASK.day[0], ASK.levels.map((l) => l.slice(1)), id); if (pickLevel < 0) return; level = LEVEL[pickLevel];
    if (!await act(tier(k) > pickLevel + 1 ? ASK.inked : INK[pickLevel], id)) return; if (await deal(ASK.rules, id)) start();   // 프리모드에서 더 높은 뱃지를 이미 받은 날은 그 색으로 적혀 있다
  }
  function start() { hide(); Object.assign(line, { last: null, said: 0, used: new Set(), idle: 0, moves: 0, mine: 0, quiet: 0, sip: false }); playing = true; chain = day > 5 && stage < 3; audio.music(day > 5 ? (stage === 3 ? 'final4' : 'final') : 'game'); play(level, !(game().dealt && level === 'hard')); }
  /** 대국이 끝났다: 0 이김, 1 짐, 2 비김 */
  async function finish(w) {
    const id = run; playing = false; hush(); audio.dip(1500); sfx(w === 2 ? 'draw' : w ? 'lose' : 'win');
    if (day > 5) return finale(w, id);
    if (w === 0) { const g = game(), was = redo ? low() : 0, prize = badges.win(g, level); badges.none(); badges.tale = winTale(badges.tale, day, level === 'hard'); save(); await wait(900); if (id !== run) return; open('bar');
      if (redo) { const now = low(); if (await act(now > was && now > 1 ? [...(was < 2 ? REDO.all : []), ...(now > 2 ? REDO.gilt : [])] : level === 'hard' ? REDO.win : REDO.win2, id)) ledger(day, prize); return; }   // 여섯 줄이 모두 은색 이상이 되면 접어 둔 장이, 모두 금색이 되면 엔딩 3의 길이 열린다
      if (await act(DAYS[day].win, id)) { if (day < 5) ledger(day, prize); else if (low() > 1 && !fresh) { if (await act(FINAL.tease, id)) ledger(day, prize); } else farewell(prize); } return; }   // 여섯 날에 연필이 없으면 선택 대신 일곱째 장이 열린다
    await wait(1200); if (id !== run) return; open(w === 2 ? 'bar' : 'dark'); if (w === 2) { if (await act(DRAW, id)) start(); return; }
    if (redo) { if (!await act([DAYS[day].back, { bg: 'bar' }], id)) return; const k = await ask(level === 'hard' ? REDO.lost : REDO.lost2, [REDO.again, REDO.back], id); if (k === 0) start(); else if (k === 1) ledger(); return; }
    lost++; if (!await act([DAYS[day].back, { bg: 'bar' }, ...(lost === 1 ? AGAIN.first : lost === 2 ? AGAIN.second : [])], id)) return;
    { const n = await ask(AGAIN.pour, ASK.levels.map((l) => l.slice(1)), id); if (n < 0) return; const was = LEVEL.indexOf(level); level = LEVEL[n];   // 질 때마다 독한 정도를 다시 고른다
      if (!await act(n === was ? (n ? AGAIN.same : AGAIN.slow) : n === 2 ? ASK.gold : was === 2 ? INK[n] : n > was ? AGAIN.stronger : AGAIN.softer, id)) return; }
    start();
  }
  /** 7일째의 한 판이 끝났다. 네 판을 모두 이겨야 하고, 지면 진 판부터 다시 한다(장부로 나갔다 오면 첫 판부터) */
  async function finale(w, id) {
    if (w !== 2) chain = w === 0 && stage < 2;
    if (w === 0) { const prize = badges.win(game(), 'hard'); badges.none(); save(); await wait(900); if (id !== run) return; open('bar');
      if (stage === 3) {                                            // 조각을 내민다. 여섯 줄이 모두 금색이면 뿔이 맞춰지고(엔딩 3), 은색이 섞여 있으면 손님이 악마가 된다(엔딩 4)
        sh.spill = false; if (!await act(FINAL.win, id)) return; const gilt = low() > 2, k = await ask(FINAL.hold, FINAL.give, id); if (k < 0) return;
        badges.tale = (gilt ? seeLast : seeFour)(badges.tale); save(); if (await act(gilt ? FINAL.mend : FINAL.stay, id)) ledger(6, prize); return; }   // 고른 순간에 적는다. 엔딩 도중에 나가도 7일째는 끝낸 것이다
      if (!await act(FINAL.next[stage], id)) return; stage++; sh.spill = stage === 3; await enter(game()); if (id !== run) return; audio.music(chain ? 'final' : 'lobby'); if (await deal(ASK.rules, id)) start(); return; }
    await wait(1200); if (id !== run) return; open(w === 2 ? 'bar' : 'dark'); if (w === 2) { if (await act(DRAW, id)) start(); return; }
    lost++; if (!await act([FINAL.back, { bg: 'bar' }, ...FINAL.again], id)) return; const k = await ask(FINAL.retry, [FINAL.yes, FINAL.no], id); if (k < 0) return; if (k) return ledger();
    await enter(game()); if (id === run) start();
  }
  /** 여섯째 밤의 마지막 선택. 고른 결말을 보고 장부로 간다 */
  async function farewell(prize = false) {
    const id = ++run; on = true; playing = false; load(late); if ($('tale').dataset.mode !== 'scene') open('bar'); skip = false; if (!await act(LAST.lead, id)) return;
    const k = await ask(LAST.ask, [LAST.go, LAST.stay], id); if (k < 0 || !await act(ENDS[k].scenes, id)) return; badges.tale = seeEnd(badges.tale, k); save(); fresh = false; ledger(-1, prize);
  }
  async function quit() { if (lesson) return lesson(-1); sh.spill = false; chain = false; run++; on = false; playing = false; held = false; hush(); cutBox.classList.remove('on'); press?.(); await leave(); hide(); }

  // ---- 장부
  function seal(gold = true) { const c = make('canvas', 'seal'), k = c.getContext('2d'); c.width = c.height = 160; k.translate(80, 80); k.lineWidth = 7; k.strokeStyle = gold ? '#a8690a' : '#6f7785'; k.fillStyle = gold ? '#ffd24a' : '#dfe4ec'; k.beginPath(); k.arc(0, 0, 70, 0, 7); k.fill(); k.stroke(); k.lineWidth = 3; k.beginPath(); k.arc(0, 0, 58, 0, 7); k.stroke(); stamp(k, 'imp', 0, 0, 92); return c; }
  /** now: 방금 이긴 날(도장이 찍히는 모습), 없으면 -1 */
  function ledger(now = -1, prize = false, view = false) {             // view: 첫 화면에서 보기만 하는 장부. 단추가 없다
    box.toggleAttribute('data-view', view);
    const { d, seen, last: fin, three, four } = readTale(badges.tale), at = fresh ? now + 1 : d, rows = $('taleRows'), end = at > 5, open7 = d === 6 && low() > 1;   // 처음부터 다시 하는 중이면 방금 이긴 날의 다음 날로 간다
    rows.replaceChildren(...Array.from({ length: seen || open7 ? 7 : 6 }, (_, i) => {
      const li = make('li'), G = DAYS[i] && games.find((g) => g.id === DAYS[i].game), t = DAYS[i] ? tier(i) : 0; li.append(make('b', '', i > 5 && !open7 ? '' : tr(`${i + 1}일째`, `Day ${i + 1}`)));
      if (i > 5) {                                                  // 숨겨진 일곱째 줄: 여섯 줄에 연필이 없으면 열린다
        li.className = !open7 ? 'blank' : fin ? 'gold' + (now === 6 ? ' now' : '') : 'pencil'; if (!open7) { li.append(make('span', '')); return li; } li.append(make('span', '', FINAL.title));
        const b = make('button', 'act redo' + (fin ? '' : ' main'), fin ? tr('다시 하기', 'Replay') : tr('마지막 주문', 'Last order')); b.type = 'button'; b.onclick = () => { sfx('coin'); fresh = false; begin(6); }; li.append(b); if (fin) li.append(seal()); return li; }
      if (i < d) {
        li.className = (t > 2 ? 'gold' : t > 1 ? 'silver' : 'pencil') + (i === now ? ' now' : ''); li.append(make('span', '', G?.title || ''));
        if (t < 3 && (seen || fin)) { const b = make('button', 'act redo', tr('재도전', 'Retry')); b.type = 'button'; b.setAttribute('aria-label', tr(`${i + 1}일째 재도전`, `Day ${i + 1}, retry`)); b.onclick = () => { sfx('coin'); fresh = false; begin(i, true); }; li.append(b); }
        if (t > 1) li.append(seal(t > 2)); else if (!seen && !fin) li.append(make('i', 'tick'));
        li.append(make('em', 'read', t > 2 ? tr('금색 도장', 'Gold stamp') : t > 1 ? tr('은색 도장', 'Silver stamp') : tr('연필', 'Pencil')));
      } else { li.className = 'blank'; li.append(make('span', '', i === d ? tr('오늘', 'Tonight') : '')); }
      return li;
    }));
    const b = $('taleGo'); $('taleNote').textContent = (prize ? tr('뱃지를 받았습니다. ', 'You earned a badge. ') : '') + (seen || fin ? tr('본 엔딩: ', 'Endings seen: ') + [...ENDS.filter((_, k) => seen >> k & 1).map((x) => x.title), ...(three ? [FINAL.end] : []), ...(four ? [FINAL.end4] : [])].map((x) => tr(...x).replace(/^(엔딩|Ending) /, '')).join(' / ') : '');
    b.textContent = end ? (seen ? tr('마지막 선택 다시', 'Choose again') : tr('마지막 선택', 'The last choice')) : now >= 0 && now < 5 ? tr('다음 날', 'Next day') : tr(`${at + 1}일째 시작`, `Start day ${at + 1}`); b.onclick = () => { sfx('coin'); if (end) { hide(); farewell(); } else begin(at); };
    const warn = $('taleWarn'); warn.hidden = true; $('taleReset').textContent = tr('초기화', 'Reset'); $('taleReset').onclick = () => { sfx('pick'); $('taleWarnText').textContent = tr('모든 스토리 진행상황이 초기화됩니다. 계속하시겠습니까?', 'All story progress will be reset. Continue?'); $('taleWarnNo').textContent = tr('취소', 'Cancel'); $('taleWarnYes').textContent = tr('계속', 'Continue'); warn.hidden = false; $('taleWarnNo').focus({ preventScroll: true }); };
    $('taleWarnNo').onclick = () => { sfx('pick'); warn.hidden = true; }; $('taleWarnYes').onclick = () => { sfx('coin'); warn.hidden = true; badges.resetTale(); save(); fresh = false; cutSeen = -1; teased = false; quit(); };
    $('taleH').textContent = tr('외상 장부', 'The Tab'); $('taleExit').textContent = tr('나가기', 'Exit'); on = true; show('ledger'); if (now >= 0) setTimeout(() => sfx('hit'), still ? 0 : 450);
  }

  // ---- 대국 중: 말풍선과 컷씬
  function hush() { clearTimeout(sayT); say.classList.remove('on'); document.body.classList.remove('saying'); }
  function tease(kind) {
    const all = D().say[kind]; if (!all || line.said >= MOST || line.quiet < 5000) return; const key = day + kind, l = all[(turnOf[key] || 0) % all.length]; if (line.used.has(l)) return;
    turnOf[key] = (turnOf[key] || 0) + 1; line.used.add(l); line.said++; line.quiet = 0; line.moves = 0; say.textContent = tr(...l); say.classList.remove('on'); void say.offsetWidth; say.classList.add('on'); document.body.classList.add('saying'); sfx('talk'); clearTimeout(sayT); sayT = setTimeout(hush, Math.max(SAY, say.textContent.length * 110));   // 진 뒤 다시 하면 다음 대사부터 나온다
  }
  function cutIn() {
    cutSeen = day; held = true; hush(); const id = run, t = tr(...D().cut), ms = Math.max(1900, t.length * 110); $('cutText').textContent = t; cutBox.classList.toggle('long', t.length > 16); cutBox.style.setProperty('--cut', ms + 'ms'); cutBox.classList.remove('on');   // 긴 대사는 글자를 줄이고 더 오래 보인다 void cutBox.offsetWidth; cutBox.classList.add('on'); sfx('swoosh'); audio.dip(ms);
    let over = false; const end = () => { if (over) return; over = true; cutBox.onclick = null; cutBox.classList.remove('on'); if (id === run) held = false; }; setTimeout(() => { if (!over) cutBox.onclick = end; }, 250); setTimeout(end, ms);
  }
  /** 매 틱, 게임이 움직이기 전에 부른다. true면 게임을 잠시 멈춘다 */
  function tick(g) {
    if (!playing || !g.debug.live) return false; if (held) return true;
    const s = g.debug.s, now = performance.now(), dt = Math.min(now - line.at, 100), sip = sh.table.sip(); line.at = now; line.quiet += dt; if (line.last === null) { line.last = s; line.quiet = 5000; line.turn = s.turn; }
    if (document.querySelector('dialog[open]')) return false;
    const drank = !!sip.phase; if (drank && !line.sip && s.winner < 0) tease(sip.p ? 'mine' : 'yours'); line.sip = drank;
    if (g.waits()) { line.idle += dt; if (line.idle > IDLE) { line.idle = 0; tease('idle'); } } else line.idle = 0;
    const rounds = s.ply === undefined; if (rounds && g.debug.judging != null) return false;   // 판정이 보인 뒤에 움직인다
    if (s === line.last || sh.table.busy()) return false; const ended = rounds && s.log.length > line.last.log.length; if (beat(s) === beat(line.last) && s.winner === line.last.winner) { line.last = s; line.turn = s.turn; return false; }   // 카드 순서만 정한 것은 수가 아니다
    const mine = line.turn === 0; line.last = s; line.turn = s.turn;
    if (mine) line.moves++, line.mine++;
    if (cutSeen !== day && NEAR[g.id] && (s.winner === 0 || s.winner < 0 && (rounds ? ended : mine && line.mine > 2) && NEAR[g.id](g.debug.R, s))) { cutIn(); return true; }
    if (ended && s.winner < 0) { const w = s.log.at(-1), won = w.w ?? w.win; if (line.said && (won === 0 || won === 1)) { tease(won ? 'yours' : 'mine'); return false; } }
    if (s.winner < 0 && mine) { if (!line.said) tease('open'); else if (line.moves >= 3) tease('any'); }
    return false;
  }
  return {
    get on() { return on; }, tick, finish, quit,
    /** 7일째: 진지한 판이라 도발 동작을 쉰다 */ get calm() { return on && day > 5; }, /** 화면을 옮겨도 이어 갈 곡(없으면 null) */ get tune() { return chain ? 'final' : null; },
    /** 프리모드의 규칙 단추: 알려 줄지 묻고, 그러라면 판 위에 짚어 준다. back(1 알려 줌, 0 매뉴얼로, -1 나감) */
    async tutor(g, back, reset) {                                    // reset이 있으면 대국 중: 설명하려면 판을 물려야 한다(back 2)
      if (on || lesson) return; const id = ++run; lesson = (k) => { lesson = null; run++; press?.(); hide(); back(k); };
      scene.classList.remove('here', 'narr', 'shard'); $('taleText').textContent = ''; $('taleName').textContent = ''; $('taleOpts').replaceChildren(); show('guide');
      if (reset) { await speak(ASK.late[0], id); if (id !== run) return; const k = await ask(ASK.late[1], [ASK.manual, ASK.restart], id); if (id !== run) return; if (!k) return lesson(0); await speak(ASK.miss, id); if (id !== run) return; reset(); await teach(g, id); if (id === run) lesson(2); return; }
      const k = await ask(ASK.tutor, [ASK.show, ASK.manual], id); if (id !== run) return; if (!k) await teach(g, id); if (id === run) lesson(k ? 0 : 1);
    },
    /** 프리모드의 곁말: 줄을 차례로 말하고, opts가 있으면 마지막 줄에서 고르게 한다. 고른 번호, 없으면 -1 */
    async aside(lines, opts) {
      if (on || lesson) return -1; const id = ++run; lesson = () => { lesson = null; run++; press?.(); hide(); }; scene.classList.remove('here', 'narr', 'shard'); $('taleText').textContent = ''; $('taleName').textContent = ''; $('taleOpts').replaceChildren(); skip = false; warm ??= load(pics); show('aside');
      let k = -1; for (let i = 0; i < lines.length && id === run; i++) { if (opts && i === lines.length - 1) k = await ask(lines[i], opts, id); else await speak(lines[i], id); }
      if (id !== run) return -1; lesson(); return k;
    },
    /** 첫 화면의 장부 단추: 읽기만 한다 */
    async book() { sfx('pick'); await Promise.race([ready, wait(1500)]); if (on) return; fresh = false; scene.dataset.bg = 'bar'; warm ??= load(pics); ledger(-1, false, true); },
    async open() { sfx('coin'); await Promise.race([ready, wait(1500)]); fresh = false; cutSeen = -1; if (done()) { scene.dataset.bg = 'bar'; warm ??= load(pics); ledger(); } else begin(0); },
    debug: { get day() { return day; }, get level() { return level; }, set level(v) { level = v; }, get lost() { return lost; }, get stage() { return stage; }, get cutSeen() { return cutSeen; }, get said() { return line.said; }, get playing() { return playing; }, get held() { return held; }, async teach(k) { const id = ++run, g = games.find((x) => x.id === k); on = true; skip = false; await enter(g); show('guide'); await teach(g, id); if (id === run) quit(); } },
  };
}

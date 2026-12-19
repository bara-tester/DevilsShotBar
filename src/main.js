// 오락실 껍데기: 로비와 게임을 오가고, 글, 버튼, 소리, 대화상자를 함께 쓴다.
// 게임을 더할 때: src/<이름>/game.js를 만들어 아래 GAMES에 넣고, 컴퓨터가 있으면 worker.js에도 올린다.
import { createTable } from './table.js';
import * as duel from './duel/game.js';
import { createSfx } from './sfx.js';
import { createSound } from './sound.js';
import { print } from './draw.js';
import { spin } from './spin.js';
import { createNet, loadMp } from './net.js';
import { createPeople } from './people.js';
import { ADJ, DRINK, pack, unpack, word, pairText, draw as drawNick } from './nick.js';
import { createLobby } from './lobby.js';
import { createTitle } from './title.js';
import { createDevil, TAUNTS } from './devil.js';
import { createBadges, HARD } from './badge.js';
import { createRank, face } from './rank.js';
import { createEggs, crown, CHESS } from './egg.js';
import { createBackend, local } from './backend.js';
import { track, tracked } from './track.js';
import { createStory } from './story.js';
import { GUIDE, createTour } from './guide.js';
import { tr, getLang, setLang } from './lang.js';
import * as twelve from './twelve/game.js';
import * as card from './card/game.js';
import * as fade from './fade/game.js';
import * as cover from './cover/game.js';
import * as rack from './rack/game.js';
import * as rail from './rail/game.js';
import * as wall from './wall/game.js';
import * as road from './road/game.js';
import * as insh from './insh/game.js';
import * as chessGame from './chess/game.js';
import { knightPic } from './chess/draw.js';
import workerSource from 'worker-source';
const GAMES = [twelve, card, duel, fade, cover, rack, rail, wall, road, insh];

const $ = (id) => document.getElementById(id);
const fail = (e) => { const b = $('err'); b.style.display = 'block'; b.textContent = /webgl/i.test(String(e)) ? tr('이 브라우저는 WebGL2를 지원하지 않아 게임을 열 수 없습니다.', 'This browser does not support WebGL2, so the game cannot open.') : tr('게임을 여는 중 오류가 났습니다: ', 'Something went wrong while opening the game: ') + (e?.message || e); };
addEventListener('unhandledrejection', (e) => fail(e.reason));
const pref = { get(k, d) { try { return localStorage.getItem('arcade:' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('arcade:' + k, v); } catch { /* 저장이 막힌 곳 */ } }, kept() { try { localStorage.setItem('arcade:t', '1'); localStorage.removeItem('arcade:t'); return String(localStorage) === '[object Storage]'; } catch { return false; } } };
setLang(pref.get('lang', /^ko/i.test(navigator.language || 'ko') ? 'ko' : 'en'));

if (!innerWidth || !innerHeight) await new Promise((ok) => addEventListener('resize', ok, { once: true }));
const wide = innerWidth / innerHeight > 1.1;
const hud = $('hud').content;
if (wide) $('over').append(hud); else { $('top').append(hud.getElementById('devil'), hud.getElementById('status')); $('top').append($('bMenu')); $('bottom').append(hud.getElementById('mine'), hud.getElementById('acts')); $('over').append(hud); }

(wide ? $('over') : $('top')).append($('say'));
const audio = createSound(pref), sfx = audio.sfx;

// ---- 컴퓨터: 워커에서 생각하고, 워커가 막힌 곳이면 화면 사이사이에 나눠 생각한다
let worker = null, asked = 0; const replies = new Map();
try { worker = new Worker(URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }))); worker.onerror = () => { worker = null; }; worker.onmessage = (e) => { if (replies.has(e.data.id)) replies.set(e.data.id, e.data.value); }; } catch { worker = null; }
/** 물어보고 표를 받는다. 매 틱 표를 부르면 답이 왔을 때 값을, 아니면 undefined를 준다 */
function ask(game, fn, args, gen) {
  const id = ++asked; let n = 0, g = null, value;
  replies.clear(); replies.set(id, undefined); if (worker) worker.postMessage({ id, game, fn, args });
  return () => {
    if (value !== undefined || (value = replies.get(id)) !== undefined) return value;
    if (!worker || ++n > 300) { g ??= gen(); const t0 = performance.now(); while (performance.now() - t0 < 8) { const r = g.next(); if (r.done) return (value = r.value); } }
    return undefined;
  };
}

// ---- 게임에 빌려 주는 것들
const net = createNet({ change: () => online(), match: (f) => found(f), left: () => gone(), again: () => seeking() });
const sh = { wide, sfx, ask, net, hover: -1, table: null, cfg: { mode: 'ai', level: 'normal', first: 0, match: 1 },
  name: (p) => (sh.cfg.mode === 'two' ? (p ? tr('분홍', 'Pink') : tr('초록', 'Green')) : p ? (sh.cfg.mode === 'net' ? tr('상대', 'Opponent') : tr('에타노르', "Eth'anor")) : tr('나', 'You')),
  /** 영어는 나(You)일 때 꼴이 달라진다: Your / You win */
  of: (p) => tr(sh.name(p) + '의', sh.cfg.mode !== 'two' && !p ? 'Your' : sh.name(p) + "'s"),
  wins: (p) => tr(sh.name(p) + ' 승리', sh.name(p) + (sh.cfg.mode !== 'two' && !p ? ' win' : ' wins')),
  turnText: (p) => (getLang() === 'en' ? sh.of(p) + ' turn' : sh.cfg.mode === 'two' ? sh.name(p) + ' 차례' : p ? sh.name(1) + ' 차례' : '내 차례'),
  status(title, p, msg, help) { $('turn').textContent = title; $('turn').className = 'big p' + p; $('msg').textContent = msg; $('help').textContent = help || ''; sync(); },
  /** 확정 단추. 글만 있고 fn이 null이면 눌리지 않는 상태로, 글이 null이면 숨긴다 */
  confirm(text, fn) { const b = $('bOk'); b.hidden = !text; if (text) { b.textContent = text; b.disabled = !fn; b.onclick = fn; } },
  /** 긴장되는 장면에서 배경음악을 줄인다 */
  hush: (ms) => audio.dip(ms), open, finish, toast,
  /** 칸의 자리(at)가 바뀌었다. 다음 틱에 단추를 옮긴다 */
  relayout: () => { rect = ''; } };
let entered = false, plays = 0, startedAt = 0, live = false;          // entered: 게스트인지 계정인지 골랐는가
let cur = null, spots = [], wins = [0, 0], round = 1;

const games = GAMES.map((g) => g.create(sh)), lobby = createLobby(sh, games), title = createTitle(sh), devil = createDevil({ el: $('devil'), sfx }), mine = createDevil({ el: $('mine'), sfx });
const chess = chessGame.create(sh), arena = [...games, chess];          // 숨은 체스: 화면은 게임이지만 로비, 점수, 뱃지에는 없다
sh.table = await createTable({ canvas: $('view'), wide, sfx, defs: [title, lobby, ...arena].map((g) => ({ id: g.id, paint: (c) => g.paint(c), render: (c, t) => g.render(c, t), ui: (c, b, t) => g.ui(c, b, t), tick: () => { place(); if (!story.tick(g)) g.tick(); watch(); } })) });
$('stage').addEventListener('pointerdown', () => sh.table.hurry(), true);   // 마시는 장면은 누르면 빨리 넘어간다

const badges = createBadges({ pref, games, shelf: $('shelf'), box: $('badges'), note: $('bNote'), prize: $('prize'), more: () => (eggs.has('chess') ? [knightPic(GOLD, 216, 'badge')] : []) });
const GOLD = { main: '#ffc933', light: '#fff3b0', dark: '#a8690a' };
const eggs = createEggs({ pref, ids: games.map((g) => g.id), box: $('eggs'), found: (e) => { const t = tr(`숨은 기록 발견: ${e.name[0]}`, `Secret found: ${e.name[1]}`); $('endEgg').textContent = t; $('endEgg').hidden = false; toast(t, true); sfx('coin'); track('egg_found', { egg: e.id }); ranking.sync().catch(() => {}); } });
const backend = createBackend(pref), ranking = createRank(backend, badges, eggs);
$('bKnight').append(knightPic({ main: '#391d2f', light: '#4a2a3e', dark: '#1c1121' })); $('bKnight').onclick = () => { if (eggs.tap()) dare(); }; addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#bKnight')) eggs.miss(); }, true);
let synced = Promise.resolve();                                       // 계정 기록을 읽어 온 때. 스토리가 진행 상황을 읽기 전에 기다린다

// ---- 칸마다 투명한 버튼을 얹는다. 마우스, 터치, 키보드, 화면 낭독기가 같은 길을 쓴다
let rect = '';
/** 컴퓨터와 둘 때는 에타노르, 사람끼리 둘 때는 양쪽 초상이 나온다. 판을 보고 표정을 고른다 */
const versus = () => sh.cfg.mode === 'ai' && arena.includes(cur), duo = () => arena.includes(cur) && (sh.cfg.mode === 'two' || sh.cfg.mode === 'net' && !!net.foe);
// 어려움에서 두지 않고 있으면 15초마다 도발 하나를 골라 3초 동안 보인다. 창이 열려 있거나 화면을 떠난 동안은 세지 않는다
const SLOW = 15000, TAUNT = 3000; let slowAt = 0, slowFor = 0, slowS = null, tease = '', teased = '';
function slow() {
  const now = performance.now(), dt = Math.min(now - slowAt, 100), S = cur.debug.s; slowAt = now; if (!versus() || sh.cfg.level !== 'hard' || story.calm) { slowFor = 0; tease = ''; return undefined; }
  if (S !== slowS || !cur.waits()) { slowS = S; slowFor = 0; } else if (!document.querySelector('dialog[open]')) slowFor += dt;
  if (slowFor % (SLOW + TAUNT) < SLOW) tease = ''; else if (!tease) { const l = TAUNTS.filter((k) => k !== teased); tease = teased = l[Math.floor(Math.random() * l.length)]; }
  return tease;
}
function watch() {
  const two = duo(); if (document.body.classList.contains('duo') !== two) sync(); if (!two && !versus()) return;
  const late = slow(), D = cur.debug, sip = sh.table.sip(), over = D.live && !D.judging && D.judging !== 0 && (!sh.table.busy() || sip.king), play = (who, p) => who.update({ fall: over && D.s.winner === 1 - p, sip: sip.p === p && sip.phase, ahead: D.live ? cur.ahead(p) : false, slow: p ? late : undefined });
  devil.cast(two ? 'pink' : 'devil'); play(devil, 1); if (two) { mine.cast('green'); play(mine, 0); }
}
let toastT = 0;
function toast(text, quiet) { const e = $('toast'); e.textContent = text; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1800); if (!quiet) sfx('skip'); }
function mount(g) {
  cur = g; sh.hover = -1; document.body.className = (wide ? 'wide' : 'tall') + ' ' + g.id + (g === title && !entered ? ' gate' : ''); document.title = g.title;
  for (const { b } of spots) b.remove();
  spots = g.spots.map((sp) => {
    const b = document.createElement('button'), c = document.createElement('span'); b.className = 'cell'; b.type = 'button'; b.dataset.key = sp.key; c.className = sp.sign ? 'sign' : 'count'; b.append(c);
    b.onclick = () => g.tap(sp.key); b.onpointerenter = b.onfocus = () => { sh.hover = sp.key; }; b.onpointerleave = b.onblur = () => { sh.hover = -1; };
    if (sp.cols) b.onkeydown = (e) => { const i = sp.key, n = sp.cols, d = { ArrowUp: -n, ArrowDown: n, ArrowLeft: i % n ? -1 : 0, ArrowRight: i % n < n - 1 ? 1 : 0 }[e.key], to = d && spots.find((q) => q.sp.key === i + d); if (to) { to.b.focus(); e.preventDefault(); } };
    $('over').append(b); return { sp, b, c };
  });
  rect = ''; place(); sync(); if (g === title) badges.shelf();
}
function sync() {
  if (!cur) return; document.body.classList.toggle('ai', versus()); document.body.classList.toggle('duo', duo()); $('devil').dataset.name = duo() ? `${sh.name(1)}${wide ? " / But'anor" : ''}` : ''; $('mine').dataset.name = `${sh.name(0)}${wide ? " / Prop'anor" : ''}`;
  for (const { sp, b, c } of spots) { const d = cur.describe(sp.key); b.classList.toggle('on', !!d.on); b.classList.toggle('soon', !!d.soon); b.disabled = !!d.off; b.setAttribute('aria-label', d.label); c.textContent = d.sign ?? d.badge ?? ''; c.hidden = !c.textContent; }
  for (const q of [0, 1]) { const w = $('who' + q); if (w) w.textContent = cur.who ? cur.who(q) : ''; }
  $('score').textContent = cur.match && sh.cfg.match > 1 && cur.debug.live ? tr(`${round}판째. `, `Game ${round}. `) + `${sh.name(0)} ${wins[0]} : ${wins[1]} ${sh.name(1)}` : '';
}
function place() {                                              // 장면 크기를 정하고 DOM을 같은 자리에 맞춘다
  const st = $('stage'), aw = st.clientWidth, ah = st.clientHeight, d = devicePixelRatio || 1, now = [aw, ah, d].join(), { W, H } = sh.table || {};
  if (!W || now === rect || !aw || !ah) return; rect = now;
  const s = Math.min(aw / W, ah / H), x = (aw - W * s) / 2, y = (ah - H * s) / 2;
  sh.table.resize(s * Math.min(d, 2.5)); Object.assign($('view').style, { width: W * s + 'px', height: H * s + 'px', left: x + 'px', top: y + 'px' });
  for (const id of ['over', 'people', 'title']) Object.assign($(id).style, { left: x + 'px', top: y + 'px' });
  document.body.classList.toggle('sm', s < 1.9);
  document.body.style.setProperty('--s', s + 'px'); document.body.style.setProperty('--f', (wide && s >= 3.5 ? 24 : wide && s < 1.9 ? 12 : wide && s >= 2.6 ? 18 : 14) + 'px');
  const put = (el, [a, b, w, h]) => Object.assign(el.style, { left: a * s + 'px', top: b * s + 'px', width: w * s + 'px', height: h * s + 'px' });
  document.body.style.setProperty('--top', y + 'px'); $('lobbyTitle').style.top = wide ? y + 3 * s + 'px' : Math.max(50, y + 18 * s) + 'px';
  for (const { sp, b, c } of spots) { put(b, sp.at); if (sp.sign) { put(c, sp.sign); c.style.lineHeight = sp.sign[3] * s + 'px'; } }
}

// ---- 드나들기와 대화상자
let moving = false;
async function go(g) {
  if (moving) return; $('toast').classList.remove('on'); moving = true; cur?.stop(); audio.music(story.tune || (arena.includes(g) ? 'game' : 'lobby')); for (const { b } of spots) b.disabled = true;
  document.body.classList.add('moving'); const fade = sh.table.switchTo(g.id);
  await new Promise((ok) => setTimeout(ok, 230)); mount(g); await fade; moving = false;
}
async function open(id) {
  const g = games.find((x) => x.id === id); if (!g || moving) return;
  sfx('coin'); sh.confirm(null); track('select_game', { game: id });
  await go(g); net.at(g.id); idle(); fillDialogs(g); openStart();
}
const offer = () => sh.confirm(tr('새 게임', 'New game'), () => openStart());   // 판이 없을 때는 큰 단추로 바로 시작하게 한다
const idle = () => { if (net.phase) return seeking(); sh.status(cur.title, 'x', tr('새 게임을 눌러 시작하세요.', 'Press New game to start.')); offer(); };
function picture(key) {                                         // 동물 스티커를 규칙 창에도 보인다
  const e = document.createElement('canvas'); e.width = e.height = 144; e.className = 'art'; e.setAttribute('aria-hidden', 'true'); e.getContext('2d').drawImage(print(key), 0, 0, 144, 144); return e;
}
function fillDialogs(g) {
  sides();
  $('sTitle').textContent = g.title; $('sBlurb').textContent = g.blurb(); $('fMatch').hidden = !g.match; $('moves').hidden = !g.diagrams().length;
  $('moves').replaceChildren(...g.diagrams().flatMap(({ n, on, text, art = [] }) => { const i = document.createElement('i'), d = document.createElement('div'); i.style.gridTemplateColumns = `repeat(${n}, ${n > 3 ? 8 : 12}px)`; i.className = n > 3 ? 'n5' : '';
    for (let k = 0; k < n * n; k++) { const s = document.createElement('s'); s.className = k === (n * n - 1) / 2 ? 'c' : on.includes(k) ? 'o' : ''; i.append(s); } d.append(...art.map(picture), text); return [i, d]; }));
  $('ruleList').replaceChildren(...g.rules().map((t) => { const li = document.createElement('li'); li.textContent = t; return li; }));
}
const form = $('start').querySelector('form'), lv = form.querySelector(`[name=level][value="${pref.get('level', 'normal')}"]`); if (lv) lv.checked = true;
// 창은 직접 닫는다. 올린 곳의 iframe이 폼 전송을 막으면(allow-forms 없음) method="dialog" 단추가 먹지 않는다
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.type !== 'submit') return; e.preventDefault(); d.close(b.value); });
const openStart = () => { if (cur === chess) return chessStart(); const only = HARD.includes(cur.id), l = form.elements.level; for (const r of l) r.closest('label').style.display = only && r.value !== 'hard' ? 'none' : ''; l.value = only ? 'hard' : pref.get('level', 'normal'); sides(); $('start').returnValue = ''; $('start').showModal(); };
const sides = form.onchange = () => { const two = form.elements.mode.value === 'two'; $('fLevel').disabled = two; $('f0').textContent = two ? tr('초록(아래)', 'Green (bottom)') : tr('나', 'You'); $('f1').textContent = two ? tr('분홍(위)', 'Pink (top)') : tr('에타노르', "Eth'anor");
  const on = form.elements.mode.value === 'net'; $('fLevel').hidden = on; $('fFirst').hidden = on || !two && cur?.dealt && form.elements.level.value === 'hard'; $('fMatch').hidden = on || !cur?.match; info(); };
let opener = 0, draw = false;                                     // draw: 선을 병으로 뽑는다
$('start').onclose = () => { if ($('start').returnValue !== 'go') return; const e = form.elements;
  Object.assign(sh.cfg, { mode: e.mode.value, level: e.level.value, first: +e.first.value || 0, match: cur.match ? +e.match.value : 1 }); draw = e.first.value === 'r' && !$('fFirst').hidden; opener = sh.cfg.first; if (!HARD.includes(cur.id)) pref.set('level', sh.cfg.level); wins = [0, 0]; round = 1; sh.confirm(null);
  if (sh.cfg.mode === 'net' && net.online) { sh.cfg.match = 1; net.seek(''); if (net.phase === 'find') seeking(); return; }
  if (sh.cfg.mode === 'net') sh.cfg.mode = 'ai'; net.play(); begin(); };
// ---- 숨은 체스: 로비의 나이트를 연달아 세 번 누르면 에타노르가 묻는다. 어려움, 선은 병으로 뽑는다
const chessStart = () => { clear(); Object.assign(sh.cfg, { mode: 'ai', level: 'hard', first: 0, match: 1 }); draw = true; opener = 0; wins = [0, 0]; round = 1; sh.confirm(null); net.play(); begin(); };
async function dare() {
  if (moving || story.on || cur !== lobby) return; track('chess_ask'); const k = await story.aside(eggs.has('chess') ? CHESS.again : CHESS.ask, CHESS.opts); if (k !== 0 || cur !== lobby || moving) return;
  sfx('coin'); await go(chess); if (cur !== chess) return; fillDialogs(chess); sh.status(chess.title, 'x', ''); chessStart();
}
/** 한 판을 시작한다 */
async function begin() { if (draw) { const g = cur; cur.stop(); sh.status(tr('선 뽑기', 'First move'), 'x', '', ''); opener = sh.cfg.first = Math.random() < 0.5 ? 0 : 1; await spin({ first: opener, names: [sh.name(0), sh.name(1)], sfx, hush: sh.hush }); if (cur !== g) return; } kickoff(); }
function kickoff() { live = true; startedAt = Date.now(); $('endEgg').hidden = true; track('game_start', { game: cur.id, mode: sh.cfg.mode, level: sh.cfg.mode === 'ai' ? sh.cfg.level : 'none', first: sh.cfg.first, match: sh.cfg.match, play_no: ++plays }); cur.start(); }
const ended = (result, ply) => { if (!live) return; live = false; track('game_end', { game: cur.id, mode: sh.cfg.mode, level: sh.cfg.mode === 'ai' ? sh.cfg.level : 'none', result, ply, seconds: Math.round((Date.now() - startedAt) / 1000) }); eggs.over(cur.id, result, ply); };
const tour = createTour({ layer: $('tour'), view: $('view'), wide, find: (k) => spots.find((q) => q.sp.key === k)?.sp.at, size: () => sh.table.W, floor: () => $('taleTalk').getBoundingClientRect().top });
/** 스토리: 장면 뒤에서 게임 화면으로 옮겨 두고, 대본이 끝나면 판을 시작한다 */
const story = createStory({ sh, games, badges, audio, sfx, ready: { then: (a, b) => synced.then(a, b) }, save: () => ranking.sync().catch(() => {}),
  enter: async (g) => { if (cur !== g) await go(g); else cur.stop(); if (!story.on) return; $('bNew').hidden = true; net.at(g.id); fillDialogs(g); sh.status(g.title, 'x', ''); sh.confirm(null); },
  play: (level, random) => { Object.assign(sh.cfg, { mode: 'ai', level, first: 0, match: 1 }); draw = random; opener = 0; wins = [0, 0]; round = 1; net.play(); begin(); },
  leave: async () => { $('bNew').hidden = false; net.at(''); sh.confirm(null); while (moving) await new Promise((ok) => setTimeout(ok, 60)); await go(title); },
  guide: { steps: (g) => GUIDE[g.id] || [], draw: (st) => tour.draw(st), on: (v) => { if (document.body.classList.contains('guide') === v) return; document.body.classList.toggle('guide', v); rect = ''; place(); if (!v) tour.clear(); } } });
async function finish(w, ply) {
  ended(w === 2 ? 'draw' : sh.cfg.mode === 'two' ? (w ? 'pink' : 'green') : w ? 'lose' : 'win', ply);
  const down = w === 0 && (versus() || duo()) ? devil : w === 1 && duo() ? mine : null; if (down) { const g = cur; if (!await down.fallen() || cur !== g || moving) return; }   // 진 쪽이 쓰러진 뒤에 결과를 띄운다
  if (story.on) return story.finish(w);
  if (cur === chess) { const g = cur, first = !eggs.has('chess'); await story.aside(w === 0 ? (first ? CHESS.win : CHESS.win2) : w === 1 ? CHESS.lose : CHESS.draw); if (cur !== g || moving) return; if (w === 0) { eggs.win('chess'); badge(); } }   // 이기면 꾸밈말이 체스왕으로 바뀌고 나이트 뱃지가 붙는다. 점수와 뱃지에는 들어가지 않는다
  const lost = sh.cfg.mode !== 'two' && w === 1, need = sh.cfg.match > 1 ? 2 : 1; if (w < 2) wins[w]++; sync();
  audio.dip(1500); sfx(w === 2 ? 'draw' : lost ? 'lose' : 'win');
  const done = need === 1 || Math.max(...wins) >= need || round >= 5, best = need === 1 ? w : wins[0] === wins[1] ? 2 : wins[0] > wins[1] ? 0 : 1, won = done ? best : w, what = need > 1 && !done ? tr(`${round}판 `, `Game ${round}: `) : '';
  $('endT').textContent = what + (won === 2 ? tr('무승부', 'Draw') : sh.cfg.mode === 'two' ? sh.wins(won) : won ? tr('졌습니다', 'You lose') : tr('이겼습니다', 'You win')); $('endT').className = 'p' + won;
  $('endM').textContent = `${$('msg').textContent} ` + tr(`${ply}${cur.unit?.() || '수'} 만에 끝났습니다.`, `Finished in ${ply} ${cur.unit?.() || 'moves'}.`) + (need > 1 ? ` ${sh.name(0)} ${wins[0]} : ${wins[1]} ${sh.name(1)}` : '');
  $('bAgain').textContent = done ? tr('다시 두기', 'Play again') : tr('다음 판', 'Next game'); $('bAgain').value = done ? 'again' : 'next'; if (sh.cfg.mode === 'net') again();
  badges.none(); ranking.hide($('endRank')); $('endP').hidden = true;
  if (done && sh.cfg.mode === 'ai' && cur !== chess) {                             // 컴퓨터와의 승부가 끝났다: 뱃지와 점수, 랭킹
    const was = badges.points(); if (best === 0 && badges.win(cur, sh.cfg.level)) { sfx('full'); track('unlock_achievement', { achievement_id: cur.id + ':' + sh.cfg.level }); }
    const pt = badges.points(); $('endP').hidden = false; $('endP').textContent = tr(`내 점수 ${pt} / ${badges.max}점`, `Your score: ${pt} / ${badges.max}`) + (pt > was ? ` (+${pt - was})` : ''); if (pt > was) track('post_score', { score: pt }); ranking.show($('endRank'));
  }
  clear(); $('end').returnValue = ''; $('end').showModal();
}
/** 온라인 대국이 끝난 뒤의 단추: 상대가 있으면 한 판 더, 없으면 다른 상대 */
function again() { const b = $('bAgain'), on = !!net.phase; b.textContent = on ? tr('한 판 더', 'Rematch') : tr('다른 상대 찾기', 'Find another'); b.value = on ? 'rematch' : 'seek'; }
$('end').onclose = () => { const v = $('end').returnValue, on = sh.cfg.mode === 'net';
  if (on && !v) { if (net.phase === 'match') sh.confirm(tr('한 판 더', 'Rematch'), () => more()); return; }
  if (on) return v === 'rematch' && net.phase ? more() : find(); if (!v) return offer();
  if (v === 'next') { round++; sh.cfg.first = 1 - sh.cfg.first; kickoff(); } else { round = 1; wins = [0, 0]; sh.cfg.first = opener; begin(); } };
/** 결과나 시작 창을 띄우기 전에 옵션과 규칙 창을 걷는다 */
const clear = () => { for (const d of ['menu', 'rules']) if ($(d).open) $(d).close(); };
$('bMenu').onclick = () => { sfx('pick'); $('menu').showModal(); };
$('bNew').onclick = () => { clear(); openStart(); }; const manual = () => { $('rules').showModal(); $('rules').scrollTop = 0; };
$('bRules').onclick = $('bRules2').onclick = () => {                // 프리모드에서는 에타노르가 알려 줄지 먼저 묻는다
  const st = $('start').open; clear(); if (story.on || !GUIDE[cur.id]) return manual(); if (st) $('start').close('');
  const d = cur.debug, mid = d.live && d.s.winner < 0; if (mid && sh.cfg.mode === 'net') return manual();   // 온라인 대국은 혼자 물릴 수 없다
  story.tutor(cur, (k) => { if (st) $('start').showModal(); else if (k === 2) openStart(); if (k === 0) manual(); }, mid ? () => { cur.stop(); idle(); } : null);
};
$('bExit').onclick = $('bExit2').onclick = () => { ended('quit', 0); clear(); if (story.on) { sfx('exit'); return story.quit(); } $('start').close(); sh.confirm(null); net.at(''); sfx('exit'); go(lobby); };
$('bRank').onclick = () => { sfx('pick'); const n = badges.points(); $('rNote').textContent = tr(`에타노르를 이기면 쉬움 100점, 보통 200점, 어려움 500점. 게임마다 가장 높은 점수만 더합니다. 내 점수는 ${n} / ${badges.max}점입니다.`, `Beat Eth'anor: Easy 100, Normal 200, Hard 500. Only your best result in each game counts. Your score: ${n} / ${badges.max}.`); ranking.show($('rankBox')); track('open_ranking'); $('rank').showModal(); $('rank').scrollTop = 0; };
$('bBook').onclick = () => { if (!moving && !story.on) story.book(); };
$('bColl').onclick = () => { sfx('pick'); badges.fill(); eggs.fill(); $('coll').showModal(); $('coll').scrollTop = 0; track('open_collection'); ranking.sync().then(() => { if ($('coll').open) { badges.fill(); eggs.fill(); } }, () => {}); }; $('bStory').onclick = () => { if (!moving && !story.on) { track('story_tap'); named(() => story.open()); } }; $('bFree').onclick = () => named(() => { sfx('coin'); go(lobby); }); $('bBack').onclick = () => { sfx('exit'); go(title); };
if (!wide) $('bottom').append($('bBack'));
// ---- 온라인: 상대 찾기, 한 판 더, 끊김. 연결이 안 되면 온라인 단추만 꺼지고 나머지는 그대로다
function seeking() {                                            // 찾는 중이거나 한 판 더를 기다리는 중
  cur.stop(); const w = net.phase === 'want'; sh.status(w ? tr('한 판 더', 'Rematch') : tr('상대 찾는 중', 'Searching'), 'x', w ? tr('상대의 답을 기다립니다.', 'Waiting for your opponent.') : tr('같은 게임을 고른 사람이 오면 바로 시작합니다.', 'Starts when someone joins.'));
  sh.confirm(tr('에타노르와 두기', "Play Eth'anor"), () => { sh.confirm(null); sh.cfg.mode = 'ai'; net.play(); cur.start(); });
}
const more = () => { sh.confirm(null); net.rematch(); if (net.phase === 'want') seeking(); };
const find = () => { if (net.online) { net.seek(''); if (net.phase === 'find') seeking(); } else openStart(); };
function found(first) { clear(); for (const d of ['start', 'end']) if ($(d).open) { $(d).returnValue = ''; $(d).close(); } sh.cfg.mode = 'net'; sh.cfg.match = 1; sh.cfg.first = first; sh.confirm(null); sfx('coin'); cur.start(); }
function gone() {
  if (!arena.includes(cur) || sh.cfg.mode !== 'net') return; const s = cur.debug.s, over = cur.debug.live && s.winner >= 0; if ($('end').open || over) { again(); sh.confirm(null); if (!$('end').open) cur.refresh(); return; }
  cur.stop(); sh.confirm(null); idle(); $('endT').textContent = net.online ? tr('상대가 나갔습니다', 'Opponent left') : tr('연결이 끊겼습니다', 'Connection lost'); $('endT').className = 'px'; $('endM').textContent = tr('이 판은 승패 없이 끝납니다.', 'This game ends with no result.'); badges.none(); ranking.hide($('endRank')); $('endP').hidden = true; again(); clear(); $('end').returnValue = ''; $('end').showModal();
}
const info = () => { $('oNet').hidden = $('netInfo').hidden = !net.online; const n = arena.includes(cur) ? net.waiting(cur.id) : 0; $('netInfo').textContent = net.online ? (n ? tr(`온라인에서 ${n}명이 상대를 기다립니다.`, `${n} waiting for a match online.`) : tr('온라인에 연결됐습니다.', 'Connected online.')) : net.status === 'connecting' ? tr('온라인에 연결하는 중입니다.', 'Connecting online...') : net.status === 'idle' ? tr('온라인 연결이 잠시 쉬고 있습니다.', 'Online is paused.') : tr('지금은 온라인 대국을 할 수 없습니다.', 'Online play is not available now.'); };
const people = createPeople({ box: $('people'), foe: $('foe'), bar: $('emo'), wide, net, sfx, spotOf: (id) => { const i = games.findIndex((g) => g.id === id); if (i < 0) return wide ? 26 : 12; const [x, , w] = lobby.spots[i].at; return x + w / 2; },
  onPick: async (p) => { const g = p && games.find((x) => x.id === p.g); if (!g || cur !== lobby) return; await open(g.id); if (!net.online || !$('start').open) return; form.elements.mode.value = 'net'; sides(); } });
function online() {
  const r = form.querySelector('[value=net]'); r.disabled = !net.online; if (r.checked && !net.online && $('start').open) { form.elements.mode.value = 'ai'; sides(); } info(); people.update();
  if ($('end').open && sh.cfg.mode === 'net') { again(); if (net.foeWants) $('bAgain').textContent = tr('한 판 더 (상대가 기다림)', 'Rematch (they are ready)'); }
  const n = net.peers.length + 1, w = net.peers.filter((p) => p.a === 2).length; $('crowd').textContent = net.online ? tr(`지금 ${n}명이 있습니다.`, n > 1 ? `${n} people are here.` : 'You are the only one here.') + (w ? tr(` ${w}명이 상대를 찾고 있습니다.`, ` ${w} looking for a match.`) : '') : '';
}
const label = () => { $('bSound').textContent = audio.label; $('bSound2').dataset.mode = audio.debug.mode; for (const id of ['bSound', 'bSound2']) $(id).setAttribute('aria-label', tr('소리 설정: ', 'Sound setting: ') + audio.label); $('bSound2').title = audio.label; $('bRank').title = 'Ranking'; $('bColl').title = 'Collection'; };
$('bSound').onclick = $('bSound2').onclick = (e) => { audio.next(); label(); sfx('tick'); if (e.currentTarget.id === 'bSound2') toast(audio.label, true); };   // 아이콘에는 글이 없으니 바뀐 설정을 잠깐 보여 준다

// ---- KR/EN: HTML의 글은 data-en에, 나머지는 tr()에 두 언어가 있다. 제목은 바꾸지 않는다
function relang() {
  const en = getLang() === 'en'; document.documentElement.lang = en ? 'en' : 'ko';
  for (const e of document.querySelectorAll('[data-en]')) { e.dataset.ko ??= e.textContent; e.textContent = en ? e.dataset.en : e.dataset.ko; }
  for (const b of document.querySelectorAll('.lang')) { b.children[0].className = en ? '' : 'on'; b.children[1].className = en ? 'on' : ''; b.setAttribute('aria-label', en ? 'Language: English. Switch to Korean' : '언어: 한국어. 영어로 바꾸기'); }
  $('bMenu').setAttribute('aria-label', tr('옵션', 'Options')); $('nRoll2').setAttribute('aria-label', tr('주사위로 뽑기', 'Roll the dice')); nickShow(); label(); badge(); sides(); if (!cur) return; if (cur === title) badges.shelf(); if (arena.includes(cur)) { fillDialogs(cur); if (cur.debug.live) cur.refresh(); else idle(); } sync(); online();
}
for (const b of document.querySelectorAll('.lang')) b.onclick = () => { if (moving) return; setLang(getLang() === 'en' ? 'ko' : 'en'); pref.set('lang', getLang()); track('change_language', { to: getLang() }); relang(); sfx('tick'); };

// ---- 시작 문: 게스트인지 계정인지 고른 뒤에 첫 화면 단추가 나온다. 로그인한 사람은 다음부터 바로 들어간다
/** 첫 화면의 계정 단추와 계정 창 */
function badge() {
  const u = backend.user; $('bAcct').setAttribute('aria-label', tr('계정', 'Account')); $('bAcct').title = u ? nickOk && pairText(crown(eggs.record().eggs, nick)) || 'Google' : 'Guest'; $('bAcct').classList.toggle('in', !!u);
  $('aName').textContent = u ? nickOk && pairText(crown(eggs.record().eggs, nick)) || tr('별명 없음', 'No nickname') : tr('게스트', 'Guest'); $('aFace').replaceChildren(face(u && nickOk ? pack(nick) : 0)); $('bGoogle2').hidden = !!u; $('bOut').hidden = $('bDel').hidden = !u;
  $('aNote').textContent = u ? tr('점수와 뱃지가 이 계정에 저장됩니다.', 'Your score and badges are saved to this account.') : tr('랭킹은 저장되지 않습니다. 뱃지는 이 브라우저에만 남습니다.', 'Your ranking is not saved. Badges stay in this browser only.');
  const policy = Object.assign(document.createElement('a'), { href: 'privacy.html', target: '_blank', rel: 'noopener', textContent: tr('개인정보 처리방침', 'Privacy policy') });
  $('gNote').replaceChildren(backend.off ? tr('Google 로그인은 준비 중입니다.', 'Google sign-in is coming soon.') : backend.trial ? tr('연결 전입니다. 시험용 계정으로 들어갑니다.', 'Not connected yet. This signs in to a test account.') : tr('랭킹에는 주사위로 뽑은 별명만 보입니다.', 'Only the nickname you roll is shown in the ranking.'), document.createElement('br'), policy);
  for (const b of [$('bGoogle'), $('bGoogle2')]) b.disabled = !!backend.off;
}
function enter() {                                              // 고른 계정으로 들어간다
  entered = true; document.body.classList.remove('gate'); badges.use(backend.user?.id); eggs.use(backend.user?.id); badge(); badges.shelf();
  synced = ranking.sync().then(() => { if (cur === title) badges.shelf(); }, () => {});
}
// ---- 별명: 꾸밈말 + 술 이름을 주사위로 뽑는다. 글자를 직접 받지 않고, 한 번 정하면 바꿀 수 없다. 계정에는 번호로 저장한다
let nick = unpack(Number(pref.get('nick', 0))) || [drawNick(ADJ), drawNick(DRINK)], nickOk = !!pref.get('nickOk', '');
function nickShow() { $('nA2').textContent = word(ADJ, nick[0]); $('nB2').textContent = word(DRINK, nick[1]); }
const nickKeep = () => { nickOk = true; pref.set('nick', String(pack(nick))); pref.set('nickOk', '1'); };
$('nRoll2').onclick = () => { nick = [drawNick(ADJ), drawNick(DRINK)]; nickShow(); sfx('pick'); const b = $('nRoll2'); b.classList.remove('roll'); void b.offsetWidth; b.classList.add('roll'); };   // roll: 굴리는 6프레임(index.html의 @keyframes dice)
$('nRoll2').onanimationend = (e) => { if (e.animationName === 'dice') e.currentTarget.classList.remove('roll'); };
/** 첫 게임(스토리든 프리든)에 들어가기 전에 별명을 한 번 정하게 한다. 로그인했으면 계정에 올리고 기록도 저장한다 */
function named(then) {
  if (nickOk) return then(); const d = $('nickAsk'); if (d.open) return; nickShow();
  d.onclose = () => { nickKeep(); badge(); if (backend.user) backend.setNick(pack(nick)).then(() => { track('set_nickname'); return ranking.sync(); }).catch(() => {}); then(); }; d.showModal();
}
/** 별명이 없는 계정: 들어가자마자 묻는다. 이 브라우저에서 쓰던 별명이 먼저 보이고, 주사위로 바꿀 수 있다 */
let unnamed = false;
function claim() {
  if (!unnamed || !backend.user) return; const d = $('nickAsk'); if (d.open) return; nickShow();
  d.onclose = () => { unnamed = false; nickKeep(); badge(); backend.setNick(pack(nick)).then(() => { track('set_nickname'); return ranking.sync(); }).catch(() => {}); }; d.showModal();
}
/** 로그인한 계정의 별명을 읽어 쓴다. 계정에 없으면 claim()으로 묻는다 */
async function welcome() {
  let r; try { r = await backend.load(); } catch { return true; }
  const p = unpack(Number(r?.nick)); unnamed = !p; if (p) { nick = p; nickKeep(); }
  return true;
}
let signing = false;
async function google() {
  if (signing) return; signing = true; sfx('pick');
  try { const u = await backend.signIn(); if (u) { track('login', { method: backend.trial ? 'trial' : 'google' }); if (await welcome()) { $('acct').close(); enter(); sfx('coin'); claim(); } } }
  catch { toast(tr('로그인하지 못했습니다', 'Sign-in failed')); track('login_fail'); }
  signing = false;
}
$('bGuest').onclick = () => { sfx('coin'); track('guest_start'); enter(); }; $('bGoogle').onclick = $('bGoogle2').onclick = google;
$('bAcct').onclick = () => { sfx('pick'); badge(); $('acct').showModal(); };
const leave = () => { $('acct').close(); badges.use(''); eggs.use(''); entered = false; document.body.classList.add('gate'); badge(); sfx('exit'); };
$('bOut').onclick = async () => { await backend.signOut().catch(() => {}); if (backend.user) return; leave(); track('logout'); };
// 탈퇴: 서버 기록을 지우고, 이 브라우저에 남은 그 계정의 뱃지, 이스터에그, 스토리 진행(arcade:*:uid)도 지운다. 별명은 게스트도 쓰는 이 브라우저의 것이라 남긴다
$('bDel').onclick = () => { sfx('pick'); $('delAsk').showModal(); };
let removing = false;
$('bDelOk').onclick = () => {
  if (removing) return; removing = true; const id = backend.user?.id;
  backend.remove().then((ok) => {   // 앞에 await를 두지 않는다. 다시 로그인 창이 바로 떠야 한다
    if (!ok) return;
    try { for (const k of Object.keys(localStorage)) if (id && k.startsWith('arcade:') && k.endsWith(':' + id)) localStorage.removeItem(k); } catch { /* 저장이 막힌 곳 */ }
    $('delAsk').close(); leave(); toast(tr('기록을 지웠습니다', 'Your records were deleted')); track('delete_account');
  }, () => { $('delAsk').close(); toast(tr('지우지 못했습니다. 잠시 뒤에 다시 해 주세요.', 'Could not delete. Please try again later.')); }).finally(() => { removing = false; });
};
relang();
backend.restore().catch(() => null).then(async (u) => { if (!u) track('gate_view'); else { if (await welcome()) { enter(); claim(); } } document.documentElement.classList.add('ready'); });
setTimeout(() => document.documentElement.classList.add('ready'), 2000);     // 확인이 늦어도 게스트로는 시작할 수 있게 한다

mount(title); audio.music('lobby');
setInterval(() => net.tick(), 500);                              // 짝짓기와 자리 비움만 살핀다. 바뀐 것이 없으면 아무것도 보내지 않는다
loadMp().catch(() => null).then((mp) => { net.attach(mp); mp?.on('event', (e) => people.event(e)); });
/** 점검용 손잡이. 공개 주소에서는 내놓지 않는다 */
if (local) globalThis.__arcade = { backend, badges, eggs, chess, dare, tracked, story, sh, net, audio, createSfx, get cur() { return cur; }, games: Object.fromEntries(games.map((g) => [g.id, g])), open };

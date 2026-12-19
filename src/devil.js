// 초상: 에타노르(art/devil.webp, 컴퓨터), 프로파노르(art/green.webp, 초록 편), 부타노르(art/pink.webp, 분홍 편). 한 장(4×3칸)에 열두 장면이 들어 있다
// 0~1 기본, 2~3 우세, 4~5 마심, 6~11 병째 마시고 쓰러짐. 도발은 동작마다 따로 한 장(3×2칸, 에타노르만)이고 장면 번호에 12를 더해 쓴다
import { shelf, still } from './table.js';
const LOOP = { idle: [[0, 1100], [1, 320]], lead: [[2, 460], [3, 460]] }, FALL = [[6, 450], [7, 480], [8, 480], [9, 620], [10, 260], [11, 900]];
// 도발 동작: 3초(main.js의 TAUNT) 길이로 맞춘 장면 순서
const rep = (n, l) => Array(n).fill(l).flat(), MOVE = {
  taunt: rep(6, [[12, 50], [13, 50], [14, 50], [15, 150], [16, 100], [17, 100]]),                                                    // 들썩이며 재촉
  'taunt-peep': [[12, 520], [13, 420], [14, 380], [15, 420], [16, 380], [17, 420], [15, 460]],                                        // 모니터링: 다가와 렌즈에 눈을 댄다
  'taunt-tongue': [[12, 260], [13, 200], [14, 260], [15, 200], ...rep(5, [[16, 200], [17, 200]]), [15, 80]],                          // 메롱
  'taunt-beckon': [[12, 380], [13, 180], ...rep(4, [[14, 170], [15, 110], [16, 220], [17, 110]])] };                                    // 덤벼 보라는 손짓
export const TAUNTS = Object.keys(MOVE);
export function createDevil({ el, sfx }) {
  const spr = document.createElement('i'), hop = document.createElement('i'), back = document.createElement('canvas'), c = back.getContext('2d'); back.width = 512; back.height = 440; c.scale(4, 4); c.fillStyle = '#1a1016'; c.fillRect(0, 0, 128, 110);
  shelf(c, 4, 4, 56, 120, 7); shelf(c, 68, 4, 56, 120, 23); c.fillStyle = 'rgba(26,16,22,.45)'; c.fillRect(0, 0, 128, 110); hop.className = 'hop'; el.append(back, spr, hop);
  let sheet = '', act = '', kept = null, mode = '', at = 0, frame = -1, waiters = [];
  const show = (n) => { if (n === frame) return; frame = n; el.classList.toggle('hopping', n > 11); if (n > 11) hop.style.backgroundPosition = `${(n - 12) % 3 * 50}% ${((n - 12) / 3 | 0) * 100}%`; else spr.style.backgroundPosition = `${n % 4 * 100 / 3}% ${(n / 4 | 0) * 50}%`; };
  const flush = (ok) => { const w = waiters; waiters = []; for (const f of w) f(ok); };
  function enter(m) { if (m === mode) return; if (mode === 'fall') flush(false); mode = m; at = performance.now(); el.dataset.mode = m; }
  return {
    /** 누구의 초상인지 바꾼다 */
    cast(name) { if (name !== sheet) { sheet = name; spr.style.backgroundImage = `url(art/${name}.webp)`; } },
    /** 매 틱: fall 졌다, sip 마시는 장면(false | 'gulp' | 'after'), ahead 이기고 있다(undefined면 그대로), slow 도발 이름('' 이면 쉼, undefined면 도발이 없는 판) */
    update({ fall, sip, ahead, slow }) {
      if (slow !== undefined) kept ??= TAUNTS.map((k) => { const i = new Image(); i.src = `art/${k}.webp`; return i; });   // 쓸 판에서만 미리 받는다
      if (slow && slow !== act) { act = slow; hop.style.backgroundImage = `url(art/${act}.webp)`; el.classList.toggle('peep', act === 'taunt-peep'); if (mode === 'taunt') mode = ''; }
      if (fall) enter('fall'); else if (sip) enter('sip'); else if (slow) enter('taunt'); else if (ahead !== undefined || mode === 'taunt' || mode === 'fall' || mode === 'sip' || !mode) enter(ahead ? 'lead' : 'idle');
      let q = performance.now() - at;
      if (mode === 'sip') return show(sip === 'gulp' ? 4 : 5);
      if (mode === 'fall') {
        const f = still ? undefined : FALL.find(([, ms]) => (q -= ms) < 0), n = f ? f[0] : 11; if (n !== frame) { if (n === 7 || n === 8) sfx('gulp', n - 7); if (n === 11) sfx('thud'); } show(n); if (!f) flush(true); return;
      }
      const L = mode === 'taunt' ? MOVE[act] : LOOP[mode], sum = L.reduce((a, [, ms]) => a + ms, 0); q %= sum; show(still ? L[0][0] : L.find(([, ms]) => (q -= ms) < 0)[0]);
    },
    /** 쓰러지는 장면이 끝나면 true, 도중에 판이 바뀌면 false */
    fallen: () => (mode === 'fall' ? new Promise((ok) => waiters.push(ok)) : Promise.resolve(true)),
    get mode() { return mode; }, get frame() { return frame; }, get act() { return act; },
  };
}

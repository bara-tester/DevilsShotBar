// 소리 틀: 배경음악(로비, 게임)과 효과음, 켬 / 효과음만 / 끔
import { createSfx } from './sfx.js';
import { tr } from './lang.js';
const MODES = ['all', 'sfx', 'off'], LABEL = { all: () => tr('소리 켬', 'Sound on'), sfx: () => tr('효과음만', 'SFX only'), off: () => tr('소리 끔', 'Sound off') };
export function createSound(pref) {
  let mode = pref.get('audio', pref.get('sound', '1') === '0' ? 'off' : 'all'), ac = null, fx = null, want = null, timer = 0; if (!LABEL[mode]) mode = 'all';
  const track = { lobby: document.getElementById('bgmLobby'), game: document.getElementById('bgmGame'), final: document.getElementById('bgmFinal'), final4: document.getElementById('bgmFinal4') }, level = { lobby: 0, game: 0, final: 0, final4: 0 }; let duck = 1, duckEnd = 0;   // final, final4: 스토리 7일째의 앞 세 판과 넷째 판
  const wanted = (k) => k === want && mode === 'all' && !document.hidden;
  function start(k) { const a = track[k]; if (a && a.paused && wanted(k)) a.play()?.catch(() => { /* 첫 누름 전에는 막힌다. 누르면 다시 부른다 */ }); }
  function step() {                                               // 50ms마다 음량을 옮긴다. 다 줄면 멈춘다
    if (performance.now() > duckEnd) duck = Math.min(1, duck + 0.04); let busy = duck < 1;
    for (const k in track) { const a = track[k], to = wanted(k) ? 1 : 0; if (!a) continue; level[k] += Math.sign(to - level[k]) * Math.min(Math.abs(to - level[k]), 0.09); a.volume = level[k] * duck; if (level[k] !== to) busy = true; else if (!to && !a.paused) a.pause(); }
    if (!busy) { clearInterval(timer); timer = 0; }
  }
  const run = () => { if (want) start(want); timer ||= setInterval(step, 50); };
  function engine() {
    if (!ac) { ac = new AudioContext(); const g = ac.createGain(), c = ac.createDynamicsCompressor(); g.gain.value = 0.9; c.threshold.value = -10; c.ratio.value = 6; c.attack.value = 0.002; g.connect(c).connect(ac.destination); fx = createSfx(ac, g); }
    if (ac.state === 'suspended') ac.resume(); return fx;
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (want && mode === 'all' && track[want]?.paused) run(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { for (const a of Object.values(track)) a?.pause(); } else run(); });
  return {
    sfx(name, x) { if (mode === 'off') return; try { engine()[name](x); } catch { /* 소리를 못 내도 게임은 계속된다 */ } },
    /** 배경음악을 바꾼다. 게임 곡은 들어갈 때마다 처음부터 */
    music(k) { if (want !== k && k !== 'lobby' && track[k]) { try { track[k].currentTime = 0; } catch { /* 아직 못 읽음 */ } } want = k; run(); },
    /** 승패 소리가 들리게 음악을 잠시 줄인다 */
    dip(ms) { duck = 0.3; duckEnd = performance.now() + ms; run(); },
    next() { mode = MODES[(MODES.indexOf(mode) + 1) % 3]; pref.set('audio', mode); run(); },
    get label() { return LABEL[mode](); }, debug: { track, level, get mode() { return mode; } },
  };
}

// 효과음: 유리잔, 술, 카드, 네온. 모두 그 자리에서 합성한다.
// 배경음악 두 곡이 F장조라 음은 F G A C D에서만 고른다. 어느 곡 위에서도 부딪히지 않는다.
const F2 = 87.31, C3 = 130.81, F3 = 174.61, A3 = 220, C4 = 261.63, D4 = 293.66, F4 = 349.23, G4 = 392, A4 = 440, C5 = 523.25, D5 = 587.33, F5 = 698.46, A5 = 880, C6 = 1046.5, D6 = 1174.66, F6 = 1396.91;
export function createSfx(ac, out) {
  const len = ac.sampleRate, buf = ac.createBuffer(1, len, len), d = buf.getChannelData(0); for (let i = 0, s = 1; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741824 - 1; }
  const env = (g, t, v, at, l) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + l); };
  /** 음 하나. to가 있으면 그 높이로 미끄러진다. lp는 저역 통과 */
  function tone(f, v, l, { at = 0, to, type = 'sine', a = 0.002, lp } = {}) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + l * 0.8); env(g, t, v, a, l);
    if (lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.Q.value = 5; q.frequency.setValueAtTime(lp, t); q.frequency.exponentialRampToValueAtTime(lp / 5, t + l); o.connect(q).connect(g); } else o.connect(g);
    g.connect(out); o.start(t); o.stop(t + l + 0.02);
  }
  function hiss(f, v, l, { at = 0, to, q = 1, type = 'bandpass', a = 0.002 } = {}) {
    const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + l); env(g, t, v, a, l);
    s.connect(b).connect(g).connect(out); s.start(t, (f * 0.37) % 0.8); s.stop(t + l + 0.02);
  }
  /** 유리 울림: 배음이 정수배가 아니라서 쨍하게 들린다 */
  const clink = (f, v, l = 0.5, at = 0) => [[1, 1, 1], [2.76, 0.45, 0.55], [5.4, 0.2, 0.25]].forEach(([m, g, s]) => tone(f * m, v * g, l * s, { at }));
  const stab = (fs, v, l, at = 0) => fs.forEach((f, i) => { tone(f, v, l, { at, type: 'sawtooth', lp: 2600, a: 0.006 }); tone(f * 1.006, v * 0.7, l, { at: at + i * 0.004, type: 'square', lp: 1800, a: 0.006 }); });
  const kick = (v, at = 0) => tone(C3, v, 0.2, { to: F2 / 2, at });
  return {
    pick() { clink(C6, 0.17, 0.3); },                                                         // 잔을 집는다
    place() { kick(0.38); hiss(420, 0.3, 0.07, { type: 'lowpass' }); clink(A5, 0.12, 0.35, 0.012); },     // 받침에 내려놓는다
    hit() { kick(0.5); clink(F6, 0.17, 0.75); clink(D6 * 1.02, 0.13, 0.6, 0.035); hiss(5200, 0.13, 0.22, { type: 'highpass' }); },   // 잔끼리 부딪친다
    drum(k) { const lo = Math.round(k * 30) % 2; tone(lo ? 118 : 92, 0.34 + k * 0.3, 0.15, { to: 48 }); hiss(lo ? 900 : 620, 0.1 + k * 0.14, 0.06, { q: 0.7 }); },        // 두구두구. k 0~1로 커진다
    swoosh() { hiss(380, 0.8, 0.32, { to: 2600, q: 1.4, a: 0.12 }); },                          // 잔이 다가온다
    gulp(n) { const f = 250 - n * 18; tone(f, 0.42, 0.13, { to: f * 0.5, a: 0.008 }); tone(f * 0.62, 0.3, 0.1, { to: f * 1.25, at: 0.085, a: 0.01 }); hiss(700, 0.07, 0.1, { to: 300, q: 3 }); },   // 꿀꺽
    pour(k) { hiss(650 + k * 1500, 0.5, 0.15, { q: 2.2, a: 0.03 }); tone(F4 * (1 + k), 0.15, 0.07, { to: F4 * (1.25 + k) }); },   // 차오를수록 높아진다. k 0~1
    full() { [F5, A5, C6].forEach((f, i) => clink(f, 0.11, 0.6, i * 0.06)); },
    card() { hiss(2600, 0.5, 0.06, { q: 0.8, to: 5200 }); tone(C5, 0.06, 0.06, { type: 'triangle' }); },
    uncard() { hiss(3600, 0.42, 0.06, { q: 0.8, to: 1600 }); tone(G4, 0.06, 0.06, { type: 'triangle' }); },
    deal() { for (let i = 0; i < 4; i++) hiss(2200 + i * 300, 0.2, 0.05, { at: i * 0.055, q: 0.8, to: 4600 }); stab([F3, C4], 0.07, 0.25, 0.22); },
    skip() { tone(D4, 0.12, 0.14, { to: C4, type: 'square', lp: 1200 }); },
    coin() { tone(C5, 0.1, 0.09, { type: 'square', lp: 5000 }); tone(F5, 0.1, 0.4, { type: 'square', lp: 5000, at: 0.085 }); clink(F6, 0.06, 0.5, 0.085); tone(F2, 0.3, 0.45, { type: 'sawtooth', lp: 900, at: 0.085 }); },   // 게임기에 동전
    exit() { tone(F4, 0.16, 0.12, { type: 'square', lp: 2200 }); tone(C4, 0.16, 0.25, { type: 'square', lp: 1800, at: 0.09 }); },
    thud() { kick(0.6); hiss(260, 0.5, 0.16, { type: 'lowpass' }); clink(C6, 0.12, 0.8, 0.09); clink(A5, 0.08, 0.6, 0.24); },   // 카운터에 엎어진다
    talk() { const f = 300 + Math.random() * 70; tone(f, 0.05, 0.05, { to: f * 0.85, type: 'triangle' }); },   // 대화 글자가 나올 때
    tick() { tone(A4, 0.2, 0.05, { type: 'triangle' }); },
    win() { const b = 0.163; stab([F3, A3, C4], 0.085, 0.18); stab([F3, A3, C4], 0.085, 0.18, b); stab([F3, C4, F4, A4], 0.09, 0.9, b * 3); kick(0.4); kick(0.4, b * 3); [F5, A5, C6, F6].forEach((f, i) => clink(f, 0.09, 0.9, b * 3 + i * 0.07)); },
    lose() { [[D4, 0], [C4, 0.2], [A3, 0.4]].forEach(([f, at]) => stab([f], 0.11, 0.22, at)); tone(F3, 0.2, 1, { to: F2 * 0.75, type: 'sawtooth', lp: 1100, at: 0.62 }); kick(0.4, 0.62); },
    draw() { clink(C6, 0.13, 0.5); clink(C6, 0.13, 0.7, 0.2); stab([F3, C4, G4], 0.06, 0.6, 0.2); },
  };
}

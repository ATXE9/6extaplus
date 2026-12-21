// Bütün sesler telefonda üretilir; ses dosyası yoktur.
let ac = null, out = null, noise = null;
export const sound = { on: true };
export function unlock() {
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); out = ac.createGain(); out.gain.value = .5;
    const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ac.resume();
}
export const suspend = () => ac && ac.suspend();
const env = (g, t, a, v, dur) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); };
function tone(f0, f1, dur, type = 'sine', v = .3, at = 0) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, .012, v, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05);
}
function hiss(f0, f1, dur, v = .3, q = 1, type = 'bandpass', at = 0) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, .03, v, dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + dur + .05);
}
const chime = (notes, type, gap = .07, v = .18, d = .6) => notes.forEach((n, i) => tone(n, n, d, type, v, i * gap));
const S = {
  shield: () => { chime([392, 523, 784], 'triangle', .05); hiss(900, 2600, .5, .1); },
  dark: () => { tone(160, 38, 1.1, 'sine', .6); hiss(1200, 120, 1, .25); },
  boom: () => { tone(130, 32, .8, 'sine', .8); hiss(3000, 150, .9, .5, .5, 'lowpass'); },
  ink: () => tone(620, 940, .25, 'sine', .15),
  zap: () => { for (let i = 0; i < 4; i++) hiss(5200, 900, .12, .4, 2, 'bandpass', i * .07); tone(900, 90, .3, 'sawtooth', .12); },
  fire: () => { hiss(280, 900, .9, .5, .7); tone(90, 180, .6, 'triangle', .25); },
  rain: () => { hiss(4500, 3200, 1.6, .16, .4); tone(70, 38, 1.3, 'triangle', .4); },
  bass: () => { tone(98, 49, .45, 'square', .18); tone(98, 49, .45, 'square', .18, .22); tone(196, 98, .4, 'sawtooth', .1, .22); },
  soft: () => chime([659, 880, 1175, 988], 'sine', .1, .14),
  pop: () => { for (let i = 0; i < 5; i++) tone(380 + i * 110, 900 + i * 120, .1, 'sine', .2, i * .06); },
  ice: () => chime([1568, 2093, 2637, 3136], 'triangle', .05, .1, .8),
  wind: () => hiss(300, 2200, .8, .5, .8),
  water: () => { hiss(500, 1400, 1.1, .3, .5); tone(220, 440, .5, 'sine', .15); },
  shot: () => { tone(1300, 220, .3, 'triangle', .25); hiss(3500, 500, .3, .15); },
  star: () => tone(440, 1320, .8, 'sine', .2),
  good: () => chime([523, 659, 988], 'triangle', .07, .22, .4),
  end: () => chime([392, 494, 587, 784], 'triangle', .13, .22, .9),
};
export function play(n) { if (sound.on && ac && ac.state === 'running' && S[n]) S[n](); }

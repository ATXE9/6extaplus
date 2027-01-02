// Bütün sesler ve müzik burada kodla üretilir; dışarıdan ses dosyası yok.
let A, ana, muzikG, efektG, gurultu; let muzikAcik = true, zaman = 0, adim = 0; export let evre = 0;
export function sesBaslat() {
  if (A) { A.state !== 'running' && A.resume().catch(() => {}); return; }
  try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  ana = A.createDynamicsCompressor(); ana.connect(A.destination); muzikG = A.createGain(); muzikG.gain.value = muzikAcik ? .34 : 0; muzikG.connect(ana); efektG = A.createGain(); efektG.gain.value = .6; efektG.connect(ana);
  gurultu = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = gurultu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  zaman = A.currentTime + .1; setInterval(muzikDongu, 60);
}
export const muzikAyar = a => { muzikAcik = a; if (A) muzikG.gain.setTargetAtTime(a ? .34 : 0, A.currentTime, .1); };
export const evreAyar = e => { evre = e; };
export const sesDurdur = () => A?.suspend().catch(() => {}); export const sesSurdur = () => A?.resume().catch(() => {});
function nota(f, t, s, tip, g, hedef, f2) { const o = A.createOscillator(), k = A.createGain(); o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + s); k.gain.setValueAtTime(0.0001, t); k.gain.linearRampToValueAtTime(g, t + Math.min(.02, s * .2)); k.gain.exponentialRampToValueAtTime(.0008, t + s); o.connect(k).connect(hedef); o.start(t); o.stop(t + s + .02); }
function hisirti(t, s, g, f, hedef, tip = 'lowpass') { const b = A.createBufferSource(), k = A.createGain(), q = A.createBiquadFilter(); b.buffer = gurultu; b.loop = true; q.type = tip; q.frequency.value = f; k.gain.setValueAtTime(g, t); k.gain.exponentialRampToValueAtTime(.0008, t + s); b.connect(q).connect(k).connect(hedef); b.start(t, Math.random() * .5); b.stop(t + s); }
const hz = n => 440 * 2 ** ((n - 69) / 12);
// Re dorian üzerinde özgün tema: 4 akor, evre ilerledikçe katman eklenir
const AKOR = [[50, 57, 62, 65], [48, 55, 60, 64], [53, 60, 65, 69], [55, 59, 62, 67]], EZGI = [74, 0, 77, 76, 0, 72, 74, 0, 69, 0, 72, 74, 0, 0, 67, 69, 77, 0, 79, 81, 0, 77, 76, 0, 74, 72, 0, 71, 74, 0, 0, 0];
function muzikDongu() {
  if (A.state !== 'running') return; if (zaman < A.currentTime - .5) zaman = A.currentTime + .05;
  const vur = 60 / [84, 100, 116, 132][evre] / 2;
  while (zaman < A.currentTime + .2) {
    const i = adim % 32, a = AKOR[(adim >> 3) % 4], t = zaman;
    if (i % 8 === 0) for (const n of a) nota(hz(n), t, vur * 8.5, 'triangle', .11, muzikG);
    nota(hz(a[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12), t, vur * 1.6, 'sine', .13, muzikG);
    const e = EZGI[i]; if (e && ((adim >> 5) % 2 || evre > 1)) nota(hz(e), t, vur * 2.2, evre > 1 ? 'square' : 'triangle', evre > 1 ? .045 : .13, muzikG);
    if (evre > 0) { if (i % 4 === 0) nota(120, t, .16, 'sine', .5, muzikG, 45); if (i % 2) hisirti(t, .04, .07, 6000, muzikG, 'highpass'); }
    if (evre > 1) { nota(hz(a[0] - 12), t, vur * .9, 'sawtooth', .07, muzikG); if (i % 8 === 4) hisirti(t, .13, .22, 1800, muzikG, 'bandpass'); }
    if (evre > 2 && i % 4 === 2) nota(hz(a[3] + 24), t, .1, 'square', .04, muzikG);
    zaman += vur; adim++;
  }
}
const E = {
  salla: t => hisirti(t, .13, .3, 1400, efektG, 'bandpass'), vur: t => { hisirti(t, .09, .5, 900, efektG); nota(190, t, .1, 'square', .2, efektG, 80); },
  arbalet: t => { nota(520, t, .12, 'triangle', .4, efektG, 140); hisirti(t, .06, .3, 3000, efektG, 'highpass'); }, kristal: t => nota(1250, t, .11, 'square', .12, efektG, 380),
  kanat: t => { hisirti(t, .5, .35, 900, efektG, 'bandpass'); nota(300, t, .35, 'triangle', .25, efektG, 700); }, halka: t => [784, 988, 1319].forEach((f, i) => nota(f, t + i * .05, .2, 'triangle', .28, efektG)), itis: t => hisirti(t, .3, .16, 700, efektG),
  fuze: t => { hisirti(t, .7, .5, 1300, efektG, 'bandpass'); nota(220, t, .5, 'sawtooth', .16, efektG, 600); }, kilit: t => { nota(1320, t, .05, 'square', .1, efektG); nota(1760, t + .06, .08, 'square', .1, efektG); }, ikaz: t => nota(980, t, .08, 'square', .16, efektG), takla: t => hisirti(t, .35, .4, 1800, efektG, 'bandpass'),
  insa: t => { [0, .12, .24].forEach(k => { nota(420, t + k, .07, 'triangle', .3, efektG, 260); hisirti(t + k, .06, .3, 1600, efektG); }); nota(784, t + .4, .25, 'triangle', .3, efektG); },
  zipla: t => nota(240, t, .14, 'triangle', .28, efektG, 460), al: t => { nota(660, t, .09, 'triangle', .3, efektG); nota(990, t + .07, .14, 'triangle', .3, efektG); },
  seviye: t => [523, 659, 784, 1047].forEach((f, i) => nota(f, t + i * .08, .2, 'triangle', .3, efektG)), can: t => { nota(440, t, .15, 'sine', .3, efektG, 660); },
  yandim: t => { nota(160, t, .16, 'sawtooth', .25, efektG, 70); }, oldum: t => nota(330, t, .7, 'triangle', .4, efektG, 60), dustu: t => nota(300, t, .3, 'square', .14, efektG, 80),
  bombaAl: t => { nota(180, t, .25, 'sawtooth', .25, efektG, 360); nota(540, t + .16, .2, 'triangle', .3, efektG); }, bombaDus: t => { nota(140, t, .3, 'sine', .7, efektG, 50); hisirti(t, .15, .4, 500, efektG); },
  tik: t => nota(1500, t, .06, 'square', .2, efektG), alarm: t => { nota(700, t, .22, 'square', .16, efektG); nota(520, t + .24, .26, 'square', .16, efektG); },
  cozuldu: t => [880, 660, 990].forEach((f, i) => nota(f, t + i * .1, .16, 'triangle', .35, efektG)), sarsinti: t => { hisirti(t, 1.6, .8, 130, efektG); nota(48, t, 1.4, 'sine', .5, efektG, 34); },
  seri1: t => nota(523, t, .12, 'triangle', .3, efektG), seri2: t => nota(659, t, .12, 'triangle', .3, efektG), seri3: t => nota(784, t, .14, 'triangle', .32, efektG), seri4: t => { nota(880, t, .1, 'triangle', .3, efektG); nota(1175, t + .07, .16, 'triangle', .3, efektG); }, seri5: t => { nota(988, t, .1, 'triangle', .3, efektG); nota(1319, t + .07, .18, 'triangle', .3, efektG); }, seri6: t => { nota(1175, t, .1, 'triangle', .3, efektG); nota(1568, t + .07, .2, 'triangle', .3, efektG); },
  carpma: t => { hisirti(t, .3, .5, 420, efektG); nota(90, t, .22, 'sine', .5, efektG, 40); }, cekic: t => nota(1900, t, .06, 'triangle', .1, efektG, 1300), patla: t => { hisirti(t, 1.4, 1, 700, efektG); nota(110, t, 1.1, 'sine', .9, efektG, 28); }, dugme: t => nota(520, t, .06, 'triangle', .25, efektG),
};
const sonCal = {}; // aynı ses kalabalıkta üst üste binmesin
export const cal = (ad, uz = 0) => { if (A?.state === 'running' && uz < 26) { if (uz > 0) { const t = A.currentTime; if (t - (sonCal[ad] ?? -9) < .05 + uz * .015) return; sonCal[ad] = t; } try { E[ad]?.(A.currentTime); } catch {} } };

// Rain and a low drone, synthesised. On by default, but browsers keep audio silent until the first click, tap or key.
let ctx, master, rainGain, noise;
export function setSound(on) {
  if (!ctx && !on) return;
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
    noise = buf; const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
    rainGain = ctx.createGain(); rainGain.gain.value = 0.05;
    src.connect(hp).connect(lp).connect(rainGain).connect(master); src.start();
    [55, 82.5, 110.3].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = 0.06 / (i + 1); o.connect(g).connect(master); o.start(); });
  }
  ctx.resume().catch(() => {}); master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.4);
}
/* Calls back with true once sound is actually audible. */
export function startOnGesture(onPlaying) {
  setSound(true);
  const names = ['pointerdown', 'pointerup', 'keydown', 'touchend'], stop = () => names.forEach((n) => removeEventListener(n, wake, true));
  const heard = () => { if (ctx.state === 'running') { stop(); onPlaying(true); } };
  // The sound button starts it itself; waking here too would make that same press switch it off again.
  function wake(e) { if (!e.target.closest?.('[data-sound]')) ctx.resume().then(heard, () => {}); }
  ctx.addEventListener('statechange', heard); names.forEach((n) => addEventListener(n, wake, true)); heard();
  return () => { stop(); ctx.removeEventListener('statechange', heard); };
}
/* Distant thunder: low noise that rolls up, breaks and fades. Silent unless sound is already playing. */
export function thunder() {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.playbackRate.value = 0.35; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(170, t); f.frequency.exponentialRampToValueAtTime(55, t + 5);
  g.gain.setValueAtTime(0, t); [[0.35, 0.5], [0.8, 0.2], [1.3, 0.6], [2.1, 0.25], [2.7, 0.35], [5.5, 0]].forEach(([d, v]) => g.gain.linearRampToValueAtTime(v, t + d));
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 5.6);
}
/* The alarm clock's bells: two notes under a fast clapper. */
export function bells(length = 1.3) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime, g = ctx.createGain(), a = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
  a.gain.value = 0.5; l.type = 'square'; l.frequency.value = 17; lg.gain.value = 0.5; l.connect(lg).connect(a.gain);
  g.gain.setValueAtTime(0.018, t); g.gain.setValueAtTime(0.018, t + length); g.gain.exponentialRampToValueAtTime(0.0001, t + length + 0.7);
  [2093, 2637, 5274].forEach((q) => { const o = ctx.createOscillator(); o.frequency.value = q; o.connect(a); o.start(t); o.stop(t + length + 0.8); });
  a.connect(g).connect(master); l.start(t); l.stop(t + length + 0.8);
}
export function setRain(v) { if (ctx) rainGain.gain.setTargetAtTime(0.05 * v, ctx.currentTime, 0.8); }

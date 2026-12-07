/* Gợn — procedural sound with Web Audio. No audio files.
 * Melodic cues use a Vietnamese-flavoured pentatonic scale with a đàn bầu-like
 * pitch bend and late vibrato.
 */
(function () {
  const A = { ctx: null, muted: false };
  try { A.muted = localStorage.getItem('gon.muted') === '1'; } catch (e) { /* storage unavailable */ }

  // D pentatonic (D E G A B), spread over two octaves
  const SCALE = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77];

  function makeNoise(ctx, seconds, brown) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * white) / 1.02; d[i] = last * 3.5; } else d[i] = white;
    }
    return buf;
  }

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (A.ctx = new AC());
    A.master = ctx.createGain();
    A.master.gain.value = A.muted ? 0 : 0.85;
    const comp = ctx.createDynamicsCompressor();
    A.master.connect(comp);
    comp.connect(ctx.destination);

    // a soft feedback-delay "river echo"
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = 0.31;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1700;
    delay.connect(lp); lp.connect(fb); fb.connect(delay);
    delay.connect(A.master);
    A.wet = ctx.createGain();
    A.wet.gain.value = 0.4;
    A.wet.connect(delay);

    A.white = makeNoise(ctx, 1.5, false);
    A.brown = makeNoise(ctx, 4, true);
    startAmbient();
  };

  function startAmbient() {
    const ctx = A.ctx;
    const src = ctx.createBufferSource();
    src.buffer = A.brown;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 520;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 180;
    lfo.connect(lfoG); lfoG.connect(f.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.11;
    src.connect(f); f.connect(g); g.connect(A.master);
    src.start(); lfo.start();

    // low drone on D and A
    [73.42, 110.0, 146.83].forEach((fr, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = fr;
      const og = ctx.createGain();
      og.gain.value = [0.035, 0.02, 0.01][i];
      const trem = ctx.createOscillator();
      trem.frequency.value = 0.07 + i * 0.05;
      const tg = ctx.createGain();
      tg.gain.value = og.gain.value * 0.6;
      trem.connect(tg); tg.connect(og.gain);
      o.connect(og); og.connect(A.master);
      o.start(); trem.start();
    });
  }

  function now() { return A.ctx.currentTime; }

  /** A đàn bầu-ish pluck: slides up into the note, then blooms into vibrato. */
  function bau(freq, when, dur, vol) {
    const ctx = A.ctx;
    const t = now() + (when || 0);
    dur = dur || 1.6;
    vol = vol || 0.16;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o.frequency.setValueAtTime(freq * 0.89, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.12);
    o2.frequency.setValueAtTime(freq * 2 * 0.89, t);
    o2.frequency.exponentialRampToValueAtTime(freq * 2, t + 0.12);
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const vg = ctx.createGain();
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(freq * 0.012, t + 0.5);
    vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    o.connect(g); o2.connect(g2); g2.connect(g);
    g.connect(A.master); g.connect(A.wet);
    o.start(t); o2.start(t); vib.start(t);
    o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
  }

  function noise(when, dur, type, freqFrom, freqTo, vol, q) {
    const ctx = A.ctx;
    const t = now() + (when || 0);
    const src = ctx.createBufferSource();
    src.buffer = A.white;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q || 1;
    f.frequency.setValueAtTime(freqFrom, t);
    f.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(A.master);
    src.start(t); src.stop(t + dur + 0.05);
  }

  function blip(freqFrom, freqTo, dur, vol, type, when) {
    const ctx = A.ctx;
    const t = now() + (when || 0);
    const o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freqFrom, t);
    o.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(A.master); g.connect(A.wet);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function ok() { return !!A.ctx; }

  A.ripple = function (charge) {
    if (!ok()) return;
    const c = charge || 0;
    blip(620 - c * 260, 150 - c * 60, 0.28 + c * 0.25, 0.16 + c * 0.1, 'sine');
    noise(0, 0.25 + c * 0.3, 'bandpass', 1400, 300, 0.08 + c * 0.06, 2);
  };
  A.deliver = function (streak) {
    if (!ok()) return;
    const i = Math.min(SCALE.length - 1, 2 + Math.max(0, streak - 1));
    bau(SCALE[i], 0, 1.9, 0.17);
    bau(SCALE[Math.max(0, i - 2)] / 2, 0.02, 1.6, 0.07);
  };
  A.extinguish = function () {
    if (!ok()) return;
    noise(0, 0.5, 'lowpass', 3000, 400, 0.12, 0.7);
    blip(220, 140, 0.25, 0.06, 'triangle');
  };
  A.relight = function () {
    if (!ok()) return;
    blip(880, 1320, 0.18, 0.08, 'triangle');
    blip(1320, 1760, 0.3, 0.07, 'sine', 0.08);
  };
  A.lose = function () {
    if (!ok()) return;
    bau(196, 0, 1.4, 0.09);
    blip(180, 90, 0.8, 0.06, 'sine');
  };
  A.win = function () {
    if (!ok()) return;
    [0, 2, 3, 5].forEach((k, n) => bau(SCALE[k], n * 0.16, 1.8, 0.12));
  };
  A.fail = function () {
    if (!ok()) return;
    [4, 3, 1].forEach((k, n) => bau(SCALE[k] / 2, n * 0.25, 1.6, 0.11));
  };
  A.finale = function () {
    if (!ok()) return;
    [0, 2, 3, 4, 5, 7, 8, 5, 9].forEach((k, n) => bau(SCALE[k], n * 0.42, 2.4, 0.1));
  };
  A.click = function () {
    if (!ok()) return;
    blip(700, 520, 0.09, 0.05, 'sine');
  };

  A.setMuted = function (m) {
    A.muted = m;
    try { localStorage.setItem('gon.muted', m ? '1' : '0'); } catch (e) { /* ignore */ }
    if (A.ctx) A.master.gain.setTargetAtTime(m ? 0 : 0.85, A.ctx.currentTime, 0.05);
  };

  GON.Audio = A;
})();

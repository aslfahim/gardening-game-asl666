// Starlight Greenhouse — synthesized sound effects (WebAudio, no files).
// Every sound is built from oscillators and filtered noise at play time.
const AudioFX = (() => {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, freq, when = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = 0.8;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    plant() { tone(520, 0.12, 'triangle', 0.5, 0, 780); tone(1040, 0.08, 'sine', 0.25, 0.05); },
    water() { noise(0.45, 0.5, 2400); noise(0.3, 0.3, 900, 0.08); tone(300, 0.3, 'sine', 0.12, 0, 180); },
    harvest() { tone(660, 0.1, 'triangle', 0.5); tone(880, 0.1, 'triangle', 0.5, 0.09); tone(1320, 0.16, 'triangle', 0.45, 0.18); },
    coin() { tone(988, 0.09, 'square', 0.22); tone(1319, 0.22, 'square', 0.22, 0.08); },
    click() { tone(700, 0.05, 'square', 0.18); },
    error() { tone(180, 0.18, 'sawtooth', 0.3, 0, 120); },
    refill() { noise(0.35, 0.4, 1500); tone(440, 0.2, 'sine', 0.3, 0.05, 660); },
    dayEnd() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.4, i * 0.11)); },
    seasonEnd() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.4, i * 0.12)); },
    dial() { tone(880, 0.05, 'sine', 0.25); },
  };
})();

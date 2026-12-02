// Audio: fully synthesized WebAudio, no sound files, no network.
// Short blips for shots, pickups and hits; a simple bass loop underneath.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let bassTimer = null;
  let bassStep = 0;
  const BASS_NOTES = [55, 0, 65.41, 0, 49, 0, 58.27, 0]; // A1 C2 G1 Bb1, half-beats

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }

  const api = {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (muted) api.stopBass();
      else api.startBass();
      return muted;
    },
    shoot() { tone(880, 0.07, 'square', 0.05, 440); },
    hit() { noise(0.12, 0.18, 900); tone(160, 0.12, 'sawtooth', 0.12, 60); },
    hurt() { tone(220, 0.3, 'sawtooth', 0.2, 55); noise(0.25, 0.2, 500); },
    mote() { tone(1320, 0.09, 'sine', 0.12, 1980); },
    graze() { tone(1568, 0.06, 'triangle', 0.1, 2093); },
    relic() { tone(523, 0.12, 'sine', 0.14, 784); tone(1046, 0.18, 'sine', 0.1, 1568); },
    dash() { noise(0.14, 0.1, 2400); },
    clear() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 90)); },
    boss() { tone(98, 0.7, 'sawtooth', 0.18, 49); noise(0.5, 0.12, 300); },
    gameover() { [392, 311, 233, 175].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.15), i * 160)); },
    startBass() {
      if (bassTimer || muted) return;
      const c = ensure();
      if (!c) return;
      bassTimer = setInterval(() => {
        if (muted) return;
        const f = BASS_NOTES[bassStep % BASS_NOTES.length];
        bassStep++;
        if (f > 0) tone(f, 0.42, 'triangle', 0.07);
      }, 300);
    },
    stopBass() {
      if (bassTimer) { clearInterval(bassTimer); bassTimer = null; }
    },
  };
  return api;
}

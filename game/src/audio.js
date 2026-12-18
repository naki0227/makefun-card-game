// Synthesised table sounds — WebAudio only, no audio files to load.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the duel for it */ }
}

export const sfx = {
  play: () => { tone(520, 0.12, 'triangle', 0.1, 760); },
  strike: () => { tone(190, 0.22, 'sawtooth', 0.14, 60); tone(90, 0.3, 'sine', 0.18, 45, 0.02); },
  guard: () => { tone(340, 0.18, 'sine', 0.12, 520); },
  heal: () => { tone(523, 0.2, 'sine', 0.1); tone(784, 0.28, 'sine', 0.1, null, 0.1); },
  draw: () => { tone(880, 0.09, 'triangle', 0.07, 1180); },
  poison: () => { tone(300, 0.3, 'square', 0.05, 140); },
  resonance: () => { [660, 880, 1320].forEach((f, i) => tone(f, 0.24, 'triangle', 0.11, null, i * 0.07)); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.13, null, i * 0.13)); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'sine', 0.12, null, i * 0.15)); },
};

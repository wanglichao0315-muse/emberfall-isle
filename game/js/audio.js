// Sound, synthesized live with WebAudio — no audio files. Chops are short
// woody knocks, eating a soft smack, the fire a low crackle, and the gloom
// wolves announce themselves with a growl that slides down.

let ac = null;
function ctx() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}

function knock(freq, dur, gain) {
  const a = ctx(); if (!a) return;
  const o = a.createOscillator(); o.type = 'square'; o.frequency.value = freq;
  const g = a.createGain();
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g); g.connect(a.destination);
  o.start(); o.stop(a.currentTime + dur + 0.02);
}

function tone(freq, dur, gain, type = 'triangle', slideTo = null, delay = 0) {
  const a = ctx(); if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function hiss(dur, gain) {
  const a = ctx(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, n, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(a.destination);
  src.start();
}

export const sfx = {
  chop() { knock(180 + Math.random() * 60, 0.09, 0.2); },
  gather() { tone(520, 0.12, 0.12); tone(780, 0.14, 0.1, 'triangle', null, 0.07); },
  eat() { knock(300, 0.07, 0.12); tone(240, 0.12, 0.08, 'sine', 160, 0.06); },
  build() { knock(140, 0.16, 0.3); knock(120, 0.2, 0.25); },
  swing() { hiss(0.12, 0.1); },
  hit() { knock(90, 0.18, 0.35); },
  hurt() { tone(220, 0.25, 0.2, 'sawtooth', 110); },
  growl() { tone(82, 0.7, 0.22, 'sawtooth', 55); tone(86, 0.7, 0.12, 'square', 58, 0.05); },
  crackle() { hiss(0.06, 0.05); },
  dawn() { tone(523, 0.3, 0.1); tone(659, 0.3, 0.1, 'triangle', null, 0.12); tone(784, 0.45, 0.12, 'triangle', null, 0.24); },
};

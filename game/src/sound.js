// Sunnypatch Garden — small WebAudio bleeps for every garden action.
// No audio files: each sound is a short oscillator phrase, built on the
// first user gesture (browsers only allow audio after one).

export function makeSounder(garden) {
  let ctx = null;

  function audio() {
    if (ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  // One note: a sine or triangle blip that slides a little, then fades.
  function note(freq, delayMs, durMs, type, vol) {
    if (garden.muted) return;
    const ac = audio();
    if (ac === null) return;
    const t0 = ac.currentTime + delayMs / 1000;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.82), t0 + durMs / 1000);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durMs / 1000);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + durMs / 1000 + 0.05);
  }

  return {
    plant() { note(340, 0, 120, 'triangle', 0.16); note(510, 70, 140, 'triangle', 0.12); },
    water() { note(880, 0, 90, 'sine', 0.1); note(660, 80, 90, 'sine', 0.1); note(520, 160, 140, 'sine', 0.1); },
    harvest() { note(523, 0, 110, 'triangle', 0.16); note(659, 80, 110, 'triangle', 0.16); note(784, 160, 180, 'triangle', 0.14); },
    sell() { note(784, 0, 100, 'square', 0.06); note(988, 90, 100, 'square', 0.06); note(1175, 180, 200, 'square', 0.05); },
    day() { note(392, 0, 160, 'triangle', 0.12); note(330, 140, 220, 'triangle', 0.12); },
    error() { note(180, 0, 160, 'sawtooth', 0.05); },
    start() { note(523, 0, 120, 'triangle', 0.14); note(659, 100, 120, 'triangle', 0.14); note(784, 200, 240, 'triangle', 0.14); },
  };
}

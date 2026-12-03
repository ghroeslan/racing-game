// Tiny WebAudio synth: engine hum, countdown beeps, boost sweep and a
// finish arpeggio. No audio assets are loaded.

export function createAudio() {
  let context = null;
  let engineOscillator = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === "suspended") context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    engineOscillator = context.createOscillator();
    engineGain = context.createGain();
    engineOscillator.type = "sawtooth";
    engineOscillator.frequency.value = 70;
    engineGain.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 720;
    engineOscillator.connect(filter).connect(engineGain).connect(context.destination);
    engineOscillator.start();
    return true;
  }

  function tone(frequency, duration, type = "sine", volume = 0.12, delay = 0) {
    if (!ensure() || muted) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  return {
    ensure,
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    count() { tone(440, 0.16, "square", 0.08); },
    go() { tone(880, 0.42, "square", 0.11); },
    lap() { tone(660, 0.14, "triangle", 0.1); tone(990, 0.2, "triangle", 0.1, 0.13); },
    scrape() { tone(150, 0.08, "sawtooth", 0.045); },
    boost() {
      if (!ensure() || muted) return;
      const start = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(320, start);
      oscillator.frequency.exponentialRampToValueAtTime(1180, start + 0.34);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.42);
    },
    finish() {
      [523, 659, 784, 1046].forEach((note, index) => tone(note, 0.34, "triangle", 0.12, index * 0.14));
    },
    engine(speedRatio, racing) {
      if (!context || !engineOscillator || !engineGain) return;
      const targetGain = muted || !racing ? 0 : 0.018 + speedRatio * 0.035;
      engineOscillator.frequency.setTargetAtTime(68 + speedRatio * 190, context.currentTime, 0.06);
      engineGain.gain.setTargetAtTime(targetGain, context.currentTime, 0.08);
    },
  };
}

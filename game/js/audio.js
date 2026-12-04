// audio.js — synthesized sound only (WebAudio oscillators, no audio files):
// a thrust hum, a scan ping, a discovery chime and a docking clunk.
export function createAudio() {
  const audio = {
    context: null,
    muted: false,
    thrustNodes: null,
  };
  return audio;
}

function ensureContext(audio) {
  if (audio.context) {
    if (audio.context.state === 'suspended') void audio.context.resume();
    return audio.context;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio.context = new Ctor();
    return audio.context;
  } catch {
    return null;
  }
}

/** Call from any user gesture so the browser unlocks sound. */
export function unlockAudio(audio) {
  ensureContext(audio);
}

function blip(audio, frequency, duration, type, gainValue, slideTo) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Sound is garnish: a failed blip never breaks the game.
  }
}

export function playScanPing(audio) {
  blip(audio, 880, 0.5, 'sine', 0.12, 1760);
}

export function playDiscoveryChime(audio) {
  blip(audio, 523, 0.35, 'triangle', 0.14, 784);
  setTimeout(() => blip(audio, 784, 0.5, 'triangle', 0.12, 1046), 120);
}

export function playSurveyDone(audio) {
  blip(audio, 392, 0.3, 'square', 0.07, 523);
  setTimeout(() => blip(audio, 523, 0.4, 'square', 0.06, 659), 110);
}

export function playDockClunk(audio) {
  blip(audio, 140, 0.25, 'sine', 0.18, 70);
}

export function playWarning(audio) {
  blip(audio, 220, 0.3, 'sawtooth', 0.08, 160);
}

/** Start/stop the continuous thrust hum while the engine burns. */
export function setThrustHum(audio, on) {
  if (audio.muted) on = false;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  try {
    if (on && !audio.thrustNodes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(55, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      audio.thrustNodes = { osc, gain };
    } else if (!on && audio.thrustNodes) {
      audio.thrustNodes.osc.stop();
      audio.thrustNodes.gain.disconnect();
      audio.thrustNodes = null;
    }
  } catch {
    audio.thrustNodes = null;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.muted) setThrustHum(audio, false);
  return audio.muted;
}

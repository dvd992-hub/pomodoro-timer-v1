/* =====================================================
   Pomodoro Timer — audio.js
   Sound effects via Web Audio API (no external files)
   ===================================================== */

let audioCtx = null;
let soundOn = true;

/**
 * Returns (or lazily creates) the shared audio context.
 * @returns {AudioContext}
 */
function getAudioCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

/**
 * Plays a single synthesized tone.
 * @param {number} freq  - Frequency in Hz
 * @param {number} dur   - Duration in seconds
 * @param {string} type  - Wave type: 'sine' | 'square' | 'triangle' | 'sawtooth'
 * @param {number} vol   - Volume (0–1)
 */
function playTone(freq, dur, type = 'sine', vol = 0.25) {
  if (!soundOn) return;
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + dur);
  } catch (e) {
    console.warn('Audio unavailable:', e);
  }
}

/** Timer start sound (ascending double beep). */
function playStart() {
  playTone(660, 0.12, 'sine', 0.2);
  setTimeout(() => playTone(880, 0.18, 'sine', 0.18), 120);
}

/** Subtle tick (used during the final 5 seconds). */
function playTick() {
  playTone(1100, 0.04, 'square', 0.06);
}

/** End-of-pomodoro chime (4 ascending notes). */
function playDone() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => setTimeout(() => playTone(f, 0.35, 'sine', 0.28), i * 180));
}

/** End-of-break chime (3 descending notes). */
function playBreakDone() {
  const notes = [784, 659, 523];
  notes.forEach((f, i) => setTimeout(() => playTone(f, 0.3, 'sine', 0.25), i * 160));
}

/** Toggles sound on/off and updates the UI. */
function toggleSound() {
  soundOn = !soundOn;
  const btn = document.getElementById('btn-sound');
  const icon = document.getElementById('icon-sound');
  const lbl = document.getElementById('lbl-sound');
  btn.classList.toggle('off', !soundOn);
  icon.className = soundOn ? 'ti ti-volume' : 'ti ti-volume-off';
  lbl.textContent = soundOn ? t('toggles.soundOn') : t('toggles.soundOff');
  if (soundOn) {
    try { getAudioCtx().resume(); } catch (e) {}
    playStart();
  }
}

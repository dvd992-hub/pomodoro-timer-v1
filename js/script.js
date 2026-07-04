/* =====================================================
   Pomodoro Timer — script.js
   Main logic: timer, modes, sessions, notifications
   ===================================================== */

/* ---- Global state ---- */

/** Configurable durations in minutes. */
const settings = { work: 25, short: 5, long: 15 };

/** Current mode: 'work' | 'short' | 'long' */
let mode = 'work';

/** Total seconds for the current phase. */
let totalSecs = settings.work * 60;

/** Remaining seconds. */
let remaining = totalSecs;

let running   = false;
let interval  = null;
let sessions  = 0;       // pomodoros completed in the current cycle (0–4)
let wakeLock  = null;    // Screen Wake Lock API
let notifOn   = false;

/* ---- SVG ring constants ---- */

const CIRCUMFERENCE = 2 * Math.PI * 44; // radius 44 SVG units
const ringEl = document.getElementById('ring');
ringEl.style.strokeDasharray  = CIRCUMFERENCE;
ringEl.style.strokeDashoffset = 0;

/* ---- Background colors per mode ---- */

const BG_COLORS = {
  work:  '#C0392B',
  short: '#1D6A47',
  long:  '#1A5276',
};

/* ====================================================
   Utilities
   ==================================================== */

/**
 * Formats seconds as MM:SS.
 * @param {number} s
 * @returns {string}
 */
function fmt(s) {
  const m = String(Math.floor(s / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${m}:${sec}`;
}

/** @returns {boolean} true if the current mode is a break */
function isBreak() {
  return mode !== 'work';
}

/* ====================================================
   UI updates
   ==================================================== */

/** Updates the SVG ring based on the remaining seconds. */
function updateRing() {
  const pct = remaining / totalSecs;
  ringEl.style.strokeDashoffset = CIRCUMFERENCE * (1 - pct);
  ringEl.classList.toggle('break', isBreak());
}

/** Updates the display, ring, and page title. */
function updateDisplay() {
  document.getElementById('display').textContent = fmt(remaining);
  updateRing();
  const phase = isBreak() ? t('documentTitle.break') : t('documentTitle.work');
  document.title = `${fmt(remaining)} — ${phase}`;
}

/** Updates the session dots. */
function updateDots() {
  for (let i = 0; i < 4; i++) {
    document.getElementById('dot' + i).className =
      'session-dot' + (i < sessions ? ' done' : '');
  }
}

/** Updates the background color based on the current mode. */
function updateBg() {
  document.getElementById('bg').style.background = BG_COLORS[mode];
}

/**
 * Shows a temporary toast message.
 * @param {string} msg
 */
function showToast(msg) {
  const toastEl = document.getElementById('toast');
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 3200);
}

/**
 * Refreshes all dynamic, mode-dependent labels using the active language.
 * Called on init and whenever the language changes.
 */
function refreshDynamicLabels() {
  document.getElementById('phase-label').textContent = t('phaseLabel.' + mode);

  const soundLbl = document.getElementById('lbl-sound');
  soundLbl.textContent = soundOn ? t('toggles.soundOn') : t('toggles.soundOff');

  const notifLbl = document.getElementById('lbl-notif');
  notifLbl.textContent = notifOn ? t('toggles.notifOn') : t('toggles.notifOff');

  updateDisplay();
}

document.addEventListener('i18n:changed', refreshDynamicLabels);

/* ====================================================
   System notifications
   ==================================================== */

/** Toggles notifications on/off, requesting permission if needed. */
async function toggleNotif() {
  if (notifOn) {
    notifOn = false;
    updateNotifBtn();
    return;
  }

  if (!('Notification' in window)) {
    showToast(t('toast.notifUnsupported'));
    return;
  }

  if (Notification.permission === 'granted') {
    notifOn = true;
    updateNotifBtn();
  } else if (Notification.permission !== 'denied') {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      notifOn = true;
      showToast(t('toast.notifEnabled'));
    } else {
      showToast(t('toast.notifDenied'));
    }
    updateNotifBtn();
  } else {
    showToast(t('toast.notifBlocked'));
  }
}

/** Sends a system notification (if permission is granted). */
function sendNotif(title, body) {
  if (!notifOn || Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: 'assets/favicon/favicon.svg',
    });
  } catch (e) {
    console.warn('Notification failed:', e);
  }
}

/** Syncs the notification button appearance with the current state. */
function updateNotifBtn() {
  document.getElementById('btn-notif').classList.toggle('off', !notifOn);
  document.getElementById('icon-notif').className = notifOn ? 'ti ti-bell' : 'ti ti-bell-off';
  document.getElementById('lbl-notif').textContent = notifOn ? t('toggles.notifOn') : t('toggles.notifOff');
}

/* ====================================================
   Mode switching
   ==================================================== */

/**
 * Switches the timer mode (work / short / long).
 * Stops the current timer and resets the seconds.
 * @param {'work'|'short'|'long'} m
 */
function switchMode(m) {
  stopTimer();
  mode       = m;
  totalSecs  = settings[m] * 60;
  remaining  = totalSecs;

  // Tab UI
  document.querySelectorAll('.mode-tab').forEach((tab, i) => {
    const modes = ['work', 'short', 'long'];
    tab.classList.toggle('active', modes[i] === m);
    tab.setAttribute('aria-selected', String(modes[i] === m));
  });

  // Center label
  document.getElementById('phase-label').textContent = t('phaseLabel.' + m);

  // Play button color
  document.getElementById('main-btn').classList.toggle('break-mode', isBreak());

  updateBg();
  updateDisplay();
}

/* ====================================================
   Timer controls
   ==================================================== */

/** Starts or pauses the timer. */
function toggleTimer() {
  if (running) stopTimer();
  else startTimer();
}

/** Starts the timer. Requests Wake Lock and unlocks the audio context. */
async function startTimer() {
  try { getAudioCtx().resume(); } catch (e) {}
  playStart();

  running = true;
  document.getElementById('main-icon').className = 'ti ti-player-pause';
  document.getElementById('main-btn').setAttribute('aria-label', t('controls.pause'));

  try {
    if (navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen');
  } catch (e) {}

  interval = setInterval(() => {
    if (remaining <= 0) {
      clearInterval(interval);
      onDone();
      return;
    }
    remaining--;
    // Tick during the final 5 seconds
    if (remaining <= 5 && remaining > 0) playTick();
    updateDisplay();
  }, 1000);
}

/** Stops the timer without changing the phase. */
function stopTimer() {
  running = false;
  clearInterval(interval);
  document.getElementById('main-icon').className = 'ti ti-player-play';
  document.getElementById('main-btn').setAttribute('aria-label', t('controls.start'));
  if (wakeLock) { wakeLock.release(); wakeLock = null; }
}

/** Resets the timer to the start of the current phase. */
function resetTimer() {
  stopTimer();
  remaining = totalSecs;
  updateDisplay();
}

/** Skips the current phase (like onDone but without sounds/notifications). */
function skipPhase() {
  stopTimer();
  onDone(true);
}

/* ====================================================
   Phase completion
   ==================================================== */

/**
 * Handles the end of a phase: updates sessions and advances to the next phase.
 * @param {boolean} [silent=false] - If true, skips sounds and notifications.
 */
function onDone(silent = false) {
  if (mode === 'work') {
    if (!silent) {
      playDone();
      sendNotif(t('notification.workTitle'), t('notification.workBody'));
    }
    showToast(t('toast.workDone'));
    sessions = Math.min(sessions + 1, 4);
    updateDots();
    if (sessions >= 4) {
      sessions = 0;
      updateDots();
      switchMode('long');
    } else {
      switchMode('short');
    }
  } else {
    if (!silent) {
      playBreakDone();
      sendNotif(t('notification.breakTitle'), t('notification.breakBody'));
    }
    showToast(t('toast.breakDone'));
    switchMode('work');
  }
}

/* ====================================================
   Duration settings
   ==================================================== */

/**
 * Adjusts a mode's duration by ±1 minute.
 * @param {'work'|'short'|'long'} key
 * @param {1|-1} delta
 */
function adjustSetting(key, delta) {
  const min = { work: 5, short: 1, long: 5 };
  const max = { work: 60, short: 15, long: 60 };
  settings[key] = Math.max(min[key], Math.min(max[key], settings[key] + delta));
  document.getElementById('set-' + key).textContent = settings[key];
  // If the active phase is being edited, reset the timer
  if (mode === key) {
    stopTimer();
    totalSecs = settings[key] * 60;
    remaining = totalSecs;
    updateDisplay();
  }
}

/* ====================================================
   Init
   ==================================================== */

async function init() {
  await initI18n();
  updateDisplay();
  updateDots();
  updateBg();
  refreshDynamicLabels();
}

init();

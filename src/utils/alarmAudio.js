export const ALARM_SOUNDS = [
  {
    id: 'music-box',
    name: 'Rosewood Music Box',
    mood: 'Delicate twinkling arpeggio',
    notes: [
      { freq: 659.25, t: 0, d: 0.45, type: 'sine', gain: 0.35 },
      { freq: 783.99, t: 0.18, d: 0.45, type: 'sine', gain: 0.32 },
      { freq: 987.77, t: 0.36, d: 0.55, type: 'triangle', gain: 0.25 },
      { freq: 1318.51, t: 0.54, d: 0.8, type: 'sine', gain: 0.3 },
      { freq: 1174.66, t: 0.88, d: 0.5, type: 'sine', gain: 0.28 },
      { freq: 987.77, t: 1.08, d: 0.85, type: 'sine', gain: 0.3 },
    ],
  },
  {
    id: 'champagne-chimes',
    name: 'Champagne Chimes',
    mood: 'Soft airy wind-chime sparkle',
    notes: [
      { freq: 1046.5, t: 0, d: 0.9, type: 'sine', gain: 0.28 },
      { freq: 1318.51, t: 0.12, d: 0.9, type: 'sine', gain: 0.24 },
      { freq: 1567.98, t: 0.26, d: 1.0, type: 'sine', gain: 0.22 },
      { freq: 1975.53, t: 0.42, d: 1.1, type: 'sine', gain: 0.18 },
      { freq: 1567.98, t: 0.85, d: 0.9, type: 'sine', gain: 0.22 },
      { freq: 1318.51, t: 1.05, d: 1.1, type: 'sine', gain: 0.26 },
    ],
  },
  {
    id: 'morning-blossom',
    name: 'Morning Blossom',
    mood: 'Warm gentle sunrise bell',
    notes: [
      { freq: 523.25, t: 0, d: 0.65, type: 'triangle', gain: 0.32 },
      { freq: 659.25, t: 0.28, d: 0.65, type: 'triangle', gain: 0.3 },
      { freq: 783.99, t: 0.56, d: 0.95, type: 'sine', gain: 0.34 },
      { freq: 659.25, t: 1.02, d: 0.55, type: 'sine', gain: 0.26 },
      { freq: 1046.5, t: 1.24, d: 1.0, type: 'sine', gain: 0.3 },
    ],
  },
  {
    id: 'velvet-harp',
    name: 'Velvet Harp',
    mood: 'Dreamy plucked pentatonic chord',
    notes: [
      { freq: 440.0, t: 0, d: 0.85, type: 'triangle', gain: 0.28 },
      { freq: 554.37, t: 0.14, d: 0.85, type: 'triangle', gain: 0.26 },
      { freq: 659.25, t: 0.28, d: 0.9, type: 'triangle', gain: 0.25 },
      { freq: 880.0, t: 0.42, d: 1.0, type: 'sine', gain: 0.28 },
      { freq: 1108.73, t: 0.58, d: 1.15, type: 'sine', gain: 0.24 },
      { freq: 987.77, t: 1.0, d: 0.8, type: 'sine', gain: 0.22 },
      { freq: 880.0, t: 1.22, d: 1.05, type: 'sine', gain: 0.28 },
    ],
  },
  {
    id: 'gentle-bell',
    name: 'Classic Tea Bell',
    mood: 'Crisp double-ding study reminder',
    notes: [
      { freq: 880.0, t: 0, d: 0.75, type: 'sine', gain: 0.34 },
      { freq: 1760.0, t: 0, d: 0.4, type: 'sine', gain: 0.1 },
      { freq: 880.0, t: 0.55, d: 0.95, type: 'sine', gain: 0.36 },
      { freq: 1760.0, t: 0.55, d: 0.5, type: 'sine', gain: 0.11 },
    ],
  },
];

let sharedAudioCtx = null;
let alarmLoopTimer = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playAlarmSound(soundId = 'music-box', volume = 0.75) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const sound = ALARM_SOUNDS.find((s) => s.id === soundId) || ALARM_SOUNDS[0];
  const now = ctx.currentTime + 0.02;
  const safeVol = Math.max(0.05, Math.min(1, Number(volume) || 0.75));

  sound.notes.forEach((note) => {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = note.type || 'sine';
    osc.frequency.setValueAtTime(note.freq, now + note.t);

    const peak = Math.max(0.001, (note.gain || 0.25) * safeVol);
    env.gain.setValueAtTime(0.0001, now + note.t);
    env.gain.linearRampToValueAtTime(peak, now + note.t + 0.022);
    env.gain.exponentialRampToValueAtTime(0.0001, now + note.t + note.d);

    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(now + note.t);
    osc.stop(now + note.t + note.d + 0.05);
  });
}

export function startLoopingAlarm(soundId = 'music-box', volume = 0.75) {
  stopLoopingAlarm();
  playAlarmSound(soundId, volume);
  alarmLoopTimer = window.setInterval(() => {
    playAlarmSound(soundId, volume);
  }, 2600);
}

export function stopLoopingAlarm() {
  if (alarmLoopTimer) {
    window.clearInterval(alarmLoopTimer);
    alarmLoopTimer = null;
  }
}

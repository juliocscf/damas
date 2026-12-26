let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq: number, duration: number, type: OscillatorType = 'triangle', gainPeak = 0.14, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.55), now + duration);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playMoveSound(enabled: boolean) {
  if (!enabled) return;
  tone(220, 0.07, 'triangle', 0.16);
  tone(120, 0.06, 'sine', 0.12, 0.01);
}

export function playCaptureSound(enabled: boolean, count = 1) {
  if (!enabled) return;
  for (let i = 0; i < Math.min(count, 4); i++) {
    tone(320 + i * 35, 0.075, 'triangle', 0.18, i * 0.085);
    tone(140, 0.06, 'sine', 0.14, i * 0.085 + 0.01);
  }
}

export function playKingSound(enabled: boolean) {
  if (!enabled) return;
  tone(523.25, 0.15, 'sine', 0.14, 0);
  tone(659.25, 0.16, 'sine', 0.14, 0.08);
  tone(783.99, 0.22, 'triangle', 0.15, 0.16);
}

export function playWinSound(enabled: boolean) {
  if (!enabled) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    tone(f, 0.22, 'triangle', 0.14, idx * 0.09);
  });
}

export function playAlertSound(enabled: boolean) {
  if (!enabled) return;
  tone(440, 0.12, 'sine', 0.11, 0);
  tone(349.23, 0.15, 'sine', 0.11, 0.1);
}

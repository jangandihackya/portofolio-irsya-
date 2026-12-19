/**
 * Subtle synthesized UI sound effects using the Web Audio API.
 * No external audio files required; lazily initializes AudioContext on first interaction.
 */

const STORAGE_KEY = 'irsya_portfolio_sound';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;

  if (!audioCtx) {
    try {
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Ignore resume errors before user gesture
    });
  }

  return audioCtx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundEnabledPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage errors
  }
}

function playTone(
  startFreq: number,
  endFreq: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType = 'sine',
  delaySec = 0
): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime + delaySec;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(peakGain, now + 0.006);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + durationSec + 0.02);
  } catch {
    // Never interrupt UI interactions if audio fails
  }
}

/** Soft, tactile button click (warm muted tap). */
export function playClick(): void {
  playTone(380, 145, 0.036, 0.045, 'triangle');
}

/** Lighter tick for tabs, filters, accordions, and view toggles. */
export function playTab(): void {
  playTone(620, 340, 0.026, 0.028, 'sine');
}

/** Subtle rising cue when opening modals / pop-ups. */
export function playOpen(): void {
  playTone(440, 520, 0.065, 0.026, 'sine', 0);
  playTone(660, 690, 0.085, 0.022, 'sine', 0.035);
}

/** Gentle harmonic confirmation for copy email, quiz correct, and form submit. */
export function playSuccess(): void {
  playTone(587.33, 587.33, 0.09, 0.028, 'sine', 0);
  playTone(880, 880, 0.14, 0.026, 'sine', 0.065);
}

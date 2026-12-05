import type { Language } from '../types';
import { LANGUAGE_LABELS } from '../data/starterPacks';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/** Synthesize a clean offline transit chime or arrival alert using Web Audio API */
export function playTransitChime(kind: 'soft' | 'arrival' | 'flip' = 'soft'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes =
    kind === 'arrival'
      ? [
          { freq: 587.33, start: 0, dur: 0.18 },
          { freq: 783.99, start: 0.2, dur: 0.18 },
          { freq: 987.77, start: 0.4, dur: 0.35 },
          { freq: 587.33, start: 0.85, dur: 0.18 },
          { freq: 783.99, start: 1.05, dur: 0.18 },
          { freq: 987.77, start: 1.25, dur: 0.45 },
        ]
      : kind === 'flip'
      ? [{ freq: 523.25, start: 0, dur: 0.09 }]
      : [
          { freq: 523.25, start: 0, dur: 0.12 },
          { freq: 659.25, start: 0.13, dur: 0.2 },
        ];

  for (const n of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'arrival' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(n.freq, now + n.start);
    gain.gain.setValueAtTime(0.001, now + n.start);
    gain.gain.exponentialRampToValueAtTime(kind === 'arrival' ? 0.28 : 0.14, now + n.start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + n.start);
    osc.stop(now + n.start + n.dur + 0.02);
  }
}

export function triggerVibration(pattern: number | number[] = [300, 120, 300, 120, 450]): boolean {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      return navigator.vibrate(pattern);
    } catch {
      return false;
    }
  }
  return false;
}

export async function triggerBrowserNotification(title: string, body: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  let perm = Notification.permission;
  if (perm === 'default') {
    perm = await Notification.requestPermission();
  }
  if (perm === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/icon.svg',
        badge: '/icon.svg',
        tag: 'safarstudy-destination-alert',
      });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getVoicesForLanguage(lang: Language): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang === 'en' ? 'en' : lang === 'hi' ? 'hi' : 'mr';
  const matched = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  if (matched.length > 0) return matched;
  // Marathi often shares hi-IN or en-IN fallback on desktop OSes
  if (lang === 'mr') {
    const hiVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('hi') || v.lang.toLowerCase().includes('in'));
    if (hiVoices.length > 0) return hiVoices;
  }
  return voices;
}

export function speakText(
  text: string,
  options: {
    language: Language;
    rate?: number;
    voiceURI?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): void {
  if (!isSpeechSupported()) {
    options.onError?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const langCode = LANGUAGE_LABELS[options.language]?.bcp47 || 'en-IN';
  utterance.lang = langCode;
  utterance.rate = options.rate ?? 1.0;

  const voices = getVoicesForLanguage(options.language);
  if (options.voiceURI) {
    const chosen = voices.find((v) => v.voiceURI === options.voiceURI);
    if (chosen) utterance.voice = chosen;
  } else if (voices.length > 0) {
    utterance.voice = voices[0];
  }

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function pauseSpeaking(): void {
  if (isSpeechSupported() && window.speechSynthesis.speaking) {
    window.speechSynthesis.pause();
  }
}

export function resumeSpeaking(): void {
  if (isSpeechSupported() && window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
}

import { LANGUAGES } from '../data/languages';
import type { LanguageCode } from '../types';

export interface SpeakHandlers {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speak(
  text: string,
  language: LanguageCode,
  rate = 1,
  handlers: SpeakHandlers = {},
): boolean {
  if (!speechSupported() || !text.trim()) return false;

  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = LANGUAGES[language].ttsLang;
  utterance.rate = rate;

  const voices = synth.getVoices();
  const exact = voices.find((voice) => voice.lang === utterance.lang);
  const prefix = voices.find((voice) => voice.lang.startsWith(language));
  if (exact ?? prefix) utterance.voice = (exact ?? prefix) as SpeechSynthesisVoice;

  utterance.onstart = () => handlers.onStart?.();
  utterance.onend = () => handlers.onEnd?.();
  utterance.onerror = () => handlers.onError?.();

  synth.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (speechSupported()) window.speechSynthesis.cancel();
}

export function voiceAvailable(language: LanguageCode): boolean {
  if (!speechSupported()) return false;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return true;
  return voices.some((voice) => voice.lang.startsWith(language));
}

interface RecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

interface RecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<RecognitionResultLike>;
}

interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type RecognitionConstructor = new () => RecognitionLike;

function recognitionConstructor(): RecognitionConstructor | null {
  const candidate = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
}

export function dictationSupported(): boolean {
  return typeof window !== 'undefined' && recognitionConstructor() !== null;
}

export interface DictationHandlers {
  onInterim?: (text: string) => void;
  onFinal?: (text: string) => void;
  onError?: (message: string) => void;
  onEnd?: () => void;
}

export interface Dictation {
  stop: () => void;
}

export function startDictation(language: LanguageCode, handlers: DictationHandlers): Dictation | null {
  const Ctor = recognitionConstructor();
  if (!Ctor) {
    handlers.onError?.('Bu tarayıcı sesli dikteyi desteklemiyor.');
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = LANGUAGES[language].ttsLang;
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    let interim = '';
    let final = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      if (result.isFinal) final += result[0].transcript;
      else interim += result[0].transcript;
    }
    if (interim) handlers.onInterim?.(interim);
    if (final) handlers.onFinal?.(final.trim());
  };

  recognition.onerror = (event) => {
    const message =
      event.error === 'not-allowed'
        ? 'Mikrofon izni verilmedi.'
        : event.error === 'no-speech'
          ? 'Ses duyulamadı, tekrar dene.'
          : 'Ses tanıma sırasında bir sorun oluştu.';
    handlers.onError?.(message);
  };

  recognition.onend = () => handlers.onEnd?.();

  try {
    recognition.start();
  } catch {
    handlers.onError?.('Ses tanıma başlatılamadı.');
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        recognition.abort();
      }
    },
  };
}

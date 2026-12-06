import type { LanguageCode, LanguageInfo } from '../types';

export const LANGUAGES: Record<LanguageCode, LanguageInfo> = {
  en: {
    code: 'en',
    name: 'İngilizce',
    nativeName: 'English',
    ttsLang: 'en-US',
    codeLabel: 'EN',
    color: '#3b6ef6',
    soft: '#e4ecff',
    greeting: 'Hello',
  },
  es: {
    code: 'es',
    name: 'İspanyolca',
    nativeName: 'Español',
    ttsLang: 'es-ES',
    codeLabel: 'ES',
    color: '#d97b1f',
    soft: '#fbead6',
    greeting: 'Hola',
  },
  ja: {
    code: 'ja',
    name: 'Japonca',
    nativeName: '日本語',
    ttsLang: 'ja-JP',
    codeLabel: 'JA',
    color: '#cf4d70',
    soft: '#fbe1e8',
    greeting: 'こんにちは',
  },
};

export const LANGUAGE_LIST: LanguageInfo[] = [LANGUAGES.en, LANGUAGES.es, LANGUAGES.ja];

export function languageInfo(code: LanguageCode): LanguageInfo {
  return LANGUAGES[code];
}

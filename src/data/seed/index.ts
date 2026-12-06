import type { LanguageCode, ReadingText, VocabItem } from '../../types';
import { EN_TEXTS, EN_VOCAB } from './en';
import { ES_TEXTS, ES_VOCAB } from './es';
import { JA_TEXTS, JA_VOCAB } from './ja';

export const SEED_VOCAB: VocabItem[] = [...EN_VOCAB, ...ES_VOCAB, ...JA_VOCAB];

export const SEED_TEXTS: Record<LanguageCode, ReadingText[]> = {
  en: EN_TEXTS,
  es: ES_TEXTS,
  ja: JA_TEXTS,
};

export function seedVocabFor(language: LanguageCode): VocabItem[] {
  return SEED_VOCAB.filter((item) => item.language === language);
}

export function allVocabFor(language: LanguageCode, customWords: VocabItem[]): VocabItem[] {
  return [...seedVocabFor(language), ...customWords.filter((item) => item.language === language)];
}

export function textsFor(language: LanguageCode): ReadingText[] {
  return SEED_TEXTS[language] ?? [];
}

export function findTextById(id: string): ReadingText | undefined {
  return Object.values(SEED_TEXTS)
    .flat()
    .find((text) => text.id === id);
}

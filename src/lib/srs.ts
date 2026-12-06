import type { CardStatus, Grade, SRSCard, VocabItem } from '../types';
import { dueLabel } from './date';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const MIN_EASE = 1.3;
const MAX_EASE = 2.8;

export function cardId(vocab: VocabItem): string {
  return `${vocab.language}:${vocab.id}`;
}

export function createCard(vocab: VocabItem, now: number = Date.now()): SRSCard {
  return {
    id: cardId(vocab),
    vocabId: vocab.id,
    language: vocab.language,
    ease: 2.3,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    dueAt: now,
    lastReviewedAt: null,
    status: 'new',
    introducedAt: now,
  };
}

/**
 * SM-2'den esinlenen, öğrenme basamağı eklenmiş hafif bir planlayıcı.
 * - again (Tekrar Et): 10 dakika sonra tekrar, kolaylık düşer.
 * - hard (Zor): kısa aralık, kolaylık biraz düşer.
 * - know (Biliyorum): 1 gün → 3 gün → aralık × kolaylık.
 */
export function scheduleCard(card: SRSCard, grade: Grade, now: number = Date.now()): SRSCard {
  let ease = card.ease;
  let intervalDays = card.intervalDays;
  let repetitions = card.repetitions;
  let lapses = card.lapses;
  let dueAt = now;
  let status: CardStatus = card.status;

  if (grade === 'again') {
    lapses += 1;
    repetitions = 0;
    ease = Math.max(MIN_EASE, ease - 0.2);
    intervalDays = 0;
    dueAt = now + 10 * MINUTE;
    status = 'learning';
  } else if (grade === 'hard') {
    ease = Math.max(MIN_EASE, ease - 0.15);
    if (card.repetitions === 0) {
      intervalDays = 0.5;
    } else {
      intervalDays = Math.max(0.5, card.intervalDays * 1.2);
    }
    repetitions += 1;
    dueAt = now + intervalDays * DAY;
    status = statusForInterval(intervalDays);
  } else {
    ease = Math.min(MAX_EASE, ease + 0.12);
    if (card.repetitions === 0) {
      intervalDays = 1;
    } else if (card.repetitions === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.max(1, Math.round(card.intervalDays * ease));
    }
    repetitions += 1;
    dueAt = now + intervalDays * DAY;
    status = statusForInterval(intervalDays);
  }

  return {
    ...card,
    ease: Math.round(ease * 100) / 100,
    intervalDays: Math.round(intervalDays * 1000) / 1000,
    repetitions,
    lapses,
    dueAt,
    lastReviewedAt: now,
    status,
  };
}

function statusForInterval(intervalDays: number): CardStatus {
  if (intervalDays < 1) return 'learning';
  if (intervalDays >= 21) return 'known';
  return 'review';
}

export function previewDue(card: SRSCard, grade: Grade): string {
  const now = Date.now();
  return dueLabel(scheduleCard(card, grade, now).dueAt, now);
}

export function isDue(card: SRSCard, now: number = Date.now()): boolean {
  return card.dueAt <= now;
}

export function statusLabel(status: CardStatus): string {
  switch (status) {
    case 'new':
      return 'Yeni';
    case 'learning':
      return 'Öğreniliyor';
    case 'review':
      return 'Tekrar';
    case 'known':
      return 'Biliniyor';
  }
}

export function statusTone(status: CardStatus): 'coral' | 'gold' | 'teal' | 'plum' | 'neutral' {
  switch (status) {
    case 'new':
      return 'coral';
    case 'learning':
      return 'gold';
    case 'review':
      return 'plum';
    case 'known':
      return 'teal';
    default:
      return 'neutral';
  }
}

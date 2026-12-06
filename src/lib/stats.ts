import { dayKey, dayKeyOffset, parseDayKey } from './date';
import type { AppState, CardStatus, DayLog, LanguageCode } from '../types';

const STREAK_MIN_MINUTES = 10;

export interface DayPoint {
  date: string;
  label: string;
  minutes: number;
  isToday: boolean;
}

export interface LanguageStats {
  language: LanguageCode;
  cards: number;
  learned: number;
  known: number;
  minutes: number;
}

export interface AppStats {
  todayMinutes: number;
  goalMinutes: number;
  totalMinutes: number;
  streak: number;
  longestStreak: number;
  studiedDays: number;
  sessions: number;
  productions: number;
  learnedWords: number;
  knownWords: number;
  totalCards: number;
  dueReviews: number;
  dueNew: number;
  statusCounts: Record<CardStatus, number>;
  languageBreakdown: LanguageStats[];
  last7Days: DayPoint[];
  last14Days: DayPoint[];
}

function isActiveDay(day: DayLog | undefined): boolean {
  if (!day) return false;
  return day.minutes >= STREAK_MIN_MINUTES || day.sessions > 0;
}

export function calcStreak(days: Record<string, DayLog>, base: Date = new Date()): number {
  let cursor = new Date(base);
  if (!isActiveDay(days[dayKey(cursor)])) {
    cursor.setDate(cursor.getDate() - 1);
    if (!isActiveDay(days[dayKey(cursor)])) return 0;
  }

  let streak = 0;
  while (isActiveDay(days[dayKey(cursor)])) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function calcLongestStreak(days: Record<string, DayLog>): number {
  const activeKeys = Object.keys(days)
    .filter((key) => isActiveDay(days[key]))
    .sort();
  let longest = 0;
  let current = 0;
  let previous: Date | null = null;

  for (const key of activeKeys) {
    const date = parseDayKey(key);
    if (previous) {
      const diff = Math.round((date.getTime() - previous.getTime()) / 86400000);
      current = diff === 1 ? current + 1 : 1;
    } else {
      current = 1;
    }
    longest = Math.max(longest, current);
    previous = date;
  }

  return longest;
}

function statusCountsFor(cards: AppState['cards'], language?: LanguageCode): Record<CardStatus, number> {
  const counts: Record<CardStatus, number> = { new: 0, learning: 0, review: 0, known: 0 };
  for (const card of Object.values(cards)) {
    if (language && card.language !== language) continue;
    counts[card.status] += 1;
  }
  return counts;
}

function pointsFor(state: AppState, count: number): DayPoint[] {
  const points: DayPoint[] = [];
  const today = dayKey();
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    const date = dayKeyOffset(offset);
    const label = new Intl.DateTimeFormat('tr-TR', { weekday: 'short' }).format(parseDayKey(date));
    points.push({
      date,
      label: label.charAt(0).toUpperCase() + label.slice(1, 3),
      minutes: Math.round(state.days[date]?.minutes ?? 0),
      isToday: date === today,
    });
  }
  return points;
}

export function computeStats(state: AppState, now: number = Date.now()): AppStats {
  const activeLanguage = state.settings.language;
  const cards = Object.values(state.cards);
  const activeCards = cards.filter((card) => card.language === activeLanguage);
  const today = state.days[dayKey(new Date(now))];
  const dueEnd = new Date(now);
  dueEnd.setHours(23, 59, 59, 999);

  const statusCounts = statusCountsFor(state.cards, activeLanguage);
  const goalMinutes = state.settings.plan.vocab + state.settings.plan.input + state.settings.plan.production;

  const languageBreakdown: LanguageStats[] = (['en', 'es', 'ja'] as LanguageCode[]).map((language) => {
    const languageCards = cards.filter((card) => card.language === language);
    const minutes = Object.values(state.days).reduce(
      (sum, day) => sum + (day.languages[language] ?? 0),
      0,
    );
    return {
      language,
      cards: languageCards.length,
      learned: languageCards.filter((card) => card.repetitions > 0).length,
      known: languageCards.filter((card) => card.status === 'known').length,
      minutes: Math.round(minutes),
    };
  });

  return {
    todayMinutes: Math.round(today?.minutes ?? 0),
    goalMinutes,
    totalMinutes: Math.round(
      Object.values(state.days).reduce((sum, day) => sum + day.minutes, 0),
    ),
    streak: calcStreak(state.days, new Date(now)),
    longestStreak: calcLongestStreak(state.days),
    studiedDays: Object.values(state.days).filter(isActiveDay).length,
    sessions: Object.values(state.days).reduce((sum, day) => sum + day.sessions, 0),
    productions: state.productions.length,
    learnedWords: activeCards.filter((card) => card.repetitions > 0).length,
    knownWords: activeCards.filter((card) => card.status === 'known').length,
    totalCards: activeCards.length,
    dueReviews: activeCards.filter(
      (card) => card.status !== 'new' && card.dueAt <= dueEnd.getTime(),
    ).length,
    dueNew: activeCards.filter((card) => card.status === 'new').length,
    statusCounts,
    languageBreakdown,
    last7Days: pointsFor(state, 7),
    last14Days: pointsFor(state, 14),
  };
}

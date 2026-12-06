import { SEED_VOCAB } from '../data/seed';
import { PLAN_MAP, clampSessionPlan, sessionPlanMinutes } from '../data/plans';
import { dayKey } from '../lib/date';
import { cardId, createCard } from '../lib/srs';
import type { AppState, DayLog, MembershipState, SessionPlan, Settings } from '../types';

export const STATE_VERSION = 1;

export const DEFAULT_PLAN: SessionPlan = { vocab: 10, input: 12, production: 8 };

export const DEFAULT_MEMBERSHIP: MembershipState = {
  planId: 'free',
  cycle: 'monthly',
  allowedLanguage: 'en',
  startedAt: null,
  renewsAt: null,
};

const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  plan: DEFAULT_PLAN,
  ttsRate: 0.95,
  membership: DEFAULT_MEMBERSHIP,
};

export function createInitialState(): AppState {
  const now = Date.now();
  const cards = Object.fromEntries(
    SEED_VOCAB.map((vocab) => {
      const card = createCard(vocab, now);
      return [card.id, card];
    }),
  );

  return {
    version: STATE_VERSION,
    settings: { ...DEFAULT_SETTINGS, plan: { ...DEFAULT_PLAN } },
    cards,
    days: {},
    productions: [],
    customWords: [],
    session: null,
    onboarded: false,
  };
}

export function emptyDay(date: string): DayLog {
  return {
    date,
    minutes: 0,
    reviews: 0,
    productions: 0,
    sessions: 0,
    languages: {},
    lastAt: 0,
  };
}

/**
 * Kaydedilmiş veriyi güncel şemayla birleştirir. Seed verisine yeni kelime
 * eklendiğinde eski kayıtların bozulmamasını sağlar.
 */
export function normalizeState(raw: Partial<AppState> | null | undefined): AppState {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const merged: AppState = {
    ...base,
    ...raw,
    version: STATE_VERSION,
    settings: {
      ...base.settings,
      ...(raw.settings ?? {}),
      plan: {
        ...base.settings.plan,
        ...(raw.settings?.plan ?? {}),
      },
      membership: {
        ...base.settings.membership,
        ...(raw.settings?.membership ?? {}),
      },
    },
    cards: { ...base.cards, ...(raw.cards ?? {}) },
    days: { ...(raw.days ?? {}) },
    productions: Array.isArray(raw.productions) ? raw.productions : [],
    customWords: Array.isArray(raw.customWords) ? raw.customWords : [],
    session: raw.session ?? null,
    onboarded: Boolean(raw.onboarded),
  };

  // Üyelik kısıtlarını yüklenen kayda uygula.
  const membership = merged.settings.membership;
  if (!PLAN_MAP[membership.planId]) membership.planId = 'free';
  if (!membership.allowedLanguage) membership.allowedLanguage = merged.settings.language;
  const limits = PLAN_MAP[membership.planId].limits;
  if (
    limits.dailyMinutes !== null &&
    sessionPlanMinutes(merged.settings.plan) > limits.dailyMinutes
  ) {
    merged.settings.plan = clampSessionPlan(merged.settings.plan, limits.dailyMinutes);
  }
  if (limits.languages !== null && limits.languages <= 1) {
    merged.settings.language = membership.allowedLanguage;
    if (merged.session && merged.session.language !== membership.allowedLanguage) {
      merged.session = null;
    }
  }

  for (const vocab of merged.customWords) {
    const id = cardId(vocab);
    if (!merged.cards[id]) merged.cards[id] = createCard(vocab);
  }

  // Bir günden eski yarım oturumları geri yükleme; dakikalar zaten kayıtlı.
  if (merged.session && merged.session.date !== dayKey()) merged.session = null;

  return merged;
}

import { useSyncExternalStore } from 'react';
import { allVocabFor } from '../data/seed';
import { PLAN_MAP, clampSessionPlan, sessionPlanMinutes } from '../data/plans';
import { dayKey } from '../lib/date';
import { cardId, createCard, scheduleCard } from '../lib/srs';
import { slugify } from '../lib/text';
import { storage } from '../storage/storage';
import { emptyDay, normalizeState } from '../storage/state';
import type {
  AppState,
  BillingCycle,
  DayLog,
  Grade,
  LanguageCode,
  MembershipPlanId,
  ProductionEntry,
  SessionPlan,
  SessionState,
  StepKey,
  VocabItem,
} from '../types';

const STEP_ORDER: StepKey[] = ['vocab', 'input', 'production'];

let state: AppState = storage.load();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): AppState {
  return state;
}

function commit(next: AppState): void {
  if (next === state) return;
  state = next;
  storage.save(state);
  emit();
}

function setState(updater: (current: AppState) => AppState): void {
  commit(updater(state));
}

export function useApp(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function getState(): AppState {
  return state;
}

function withDay(current: AppState, date: string, update: (day: DayLog) => DayLog): AppState {
  const day = update(current.days[date] ?? emptyDay(date));
  return { ...current, days: { ...current.days, [date]: day } };
}

function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export interface NewWordInput {
  term: string;
  translation: string;
  reading?: string;
  sentence?: string;
  sentenceTr?: string;
  language?: LanguageCode;
  type?: 'word' | 'phrase';
  tags?: string[];
}

export interface SaveProductionInput {
  text: string;
  promptId: string;
  prompt: string;
  source: 'session' | 'free';
}

function pickSessionQueue(current: AppState, language: LanguageCode): string[] {
  const now = Date.now();
  const vocab = allVocabFor(language, current.customWords);
  const cards = vocab.map((item) => current.cards[cardId(item)] ?? createCard(item, now));

  const dueReviews = cards
    .filter((card) => card.status !== 'new' && card.dueAt <= now)
    .sort((a, b) => a.dueAt - b.dueAt);
  const fresh = cards.filter((card) => card.status === 'new');

  const picked = [
    ...dueReviews.slice(0, 8),
    ...fresh.slice(0, Math.max(0, 12 - Math.min(8, dueReviews.length))),
  ];

  if (picked.length < 12) {
    const selected = new Set(picked.map((card) => card.id));
    const fallback = cards
      .filter((card) => !selected.has(card.id))
      .sort((a, b) => a.dueAt - b.dueAt)
      .slice(0, 12 - picked.length);
    picked.push(...fallback);
  }

  return picked.slice(0, 12).map((card) => card.vocabId);
}

export const actions = {
  setLanguage(language: LanguageCode): void {
    setState((current) => {
      if (current.settings.language === language) return current;
      if (
        current.settings.membership.planId === 'free' &&
        language !== current.settings.membership.allowedLanguage
      ) {
        return current;
      }
      return {
        ...current,
        settings: { ...current.settings, language },
        session: current.session && current.session.language !== language ? null : current.session,
      };
    });
  },

  setPlan(plan: SessionPlan): void {
    setState((current) => ({
      ...current,
      settings: { ...current.settings, plan: { ...plan } },
    }));
  },

  /** Demo üyelik geçişi. Gerçek ödeme sağlayıcısı bağlandığında bu çağrı
   *  webhook sonrası sunucudan gelen yetkiyle değiştirilecek. */
  setMembership(planId: MembershipPlanId, cycle: BillingCycle): void {
    setState((current) => {
      const plan = PLAN_MAP[planId];
      const membership = current.settings.membership;
      const now = Date.now();
      const singleLanguage = plan.limits.languages !== null && plan.limits.languages <= 1;
      // Ücretsiz plana dönerken kullanıcının o an çalıştığı dili koru.
      const allowedLanguage = singleLanguage
        ? planId === 'free'
          ? current.settings.language
          : membership.allowedLanguage
        : current.settings.language;
      const language = current.settings.language;

      let sessionPlan = current.settings.plan;
      if (
        plan.limits.dailyMinutes !== null &&
        sessionPlanMinutes(sessionPlan) > plan.limits.dailyMinutes
      ) {
        sessionPlan = clampSessionPlan(sessionPlan, plan.limits.dailyMinutes);
      }

      const renewsAt =
        planId === 'free' ? null : now + (cycle === 'yearly' ? 365 : 30) * 86400000;

      return {
        ...current,
        settings: {
          ...current.settings,
          language,
          plan: sessionPlan,
          membership: {
            planId,
            cycle,
            allowedLanguage,
            startedAt: planId === 'free' ? null : (membership.startedAt ?? now),
            renewsAt,
          },
        },
        session:
          current.session && current.session.language !== language ? null : current.session,
      };
    });
  },

  setTtsRate(rate: number): void {
    const clamped = Math.min(1.3, Math.max(0.6, Math.round(rate * 100) / 100));
    setState((current) => ({
      ...current,
      settings: { ...current.settings, ttsRate: clamped },
    }));
  },

  markOnboarded(): void {
    setState((current) => ({ ...current, onboarded: true }));
  },

  startSession(): void {
    setState((current) => {
      if (current.session && current.session.step !== 'done') return current;
      const language = current.settings.language;
      const queue = pickSessionQueue(current, language);
      const session: SessionState = {
        id: uid('session'),
        date: dayKey(),
        language,
        startedAt: Date.now(),
        step: 'vocab',
        completedSteps: [],
        stepSeconds: { vocab: 0, input: 0, production: 0 },
        queue,
        reviewed: [],
        againRequeued: [],
        targetCount: queue.length,
        draft: '',
      };
      return { ...current, session };
    });
  },

  tick(seconds: number): void {
    setState((current) => {
      const session = current.session;
      if (!session || session.step === 'done') return current;
      const step = session.step;
      const today = dayKey();
      const increment = seconds / 60;

      const next = withDay(current, today, (day) => ({
        ...day,
        minutes: round1(day.minutes + increment),
        languages: {
          ...day.languages,
          [session.language]: round1((day.languages[session.language] ?? 0) + increment),
        },
        lastAt: Date.now(),
      }));

      return {
        ...next,
        session: {
          ...session,
          stepSeconds: {
            ...session.stepSeconds,
            [step]: session.stepSeconds[step] + seconds,
          },
        },
      };
    });
  },

  rateVocab(vocabId: string, grade: Grade): void {
    setState((current) => {
      const session = current.session;
      if (!session || session.step !== 'vocab') return current;

      const vocab = allVocabFor(session.language, current.customWords).find(
        (item) => item.id === vocabId,
      );
      if (!vocab) return current;

      const key = cardId(vocab);
      const now = Date.now();
      const card = current.cards[key] ?? createCard(vocab, now);
      const updated = scheduleCard(card, grade, now);

      const queue = [...session.queue];
      const index = queue.indexOf(vocabId);
      if (index >= 0) queue.splice(index, 1);

      let againRequeued = session.againRequeued;
      if (grade === 'again' && !againRequeued.includes(vocabId)) {
        queue.splice(Math.min(3, queue.length), 0, vocabId);
        againRequeued = [...againRequeued, vocabId];
      }

      const reviewed = session.reviewed.includes(vocabId)
        ? session.reviewed
        : [...session.reviewed, vocabId];

      const next = withDay(current, dayKey(), (day) => ({
        ...day,
        reviews: day.reviews + 1,
        lastAt: now,
      }));

      return {
        ...next,
        cards: { ...next.cards, [key]: updated },
        session: { ...session, queue, reviewed, againRequeued },
      };
    });
  },

  advanceStep(): void {
    setState((current) => {
      const session = current.session;
      if (!session || session.step === 'done') return current;

      const step = session.step;
      const index = STEP_ORDER.indexOf(step);
      const completedSteps = session.completedSteps.includes(step)
        ? session.completedSteps
        : [...session.completedSteps, step];

      if (index === STEP_ORDER.length - 1) {
        const now = Date.now();
        const next = withDay(current, dayKey(), (day) => ({
          ...day,
          sessions: day.sessions + 1,
          lastAt: now,
        }));
        return {
          ...next,
          session: {
            ...session,
            completedSteps,
            step: 'done',
            finishedAt: now,
          },
        };
      }

      return {
        ...current,
        session: {
          ...session,
          completedSteps,
          step: STEP_ORDER[index + 1],
        },
      };
    });
  },

  setDraft(text: string): void {
    setState((current) =>
      current.session
        ? { ...current, session: { ...current.session, draft: text } }
        : current,
    );
  },

  saveProduction(input: SaveProductionInput): void {
    const text = input.text.trim();
    if (!text) return;

    setState((current) => {
      const entry: ProductionEntry = {
        id: uid('production'),
        language: current.settings.language,
        promptId: input.promptId,
        prompt: input.prompt,
        text,
        createdAt: Date.now(),
        source: input.source,
      };

      let next: AppState = {
        ...current,
        productions: [entry, ...current.productions].slice(0, 120),
      };

      if (input.source === 'session') {
        next = withDay(next, dayKey(), (day) => ({
          ...day,
          productions: day.productions + 1,
          lastAt: Date.now(),
        }));
      }

      return next;
    });
  },

  addCustomWord(input: NewWordInput): void {
    const term = input.term.trim();
    const translation = input.translation.trim();
    if (!term || !translation) return;

    setState((current) => {
      const language = input.language ?? current.settings.language;
      const limit = PLAN_MAP[current.settings.membership.planId].limits.customWords;
      if (limit !== null && current.customWords.length >= limit) return current;
      const exists = allVocabFor(language, current.customWords).some(
        (item) => item.term.toLocaleLowerCase() === term.toLocaleLowerCase(),
      );
      if (exists) return current;

      const vocab: VocabItem = {
        id: `custom-${slugify(term)}-${Date.now().toString(36)}`,
        language,
        term,
        reading: input.reading?.trim() || undefined,
        translation,
        sentence: input.sentence?.trim() || term,
        sentenceTr: input.sentenceTr?.trim() || '',
        level: 'A1',
        type: input.type ?? (term.includes(' ') ? 'phrase' : 'word'),
        tags: input.tags ?? ['kendi eklediğim'],
      };

      const card = createCard(vocab);
      return {
        ...current,
        customWords: [...current.customWords, vocab],
        cards: { ...current.cards, [card.id]: card },
      };
    });
  },

  deleteProduction(id: string): void {
    setState((current) => ({
      ...current,
      productions: current.productions.filter((entry) => entry.id !== id),
    }));
  },

  closeSession(): void {
    setState((current) => ({ ...current, session: null }));
  },

  resetAll(): void {
    storage.clear();
    state = normalizeState(null);
    storage.save(state);
    emit();
  },
};

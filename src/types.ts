export type LanguageCode = 'en' | 'es' | 'ja';
export type Level = 'A1' | 'A2' | 'B1';
export type View = 'today' | 'words' | 'library' | 'practice' | 'progress' | 'plans';
export type Grade = 'know' | 'hard' | 'again';
export type CardStatus = 'new' | 'learning' | 'review' | 'known';
export type StepKey = 'vocab' | 'input' | 'production';
export type SessionStep = StepKey | 'done';
export type MembershipPlanId = 'free' | 'pro' | 'premium';
export type BillingCycle = 'monthly' | 'yearly';


export interface LanguageInfo {
  code: LanguageCode;
  name: string;
  nativeName: string;
  ttsLang: string;
  codeLabel: string;
  color: string;
  soft: string;
  greeting: string;
}

export interface GlossaryEntry {
  translation: string;
  reading?: string;
}

export interface ComprehensionQuestion {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface ReadingText {
  id: string;
  language: LanguageCode;
  title: string;
  titleTr: string;
  level: Level;
  minutes: number;
  summary: string;
  body: string;
  translationTr: string;
  glossary: Record<string, GlossaryEntry>;
  question: ComprehensionQuestion;
}

export interface VocabItem {
  id: string;
  language: LanguageCode;
  term: string;
  reading?: string;
  translation: string;
  sentence: string;
  sentenceTr: string;
  level: Level;
  type: 'word' | 'phrase';
  tags: string[];
}

export interface PracticePrompt {
  id: string;
  language: LanguageCode;
  title: string;
  prompt: string;
  hint: string;
  suggestions: string[];
}

export interface SRSCard {
  id: string;
  vocabId: string;
  language: LanguageCode;
  ease: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  dueAt: number;
  lastReviewedAt: number | null;
  status: CardStatus;
  introducedAt: number;
}

export interface DayLog {
  date: string;
  minutes: number;
  reviews: number;
  productions: number;
  sessions: number;
  languages: Partial<Record<LanguageCode, number>>;
  lastAt: number;
}

export interface ProductionEntry {
  id: string;
  language: LanguageCode;
  promptId: string;
  prompt: string;
  text: string;
  createdAt: number;
  source: 'session' | 'free';
}

export interface SessionState {
  id: string;
  date: string;
  language: LanguageCode;
  startedAt: number;
  step: SessionStep;
  completedSteps: StepKey[];
  stepSeconds: Record<StepKey, number>;
  queue: string[];
  reviewed: string[];
  againRequeued: string[];
  targetCount: number;
  draft: string;
  finishedAt?: number;
}

export interface SessionPlan {
  vocab: number;
  input: number;
  production: number;
}

export interface MembershipState {
  planId: MembershipPlanId;
  cycle: BillingCycle;
  /** Ücretsiz planda erişilebilen tek öğrenme dili. */
  allowedLanguage: LanguageCode;
  startedAt: number | null;
  renewsAt: number | null;
}

export interface Settings {
  language: LanguageCode;
  plan: SessionPlan;
  ttsRate: number;
  membership: MembershipState;
}

export interface AppState {
  version: number;
  settings: Settings;
  cards: Record<string, SRSCard>;
  days: Record<string, DayLog>;
  productions: ProductionEntry[];
  customWords: VocabItem[];
  session: SessionState | null;
  onboarded: boolean;
}

export interface Token {
  text: string;
  normalized: string;
  start: number;
  end: number;
  isWord: boolean;
  kind: 'word' | 'phrase' | 'space' | 'punct';
  translation?: string;
  reading?: string;
  vocabId?: string;
}

export interface WordCandidate {
  term: string;
  translation: string;
  reading?: string;
  vocabId?: string;
}

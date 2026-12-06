import { PLAN_MAP, PLAN_ORDER, sessionPlanMinutes, type MembershipPlan, type PlanLimits } from '../data/plans';
import type { AppState, LanguageCode, MembershipPlanId, SessionPlan } from '../types';

export type GatedFeature = 'dictation' | 'aiFeedback' | 'pronunciation' | 'offline';

export const FEATURE_LABEL: Record<GatedFeature, string> = {
  dictation: 'Sesli dikte',
  aiFeedback: 'AI üretim geri bildirimi',
  pronunciation: 'Telaffuz analizi',
  offline: 'Çevrimdışı çalışma',
};

export function currentPlan(state: AppState): MembershipPlan {
  return PLAN_MAP[state.settings.membership.planId];
}

export function currentLimits(state: AppState): PlanLimits {
  return currentPlan(state).limits;
}

export function planRank(planId: MembershipPlanId): number {
  return Math.max(0, PLAN_ORDER.indexOf(planId));
}

export function isPlanAtLeast(state: AppState, planId: MembershipPlanId): boolean {
  return planRank(state.settings.membership.planId) >= planRank(planId);
}

export function hasFeature(state: AppState, feature: GatedFeature): boolean {
  return Boolean(currentLimits(state)[feature]);
}

/** Ücretsiz plan yalnızca kilitlenen tek dili kullanır. */
export function canUseLanguage(state: AppState, language: LanguageCode): boolean {
  const { membership, language: active } = state.settings;
  const limits = currentLimits(state);
  if (limits.languages === null || limits.languages >= 3) return true;
  return language === active && membership.allowedLanguage === language;
}

export function allowedLanguages(state: AppState): LanguageCode[] {
  const limits = currentLimits(state);
  if (limits.languages === null || limits.languages >= 3) return ['en', 'es', 'ja'];
  return [state.settings.membership.allowedLanguage];
}

export function canUseSessionPlan(state: AppState, plan: SessionPlan): boolean {
  const limit = currentLimits(state).dailyMinutes;
  if (limit === null) return true;
  return sessionPlanMinutes(plan) <= limit;
}

export function customWordCount(state: AppState): number {
  return state.customWords.length;
}

export function customWordLimit(state: AppState): number | null {
  return currentLimits(state).customWords;
}

export function canAddCustomWord(state: AppState): boolean {
  const limit = customWordLimit(state);
  return limit === null || customWordCount(state) < limit;
}

/** Grafikte gösterilecek geçmiş gün sayısı (en fazla 14 gün hesaplanır). */
export function historyWindow(state: AppState): number {
  const limit = currentLimits(state).historyDays;
  return limit === null ? 14 : Math.min(14, limit);
}

export function nextPlanId(planId: MembershipPlanId): MembershipPlanId | null {
  const index = PLAN_ORDER.indexOf(planId);
  return index >= 0 && index < PLAN_ORDER.length - 1 ? PLAN_ORDER[index + 1] : null;
}

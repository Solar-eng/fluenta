import type { BillingCycle, MembershipPlanId, SessionPlan } from '../types';

/**
 * ÜYELİK PLANLARI — TEK DÜZENLEME NOKTASI
 *
 * Planların adı, fiyatı, kapsamı ve karşılaştırma satırları bu dosyadan yönetilir.
 * Yeni bir plan eklemek için:
 *   1. `types.ts` içindeki `MembershipPlanId` birleşimine kimliği ekleyin.
 *   2. Aşağıdaki `PLANS` dizisine planı ekleyin.
 *   3. `COMPARISON_ROWS` içindeki her satıra yeni planın değerini yazın.
 *
 * `limits` alanı özellik kısıtlamalarını uygulamak için kullanılır; `null` sınırsız
 * anlamına gelir.
 */
export interface PlanLimits {
  dailyMinutes: number | null;
  languages: number | null;
  customWords: number | null;
  historyDays: number | null;
  dictation: boolean;
  aiFeedback: boolean;
  pronunciation: boolean;
  offline: boolean;
}

export interface SessionPreset {
  label: string;
  minutes: number;
  plan: SessionPlan;
  /** Bu hazır planı kullanabilmek için gereken en düşük üyelik. */
  minPlan: MembershipPlanId;
}

export interface MembershipPlan {
  id: MembershipPlanId;
  name: string;
  tagline: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  badge?: string;
  highlight?: boolean;
  features: string[];
  limits: PlanLimits;
}

export const PLANS: MembershipPlan[] = [
  {
    id: 'free',
    name: 'Ücretsiz',
    tagline: 'Ritmi kurmak için',
    description: 'Günlük döngüyü tanı, kelime bankanı oluştur ve serini başlat.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    features: [
      'Günde 30 dakikalık oturum',
      '1 öğrenme dili',
      '10 özel kelime',
      'Temel aralıklı tekrar',
      'Kısa okuma metinleri',
      '7 günlük ilerleme geçmişi',
    ],
    limits: {
      dailyMinutes: 30,
      languages: 1,
      customWords: 10,
      historyDays: 7,
      dictation: false,
      aiFeedback: false,
      pronunciation: false,
      offline: false,
    },
  },
  {
    id: 'pro',
    name: 'Plus',
    tagline: 'Düzenli öğrenen için',
    description: 'Tam günlük döngü, üç dil ve sınırsız kelime bankasıyla akıcılığa odaklan.',
    monthlyPrice: 149,
    yearlyPrice: 1490,
    badge: 'En popüler',
    highlight: true,
    features: [
      'Günde 45 dakikaya kadar oturum',
      '3 öğrenme dili (EN · ES · JA)',
      'Sınırsız özel kelime',
      'Sesli dikte',
      '90 günlük ilerleme geçmişi',
      'AI üretim geri bildirimi (yakında)',
    ],
    limits: {
      dailyMinutes: 45,
      languages: 3,
      customWords: null,
      historyDays: 90,
      dictation: true,
      aiFeedback: true,
      pronunciation: false,
      offline: false,
    },
  },
  {
    id: 'premium',
    name: 'Pro',
    tagline: 'Sınırsız pratik',
    description: 'Süre sınırı olmadan çalış; yeni içerikler ve telaffuz araçlarına erken eriş.',
    monthlyPrice: 299,
    yearlyPrice: 2990,
    badge: 'Sınırsız',
    features: [
      'Sınırsız günlük süre',
      'Tüm diller ve yeni içerik paketleri',
      'Sınırsız özel kelime',
      'Telaffuz analizi (yakında)',
      'Çevrimdışı çalışma (yakında)',
      'Sınırsız geçmiş ve öncelikli destek',
    ],
    limits: {
      dailyMinutes: null,
      languages: null,
      customWords: null,
      historyDays: null,
      dictation: true,
      aiFeedback: true,
      pronunciation: true,
      offline: true,
    },
  },
];

/** Ayarlar ekranında sunulan oturum süresi hazır planları. */
export const SESSION_PRESETS: SessionPreset[] = [
  { label: '30 dk', minutes: 30, plan: { vocab: 10, input: 12, production: 8 }, minPlan: 'free' },
  { label: '40 dk', minutes: 40, plan: { vocab: 15, input: 15, production: 10 }, minPlan: 'pro' },
  { label: '45 dk', minutes: 45, plan: { vocab: 17, input: 18, production: 10 }, minPlan: 'pro' },
  { label: '60 dk', minutes: 60, plan: { vocab: 22, input: 22, production: 16 }, minPlan: 'premium' },
];

export function sessionPlanMinutes(plan: SessionPlan): number {
  return plan.vocab + plan.input + plan.production;
}

/** Süre limitine uyan en büyük hazır planı döndürür. */
export function clampSessionPlan(plan: SessionPlan, limit: number): SessionPlan {
  const total = sessionPlanMinutes(plan);
  if (total <= limit) return plan;
  const fitting = SESSION_PRESETS.filter((preset) => preset.minutes <= limit).sort(
    (a, b) => b.minutes - a.minutes,
  )[0];
  return fitting ? { ...fitting.plan } : { vocab: 10, input: 12, production: 8 };
}

export const PLAN_ORDER: MembershipPlanId[] = ['free', 'pro', 'premium'];

export const PLAN_MAP: Record<MembershipPlanId, MembershipPlan> = PLANS.reduce(
  (map, plan) => ({ ...map, [plan.id]: plan }),
  {} as Record<MembershipPlanId, MembershipPlan>,
);

export interface ComparisonRow {
  label: string;
  hint?: string;
  values: Record<MembershipPlanId, string>;
}

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    label: 'Günlük çalışma süresi',
    values: { free: '30 dk', pro: '45 dk', premium: 'Sınırsız' },
  },
  {
    label: 'Aynı anda öğrenme dili',
    values: { free: '1 dil', pro: '3 dil', premium: 'Tüm diller' },
  },
  {
    label: 'Özel kelime ekleme',
    values: { free: '10 kelime', pro: 'Sınırsız', premium: 'Sınırsız' },
  },
  {
    label: 'Kelime bankası',
    values: { free: 'Temel paket', pro: 'Sınırsız', premium: 'Sınırsız' },
  },
  {
    label: 'Okuma kütüphanesi',
    values: { free: 'Başlangıç', pro: 'Tümü', premium: 'Tümü + yeni paketler' },
  },
  {
    label: 'Sesli dikte',
    values: { free: '—', pro: '✓', premium: '✓' },
  },
  {
    label: 'İlerleme geçmişi',
    values: { free: '7 gün', pro: '90 gün', premium: 'Tümü' },
  },
  {
    label: 'AI üretim geri bildirimi',
    values: { free: '—', pro: 'Yakında', premium: 'Yakında' },
  },
  {
    label: 'Telaffuz analizi',
    values: { free: '—', pro: '—', premium: 'Yakında' },
  },
  {
    label: 'Çevrimdışı çalışma',
    values: { free: '—', pro: '—', premium: 'Yakında' },
  },
  {
    label: 'Destek',
    values: { free: 'Topluluk', pro: 'E-posta', premium: 'Öncelikli' },
  },
];

const currency = new Intl.NumberFormat('tr-TR', {
  style: 'currency',
  currency: 'TRY',
  maximumFractionDigits: 0,
});

export function formatPrice(value: number): string {
  return value === 0 ? 'Ücretsiz' : currency.format(value);
}

export function priceFor(plan: MembershipPlan, cycle: BillingCycle): number {
  return cycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
}

/** Yıllık planda aylık eşdeğer; ücretsiz planda 0 döner. */
export function monthlyEquivalent(plan: MembershipPlan, cycle: BillingCycle): number {
  if (plan.monthlyPrice === 0) return 0;
  if (cycle === 'monthly') return plan.monthlyPrice;
  return Math.round(plan.yearlyPrice / 12);
}

export function yearlySaving(plan: MembershipPlan): number {
  if (plan.monthlyPrice === 0) return 0;
  return Math.max(0, plan.monthlyPrice * 12 - plan.yearlyPrice);
}

export function planName(id: MembershipPlanId): string {
  return PLAN_MAP[id].name;
}

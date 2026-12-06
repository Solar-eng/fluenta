import { LANGUAGES } from '../data/languages';
import { currentLimits, currentPlan, historyWindow } from '../lib/access';
import { formatMinutes } from '../lib/date';
import { computeStats } from '../lib/stats';
import { useApp } from '../store/appStore';
import { useUpgrade } from '../components/UpgradeGate';
import type { CardStatus } from '../types';
import { Icon, type IconName } from '../components/Icons';
import {
  Badge,
  LanguageChip,
  ProgressBar,
  Ring,
  SectionHeading,
  cn,
} from '../components/ui';

const STATUS_META: Array<{ status: CardStatus; label: string; color: string; bar: string }> = [
  { status: 'new', label: 'Yeni', color: 'bg-coral', bar: 'bg-coral' },
  { status: 'learning', label: 'Öğreniliyor', color: 'bg-gold', bar: 'bg-gold' },
  { status: 'review', label: 'Tekrar', color: 'bg-plum', bar: 'bg-plum' },
  { status: 'known', label: 'Biliniyor', color: 'bg-teal', bar: 'bg-teal' },
];

export function ProgressView() {
  const state = useApp();
  const { promptUpgrade } = useUpgrade();
  const stats = computeStats(state);
  const language = LANGUAGES[state.settings.language];
  const plan = currentPlan(state);
  const historyDays = currentLimits(state).historyDays;
  const window = historyWindow(state);
  const days = stats.last14Days.slice(-window);
  const percent =
    stats.goalMinutes > 0 ? Math.min(100, (stats.todayMinutes / stats.goalMinutes) * 100) : 0;
  const chartMax = Math.max(stats.goalMinutes, ...days.map((day) => day.minutes), 1);
  const totalCards = Object.values(stats.statusCounts).reduce((sum, value) => sum + value, 0);

  return (
    <div className="space-y-6 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{language.name} · {stats.studiedDays} çalışma günü</p>
          <h1 className="mt-1 font-display text-[2.2rem] leading-tight tracking-tight sm:text-[2.7rem]">
            İlerleme
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
            Küçük günlük adımların birikimi. Sayılar motivasyon, tutarlılık ise asıl sonuç.
          </p>
        </div>
        <Badge tone={stats.streak > 0 ? 'coral' : 'neutral'}>
          <Icon name="flame" size={12} />
          {stats.streak} günlük seri
        </Badge>
      </div>

      <section className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-cream shadow-soft sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-teal/20 blur-3xl" />
          <div className="relative flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/40">
                Bugünkü hedef
              </p>
              <p className="mt-2 font-display text-[2.8rem] leading-none">
                {stats.todayMinutes}
                <span className="ml-1 text-sm font-sans font-medium text-cream/45">
                  / {stats.goalMinutes} dk
                </span>
              </p>
              <p className="mt-3 max-w-[16rem] text-[11px] leading-relaxed text-cream/55">
                {percent >= 100
                  ? 'Bugünkü hedef tamam. Yarın aynı ritmi sürdür.'
                  : `${Math.round(percent)}% tamamlandı. ${Math.max(0, stats.goalMinutes - stats.todayMinutes)} dakika kaldı.`}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] text-cream/65">
                  En uzun seri {stats.longestStreak} gün
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] text-cream/65">
                  {stats.sessions} oturum
                </span>
              </div>
            </div>
            <Ring value={percent} size={136} stroke={10} color="#ec6a4b" track="rgba(255,255,255,0.12)">
              <span className="font-display text-3xl">
                {Math.round(percent)}
                <span className="text-sm">%</span>
              </span>
            </Ring>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <SummaryCard icon="clock" label="Toplam süre" value={formatMinutes(stats.totalMinutes)} tone="teal" />
          <SummaryCard icon="layers" label="Çalışılan kelime" value={`${stats.learnedWords}`} tone="coral" />
          <SummaryCard icon="award" label="Bilinen kelime" value={`${stats.knownWords}`} tone="gold" />
          <SummaryCard icon="pen" label="Üretim kaydı" value={`${stats.productions}`} tone="plum" />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="card p-5 sm:p-6">
          <SectionHeading
            eyebrow={`Son ${window} gün`}
            title="Günlük çalışma ritmi"
            action={<Badge tone="neutral">Hedef {stats.goalMinutes} dk</Badge>}
            className="mb-5"
          />
          <div className="flex h-44 items-end gap-1 sm:gap-1.5">
            {days.map((point, index) => {
              const height = point.minutes > 0 ? Math.max(4, (point.minutes / chartMax) * 100) : 2;
              return (
                <div key={point.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={cn(
                        'bar-grow w-full rounded-t-md',
                        point.isToday ? 'bg-coral' : point.minutes > 0 ? 'bg-teal/55' : 'bg-ink/[0.06]',
                      )}
                      style={{ height: `${height}%`, animationDelay: `${index * 20}ms` }}
                      title={`${point.date}: ${point.minutes} dk`}
                    />
                  </div>
                  <span
                    className={cn(
                      'text-[8px] sm:text-[9px]',
                      point.isToday ? 'font-bold text-coral' : 'text-muted/60',
                    )}
                  >
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-[10px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-coral" /> Bugün
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-teal/55" /> Çalışılan gün
            </span>
            <span>{formatMinutes(stats.totalMinutes)} toplam</span>
          </div>
          {historyDays !== null && historyDays < 14 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-gold/25 bg-gold-soft/40 px-3 py-2 text-[10px] leading-relaxed text-[#7e5a10]">
              <Icon name="lock" size={12} className="shrink-0" />
              <span className="flex-1">
                {plan.name} planında son {historyDays} gün görünüyor. Daha uzun geçmiş için
                planını yükselt.
              </span>
              <button
                type="button"
                onClick={() => promptUpgrade('90 günlük ilerleme geçmişi Plus planında açılır.')}
                className="focus-ring rounded-full bg-white/70 px-2 py-0.5 text-[9px] font-semibold text-[#7e5a10] hover:bg-white"
              >
                Yükselt
              </button>
            </div>
          )}
        </div>

        <div className="card p-5 sm:p-6">
          <SectionHeading eyebrow="Kelime durumu" title="Tekrar dağılımı" className="mb-5" />
          <div className="space-y-3.5">
            {STATUS_META.map((meta) => {
              const count = stats.statusCounts[meta.status];
              const percentOfTotal = totalCards > 0 ? (count / totalCards) * 100 : 0;
              return (
                <div key={meta.status}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                      <span className={cn('h-1.5 w-1.5 rounded-full', meta.color)} />
                      {meta.label}
                    </span>
                    <span className="text-muted">
                      {count} <span className="text-muted/50">· {Math.round(percentOfTotal)}%</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/[0.05]">
                    <div
                      className={cn('h-full rounded-full transition-all duration-700', meta.bar)}
                      style={{ width: `${percentOfTotal}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 rounded-xl bg-paper/60 px-3 py-2.5 text-[10px] leading-relaxed text-muted">
            <strong className="text-ink">{stats.totalCards}</strong> kelimelik {language.name} bankasında{' '}
            <strong className="text-ink">{stats.dueReviews}</strong> tekrar ve{' '}
            <strong className="text-ink">{stats.dueNew}</strong> yeni kelime bekliyor.
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <div className="card p-5 sm:p-6">
          <SectionHeading eyebrow="Aktif dil" title="Öğrenme yükü" className="mb-4" />
          <div className="space-y-2.5">
            <LoadRow label="Bugün tekrar" value={stats.dueReviews} suffix="kelime" tone="coral" />
            <LoadRow label="Yeni kelime" value={stats.dueNew} suffix="kart" tone="gold" />
            <LoadRow label="Bilinen" value={stats.knownWords} suffix="kelime" tone="teal" />
            <LoadRow label="Toplam banka" value={stats.totalCards} suffix="kelime" tone="plum" />
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <SectionHeading eyebrow="Diller" title="Dil bazında ilerleme" className="mb-4" />
          <div className="space-y-3">
            {stats.languageBreakdown.map((entry) => {
              const info = LANGUAGES[entry.language];
              const active = info.code === state.settings.language;
              const learnedPercent = entry.cards > 0 ? (entry.learned / entry.cards) * 100 : 0;
              return (
                <div
                  key={entry.language}
                  className={cn(
                    'rounded-2xl border px-3.5 py-3',
                    active ? 'border-ink/20 bg-paper/60' : 'border-line/70 bg-cream/50',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <LanguageChip language={info} size="sm" />
                      <span className="text-[11px] font-semibold text-ink">{info.name}</span>
                      {active && <Badge tone="coral">Aktif</Badge>}
                    </div>
                    <span className="text-[10px] text-muted">{formatMinutes(entry.minutes)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <ProgressBar value={learnedPercent} tone={active ? 'coral' : 'teal'} className="h-1.5 flex-1" />
                    <span className="text-[9px] text-muted">
                      {entry.learned}/{entry.cards} kelime
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="rounded-2xl border border-line/80 bg-cream/60 px-4 py-3 text-center text-[11px] text-muted">
        <Icon name="sparkles" size={13} className="mr-1.5 inline text-gold" />
        Tutarlılık hızı yener. Bugün 10 dakika, yarın 10 dakika; gerisi kendiliğinden gelir.
      </div>
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: IconName;
  label: string;
  value: string;
  tone: 'coral' | 'teal' | 'gold' | 'plum';
}) {
  const styles = {
    coral: 'bg-coral-soft text-[#b9462d]',
    teal: 'bg-teal-soft text-[#146458]',
    gold: 'bg-gold-soft text-[#8d6515]',
    plum: 'bg-plum-soft text-[#5b4194]',
  };
  return (
    <div className="card p-4">
      <span className={cn('grid h-8 w-8 place-items-center rounded-lg', styles[tone])}>
        <Icon name={icon} size={15} />
      </span>
      <p className="mt-3 font-display text-2xl leading-none">{value}</p>
      <p className="mt-1.5 text-[10px] uppercase tracking-[0.12em] text-muted">{label}</p>
    </div>
  );
}

function LoadRow({
  label,
  value,
  suffix,
  tone,
}: {
  label: string;
  value: number;
  suffix: string;
  tone: 'coral' | 'teal' | 'gold' | 'plum';
}) {
  const colors = {
    coral: 'bg-coral',
    teal: 'bg-teal',
    gold: 'bg-gold',
    plum: 'bg-plum',
  };
  return (
    <div className="flex items-center justify-between rounded-xl border border-line/60 bg-cream/50 px-3 py-2.5">
      <span className="flex items-center gap-2 text-[11px] text-muted">
        <span className={cn('h-1.5 w-1.5 rounded-full', colors[tone])} />
        {label}
      </span>
      <span className="text-[11px] font-semibold text-ink">
        {value} <span className="font-normal text-muted">{suffix}</span>
      </span>
    </div>
  );
}

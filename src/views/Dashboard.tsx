import { LANGUAGES } from '../data/languages';
import { allVocabFor, textsFor } from '../data/seed';
import { dayOfYear, formatMinutes, greetingForHour } from '../lib/date';
import { cardId, createCard, statusLabel, statusTone } from '../lib/srs';
import { speak } from '../lib/speech';
import { computeStats } from '../lib/stats';
import { useApp } from '../store/appStore';
import type { ReadingText, View } from '../types';
import { Icon, type IconName } from '../components/Icons';
import { Badge, Button, LanguageChip, ProgressBar, Ring, SectionHeading, cn } from '../components/ui';

const STEPS: Array<{
  key: 'vocab' | 'input' | 'production';
  title: string;
  icon: IconName;
  tone: 'coral' | 'teal' | 'gold';
  description: string;
}> = [
  {
    key: 'vocab',
    title: 'Kelime ve kalıp',
    icon: 'layers',
    tone: 'coral',
    description: 'Kısa cümlelerle yüksek frekanslı kelimeler ve akıllı tekrar.',
  },
  {
    key: 'input',
    title: 'Anlaşılır girdi',
    icon: 'headphones',
    tone: 'teal',
    description: 'Seviyene uygun metni oku, dinle; bilmediğin kelimeye dokun.',
  },
  {
    key: 'production',
    title: 'Aktif üretim',
    icon: 'pen',
    tone: 'gold',
    description: 'Günün mini göreviyle yaz veya sesli yanıt ver.',
  },
];

const TONE_STYLES = {
  coral: { bg: 'bg-coral-soft', text: 'text-[#b9462d]', bar: 'coral' as const },
  teal: { bg: 'bg-teal-soft', text: 'text-[#146458]', bar: 'teal' as const },
  gold: { bg: 'bg-gold-soft', text: 'text-[#8d6515]', bar: 'gold' as const },
};

export function Dashboard({
  onStart,
  onOpenText,
  onNavigate,
}: {
  onStart: () => void;
  onOpenText: (text: ReadingText) => void;
  onNavigate: (view: View) => void;
}) {
  const state = useApp();
  const stats = computeStats(state);
  const language = LANGUAGES[state.settings.language];
  const vocab = allVocabFor(language.code, state.customWords);
  const texts = textsFor(language.code);
  const featuredText = texts[dayOfYear() % Math.max(1, texts.length)];
  const session = state.session;
  const sessionActive = Boolean(session && session.step !== 'done');
  const completedSteps = session?.completedSteps ?? [];
  const currentStep = sessionActive ? session?.step : null;
  const plan = state.settings.plan;
  const dayGoal = plan.vocab + plan.input + plan.production;
  const percent = dayGoal > 0 ? Math.min(100, (stats.todayMinutes / dayGoal) * 100) : 0;

  const peekWords = vocab
    .map((item) => ({ item, card: state.cards[cardId(item)] ?? createCard(item) }))
    .sort((a, b) => a.card.dueAt - b.card.dueAt)
    .slice(0, 4);

  const planMinutes: Record<'vocab' | 'input' | 'production', number> = {
    vocab: plan.vocab,
    input: plan.input,
    production: plan.production,
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{greetingForHour()} · {language.nativeName}</p>
          <h1 className="mt-1 max-w-2xl font-display text-[2.35rem] leading-[1.08] tracking-tight sm:text-[3rem]">
            Küçük bir adım,
            <br className="hidden sm:block" /> her gün.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
            Akıcılık tek seferde değil, düzenli temasla gelir. Bugünün döngüsü seni bekliyor.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageChip language={language} showName />
          <Badge tone={sessionActive ? 'coral' : 'teal'}>
            {sessionActive ? 'Oturum açık' : 'Bugün hazır'}
          </Badge>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="relative overflow-hidden rounded-[32px] bg-ink p-6 text-cream shadow-soft sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-coral/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 right-28 h-56 w-56 rounded-full bg-teal/25 blur-3xl" />
          <div className="relative flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-md">
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-cream/45">
                Günlük odak · {dayGoal} dakika
              </p>
              <h2 className="mt-2 font-display text-[2rem] leading-[1.1] tracking-tight sm:text-[2.35rem]">
                {sessionActive ? 'Oturumun devam ediyor.' : 'Bugünün döngüsüne başla.'}
              </h2>
              <p className="mt-2.5 text-[13px] leading-relaxed text-cream/60">
                {sessionActive
                  ? `Şu an ${stepTitle(session?.step)} adımındasın. Birkaç dakika bile seriyi sürdürür.`
                  : `${plan.vocab} dk kelime, ${plan.input} dk girdi, ${plan.production} dk üretim. Tek oturumda üç beceri.`}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Button variant="accent" size="lg" onClick={onStart}>
                  <Icon name={sessionActive ? 'play' : 'sparkles'} size={17} />
                  {sessionActive ? 'Kaldığın yerden devam et' : 'Oturumu başlat'}
                </Button>
                <button
                  type="button"
                  onClick={() => onNavigate('progress')}
                  className="focus-ring rounded-full px-2 py-2 text-xs font-semibold text-cream/55 transition-colors hover:text-cream"
                >
                  İlerlememi gör
                  <Icon name="arrow-right" size={14} className="ml-1 inline" />
                </button>
              </div>
              <p className="mt-4 text-[10px] text-cream/35">
                {stats.streak > 0
                  ? `${stats.streak} günlük serin devam ediyor.`
                  : 'Seri, günde en az 10 dakikayla başlar.'}
              </p>
            </div>

            <div className="flex shrink-0 items-center justify-center">
              <Ring value={percent} size={176} stroke={12} color="#ec6a4b" track="rgba(255,255,255,0.12)">
                <span className="font-display text-[2.5rem] leading-none text-cream">
                  {stats.todayMinutes}
                </span>
                <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-cream/45">
                  / {dayGoal} dk
                </span>
                <span className="mt-2 text-[10px] text-cream/40">
                  {percent >= 100 ? 'Hedef tamam' : `%${Math.round(percent)} tamamlandı`}
                </span>
              </Ring>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <StatCard
            icon="flame"
            label="Günlük seri"
            value={stats.streak}
            suffix="gün"
            hint={`En uzun ${stats.longestStreak} gün`}
            tone="coral"
          />
          <StatCard
            icon="clock"
            label="Bugün"
            value={stats.todayMinutes}
            suffix="dk"
            hint={`Hedef ${dayGoal} dk`}
            tone="teal"
          />
          <StatCard
            icon="layers"
            label="Öğrenilen"
            value={stats.learnedWords}
            suffix="kelime"
            hint={`${stats.totalCards} kelimelik banka`}
            tone="gold"
          />
          <StatCard
            icon="rotate"
            label="Tekrar"
            value={stats.dueReviews}
            suffix="kelime"
            hint={`${stats.dueNew} yeni kelime`}
            tone="plum"
          />
        </div>
      </section>

      <section>
        <SectionHeading
          eyebrow="Günlük akış"
          title="Tek oturum, üç adım"
          action={
            <span className="hidden items-center gap-1.5 text-xs text-muted sm:inline-flex">
              <Icon name="clock" size={14} />
              ~{dayGoal} dk
            </span>
          }
        />
        <div className="grid gap-3 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const minutes = planMinutes[step.key];
            const done = completedSteps.includes(step.key);
            const current = currentStep === step.key;
            const tone = TONE_STYLES[step.tone];
            return (
              <div
                key={step.key}
                className={cn(
                  'relative rounded-3xl border p-4 transition-all sm:p-5',
                  current
                    ? 'border-coral/40 bg-cream shadow-soft'
                    : 'border-line/80 bg-cream/70 hover:bg-cream',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={cn('grid h-10 w-10 place-items-center rounded-2xl', tone.bg, tone.text)}>
                    <Icon name={step.icon} size={19} />
                  </span>
                  {done ? (
                    <Badge tone="teal">
                      <Icon name="check" size={11} /> Tamam
                    </Badge>
                  ) : current ? (
                    <Badge tone="coral">Şimdi</Badge>
                  ) : (
                    <Badge tone="neutral">{minutes} dk</Badge>
                  )}
                </div>
                <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.18em] text-muted/70">
                  Adım 0{index + 1}
                </p>
                <h3 className="mt-1 font-display text-xl leading-tight">{step.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{step.description}</p>
                <div className="mt-4">
                  <ProgressBar value={done ? 100 : current ? 45 : 0} tone={tone.bar} className="h-1" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5 sm:p-6">
          <SectionHeading
            eyebrow="Kelime bankası"
            title="Bugün öne çıkanlar"
            action={
              <button
                type="button"
                onClick={() => onNavigate('words')}
                className="focus-ring inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink"
              >
                Tümü
                <Icon name="arrow-right" size={13} />
              </button>
            }
            className="mb-4"
          />
          <div className="space-y-1.5">
            {peekWords.map(({ item, card }) => (
              <div
                key={item.id}
                className="group flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors hover:bg-paper/70"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper text-[10px] font-bold uppercase text-muted">
                  {language.codeLabel}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <p className="truncate font-semibold text-ink">{item.term}</p>
                    {item.reading && <span className="text-[10px] text-muted">{item.reading}</span>}
                  </div>
                  <p className="truncate text-[11px] text-muted">{item.translation}</p>
                </div>
                <span className="hidden sm:block">
                  <Badge tone={statusTone(card.status)}>{statusLabel(card.status)}</Badge>
                </span>
                <button
                  type="button"
                  onClick={() => speak(item.term, language.code, state.settings.ttsRate)}
                  className="focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-coral-soft hover:text-coral"
                  aria-label={`${item.term} kelimesini dinle`}
                >
                  <Icon name="volume" size={15} />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px] text-muted">
              <span>Bugünkü tekrar yükü</span>
              <span>{stats.dueReviews + stats.dueNew} kart</span>
            </div>
            <ProgressBar
              value={
                stats.totalCards > 0
                  ? ((stats.learnedWords) / stats.totalCards) * 100
                  : 0
              }
              tone="teal"
              className="mt-2 h-1.5"
            />
          </div>
        </div>

        <div className="card relative overflow-hidden p-5 sm:p-6">
          <div
            className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full blur-3xl"
            style={{ backgroundColor: language.soft }}
          />
          <SectionHeading
            eyebrow="Okuma kütüphanesi"
            title="Bugünün metni"
            action={
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="focus-ring inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink"
              >
                Kütüphane
                <Icon name="arrow-right" size={13} />
              </button>
            }
            className="mb-4"
          />
          {featuredText && (
            <div className="relative">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="teal">{featuredText.level}</Badge>
                <Badge tone="neutral">
                  <Icon name="clock" size={11} />
                  {featuredText.minutes} dk
                </Badge>
                <Badge tone="gold">{featuredText.titleTr}</Badge>
              </div>
              <h3 className="mt-4 font-display text-[1.8rem] leading-tight tracking-tight">
                {featuredText.title}
              </h3>
              <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-muted">
                {featuredText.summary}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Button variant="soft" size="sm" onClick={() => onOpenText(featuredText)}>
                  <Icon name="book" size={14} />
                  Metni oku
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => speak(featuredText.body, language.code, state.settings.ttsRate)}
                >
                  <Icon name="volume" size={14} />
                  Dinle
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-3 rounded-3xl border border-line/80 bg-cream/60 p-5 sm:grid-cols-3 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-coral-soft text-[#b9462d]">
            <Icon name="rotate" size={17} />
          </span>
          <div>
            <p className="text-sm font-semibold">Aralıklı tekrar</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Zorlandığın kart kısa sürede, iyi bildiğin kart daha geç geri gelir.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal-soft text-[#146458]">
            <Icon name="headphones" size={17} />
          </span>
          <div>
            <p className="text-sm font-semibold">Anlaşılır girdi</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Seviyene yakın metinler, bağlam içinde kelime öğrenmeyi hızlandırır.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gold-soft text-[#8d6515]">
            <Icon name="pen" size={17} />
          </span>
          <div>
            <p className="text-sm font-semibold">Aktif üretim</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Yazarak veya konuşarak kullandığın kelime pasif bilgiden aktif bilgiye geçer.
            </p>
          </div>
        </div>
      </section>

      <p className="pb-4 text-center font-display text-sm italic text-muted/70">
        “Dil, her gün küçük bir temasla büyür.”
        {stats.totalMinutes > 0 && (
          <span className="ml-2 not-italic text-[11px] text-muted/50">
            Toplam {formatMinutes(stats.totalMinutes)}
          </span>
        )}
      </p>
    </div>
  );
}

function stepTitle(step: string | undefined): string {
  if (step === 'input') return 'anlaşılır girdi';
  if (step === 'production') return 'aktif üretim';
  return 'kelime';
}

function StatCard({
  icon,
  label,
  value,
  suffix,
  hint,
  tone,
}: {
  icon: IconName;
  label: string;
  value: number;
  suffix: string;
  hint: string;
  tone: 'coral' | 'teal' | 'gold' | 'plum';
}) {
  const styles = {
    coral: 'bg-coral-soft text-[#b9462d]',
    teal: 'bg-teal-soft text-[#146458]',
    gold: 'bg-gold-soft text-[#8d6515]',
    plum: 'bg-plum-soft text-[#5b4194]',
  };
  return (
    <div className="card flex flex-col justify-between p-4 sm:p-5">
      <div className="flex items-start justify-between">
        <span className={cn('grid h-9 w-9 place-items-center rounded-xl', styles[tone])}>
          <Icon name={icon} size={17} />
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted/70">
          {label}
        </span>
      </div>
      <div className="mt-3">
        <p className="font-display text-[2rem] leading-none tracking-tight">
          {value}
          <span className="ml-1 text-xs font-sans font-medium text-muted">{suffix}</span>
        </p>
        <p className="mt-1.5 text-[10px] text-muted">{hint}</p>
      </div>
    </div>
  );
}

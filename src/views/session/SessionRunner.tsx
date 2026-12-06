import { useEffect, useRef, useState } from 'react';
import { LANGUAGES } from '../../data/languages';
import { computeStats } from '../../lib/stats';
import { formatClock } from '../../lib/date';
import { actions, useApp } from '../../store/appStore';
import type { SessionState, StepKey } from '../../types';
import { Icon, type IconName } from '../../components/Icons';
import { Badge, Button, Logo, Modal, ProgressBar, cn } from '../../components/ui';
import { VocabStep } from './VocabStep';
import { InputStep } from './InputStep';
import { ProductionStep } from './ProductionStep';

const STEP_META: Record<StepKey, { title: string; short: string; icon: IconName }> = {
  vocab: { title: 'Kelime ve kalıp', short: 'Kelime', icon: 'layers' },
  input: { title: 'Anlaşılır girdi', short: 'Girdi', icon: 'headphones' },
  production: { title: 'Aktif üretim', short: 'Üretim', icon: 'pen' },
};

export function SessionRunner() {
  const state = useApp();
  const session = state.session;
  const [confirmClose, setConfirmClose] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [session?.id, session?.step]);

  useEffect(() => {
    if (!session || session.step === 'done') return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') actions.tick(10);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [session?.id, session?.step]);

  if (!session) return null;

  if (session.step === 'done') {
    return <SessionComplete session={session} />;
  }

  const language = LANGUAGES[session.language];
  const plan = state.settings.plan;
  const step = session.step;
  const totalSeconds =
    session.stepSeconds.vocab + session.stepSeconds.input + session.stepSeconds.production;

  return (
    <div ref={scrollRef} className="fixed inset-0 z-50 overflow-y-auto bg-paper">
      <div className="sticky top-0 z-20 border-b border-line/70 bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border border-line bg-cream px-3 py-2 text-[11px] font-semibold text-ink sm:inline-flex">
              <Icon name="clock" size={14} className="text-muted" />
              {formatClock(totalSeconds)}
            </span>
            <Badge tone="neutral" className="hidden sm:inline-flex">
              {language.nativeName}
            </Badge>
            <button
              type="button"
              onClick={() => setConfirmClose(true)}
              className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-cream text-muted transition-colors hover:bg-white hover:text-ink"
              aria-label="Oturumu kapat"
            >
              <Icon name="close" size={17} />
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 sm:pt-7">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">
              {language.name} · Günlük oturum
            </p>
            <h1 className="mt-1 font-display text-[1.9rem] leading-tight tracking-tight sm:text-[2.2rem]">
              {STEP_META[step].title}
            </h1>
          </div>
          <p className="max-w-xs text-[11px] leading-relaxed text-muted">
            {step === 'vocab' && 'Kartları içinden geldiği gibi değerlendir. Sistem tekrar tarihini ayarlar.'}
            {step === 'input' && 'Metni oku, dinle ve bilmediğin kelimelere dokun.'}
            {step === 'production' && 'Öğrendiklerini kullan. Mükemmel değil, anlaşılır ol.'}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-2xl border border-line/80 bg-cream/70 p-1.5">
          {(['vocab', 'input', 'production'] as StepKey[]).map((key) => {
            const done = session.completedSteps.includes(key);
            const current = step === key;
            const mins = Math.floor(session.stepSeconds[key] / 60);
            return (
              <div
                key={key}
                className={cn(
                  'flex items-center gap-2 rounded-xl px-2 py-2 transition-colors sm:px-3',
                  current ? 'bg-ink text-cream' : done ? 'bg-teal-soft/60' : 'bg-transparent',
                )}
              >
                <span
                  className={cn(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-lg',
                    current
                      ? 'bg-coral text-white'
                      : done
                        ? 'bg-teal text-white'
                        : 'bg-ink/[0.05] text-muted',
                  )}
                >
                  <Icon name={done && !current ? 'check' : STEP_META[key].icon} size={14} />
                </span>
                <div className="min-w-0">
                  <p className={cn('truncate text-[11px] font-semibold', current ? 'text-cream' : 'text-ink')}>
                    <span className="sm:hidden">{STEP_META[key].short}</span>
                    <span className="hidden sm:inline">{STEP_META[key].title}</span>
                  </p>
                  <p className={cn('text-[9px]', current ? 'text-cream/45' : 'text-muted')}>
                    {mins} / {plan[key]} dk
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div key={step} className="animate-fade-up">
          {step === 'vocab' && <VocabStep session={session} targetMinutes={plan.vocab} />}
          {step === 'input' && <InputStep session={session} targetMinutes={plan.input} />}
          {step === 'production' && <ProductionStep session={session} targetMinutes={plan.production} />}
        </div>
      </div>

      {confirmClose && (
        <Modal
          title="Oturumu kapat?"
          subtitle="O ana kadar çalıştığın dakikalar ve kelime tekrarların kaydedilir."
          onClose={() => setConfirmClose(false)}
          size="sm"
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmClose(false)}>
                Devam et
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  actions.closeSession();
                  setConfirmClose(false);
                }}
              >
                Oturumu kapat
              </Button>
            </div>
          }
        >
          <p className="text-sm leading-relaxed text-muted">
            Oturumu şimdi kapatırsan günlük tamamlama sayılmaz. Kelime tekrarların ve
            üretim taslağın korunur; dilediğin zaman kaldığın yerden devam edebilirsin.
          </p>
        </Modal>
      )}
    </div>
  );
}

function SessionComplete({ session }: { session: SessionState }) {
  const state = useApp();
  const stats = computeStats(state);
  const language = LANGUAGES[session.language];
  const plan = state.settings.plan;
  const totalSeconds =
    session.stepSeconds.vocab + session.stepSeconds.input + session.stepSeconds.production;
  const minutes = Math.max(1, Math.round(totalSeconds / 60));
  const confetti = Array.from({ length: 16 });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden">
        {confetti.map((_, index) => (
          <span
            key={index}
            className="absolute top-10 h-2 w-1.5 animate-confetti rounded-sm"
            style={{
              left: `${6 + (index * 6.1) % 88}%`,
              backgroundColor: ['#ec6a4b', '#1f7a6c', '#c9932f', '#7757b8'][index % 4],
              animationDelay: `${(index % 8) * 0.18}s`,
            }}
          />
        ))}
      </div>

      <div className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-4 py-12">
        <div className="w-full animate-fade-up text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-teal text-white shadow-soft">
            <Icon name="check" size={30} strokeWidth={2.4} />
          </span>
          <p className="eyebrow mt-6">Oturum tamamlandı</p>
          <h1 className="mt-2 font-display text-[2.7rem] leading-[1.05] tracking-tight sm:text-[3.4rem]">
            Bugünün işi bitti.
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            {language.name} için {minutes} dakika çalıştın, {session.reviewed.length} kelimeyi
            tekrar ettin. Yarın tekrar tarihleri hazır olacak.
          </p>

          <div className="mx-auto mt-8 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
            <CompleteStat label="Dakika" value={minutes} suffix="dk" />
            <CompleteStat label="Kelime" value={session.reviewed.length} suffix="tekrar" />
            <CompleteStat label="Seri" value={stats.streak} suffix="gün" />
            <CompleteStat label="Üretim" value={1} suffix="kayıt" />
          </div>

          <div className="mx-auto mt-5 max-w-xl rounded-3xl border border-line/80 bg-cream p-5 text-left">
            <p className="eyebrow mb-3">Adım özeti</p>
            <div className="space-y-3">
              {(['vocab', 'input', 'production'] as StepKey[]).map((key) => {
                const stepMinutes = Math.round(session.stepSeconds[key] / 60);
                const percent = plan[key] > 0 ? Math.min(100, (stepMinutes / plan[key]) * 100) : 0;
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-ink">{STEP_META[key].title}</span>
                      <span className="text-muted">
                        {stepMinutes} / {plan[key]} dk
                      </span>
                    </div>
                    <ProgressBar
                      value={percent}
                      tone={key === 'vocab' ? 'coral' : key === 'input' ? 'teal' : 'gold'}
                      className="mt-1.5 h-1.5"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            <Button size="lg" onClick={() => actions.closeSession()}>
              Panele dön
              <Icon name="arrow-right" size={17} />
            </Button>
            <span className="text-[11px] text-muted">
              {stats.dueReviews} kelime yarın tekrar bekliyor.
            </span>
          </div>

          <p className="mt-8 font-display text-sm italic text-muted/60">
            “Az ama her gün” — akıcılığın en kısa yolu.
          </p>
        </div>
      </div>
    </div>
  );
}

function CompleteStat({ label, value, suffix }: { label: string; value: number; suffix: string }) {
  return (
    <div className="rounded-2xl border border-line/80 bg-cream px-3 py-4">
      <p className="font-display text-3xl leading-none">{value}</p>
      <p className="mt-1 text-[10px] text-muted">
        {suffix} · {label}
      </p>
    </div>
  );
}

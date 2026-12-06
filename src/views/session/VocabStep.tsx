import { useState } from 'react';
import { LANGUAGES } from '../../data/languages';
import { allVocabFor } from '../../data/seed';
import { cardId, createCard, previewDue, statusLabel, statusTone } from '../../lib/srs';
import { speak } from '../../lib/speech';
import { actions, useApp } from '../../store/appStore';
import type { Grade, SessionState } from '../../types';
import { Icon } from '../../components/Icons';
import { Badge, Button, ProgressBar, cn } from '../../components/ui';

export function VocabStep({
  session,
  targetMinutes,
}: {
  session: SessionState;
  targetMinutes: number;
}) {
  const state = useApp();
  const language = LANGUAGES[session.language];
  const vocab = allVocabFor(session.language, state.customWords);
  const [revealed, setRevealed] = useState(false);

  const currentId = session.queue[0];
  const item = vocab.find((word) => word.id === currentId);
  const card = item ? state.cards[cardId(item)] ?? createCard(item) : null;
  const target = Math.max(session.targetCount, session.reviewed.length + session.queue.length, 1);
  const percent = Math.min(100, (session.reviewed.length / target) * 100);

  function rate(grade: Grade): void {
    if (!item) {
      actions.advanceStep();
      return;
    }
    actions.rateVocab(item.id, grade);
    setRevealed(false);
  }

  if (!item || !card) {
    return (
      <div className="card mx-auto max-w-2xl p-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-teal-soft text-teal">
          <Icon name="check" size={26} />
        </span>
        <h2 className="mt-4 font-display text-3xl tracking-tight">Kelime turu tamam</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
          Bugünkü kartların bitti. Şimdi öğrendiklerini kısa bir metin içinde göreceksin.
        </p>
        <div className="mx-auto mt-5 grid max-w-sm grid-cols-2 gap-2">
          <div className="rounded-2xl bg-paper/70 p-3">
            <p className="font-display text-2xl">{session.reviewed.length}</p>
            <p className="text-[10px] text-muted">kelime tekrarı</p>
          </div>
          <div className="rounded-2xl bg-paper/70 p-3">
            <p className="font-display text-2xl">{targetMinutes} dk</p>
            <p className="text-[10px] text-muted">hedef süre</p>
          </div>
        </div>
        <Button className="mt-6" onClick={() => actions.advanceStep()}>
          Girdi adımına geç
          <Icon name="arrow-right" size={16} />
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3 text-[11px] text-muted">
        <span>
          <strong className="text-ink">{session.reviewed.length}</strong> tekrar ·{' '}
          <strong className="text-ink">{session.queue.length}</strong> kart kaldı
        </span>
        <span>
          {Math.round(percent)}% · ~{targetMinutes} dk hedef
        </span>
      </div>
      <ProgressBar value={percent} tone="coral" className="mb-4 h-1.5" />

      <div
        key={`${item.id}-${session.reviewed.length}`}
        className="card animate-fade-up overflow-hidden p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone(card.status)}>{statusLabel(card.status)}</Badge>
            <Badge tone="neutral">{item.level}</Badge>
            <Badge tone="neutral">{item.type === 'phrase' ? 'Kalıp' : 'Kelime'}</Badge>
            {item.tags[0] && <span className="text-[10px] text-muted">#{item.tags[0]}</span>}
          </div>
          <button
            type="button"
            onClick={() => speak(item.term, language.code, state.settings.ttsRate)}
            className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-paper/70 px-3 py-1.5 text-[11px] font-semibold text-muted transition-colors hover:bg-coral-soft hover:text-coral"
          >
            <Icon name="volume" size={14} />
            Telaffuz
          </button>
        </div>

        <div className="mx-auto mt-9 max-w-xl text-center">
          <p
            className={cn(
              'font-display leading-tight tracking-tight text-ink',
              item.language === 'ja' ? 'text-[3.5rem] sm:text-[4rem]' : 'text-[2.8rem] sm:text-[3.4rem]',
            )}
          >
            {item.term}
          </p>
          {item.reading && (
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.22em] text-muted/70">
              {item.reading}
            </p>
          )}

          <div className="mt-7 rounded-2xl border border-line/80 bg-paper/55 px-4 py-4 text-left sm:px-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[15px] font-medium leading-relaxed text-ink" lang={item.language}>
                {highlight(item.sentence, item.term)}
              </p>
              <button
                type="button"
                onClick={() => speak(item.sentence, language.code, state.settings.ttsRate)}
                className="focus-ring mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream text-muted transition-colors hover:text-coral"
                aria-label="Örnek cümleyi dinle"
              >
                <Icon name="volume" size={14} />
              </button>
            </div>
            <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-muted/60">Bağlam</p>
          </div>
        </div>

        <div className="mx-auto mt-6 max-w-xl">
          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="focus-ring flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-cream/60 px-4 py-4 text-sm font-semibold text-muted transition-colors hover:border-ink/20 hover:bg-white hover:text-ink"
            >
              <Icon name="eye" size={16} />
              Anlamı ve cümle çevirisini göster
            </button>
          ) : (
            <div className="animate-fade-up rounded-2xl bg-teal-soft/60 px-4 py-4 sm:px-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#146458]/70">
                Anlamı
              </p>
              <p className="mt-1 text-lg font-semibold text-[#0f554b]">{item.translation}</p>
              {item.sentenceTr && (
                <p className="mt-2 text-[12px] leading-relaxed text-[#146458]/80">{item.sentenceTr}</p>
              )}
            </div>
          )}
        </div>

        <div className="mx-auto mt-6 max-w-xl">
          <p className="mb-2 text-center text-[10px] text-muted">Ne kadar iyi hatırladın?</p>
          <div className="grid grid-cols-3 gap-2">
            <RatingButton
              icon="rotate"
              label="Tekrar Et"
              preview={previewDue(card, 'again')}
              tone="coral"
              onClick={() => rate('again')}
            />
            <RatingButton
              icon="flame"
              label="Zor"
              preview={previewDue(card, 'hard')}
              tone="gold"
              onClick={() => rate('hard')}
            />
            <RatingButton
              icon="check"
              label="Biliyorum"
              preview={previewDue(card, 'know')}
              tone="teal"
              onClick={() => rate('know')}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/80 bg-cream/60 px-4 py-3">
        <p className="text-[11px] text-muted">
          {session.queue.length > 0
            ? `${session.queue.length} kart daha var. İstersen şimdilik atlayabilirsin.`
            : 'Tüm kartlar tamam. Girdi adımına geçebilirsin.'}
        </p>
        <Button
          variant={session.queue.length === 0 ? 'primary' : 'soft'}
          size="sm"
          onClick={() => actions.advanceStep()}
        >
          {session.queue.length === 0 ? 'Girdi adımına geç' : 'Girdiye geç'}
          <Icon name="arrow-right" size={15} />
        </Button>
      </div>
    </div>
  );
}

function RatingButton({
  icon,
  label,
  preview,
  tone,
  onClick,
}: {
  icon: 'rotate' | 'flame' | 'check';
  label: string;
  preview: string;
  tone: 'coral' | 'gold' | 'teal';
  onClick: () => void;
}) {
  const styles = {
    coral: 'border-coral/25 bg-coral-soft/60 text-[#b9462d] hover:bg-coral-soft',
    gold: 'border-gold/30 bg-gold-soft/70 text-[#8d6515] hover:bg-gold-soft',
    teal: 'border-teal/25 bg-teal-soft/70 text-[#146458] hover:bg-teal-soft',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'focus-ring flex flex-col items-center rounded-2xl border px-1 py-3 transition-all active:scale-[0.98]',
        styles[tone],
      )}
    >
      <Icon name={icon} size={18} />
      <span className="mt-1.5 text-[11px] font-bold">{label}</span>
      <span className="mt-0.5 text-[9px] opacity-65">{preview}</span>
    </button>
  );
}

function highlight(sentence: string, term: string) {
  if (!term) return sentence;
  const lower = sentence.toLocaleLowerCase();
  const index = lower.indexOf(term.toLocaleLowerCase());
  if (index < 0) return sentence;
  return (
    <>
      {sentence.slice(0, index)}
      <mark className="rounded bg-gold-soft px-0.5 text-ink">{sentence.slice(index, index + term.length)}</mark>
      {sentence.slice(index + term.length)}
    </>
  );
}

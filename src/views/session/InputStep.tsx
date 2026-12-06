import { useState } from 'react';
import { LANGUAGES } from '../../data/languages';
import { allVocabFor, textsFor } from '../../data/seed';
import { dayOfYear } from '../../lib/date';
import { actions, useApp } from '../../store/appStore';
import type { SessionState } from '../../types';
import { Icon } from '../../components/Icons';
import { Reader, type ReaderWordInput } from '../../components/Reader';
import { Badge, Button, ProgressBar, Toast, cn } from '../../components/ui';

export function InputStep({
  session,
  targetMinutes,
}: {
  session: SessionState;
  targetMinutes: number;
}) {
  const state = useApp();
  const language = LANGUAGES[session.language];
  const texts = textsFor(session.language);
  const initialIndex = texts.length > 0 ? dayOfYear() % texts.length : 0;
  const [selectedId, setSelectedId] = useState(texts[initialIndex]?.id ?? '');
  const [toast, setToast] = useState<string | null>(null);
  const text = texts.find((entry) => entry.id === selectedId) ?? texts[0];
  const vocab = allVocabFor(session.language, state.customWords);
  const elapsed = session.stepSeconds.input / 60;
  const percent = Math.min(100, (elapsed / Math.max(1, targetMinutes)) * 100);

  function addWord(word: ReaderWordInput): void {
    actions.addCustomWord(word);
    setToast(`“${word.term}” kelime listene eklendi.`);
  }

  if (!text) {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <p className="text-sm text-muted">Bu dil için henüz metin yok.</p>
        <Button className="mt-4" onClick={() => actions.advanceStep()}>
          Üretime geç
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="grid gap-4 lg:grid-cols-[270px_1fr]">
        <aside className="space-y-3">
          <div className="rounded-2xl border border-line/80 bg-cream/70 p-3">
            <p className="eyebrow mb-2 px-1">Bugünün metinleri</p>
            <div className="grid gap-1.5 sm:grid-cols-3 lg:grid-cols-1">
              {texts.map((entry) => {
                const active = entry.id === text.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className={cn(
                      'focus-ring rounded-xl border px-3 py-2.5 text-left transition-all',
                      active
                        ? 'border-ink bg-ink text-cream'
                        : 'border-transparent bg-transparent hover:border-line hover:bg-white/70',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn('text-[10px] font-bold', active ? 'text-coral' : 'text-muted')}>
                        {entry.level}
                      </span>
                      <span className={cn('text-[9px]', active ? 'text-cream/45' : 'text-muted')}>
                        {entry.minutes} dk
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] font-semibold leading-snug">
                      {entry.title}
                    </p>
                    <p className={cn('mt-0.5 text-[9px]', active ? 'text-cream/45' : 'text-muted')}>
                      {entry.titleTr}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-teal/15 bg-teal-soft/40 p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#146458]">
              <Icon name="headphones" size={14} />
              Nasıl çalışılır?
            </p>
            <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-[#146458]/75">
              <li>• Önce bir kez baştan sona oku.</li>
              <li>• Sonra “Dinle” ile sesli takip et.</li>
              <li>• Bilmediğin kelimeye dokun, listene ekle.</li>
              <li>• Sonunda anlama sorusunu yanıtla.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-line/80 bg-cream/60 p-3.5">
            <div className="flex items-center justify-between text-[10px] text-muted">
              <span>Bu adım</span>
              <span>
                {Math.round(elapsed)} / {targetMinutes} dk
              </span>
            </div>
            <ProgressBar value={percent} tone="teal" className="mt-2 h-1.5" />
          </div>
        </aside>

        <div className="card p-5 sm:p-7">
          <Reader
            text={text}
            language={language}
            vocab={vocab}
            ttsRate={state.settings.ttsRate}
            onAddWord={addWord}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/80 bg-cream/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <Badge tone="teal">
            <Icon name="book" size={11} />
            Girdi hedefi ~{targetMinutes} dk
          </Badge>
          <span>Metni bitirdiysen üretim adımına geç.</span>
        </div>
        <Button onClick={() => actions.advanceStep()}>
          Üretime geç
          <Icon name="arrow-right" size={16} />
        </Button>
      </div>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

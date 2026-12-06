import { useMemo, useState } from 'react';
import { LANGUAGES } from '../data/languages';
import { allVocabFor } from '../data/seed';
import { canAddCustomWord, customWordCount, customWordLimit } from '../lib/access';
import { dueLabel, endOfDay } from '../lib/date';
import { cardId, createCard, statusLabel, statusTone } from '../lib/srs';
import { speak } from '../lib/speech';
import { actions, useApp } from '../store/appStore';
import type { CardStatus } from '../types';
import { Icon } from '../components/Icons';
import { useUpgrade } from '../components/UpgradeGate';
import {
  Badge,
  Button,
  Modal,
  Toast,
  cn,
} from '../components/ui';

type Filter = 'all' | 'due' | CardStatus;

const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'due', label: 'Bugün tekrar' },
  { key: 'new', label: 'Yeni' },
  { key: 'learning', label: 'Öğreniliyor' },
  { key: 'review', label: 'Tekrar' },
  { key: 'known', label: 'Biliniyor' },
];

const STATUS_DOTS: Record<CardStatus, string> = {
  new: 'bg-coral',
  learning: 'bg-gold',
  review: 'bg-plum',
  known: 'bg-teal',
};

export function WordsView({ onStart }: { onStart: () => void }) {
  const state = useApp();
  const { promptUpgrade } = useUpgrade();
  const language = LANGUAGES[state.settings.language];
  const vocab = allVocabFor(language.code, state.customWords);
  const customCount = customWordCount(state);
  const customLimit = customWordLimit(state);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const rows = useMemo(() => {
    return vocab
      .map((item) => ({
        item,
        card: state.cards[cardId(item)] ?? createCard(item),
      }))
      .sort((a, b) => a.card.dueAt - b.card.dueAt);
  }, [vocab, state.cards]);

  const dueLimit = endOfDay();
  const counts: Record<Filter, number> = {
    all: rows.length,
    due: rows.filter(({ card }) => card.dueAt <= dueLimit).length,
    new: rows.filter(({ card }) => card.status === 'new').length,
    learning: rows.filter(({ card }) => card.status === 'learning').length,
    review: rows.filter(({ card }) => card.status === 'review').length,
    known: rows.filter(({ card }) => card.status === 'known').length,
  };

  const filtered = rows.filter(({ item, card }) => {
    const needle = query.trim().toLocaleLowerCase();
    const matchesQuery =
      !needle ||
      item.term.toLocaleLowerCase().includes(needle) ||
      item.translation.toLocaleLowerCase().includes(needle) ||
      item.sentence.toLocaleLowerCase().includes(needle);
    const matchesFilter =
      filter === 'all'
        ? true
        : filter === 'due'
          ? card.dueAt <= dueLimit
          : card.status === filter;
    return matchesQuery && matchesFilter;
  });

  return (
    <div className="space-y-6 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{language.name} · {rows.length} kelime</p>
          <h1 className="mt-1 font-display text-[2.2rem] leading-tight tracking-tight sm:text-[2.7rem]">
            Kelime bankası
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
            Her kelime bir cümleyle birlikte yaşar. Tekrar zamanı gelenler önce gelir.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="soft"
            size="sm"
            onClick={() => {
              if (!canAddCustomWord(state)) {
                promptUpgrade(
                  `Ücretsiz planda en fazla ${customLimit} özel kelime ekleyebilirsin. Şu an ${customCount} kelimen var; sınırsız kelime için Plus planına geç.`,
                );
                return;
              }
              setAddOpen(true);
            }}
          >
            <Icon name={customLimit === null || canAddCustomWord(state) ? 'plus' : 'lock'} size={15} />
            Kelime ekle
            {customLimit !== null && (
              <span className="text-[10px] font-normal text-muted">
                {customCount}/{customLimit}
              </span>
            )}
          </Button>
          <Button size="sm" onClick={onStart}>
            <Icon name="play" size={14} />
            Tekrar oturumu
          </Button>
        </div>
      </div>

      {customLimit !== null && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-gold/25 bg-gold-soft/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#7e5a10]">
          <Icon name="lock" size={13} className="shrink-0" />
          <span className="flex-1">
            {customCount}/{customLimit} özel kelime kullanıldı. Plus planında sınırsız kelime
            ekleyebilirsin.
          </span>
          <button
            type="button"
            onClick={() => promptUpgrade('Sınırsız özel kelime için Plus planına geç.')}
            className="focus-ring rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-semibold text-[#7e5a10] hover:bg-white"
          >
            Yükselt
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(['new', 'learning', 'review', 'known'] as CardStatus[]).map((status) => (
          <div key={status} className="rounded-2xl border border-line/80 bg-cream/70 px-3.5 py-3">
            <div className="flex items-center gap-1.5">
              <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_DOTS[status])} />
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                {statusLabel(status)}
              </span>
            </div>
            <p className="mt-1.5 font-display text-2xl leading-none">{counts[status]}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line/80 bg-cream/60 p-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Icon
            name="search"
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Kelime, anlam veya cümle ara…"
            className="focus-ring h-10 w-full rounded-xl border border-line bg-cream pl-9 pr-3 text-sm placeholder:text-muted/60"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {FILTERS.map((entry) => (
            <button
              key={entry.key}
              type="button"
              onClick={() => setFilter(entry.key)}
              className={cn(
                'focus-ring shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors',
                filter === entry.key
                  ? 'bg-ink text-cream'
                  : 'text-muted hover:bg-ink/[0.05] hover:text-ink',
              )}
            >
              {entry.label}
              <span className={cn('ml-1 text-[9px]', filter === entry.key ? 'text-cream/50' : 'text-muted/60')}>
                {counts[entry.key]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-sm text-muted">Bu dilde henüz kelime yok.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-paper text-muted">
            <Icon name="search" size={20} />
          </span>
          <h2 className="mt-3 font-display text-2xl">Sonuç bulunamadı</h2>
          <p className="mt-1 text-sm text-muted">Filtreyi veya aramayı değiştirmeyi dene.</p>
          <Button
            variant="soft"
            size="sm"
            className="mt-4"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
          >
            Filtreleri temizle
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(({ item, card }) => (
            <article
              key={item.id}
              className="card flex flex-col p-4 transition-shadow hover:shadow-soft sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={statusTone(card.status)}>{statusLabel(card.status)}</Badge>
                  <Badge tone="neutral">{item.level}</Badge>
                  <Badge tone="neutral">{item.type === 'phrase' ? 'Kalıp' : 'Kelime'}</Badge>
                </div>
                <button
                  type="button"
                  onClick={() => speak(item.term, language.code, state.settings.ttsRate)}
                  className="focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper text-muted transition-colors hover:bg-coral-soft hover:text-coral"
                  aria-label={`${item.term} dinle`}
                >
                  <Icon name="volume" size={14} />
                </button>
              </div>

              <div className="mt-4">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3
                    className={cn(
                      'font-display leading-tight tracking-tight',
                      item.language === 'ja' ? 'text-[1.75rem]' : 'text-[1.55rem]',
                    )}
                  >
                    {item.term}
                  </h3>
                  {item.reading && <span className="text-[10px] text-muted">{item.reading}</span>}
                </div>
                <p className="mt-1 text-[13px] font-medium text-ink/70">{item.translation}</p>
              </div>

              <p className="mt-3 text-[12px] leading-relaxed text-muted" lang={item.language}>
                {item.sentence}
              </p>
              {item.sentenceTr && (
                <p className="mt-1 text-[10px] leading-relaxed text-muted/70">{item.sentenceTr}</p>
              )}

              <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                <div className="flex items-center gap-1.5 text-[10px] text-muted">
                  <Icon name="clock" size={11} />
                  {dueLabel(card.dueAt)}
                </div>
                <div className="flex items-center gap-1">
                  {item.tags.slice(0, 2).map((tag) => (
                    <span key={tag} className="rounded-full bg-ink/[0.04] px-2 py-0.5 text-[9px] text-muted">
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-line/80 bg-cream/60 px-4 py-3 text-[11px] text-muted">
        <strong className="text-ink">{counts.due}</strong> kelime bugün tekrar bekliyor.{' '}
        <button
          type="button"
          onClick={onStart}
          className="font-semibold text-coral underline decoration-coral/40 underline-offset-2"
        >
          Tekrar oturumunu başlat
        </button>
      </div>

      {addOpen && (
        <AddWordModal
          language={language.code}
          onClose={() => setAddOpen(false)}
          onAdded={(term) => {
            setAddOpen(false);
            setToast(`“${term}” bankaya eklendi.`);
          }}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function AddWordModal({
  language,
  onClose,
  onAdded,
}: {
  language: keyof typeof LANGUAGES;
  onClose: () => void;
  onAdded: (term: string) => void;
}) {
  const [term, setTerm] = useState('');
  const [translation, setTranslation] = useState('');
  const [reading, setReading] = useState('');
  const [sentence, setSentence] = useState('');
  const [sentenceTr, setSentenceTr] = useState('');
  const valid = term.trim().length > 0 && translation.trim().length > 0;

  function submit(): void {
    if (!valid) return;
    actions.addCustomWord({
      term,
      translation,
      reading,
      sentence,
      sentenceTr,
      language,
      tags: ['kendi eklediğim'],
    });
    onAdded(term.trim());
  }

  return (
    <Modal
      title="Yeni kelime ekle"
      subtitle="Kendi kelimeni bir cümleyle birlikte kaydet."
      onClose={onClose}
      size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Vazgeç
          </Button>
          <Button size="sm" onClick={submit} disabled={!valid}>
            <Icon name="plus" size={14} />
            Bankaya ekle
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Field label="Kelime / kalıp" value={term} onChange={setTerm} placeholder="ör. take a break" />
        <Field label="Türkçe anlamı" value={translation} onChange={setTranslation} placeholder="ör. mola vermek" />
        <Field label="Okunuş (opsiyonel)" value={reading} onChange={setReading} placeholder="ör. teyk e breyk" />
        <Field
          label="Örnek cümle (opsiyonel)"
          value={sentence}
          onChange={setSentence}
          placeholder="Let's take a break."
        />
        <Field
          label="Cümlenin çevirisi (opsiyonel)"
          value={sentenceTr}
          onChange={setSentenceTr}
          placeholder="Hadi mola verelim."
        />
      </div>
    </Modal>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold text-muted">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="focus-ring h-10 w-full rounded-xl border border-line bg-white px-3 text-sm placeholder:text-muted/50"
      />
    </label>
  );
}

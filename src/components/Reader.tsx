import { useEffect, useMemo, useState } from 'react';
import type { LanguageInfo, ReadingText, Token, VocabItem } from '../types';
import { sentenceAt, tokenize } from '../lib/text';
import { speak, speechSupported, stopSpeaking } from '../lib/speech';
import { Icon } from './Icons';
import { Badge, Button, IconButton, cn } from './ui';

export interface ReaderWordInput {
  term: string;
  translation: string;
  reading?: string;
  sentence: string;
  type: 'word' | 'phrase';
  language: ReadingText['language'];
}

export function Reader({
  text,
  language,
  vocab,
  ttsRate,
  onAddWord,
}: {
  text: ReadingText;
  language: LanguageInfo;
  vocab: VocabItem[];
  ttsRate: number;
  onAddWord: (word: ReaderWordInput) => void;
}) {
  const [selected, setSelected] = useState<Token | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(ttsRate);

  const tokens = useMemo(
    () => tokenize(text.body, text.language, text.glossary, vocab),
    [text, vocab],
  );

  useEffect(() => {
    setSelected(null);
    setShowTranslation(false);
    setAnswer(null);
    setPlaying(false);
    stopSpeaking();
  }, [text.id]);

  useEffect(() => () => stopSpeaking(), []);

  useEffect(() => {
    setRate(ttsRate);
  }, [ttsRate]);

  function togglePlay(): void {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    const started = speak(text.body, text.language, rate, {
      onEnd: () => setPlaying(false),
      onError: () => setPlaying(false),
    });
    setPlaying(started);
  }

  return (
    <article>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="teal">{text.level}</Badge>
            <Badge tone="neutral">
              <Icon name="clock" size={12} />
              {text.minutes} dk
            </Badge>
            <Badge tone="gold">
              <Icon name="book" size={12} />
              {text.glossary && Object.keys(text.glossary).length} sözlük
            </Badge>
          </div>
          <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-[2.1rem]">
            {text.title}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {text.titleTr} · {language.nativeName}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <select
            value={rate}
            onChange={(event) => setRate(Number(event.target.value))}
            aria-label="Ses hızı"
            className="focus-ring h-9 rounded-full border border-line bg-cream px-2.5 text-[11px] font-semibold text-muted"
          >
            <option value={0.7}>0.7×</option>
            <option value={0.85}>0.85×</option>
            <option value={1}>1.0×</option>
            <option value={1.15}>1.15×</option>
          </select>
          <Button
            variant={playing ? 'soft' : 'primary'}
            size="sm"
            onClick={togglePlay}
            disabled={!speechSupported()}
            title={speechSupported() ? undefined : 'Bu tarayıcı ses sentezini desteklemiyor.'}
          >
            <Icon name={playing ? 'stop' : 'volume'} size={15} />
            {playing ? 'Durdur' : 'Dinle'}
          </Button>
        </div>
      </div>

      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{text.summary}</p>

      <div className="mt-5 flex items-start gap-2 rounded-2xl border border-teal/15 bg-teal-soft/60 px-3.5 py-2.5 text-[12px] leading-relaxed text-[#146458]">
        <Icon name="lightbulb" size={15} className="mt-0.5 shrink-0" />
        <span>
          Bilmediğin kelimeye dokun: anlamını gör, dinle ve tek tıkla kelime listene ekle.
          Altı çizili kelimeler sözlükte hazır.
        </span>
      </div>

      <div className="mt-6">
        <p className="reader-text" lang={text.language}>
          {tokens.map((token, index) => {
            if (!token.isWord) {
              return <span key={`${token.start}-${index}`}>{token.text}</span>;
            }
            return (
              <button
                key={`${token.start}-${index}`}
                type="button"
                className="reader-token align-baseline font-[inherit]"
                data-known={Boolean(token.translation)}
                onClick={() => setSelected(token)}
                aria-label={`${token.text}${token.translation ? `: ${token.translation}` : ' — sözlükte yok'}`}
              >
                {token.text}
              </button>
            );
          })}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setShowTranslation((value) => !value)}
          className="focus-ring inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-xs font-semibold text-muted transition-colors hover:text-ink"
        >
          <Icon name={showTranslation ? 'eye' : 'book'} size={14} />
          {showTranslation ? 'Türkçe çeviriyi gizle' : 'Türkçe çeviriyi göster'}
        </button>
        <span className="text-[11px] text-muted">Metin seviyesi {text.level}</span>
      </div>

      {showTranslation && (
        <div className="mt-3 animate-fade-up rounded-2xl border border-line/80 bg-paper/70 p-4 text-sm leading-relaxed text-ink/80">
          {text.translationTr}
        </div>
      )}

      <div className="mt-7 rounded-2xl border border-line/80 bg-paper/55 p-4 sm:p-5">
        <p className="eyebrow mb-2">Anlama kontrolü</p>
        <p className="text-sm font-semibold leading-relaxed text-ink">{text.question.prompt}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {text.question.options.map((option, index) => {
            const answered = answer !== null;
            const isCorrect = index === text.question.answer;
            const isPicked = answer === index;
            return (
              <button
                key={option}
                type="button"
                disabled={answered}
                onClick={() => setAnswer(index)}
                className={cn(
                  'focus-ring flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[12px] font-medium transition-all',
                  !answered && 'border-line bg-cream hover:border-ink/25 hover:bg-white',
                  answered && isCorrect && 'border-teal/40 bg-teal-soft text-[#146458]',
                  answered && isPicked && !isCorrect && 'border-coral/40 bg-coral-soft text-[#b9462d]',
                  answered && !isCorrect && !isPicked && 'border-line/60 bg-cream/60 text-muted',
                )}
              >
                <span
                  className={cn(
                    'grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold',
                    answered && isCorrect
                      ? 'bg-teal text-white'
                      : answered && isPicked
                        ? 'bg-coral text-white'
                        : 'bg-ink/[0.06] text-muted',
                  )}
                >
                  {answered && isCorrect ? (
                    <Icon name="check" size={11} />
                  ) : (
                    String.fromCharCode(65 + index)
                  )}
                </span>
                {option}
              </button>
            );
          })}
        </div>
        {answer !== null && (
          <p
            className={cn(
              'mt-3 animate-fade-up text-xs leading-relaxed',
              answer === text.question.answer ? 'text-[#146458]' : 'text-[#b9462d]',
            )}
          >
            <span className="font-semibold">
              {answer === text.question.answer ? 'Doğru. ' : 'Tekrar bak. '}
            </span>
            {text.question.explanation}
          </p>
        )}
      </div>

      {selected && (
        <WordSheet
          key={`${selected.start}-${selected.end}`}
          token={selected}
          text={text}
          vocab={vocab}
          onClose={() => setSelected(null)}
          onAddWord={onAddWord}
        />
      )}
    </article>
  );
}

function WordSheet({
  token,
  text,
  vocab,
  onClose,
  onAddWord,
}: {
  token: Token;
  text: ReadingText;
  vocab: VocabItem[];
  onClose: () => void;
  onAddWord: (word: ReaderWordInput) => void;
}) {
  const [translation, setTranslation] = useState(token.translation ?? '');
  const [justAdded, setJustAdded] = useState(false);
  const context = sentenceAt(text.body, token.start, token.end);
  const existing = vocab.some(
    (item) => item.term.toLocaleLowerCase() === token.text.toLocaleLowerCase(),
  );
  const added = existing || justAdded;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  function add(): void {
    if (!translation.trim() || added) return;
    onAddWord({
      term: token.text,
      translation: translation.trim(),
      reading: token.reading,
      sentence: context || text.body,
      type: token.kind === 'phrase' ? 'phrase' : 'word',
      language: text.language,
    });
    setJustAdded(true);
  }

  return (
    <div className="fixed bottom-4 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 animate-pop-in sm:bottom-6">
      <div className="overflow-hidden rounded-3xl border border-line bg-cream shadow-soft">
        <div className="flex items-start justify-between gap-3 border-b border-line/70 px-4 py-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <p className="font-display text-2xl leading-tight">{token.text}</p>
              {token.reading && <span className="text-xs text-muted">{token.reading}</span>}
            </div>
            <p className="mt-0.5 text-sm font-medium text-ink/70">
              {token.translation ?? 'Sözlükte bulunamadı — anlamını sen ekleyebilirsin.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <IconButton
              label="Kelimeyi dinle"
              onClick={() => speak(token.text, text.language, 0.85)}
              className="h-8 w-8"
            >
              <Icon name="volume" size={14} />
            </IconButton>
            <IconButton label="Kapat" onClick={onClose} className="h-8 w-8">
              <Icon name="close" size={14} />
            </IconButton>
          </div>
        </div>

        <div className="space-y-3 px-4 py-3.5">
          <div>
            <p className="eyebrow mb-1">Metinde</p>
            <p className="text-[13px] italic leading-relaxed text-ink/75">“{context}”</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {!token.translation && (
              <input
                value={translation}
                onChange={(event) => setTranslation(event.target.value)}
                placeholder="Türkçe anlamı..."
                className="focus-ring h-10 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-sm"
                aria-label="Kelimenin Türkçe anlamı"
              />
            )}
            <Button
              size="sm"
              variant={added ? 'teal' : 'accent'}
              onClick={add}
              disabled={added || !translation.trim()}
              className={cn('shrink-0', token.translation && 'sm:ml-auto')}
            >
              <Icon name={added ? 'check' : 'plus'} size={15} />
              {added ? 'Kelimelerinde' : 'Kelime listeme ekle'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

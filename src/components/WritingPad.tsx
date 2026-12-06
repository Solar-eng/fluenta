import { useEffect, useRef, useState } from 'react';
import type { LanguageInfo, PracticePrompt, VocabItem } from '../types';
import { currentLimits } from '../lib/access';
import { countSentences, countWords } from '../lib/text';
import {
  dictationSupported,
  speak,
  startDictation,
  stopSpeaking,
  type Dictation,
} from '../lib/speech';
import { useApp } from '../store/appStore';
import { Icon } from './Icons';
import { Badge, Button, cn } from './ui';
import { useUpgrade } from './UpgradeGate';

const PLACEHOLDERS: Record<LanguageInfo['code'], string> = {
  en: 'Start writing here… Try three simple sentences.',
  es: 'Empieza a escribir aquí… Prueba con tres frases sencillas.',
  ja: 'ここに書いてください。みっつのぶんしょうをこころみましょう。',
};

export function WritingPad({
  language,
  prompt,
  value,
  onChange,
  targetWords = [],
  checklist = false,
}: {
  language: LanguageInfo;
  prompt: PracticePrompt | null;
  value: string;
  onChange: (value: string) => void;
  targetWords?: VocabItem[];
  checklist?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const dictationRef = useRef<Dictation | null>(null);
  const valueRef = useRef(value);
  const state = useApp();
  const { promptUpgrade } = useUpgrade();
  const dictationAllowed = currentLimits(state).dictation;
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [readAloud, setReadAloud] = useState(false);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(
    () => () => {
      dictationRef.current?.stop();
      stopSpeaking();
    },
    [],
  );

  function appendText(snippet: string): void {
    const current = valueRef.current;
    const needsSpace = current.length > 0 && language.code !== 'ja' && !/\s$/.test(current);
    const next = `${current}${needsSpace ? ' ' : ''}${snippet}`;
    valueRef.current = next;
    onChange(next);
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function toggleMic(): void {
    if (!dictationAllowed) {
      promptUpgrade(
        'Sesli dikte Plus planında açılır. Mikrofonla yazmak ve konuşmanı metne çevirmek için planını yükselt.',
      );
      return;
    }
    if (listening) {
      dictationRef.current?.stop();
      dictationRef.current = null;
      setListening(false);
      setInterim('');
      return;
    }

    setError(null);
    const session = startDictation(language.code, {
      onInterim: (text) => setInterim(text),
      onFinal: (text) => {
        setInterim('');
        appendText(text);
      },
      onError: (message) => {
        setError(message);
        setListening(false);
      },
      onEnd: () => {
        setListening(false);
        setInterim('');
        dictationRef.current = null;
      },
    });

    if (session) {
      dictationRef.current = session;
      setListening(true);
    }
  }

  function toggleSpeak(): void {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (!value.trim()) return;
    const started = speak(value, language.code, 0.9, {
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    setSpeaking(started);
  }

  const words = countWords(value, language.code);
  const sentences = countSentences(value);
  const usedTarget = targetWords.some((word) =>
    value.toLocaleLowerCase().includes(word.term.toLocaleLowerCase()),
  );

  return (
    <div className="space-y-4">
      {prompt && (
        <div className="rounded-2xl border border-line/80 bg-paper/60 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="coral">
              <Icon name="pen" size={12} />
              Günün görevi
            </Badge>
            <Badge tone="neutral">{prompt.title}</Badge>
          </div>
          <p className="mt-3 font-display text-[1.35rem] leading-snug text-ink" lang={language.code}>
            {prompt.prompt}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">{prompt.hint}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {prompt.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => appendText(suggestion)}
                className="focus-ring rounded-full border border-line bg-cream px-2.5 py-1.5 text-[11px] font-medium text-ink/70 transition-colors hover:border-ink/20 hover:bg-white hover:text-ink"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {targetWords.length > 0 && (
        <div>
          <p className="eyebrow mb-2">Bugünün kelimelerinden dene</p>
          <div className="flex flex-wrap gap-1.5">
            {targetWords.slice(0, 8).map((word) => (
              <button
                key={word.id}
                type="button"
                onClick={() => appendText(word.term)}
                className="focus-ring group inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-2.5 py-1.5 text-[11px] transition-colors hover:border-teal/30 hover:bg-teal-soft"
                title={word.translation}
              >
                <span className="font-semibold text-ink/80">{word.term}</span>
                <span className="text-muted group-hover:text-[#146458]">{word.translation}</span>
                <Icon name="plus" size={11} className="text-muted group-hover:text-teal" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-line bg-white/70">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={PLACEHOLDERS[language.code]}
          lang={language.code}
          rows={7}
          className="block w-full resize-y bg-transparent px-4 py-3.5 text-[15px] leading-relaxed text-ink outline-none placeholder:text-muted/60"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-paper/40 px-3 py-2">
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant={listening ? 'accent' : 'soft'}
              onClick={toggleMic}
              disabled={!dictationSupported()}
              title={
                !dictationSupported()
                  ? 'Bu tarayıcı ses tanımayı desteklemiyor.'
                  : dictationAllowed
                    ? 'Sesli yaz'
                    : 'Sesli dikte Plus planında'
              }
            >
              <Icon name={dictationAllowed ? 'mic' : 'lock'} size={14} />
              {listening ? 'Dinliyor…' : 'Sesle yaz'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={toggleSpeak}
              disabled={!value.trim()}
              title="Yazdığını sesli oku"
            >
              <Icon name={speaking ? 'stop' : 'volume'} size={14} />
              {speaking ? 'Durdur' : 'Oku'}
            </Button>
          </div>
          <div className="flex items-center gap-3 pr-1 text-[11px] text-muted">
            <span>
              <strong className="text-ink">{words}</strong> {language.code === 'ja' ? 'karakter' : 'kelime'}
            </span>
            <span>
              <strong className="text-ink">{sentences}</strong> cümle
            </span>
          </div>
        </div>
      </div>

      {(listening || interim) && (
        <div className="flex items-center gap-2 rounded-xl bg-coral-soft px-3 py-2 text-xs text-[#b9462d]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coral opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-coral" />
          </span>
          {interim || 'Konuşun, cümle bitince metne eklenir.'}
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {checklist && (
        <div className="grid gap-1.5 rounded-2xl border border-line/80 bg-paper/50 p-3.5 sm:grid-cols-2">
          <CheckRow done={sentences >= 3} label="En az 3 cümle yazdım" />
          <CheckRow done={usedTarget} label="Yeni bir kelime kullandım" />
          <button
            type="button"
            onClick={() => setReadAloud((value) => !value)}
            className="focus-ring flex items-center gap-2 rounded-lg px-1 py-0.5 text-left text-[11px] text-ink/70"
          >
            <span
              className={cn(
                'grid h-4 w-4 shrink-0 place-items-center rounded-[5px] border',
                readAloud ? 'border-teal bg-teal text-white' : 'border-line bg-cream',
              )}
            >
              {readAloud && <Icon name="check" size={10} />}
            </span>
            Yazdığımı sesli okudum
          </button>
          <CheckRow done={words > 0} label="Taslağı kaydetmeye hazırım" />
        </div>
      )}
    </div>
  );
}

function CheckRow({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2 px-1 py-0.5 text-[11px] text-ink/70">
      <span
        className={cn(
          'grid h-4 w-4 shrink-0 place-items-center rounded-full',
          done ? 'bg-teal text-white' : 'border border-line bg-cream',
        )}
      >
        {done && <Icon name="check" size={10} />}
      </span>
      {label}
    </div>
  );
}

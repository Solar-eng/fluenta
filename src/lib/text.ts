import type { GlossaryEntry, LanguageCode, Token, VocabItem, WordCandidate } from '../types';

const WORD_PATTERN = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;

function normalize(value: string): string {
  return value.toLocaleLowerCase().trim();
}

export function countWords(text: string, language: LanguageCode): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  if (language === 'ja') {
    return [...trimmed].filter((char) => /[\p{L}\p{N}]/u.test(char)).length;
  }
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function countSentences(text: string): number {
  return text
    .split(/(?<=[.!?。！？])\s*/)
    .map((part) => part.trim())
    .filter(Boolean).length;
}

function collectCandidates(
  glossary: Record<string, GlossaryEntry>,
  vocab: VocabItem[],
): WordCandidate[] {
  const byTerm = new Map<string, WordCandidate>();

  for (const [term, entry] of Object.entries(glossary)) {
    byTerm.set(normalize(term), {
      term,
      translation: entry.translation,
      reading: entry.reading,
    });
  }

  for (const item of vocab) {
    const key = normalize(item.term);
    if (!byTerm.has(key)) {
      byTerm.set(key, {
        term: item.term,
        translation: item.translation,
        reading: item.reading,
        vocabId: item.id,
      });
    } else {
      const existing = byTerm.get(key);
      if (existing) existing.vocabId = item.id;
    }
  }

  return [...byTerm.values()].sort((a, b) => b.term.length - a.term.length);
}

function isLetter(char: string | undefined): boolean {
  return !!char && /\p{L}/u.test(char);
}

function tokenizeJapanese(text: string, candidates: WordCandidate[]): Token[] {
  const tokens: Token[] = [];
  let index = 0;

  while (index < text.length) {
    const char = text[index];

    if (/\s/.test(char)) {
      let end = index + 1;
      while (end < text.length && /\s/.test(text[end])) end += 1;
      tokens.push({
        text: text.slice(index, end),
        normalized: '',
        start: index,
        end,
        isWord: false,
        kind: 'space',
      });
      index = end;
      continue;
    }

    // En uzun sözlük eşleşmesini seç: parçacıklar ve kelimeler doğru ayrışsın.
    let matched: WordCandidate | undefined;
    for (const candidate of candidates) {
      if (text.startsWith(candidate.term, index)) {
        matched = candidate;
        break;
      }
    }

    if (matched) {
      const surface = text.slice(index, index + matched.term.length);
      tokens.push({
        text: surface,
        normalized: normalize(surface),
        start: index,
        end: index + surface.length,
        isWord: true,
        kind: matched.term.includes(' ') ? 'phrase' : 'word',
        translation: matched.translation,
        reading: matched.reading,
        vocabId: matched.vocabId,
      });
      index += matched.term.length;
      continue;
    }

    const wordLike = isLetter(char);
    tokens.push({
      text: char,
      normalized: wordLike ? normalize(char) : '',
      start: index,
      end: index + 1,
      isWord: wordLike,
      kind: wordLike ? 'word' : 'punct',
    });
    index += 1;
  }

  return tokens;
}

export function tokenize(
  text: string,
  language: LanguageCode,
  glossary: Record<string, GlossaryEntry>,
  vocab: VocabItem[],
): Token[] {
  const candidates = collectCandidates(glossary, vocab);
  const candidateMap = new Map(candidates.map((candidate) => [normalize(candidate.term), candidate]));

  if (language === 'ja') {
    return tokenizeJapanese(text, candidates);
  }

  const tokens: Token[] = [];
  let index = 0;

  while (index < text.length) {
    const rest = text.slice(index);
    const char = text[index];

    if (/\s/.test(char)) {
      let end = index + 1;
      while (end < text.length && /\s/.test(text[end])) end += 1;
      tokens.push({
        text: text.slice(index, end),
        normalized: '',
        start: index,
        end,
        isWord: false,
        kind: 'space',
      });
      index = end;
      continue;
    }

    if (!isLetter(char)) {
      tokens.push({
        text: char,
        normalized: '',
        start: index,
        end: index + 1,
        isWord: false,
        kind: 'punct',
      });
      index += 1;
      continue;
    }

    // Önce çok kelimeli kalıpları dene (ör. "wake up", "por favor").
    let phraseCandidate: WordCandidate | undefined;
    let phraseLength = 0;
    const lowerRest = rest.toLocaleLowerCase();
    for (const candidate of candidates) {
      if (!candidate.term.includes(' ')) continue;
      const termLower = normalize(candidate.term);
      if (!lowerRest.startsWith(termLower)) continue;
      const after = rest[termLower.length];
      if (isLetter(after)) continue;
      phraseCandidate = candidate;
      phraseLength = candidate.term.length;
      break;
    }

    if (phraseCandidate && phraseLength > 0) {
      const phraseText = text.slice(index, index + phraseLength);
      tokens.push({
        text: phraseText,
        normalized: normalize(phraseText),
        start: index,
        end: index + phraseLength,
        isWord: true,
        kind: 'phrase',
        translation: phraseCandidate.translation,
        reading: phraseCandidate.reading,
        vocabId: phraseCandidate.vocabId,
      });
      index += phraseLength;
      continue;
    }

    WORD_PATTERN.lastIndex = index;
    const match = WORD_PATTERN.exec(text);
    if (!match || match.index !== index) {
      tokens.push({
        text: char,
        normalized: '',
        start: index,
        end: index + 1,
        isWord: false,
        kind: 'punct',
      });
      index += 1;
      continue;
    }

    const word = match[0];
    const normalized = normalize(word);
    const candidate =
      candidateMap.get(normalized) ??
      candidateMap.get(normalized.replace(/['’]s$/, '')) ??
      (normalized.endsWith('s') ? candidateMap.get(normalized.slice(0, -1)) : undefined);

    tokens.push({
      text: word,
      normalized,
      start: index,
      end: index + word.length,
      isWord: true,
      kind: 'word',
      translation: candidate?.translation,
      reading: candidate?.reading,
      vocabId: candidate?.vocabId,
    });
    index += word.length;
  }

  return tokens;
}

export function sentenceAt(text: string, start: number, end: number): string {
  const boundary = /[.!?。！？]/;
  let from = start;
  while (from > 0 && !boundary.test(text[from - 1])) from -= 1;
  let to = end;
  while (to < text.length && !boundary.test(text[to])) to += 1;
  if (to < text.length) to += 1;
  return text.slice(from, to).trim();
}

export function slugify(value: string): string {
  return value
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
}

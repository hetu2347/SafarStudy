import type { Language, LocalizedPackContent, StudyPack } from '../types';
import { LANGUAGE_LABELS } from '../data/starterPacks';

/** Translate a single text string via free CORS-enabled endpoints (Google GTX -> MyMemory fallback) */
export async function translateText(text: string, targetLang: Language, sourceLang: Language | 'auto' = 'auto'): Promise<string> {
  const clean = text.trim();
  if (!clean) return text;
  if (sourceLang !== 'auto' && sourceLang === targetLang) return text;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Offline: connect to the internet or use a previously cached language for this pack.');
  }

  // 1. Google Translate public GTX endpoint (CORS-friendly in browsers, handles long strings cleanly)
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = (await res.json()) as Array<Array<[string]>>;
      if (Array.isArray(data?.[0])) {
        const joined = data[0].map((seg) => seg?.[0] || '').join('');
        if (joined.trim()) return joined.trim();
      }
    }
  } catch {
    // Fallback to MyMemory below
  }

  // 2. MyMemory fallback (works best for strings <= 480 chars)
  try {
    const src = sourceLang === 'auto' ? 'en' : sourceLang;
    const snippet = clean.slice(0, 480);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(snippet)}&langpair=${src}|${targetLang}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = (await res.json()) as { responseData?: { translatedText?: string } };
      if (data.responseData?.translatedText) {
        return data.responseData.translatedText;
      }
    }
  } catch {
    // ignore
  }

  throw new Error('Could not translate right now. Check your internet connection or connect a Gemini API key.');
}

/** Batch-translate multiple strings concurrently using newline-delimited chunks where safe */
async function translateBatch(items: string[], targetLang: Language, sourceLang: Language | 'auto' = 'auto'): Promise<string[]> {
  return Promise.all(items.map((item) => translateText(item, targetLang, sourceLang)));
}

export function extractLocalizedSnapshot(pack: StudyPack): LocalizedPackContent {
  return {
    title: pack.title,
    subtitle: pack.subtitle,
    summary: pack.summary,
    lessons: pack.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      keyTakeaway: l.keyTakeaway,
      content: l.content,
      analogy: l.analogy,
    })),
    flashcards: pack.flashcards.map((f) => ({
      id: f.id,
      front: f.front,
      back: f.back,
      hint: f.hint,
    })),
    quiz: pack.quiz.map((q) => ({
      id: q.id,
      question: q.question,
      options: [...q.options],
      explanation: q.explanation,
    })),
  };
}

export function applyLocalizedSnapshot(
  pack: StudyPack,
  targetLang: Language,
  loc: LocalizedPackContent
): StudyPack {
  const existingSnapshot = pack.translations?.[pack.language] || extractLocalizedSnapshot(pack);
  return {
    ...pack,
    language: targetLang,
    title: loc.title,
    subtitle: loc.subtitle,
    summary: loc.summary,
    lessons: pack.lessons.map((l, idx) => {
      const match = loc.lessons.find((x) => x.id === l.id) || loc.lessons[idx];
      return match
        ? {
            ...l,
            title: match.title,
            keyTakeaway: match.keyTakeaway,
            content: match.content,
            analogy: match.analogy,
          }
        : l;
    }),
    flashcards: pack.flashcards.map((f, idx) => {
      const match = loc.flashcards.find((x) => x.id === f.id) || loc.flashcards[idx];
      return match ? { ...f, front: match.front, back: match.back, hint: match.hint } : f;
    }),
    quiz: pack.quiz.map((q, idx) => {
      const match = loc.quiz.find((x) => x.id === q.id) || loc.quiz[idx];
      return match
        ? {
            ...q,
            question: match.question,
            options: match.options?.length === 4 ? match.options : q.options,
            explanation: match.explanation,
          }
        : q;
    }),
    translations: {
      ...pack.translations,
      [pack.language]: existingSnapshot,
      [targetLang]: loc,
    },
  };
}

/** Translate an entire StudyPack into English, Hindi, or Marathi (Gemini if available, else open translator) */
export async function translateStudyPack(
  pack: StudyPack,
  targetLang: Language,
  apiKey?: string,
  model = 'gemini-3.8-flash'
): Promise<StudyPack> {
  if (pack.language === targetLang) return pack;

  // Return cached offline translation immediately if already generated
  const cached = pack.translations?.[targetLang];
  if (cached) {
    return applyLocalizedSnapshot(pack, targetLang, cached);
  }

  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  if (!isOnline) {
    throw new Error(
      `Offline: "${LANGUAGE_LABELS[targetLang].name}" version of this pack isn't cached yet. Switch online once to translate & save it offline.`
    );
  }

  // 1. Use Gemini AI for rich, natural domain translation when API key is available
  if (apiKey?.trim()) {
    const langName = LANGUAGE_LABELS[targetLang].name;
    const sourcePayload = extractLocalizedSnapshot(pack);
    const makeEndpoint = (m: string) =>
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;

    const prompt = `Translate all educational content in this JSON object accurately and naturally into ${langName} (use Devanagari script for Hindi and Marathi; keep code snippets, Big-O notation like O(log n), and scientific symbols intact).
Preserve every "id" exactly as given and return ONLY valid JSON matching the exact same structure:
${JSON.stringify(sourcePayload)}`;

    const bodyStr = JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
    });

    let res = await fetch(makeEndpoint(model), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey.trim(),
      },
      body: bodyStr,
    });

    if (res.status === 404 && model !== 'gemini-3.8-flash') {
      res = await fetch(makeEndpoint('gemini-3.8-flash'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim(),
        },
        body: bodyStr,
      });
    }

    if (res.ok) {
      const data = await res.json();
      const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawText) {
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        const translated = JSON.parse(cleaned) as LocalizedPackContent;
        return applyLocalizedSnapshot(pack, targetLang, translated);
      }
    }
  }

  // 2. Fallback open translator for every field
  const [title, subtitle, summary] = await translateBatch(
    [pack.title, pack.subtitle, pack.summary],
    targetLang,
    pack.language
  );

  const lessons = await Promise.all(
    pack.lessons.map(async (l) => {
      const [lt, lk, lc, la] = await translateBatch(
        [l.title, l.keyTakeaway, l.content, l.analogy],
        targetLang,
        pack.language
      );
      return { id: l.id, title: lt, keyTakeaway: lk, content: lc, analogy: la };
    })
  );

  const flashcards = await Promise.all(
    pack.flashcards.map(async (f) => {
      const [ff, fb, fh] = await translateBatch([f.front, f.back, f.hint], targetLang, pack.language);
      return { id: f.id, front: ff, back: fb, hint: fh };
    })
  );

  const quiz = await Promise.all(
    pack.quiz.map(async (q) => {
      const [qq, qe, ...qOpts] = await translateBatch(
        [q.question, q.explanation, ...q.options],
        targetLang,
        pack.language
      );
      return { id: q.id, question: qq, options: qOpts, explanation: qe };
    })
  );

  return applyLocalizedSnapshot(pack, targetLang, {
    title,
    subtitle,
    summary,
    lessons,
    flashcards,
    quiz,
  });
}

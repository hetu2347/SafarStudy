import type { CommuteDuration, InputMode, Language, LearningGoal, QuizQuestion, StudyPack } from '../types';
import { GOAL_LABELS, LANGUAGE_LABELS } from '../data/starterPacks';
import { findConceptBankMatch } from '../data/conceptBank';
import {
  extractPdfTextFromBase64,
  fetchWikipediaKnowledge,
  synthesizeConceptsFromText,
} from './knowledge';
import { extractLocalizedSnapshot, translateStudyPack } from './translate';

export interface GeneratePackInput {
  topic: string;
  goal: LearningGoal;
  language: Language;
  commuteMinutes: CommuteDuration;
  sourceType: InputMode;
  fileName?: string;
  fileMimeType?: string;
  fileBase64?: string;
  extractedNotesText?: string;
  apiKey?: string;
  model?: string;
  allowOnlineKnowledge?: boolean;
}

interface GeminiStudyPayload {
  title: string;
  subtitle: string;
  summary: string;
  lessons: Array<{
    title: string;
    durationMinutes: number;
    keyTakeaway: string;
    content: string;
    analogy: string;
  }>;
  flashcards: Array<{
    front: string;
    back: string;
    hint: string;
  }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

function buildGeminiPrompt(input: GeneratePackInput): string {
  const goalDesc = GOAL_LABELS[input.goal]?.label || input.goal;
  const langName = LANGUAGE_LABELS[input.language]?.name || 'English';
  const lessonCount = input.commuteMinutes <= 10 ? 3 : input.commuteMinutes <= 20 ? 4 : 5;
  const cardCount = input.commuteMinutes <= 15 ? 5 : 7;
  const quizCount = input.commuteMinutes <= 15 ? 4 : 6;

  return `You are an expert subject tutor and curriculum designer.
Search your full knowledge (and any provided PDF/notes) to explain the requested concept thoroughly and accurately—do NOT artificially limit, oversimplify, or give generic study tips.

PARAMETERS:
- Concept / Topic: ${input.topic || 'Uploaded study material'}
- Source Type: ${input.sourceType}${input.fileName ? ` (${input.fileName})` : ''}
- Learning Goal: ${goalDesc} (${GOAL_LABELS[input.goal]?.desc || ''})
- Target Reading/Listening Time: ${input.commuteMinutes} minutes
- Output Language: ${langName} (Write ALL fields naturally in ${langName}; use Devanagari script for Hindi and Marathi.)
${input.extractedNotesText ? `\nUSER NOTES / CONTENT:\n${input.extractedNotesText.slice(0, 10000)}` : ''}

STRICT CONTENT RULES:
1. Create ${lessonCount} structured lessons covering the full concept: definitions, core principles, formulas/code/syntax/mechanisms, worked examples, and common pitfalls or edge cases.
2. Each lesson must have a crisp factual "keyTakeaway", clear teaching "content" (3-5 substantive sentences), and a real-world "analogy" or example.
3. Create ${cardCount} subject-matter active-recall flashcards testing real definitions, formulas, theorems, or trade-offs.
4. Create ${quizCount} conceptual multiple-choice test questions strictly testing the subject concepts of "${input.topic || 'the material'}".
5. CRITICAL PROHIBITION: NEVER mention "SafarStudy", commuting, buses, trains, metro rides, destination alerts, or meta-study advice in any quiz question, option, flashcard, or lesson. Every question must be 100% about the subject concept itself.
6. Return ONLY valid JSON matching this schema:
{
  "title": "string",
  "subtitle": "string",
  "summary": "string (3-4 crisp concept sentences)",
  "lessons": [
    {
      "title": "string",
      "durationMinutes": number,
      "keyTakeaway": "string",
      "content": "string",
      "analogy": "string"
    }
  ],
  "flashcards": [
    { "front": "string", "back": "string", "hint": "string" }
  ],
  "quiz": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctIndex": 0,
      "explanation": "string"
    }
  ]
}`;
}

async function callGeminiJSON<T>(
  apiKey: string,
  model: string,
  parts: Array<Record<string, unknown>>,
  useSearchGrounding = true
): Promise<T> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const makeBody = (withTools: boolean) => ({
    contents: [{ role: 'user', parts }],
    ...(withTools ? { tools: [{ googleSearch: {} }] } : {}),
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.5,
    },
  });

  let response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(makeBody(useSearchGrounding)),
  });

  // Fallback without googleSearch tool if API key/model rejects tools + JSON mode
  if (!response.ok && useSearchGrounding && response.status === 400) {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeBody(false)),
    });
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API ${response.status}: ${errText.slice(0, 180)}`);
  }

  const data = await response.json();
  const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

export async function generateStudyPack(input: GeneratePackInput): Promise<StudyPack> {
  const apiKey = input.apiKey?.trim();
  const isOnline =
    (input.allowOnlineKnowledge ?? true) &&
    (typeof navigator === 'undefined' ? true : navigator.onLine);

  // 1. Live Gemini AI (unlimited concepts, search grounding, multimodal PDFs & handwritten notes)
  if (apiKey && isOnline) {
    const model = input.model || 'gemini-2.5-flash';
    const parts: Array<Record<string, unknown>> = [{ text: buildGeminiPrompt(input) }];

    if (input.fileBase64 && input.fileMimeType) {
      parts.push({
        inlineData: {
          mimeType: input.fileMimeType,
          data: input.fileBase64,
        },
      });
    }

    const parsed = await callGeminiJSON<GeminiStudyPayload>(apiKey, model, parts, !input.fileBase64);
    return hydrateStudyPack(parsed, input, true);
  }

  // 2. Client-side PDF text extraction + user notes synthesis
  let combinedNotes = input.extractedNotesText?.trim() || '';
  if (input.sourceType === 'pdf' && input.fileBase64) {
    try {
      const pdfText = await extractPdfTextFromBase64(input.fileBase64);
      if (pdfText.trim().length > 0) {
        combinedNotes = [combinedNotes, pdfText].filter(Boolean).join('\n\n');
      }
    } catch {
      if (!combinedNotes) {
        throw new Error(
          'This PDF has no selectable text (scanned images). Connect your Gemini API key to read it with Gemini Vision OCR, or paste text in the notes box.'
        );
      }
    }
  }

  if (input.sourceType === 'notes' && input.fileBase64 && combinedNotes.length < 40) {
    throw new Error(
      'Reading handwritten note images requires a Gemini API key (paste your key above or in Settings), or type key points in the notes box.'
    );
  }

  const cleanTopic =
    input.topic.trim() ||
    (input.fileName ? input.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') : 'Study Topic');

  if (combinedNotes.length >= 90) {
    const synthesized = synthesizeConceptsFromText({
      topic: cleanTopic,
      rawText: combinedNotes,
      goal: input.goal,
      language: input.language,
      commuteMinutes: input.commuteMinutes,
      sourceLabel: input.sourceType === 'pdf' ? 'PDF Concepts' : 'Notes Concepts',
    });
    const basePack = hydrateStudyPack(synthesized, { ...input, language: 'en' }, false);
    if (input.language !== 'en' && isOnline) {
      return translateStudyPack(basePack, input.language).catch(() => ({ ...basePack, language: input.language }));
    }
    return { ...basePack, language: input.language };
  }

  // 3. Offline Curated Concept Bank (supports EN directly, or auto-translates to HI / MR when online)
  const bankMatch = findConceptBankMatch(cleanTopic);
  if (bankMatch && (input.language === 'en' || isOnline)) {
    const lessonCount = input.commuteMinutes <= 10 ? 2 : 3;
    const lessons = bankMatch.lessons.slice(0, lessonCount);
    const perLesson = Math.max(3, Math.round(input.commuteMinutes / lessons.length));
    const basePack = hydrateStudyPack(
      {
        title: bankMatch.title,
        subtitle: `${bankMatch.subtitle} • Offline Concept Bank`,
        summary: bankMatch.summary,
        lessons: lessons.map((l) => ({ ...l, durationMinutes: perLesson })),
        flashcards: bankMatch.flashcards,
        quiz: bankMatch.quiz,
      },
      { ...input, language: 'en' },
      false
    );
    if (input.language !== 'en' && isOnline) {
      return translateStudyPack(basePack, input.language);
    }
    return basePack;
  }

  // 4. Open Live Knowledge Engine (Wikipedia across EN / HI / MR, auto-translating to target language if needed)
  if (isOnline) {
    const wiki = await fetchWikipediaKnowledge(cleanTopic, input.language);
    if (wiki) {
      const synthesized = synthesizeConceptsFromText({
        topic: wiki.title,
        rawText: wiki.fullText,
        description: wiki.description,
        sections: wiki.sections,
        goal: input.goal,
        language: wiki.resolvedLang,
        commuteMinutes: input.commuteMinutes,
        sourceLabel: 'Knowledge Engine',
      });
      const basePack = hydrateStudyPack(synthesized, { ...input, language: wiki.resolvedLang }, false);
      if (wiki.resolvedLang !== input.language) {
        return translateStudyPack(basePack, input.language);
      }
      return basePack;
    }
  }

  if (!isOnline) {
    throw new Error(
      `You are currently offline and "${cleanTopic}" is not cached locally yet. Reconnect online, paste your study notes below, or add a Gemini API key when online.`
    );
  }

  throw new Error(
    `Connect your Gemini API key above to search any custom concept or question like "${cleanTopic}" directly with Gemini AI.`
  );
}

/** Generate fresh subject-only quiz questions for an existing StudyPack (via Gemini when connected, or concept synthesis) */
export async function generateFreshQuizQuestions(
  pack: StudyPack,
  apiKey?: string,
  model = 'gemini-2.5-flash'
): Promise<QuizQuestion[]> {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  const langName = LANGUAGE_LABELS[pack.language]?.name || 'English';

  const contextText = [
    `Topic: ${pack.topic}`,
    `Summary: ${pack.summary}`,
    ...pack.lessons.map((l) => `${l.title}: ${l.keyTakeaway} ${l.content}`),
  ].join('\n');

  if (apiKey?.trim() && isOnline) {
    const prompt = `You are a subject-matter exam question writer.
Generate 5 BRAND-NEW, challenging multiple-choice test questions strictly testing the concepts below in ${langName}.

CONCEPT CONTEXT:
${contextText.slice(0, 9000)}

EXISTING QUESTIONS TO AVOID REPEATING:
${pack.quiz.map((q) => `- ${q.question}`).join('\n')}

STRICT RULES:
1. Every question MUST test understanding, application, formulas, edge cases, or comparisons of "${pack.topic}".
2. NEVER ask any question about SafarStudy, commuting, travel, buses, trains, or study habits.
3. Each question must have 4 plausible domain options, a valid 0-based "correctIndex", and a clear factual "explanation".
4. Return ONLY valid JSON:
{
  "quiz": [
    {
      "question": "string",
      "options": ["string", "string", "string", "string"],
      "correctIndex": 0,
      "explanation": "string"
    }
  ]
}`;

    const result = await callGeminiJSON<{ quiz: Array<Omit<QuizQuestion, 'id'>> }>(
      apiKey.trim(),
      model,
      [{ text: prompt }],
      false
    );
    return (result.quiz || []).map((q, idx) => ({
      id: `${pack.id}-q-${Date.now()}-${idx + 1}`,
      question: q.question,
      options: q.options?.length === 4 ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'],
      correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
      explanation: q.explanation,
    }));
  }

  // Fallback without Gemini key: re-synthesize concept questions from the pack's lessons
  const synthesized = synthesizeConceptsFromText({
    topic: pack.topic,
    rawText: contextText,
    sections: pack.lessons.map((l) => ({ heading: l.title, body: `${l.keyTakeaway} ${l.content}` })),
    goal: pack.goal,
    language: pack.language,
    commuteMinutes: pack.commuteMinutes,
    sourceLabel: 'Concept Quiz',
  });

  if (synthesized.quiz.length === 0) {
    throw new Error('Connect your Gemini API key to generate unlimited fresh test questions on this concept.');
  }

  return synthesized.quiz.map((q, idx) => ({
    ...q,
    id: `${pack.id}-q-${Date.now()}-${idx + 1}`,
  }));
}

function takeCompleteSentences(text: string, maxChars = 420): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  const sentences = clean.match(/[^.!?।]+[.!?।]+/g);
  if (!sentences || sentences.length === 0) {
    return `${clean.slice(0, maxChars).replace(/\s+\S*$/, '')}...`;
  }
  let out = '';
  for (const s of sentences) {
    if ((out + s).length > maxChars && out.length > 0) break;
    out += (out ? ' ' : '') + s.trim();
  }
  return out || `${clean.slice(0, maxChars).replace(/\s+\S*$/, '')}...`;
}

export interface AssistantTurn {
  role: 'user' | 'assistant';
  text: string;
}

function tryEvaluateMath(query: string): string | null {
  const pctMatch = query.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/i);
  if (pctMatch) {
    const pct = parseFloat(pctMatch[1]);
    const base = parseFloat(pctMatch[2]);
    const val = (pct / 100) * base;
    return `**Calculation:**\n${pct}% of ${base} = (${pct} / 100) × ${base} = **${Number.isInteger(val) ? val : val.toFixed(4)}**`;
  }

  const exprMatch = query.replace(/^(what is|calculate|solve|evaluate|=)\s+/i, '').replace(/\?+$/, '').trim();
  if (/^[\d\s+\-*/().^]+$/.test(exprMatch) && /[\d]/.test(exprMatch) && /[+\-*/^]/.test(exprMatch)) {
    try {
      const sanitized = exprMatch.replace(/\^/g, '**');
      const result = Function(`"use strict"; return (${sanitized});`)() as number;
      if (typeof result === 'number' && Number.isFinite(result)) {
        return `**Result:**\n\`${exprMatch}\` = **${result}**`;
      }
    } catch {
      return null;
    }
  }
  return null;
}

/** Conversational Q&A for the floating bottom-right Ask AI assistant */
export async function askGeminiAssistant(params: {
  question: string;
  history: AssistantTurn[];
  language: Language;
  activePack?: StudyPack | null;
  apiKey?: string;
  model?: string;
  effectiveOnline: boolean;
}): Promise<{ answer: string; usedGemini: boolean }> {
  const { question, history, language, activePack, apiKey, model = 'gemini-2.5-flash', effectiveOnline } = params;
  const langName = LANGUAGE_LABELS[language]?.name || 'English';

  const packContext = activePack
    ? `CURRENT STUDY PACK CONTEXT (use if relevant to the user's question):
Title: ${activePack.title}
Summary: ${activePack.summary}
Lessons: ${activePack.lessons.map((l) => `${l.title}: ${l.keyTakeaway} ${l.content}`).join('\n')}`
    : '';

  if (apiKey?.trim() && effectiveOnline) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

    const systemInstruction = `You are a versatile, knowledgeable AI assistant (just like Gemini and ChatGPT).
Answer ANY question the user asks—whether it is science, coding, debugging, math, exam prep, interview prep, aptitude, writing, comparisons, or general world knowledge—clearly, accurately, and thoroughly.
- Respond in ${langName} (or naturally match Hindi/Hinglish/Marathi if the user writes in it).
- Structure answers cleanly using short headings, bullet points, step-by-step reasoning, formulas, and code blocks when helpful.
${packContext ? `\n${packContext}` : ''}`;

    const contents = [
      ...history.slice(-10).map((t) => ({
        role: t.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: t.text }],
      })),
      { role: 'user', parts: [{ text: question }] },
    ];

    const makeBody = (withSearch: boolean) => ({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents,
      ...(withSearch ? { tools: [{ googleSearch: {} }] } : {}),
      generationConfig: { temperature: 0.65 },
    });

    let res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(makeBody(true)),
    });

    if (!res.ok && res.status === 400) {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(makeBody(false)),
      });
    }

    if (!res.ok) {
      const errText = await res.text();
      if (res.status === 400 || res.status === 403) {
        throw new Error('Invalid or restricted Gemini API key. Please check your key in the box above.');
      }
      throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 160)}`);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text || '')
      .join('')
      .trim();

    if (text) {
      return { answer: text, usedGemini: true };
    }
  }

  // Fallback when Gemini API key is not connected yet:
  const mathAns = tryEvaluateMath(question);
  if (mathAns) {
    return { answer: mathAns, usedGemini: false };
  }

  const bankMatch = findConceptBankMatch(question);
  if (bankMatch) {
    const base = `**${bankMatch.title}**\n\n${bankMatch.summary}\n\n**Key Concepts:**\n${bankMatch.lessons
      .map((l) => `• **${l.title}** — ${l.keyTakeaway}`)
      .join('\n')}`;
    if (language !== 'en' && effectiveOnline) {
      const { translateText } = await import('./translate');
      const translated = await translateText(base, language, 'en').catch(() => base);
      return { answer: translated, usedGemini: false };
    }
    return { answer: base, usedGemini: false };
  }

  if (
    activePack &&
    /(this|lesson|summary|flashcard|explain|example|above|current)/i.test(question)
  ) {
    const base = `**${activePack.title}**\n\n${activePack.summary}\n\n${activePack.lessons
      .map((l) => `• **${l.title}**: ${l.keyTakeaway}`)
      .join('\n')}`;
    return { answer: base, usedGemini: false };
  }

  if (effectiveOnline) {
    // Handle "difference between X and Y" / "X vs Y" comparisons
    const vsMatch = question.match(/(?:difference between|compare)\s+(.+?)\s+and\s+(.+?)[\?\.!]*$/i)
      || question.match(/^(.+?)\s+vs\.?\s+(.+?)[\?\.!]*$/i);
    if (vsMatch) {
      const [, termA, termB] = vsMatch;
      const [wikiA, wikiB] = await Promise.all([
        fetchWikipediaKnowledge(termA.trim(), language),
        fetchWikipediaKnowledge(termB.trim(), language),
      ]);
      if (wikiA || wikiB) {
        const partA = wikiA
          ? `**${wikiA.title}**${wikiA.description ? ` (${wikiA.description})` : ''}\n${takeCompleteSentences(wikiA.sections[0]?.body || '', 360)}`
          : `**${termA.trim()}**: No direct summary found.`;
        const partB = wikiB
          ? `**${wikiB.title}**${wikiB.description ? ` (${wikiB.description})` : ''}\n${takeCompleteSentences(wikiB.sections[0]?.body || '', 360)}`
          : `**${termB.trim()}**: No direct summary found.`;
        let combined = `**Comparison: ${termA.trim()} vs ${termB.trim()}**\n\n${partA}\n\n${partB}`;
        if (language !== 'en' && ((wikiA && wikiA.resolvedLang !== language) || (wikiB && wikiB.resolvedLang !== language))) {
          const { translateText } = await import('./translate');
          combined = await translateText(combined, language, 'en').catch(() => combined);
        }
        return { answer: combined, usedGemini: false };
      }
    }

    const wiki = await fetchWikipediaKnowledge(question, language);
    if (wiki) {
      const snippet = wiki.sections
        .slice(0, 2)
        .map((s) => `**${s.heading}**\n${takeCompleteSentences(s.body, 420)}`)
        .join('\n\n');
      let answer = `**${wiki.title}**${wiki.description ? ` — *${wiki.description}*` : ''}\n\n${snippet}`;
      if (wiki.resolvedLang !== language) {
        const { translateText } = await import('./translate');
        answer = await translateText(answer, language, wiki.resolvedLang).catch(() => answer);
      }
      return { answer, usedGemini: false };
    }
  }

  if (!effectiveOnline) {
    return {
      answer:
        'You are offline right now. Ask about your open study pack, or reconnect online / add a Gemini API key to ask any question.',
      usedGemini: false,
    };
  }

  return {
    answer:
      'To get full ChatGPT/Gemini-style answers to open-ended, coding, or custom questions, paste your **Gemini API key** in the key bar above.',
    usedGemini: false,
  };
}

function hydrateStudyPack(payload: GeminiStudyPayload, input: GeneratePackInput, geminiPowered: boolean): StudyPack {
  const idBase = `pack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const pack: StudyPack = {
    id: idBase,
    title: payload.title || input.topic || 'Study Pack',
    subtitle: payload.subtitle || `${GOAL_LABELS[input.goal].short} • ${input.commuteMinutes} min`,
    topic: input.topic || input.fileName || 'Custom Study Material',
    goal: input.goal,
    language: input.language,
    commuteMinutes: input.commuteMinutes,
    sourceType: input.sourceType,
    sourceFileName: input.fileName,
    createdAt: Date.now(),
    savedOffline: true,
    geminiPowered,
    summary: payload.summary,
    lessons: (payload.lessons || []).map((l, idx) => ({
      id: `${idBase}-l${idx + 1}`,
      title: l.title,
      durationMinutes: l.durationMinutes || Math.max(3, Math.round(input.commuteMinutes / Math.max(1, payload.lessons.length))),
      keyTakeaway: l.keyTakeaway,
      content: l.content,
      analogy: l.analogy,
      completed: false,
    })),
    flashcards: (payload.flashcards || []).map((f, idx) => ({
      id: `${idBase}-f${idx + 1}`,
      front: f.front,
      back: f.back,
      hint: f.hint || 'Recall the core rule from Lesson 1.',
      mastered: false,
      reviewCount: 0,
    })),
    quiz: (payload.quiz || []).map((q, idx) => ({
      id: `${idBase}-q${idx + 1}`,
      question: q.question,
      options: q.options?.length === 4 ? q.options : ['Option A', 'Option B', 'Option C', 'Option D'],
      correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
      explanation: q.explanation || 'Review the lesson explanation for details.',
    })),
    quizScores: [],
  };
  pack.translations = { [input.language]: extractLocalizedSnapshot(pack) };
  return pack;
}

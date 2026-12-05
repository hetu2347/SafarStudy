import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { CommuteDuration, Language, LearningGoal } from '../types';
import { GOAL_LABELS } from '../data/starterPacks';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedKnowledge {
  title: string;
  description: string;
  sections: Array<{ heading: string; body: string }>;
  fullText: string;
  resolvedLang: Language;
}

export interface GeneratedConceptPayload {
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
  flashcards: Array<{ front: string; back: string; hint: string }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

/** Extract readable text from an uploaded PDF (base64 without prefix) */
export async function extractPdfTextFromBase64(base64: string, maxPages = 20): Promise<string> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const pdf = await loadingTask.promise;
  const pageCount = Math.min(pdf.numPages, maxPages);
  const pages: string[] = [];

  for (let p = 1; p <= pageCount; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    if (strings.length > 0) {
      pages.push(strings.join(' ').replace(/\s+/g, ' ').trim());
    }
  }

  return pages.join('\n\n');
}

/** Fetch real encyclopedic concepts for any topic via CORS-enabled Wikipedia API (no API key needed) */
export async function fetchWikipediaKnowledge(
  topic: string,
  language: Language
): Promise<ExtractedKnowledge | null> {
  const cleanTopic = topic.trim();
  if (!cleanTopic || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return null;
  }

  const buildQueryCandidates = (raw: string): string[] => {
    const candidates = [raw];
    const stripped = raw
      .replace(/^(what is|what are|how does|how do|explain|define|difference between|compare|basics of|introduction to)\s+/i, '')
      .replace(/\?+$/, '')
      .trim();
    if (stripped && stripped.toLowerCase() !== raw.toLowerCase()) {
      candidates.push(stripped);
    }
    const words = stripped.split(/\s+/).filter((w) => w.length > 3);
    if (words.length >= 2) {
      candidates.push(words.slice(0, 3).join(' '));
    }
    return Array.from(new Set(candidates));
  };

  const tryLang = async (wikiLang: Language): Promise<ExtractedKnowledge | null> => {
    const queries = buildQueryCandidates(cleanTopic);
    for (const q of queries) {
      try {
        const searchUrl = `https://${wikiLang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          q
        )}&srlimit=3&format=json&origin=*`;
        const searchRes = await fetch(searchUrl);
        if (!searchRes.ok) continue;
        const searchData = (await searchRes.json()) as {
          query?: { search?: Array<{ title: string }> };
        };
        const topTitle = searchData.query?.search?.[0]?.title;
        if (!topTitle) continue;

        const extractUrl = `https://${wikiLang}.wikipedia.org/w/api.php?action=query&prop=extracts|description&explaintext=1&exsectionformat=wiki&redirects=1&titles=${encodeURIComponent(
          topTitle
        )}&format=json&origin=*`;
        const extractRes = await fetch(extractUrl);
        if (!extractRes.ok) continue;
        const extractData = (await extractRes.json()) as {
          query?: {
            pages?: Record<string, { title?: string; description?: string; extract?: string }>;
          };
        };
        const pages = extractData.query?.pages;
        if (!pages) continue;
        const page = Object.values(pages)[0];
        if (!page?.extract || page.extract.trim().length < 80) continue;

        const sections = parseWikiSections(page.title || topTitle, page.extract);
        return {
          title: page.title || topTitle,
          description: page.description || '',
          sections,
          fullText: page.extract,
          resolvedLang: wikiLang,
        };
      } catch {
        continue;
      }
    }
    return null;
  };

  if (language === 'hi') {
    const hi = await tryLang('hi');
    if (hi) return hi;
  } else if (language === 'mr') {
    const mr = await tryLang('mr');
    if (mr) return mr;
  }
  return tryLang('en');
}

function parseWikiSections(title: string, extract: string): Array<{ heading: string; body: string }> {
  const ignoredHeadings = new Set([
    'see also',
    'references',
    'external links',
    'further reading',
    'notes',
    'bibliography',
    'sources',
    'सन्दर्भ',
    'बाहरी कड़ियाँ',
    'इन्हें भी देखें',
    'संदर्भ',
    'हेही पहा',
    'बाह्य दुवे',
  ]);

  const rawParts = extract.split(/\n={2,3}\s*([^=\n]+?)\s*={2,3}\s*\n/);
  const sections: Array<{ heading: string; body: string }> = [];

  const intro = rawParts[0]?.trim();
  if (intro && intro.length > 60) {
    sections.push({ heading: `Core Overview of ${title}`, body: cleanParagraph(intro) });
  }

  for (let i = 1; i < rawParts.length - 1; i += 2) {
    const heading = rawParts[i].trim();
    const body = cleanParagraph(rawParts[i + 1] || '');
    if (ignoredHeadings.has(heading.toLowerCase())) continue;
    if (body.length > 70) {
      sections.push({ heading, body });
    }
  }

  return sections;
}

function cleanParagraph(text: string): string {
  return text
    .replace(/\[[^\]]*\]/g, '')
    // Strip pronunciation / etymology parentheticals like (from Ancient Greek ...)
    .replace(/\([^)]*(?:Greek|Latin|pronounced|IPA|lit\.|listen)[^)]*\)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 28 && s.length < 320);
}

/** Build structured study concepts (lessons, flashcards, quiz) directly from real text (PDF, notes, or Wikipedia) */
export function synthesizeConceptsFromText(params: {
  topic: string;
  rawText: string;
  description?: string;
  sections?: Array<{ heading: string; body: string }>;
  goal: LearningGoal;
  language: Language;
  commuteMinutes: CommuteDuration;
  sourceLabel: string;
}): GeneratedConceptPayload {
  const { topic, rawText, description, goal, commuteMinutes, sourceLabel } = params;
  const targetLessonCount = commuteMinutes <= 10 ? 2 : commuteMinutes <= 20 ? 3 : 4;

  // Build sections from supplied wiki sections OR chunk raw PDF/notes text meaningfully
  let sections = params.sections && params.sections.length > 0 ? [...params.sections] : [];
  if (sections.length === 0) {
    const paragraphs = rawText
      .split(/\n{2,}/)
      .map((p) => cleanParagraph(p))
      .filter((p) => p.length > 50);

    if (paragraphs.length >= 2) {
      sections = paragraphs.slice(0, 6).map((p, idx) => {
        const firstSentence = splitSentences(p)[0] || p.slice(0, 60);
        const shortHeading =
          firstSentence.length > 52 ? `${firstSentence.slice(0, 48).trim()}...` : firstSentence;
        return {
          heading: idx === 0 ? `Core Concepts: ${topic}` : shortHeading,
          body: p,
        };
      });
    } else {
      const allSentences = splitSentences(cleanParagraph(rawText));
      const chunkSize = Math.max(2, Math.ceil(allSentences.length / targetLessonCount));
      for (let i = 0; i < allSentences.length; i += chunkSize) {
        const chunk = allSentences.slice(i, i + chunkSize).join(' ');
        if (chunk.length > 40) {
          sections.push({
            heading: `${topic} — Part ${sections.length + 1}`,
            body: chunk,
          });
        }
      }
    }
  }

  if (sections.length === 0) {
    sections = [{ heading: topic, body: cleanParagraph(rawText) || topic }];
  }

  // If we only have 1 large section (e.g. long Wikipedia intro or single-block PDF), split into targetLessonCount bite-sized parts
  if (sections.length === 1 && targetLessonCount > 1) {
    const singleSentences = splitSentences(sections[0].body);
    if (singleSentences.length >= targetLessonCount * 2) {
      const chunkSize = Math.ceil(singleSentences.length / targetLessonCount);
      const splitSecs: Array<{ heading: string; body: string }> = [];
      for (let i = 0; i < singleSentences.length; i += chunkSize) {
        const slice = singleSentences.slice(i, i + chunkSize).join(' ');
        if (slice.length > 35) {
          splitSecs.push({
            heading:
              splitSecs.length === 0
                ? sections[0].heading
                : `${topic}: Key Concepts (Part ${splitSecs.length + 1})`,
            body: slice,
          });
        }
      }
      if (splitSecs.length > 1) sections = splitSecs;
    }
  }

  const chosenSections = sections.slice(0, targetLessonCount);
  const perLessonMins = Math.max(3, Math.round(commuteMinutes / Math.max(1, chosenSections.length)));

  // Build Lessons with real conceptual takeaways and explanations
  const lessons = chosenSections.map((sec, idx) => {
    const sents = splitSentences(sec.body);
    const keyTakeaway = sents[0] || sec.body.slice(0, 160);
    const content = sents.slice(0, 4).join(' ') || sec.body.slice(0, 520);
    const remainingAnalogyHint = sents[4]
      ? `Key detail: ${sents[4]}`
      : `Application note (${GOAL_LABELS[goal].short}): trace how "${sec.heading}" connects to the core mechanism of ${topic}.`;

    return {
      title: `${idx + 1}. ${sec.heading}`,
      durationMinutes: perLessonMins,
      keyTakeaway,
      content,
      analogy: remainingAnalogyHint,
    };
  });

  // Summary built from lead concept sentences
  const allSentences = splitSentences(
    chosenSections.map((s) => s.body).join(' ')
  );
  const summary =
    allSentences.slice(0, 3).join(' ') ||
    description ||
    cleanParagraph(rawText).slice(0, 380);

  // Build real concept Flashcards from distinct sections & fact sentences
  const flashcards: Array<{ front: string; back: string; hint: string }> = [];
  if (allSentences[0]) {
    flashcards.push({
      front: `Define or summarize the core concept of "${topic}".`,
      back: allSentences.slice(0, 2).join(' '),
      hint: description || `From ${chosenSections[0]?.heading}`,
    });
  }

  for (let i = 1; i < chosenSections.length && flashcards.length < 5; i++) {
    const sec = chosenSections[i];
    const secSents = splitSentences(sec.body);
    if (secSents.length > 0) {
      flashcards.push({
        front: `What are the key concepts behind "${sec.heading}" in ${topic}?`,
        back: secSents.slice(0, 2).join(' '),
        hint: `Covered in Lesson ${i + 1}.`,
      });
    }
  }

  // Extract additional definition/mechanism cards from sentences with strong cues
  const vagueSubjectRx = /\b(it|this|that|these|those|they|there|such|behavior|concept|process|results)\b/i;
  const cueSentences = allSentences.filter((s) =>
    /\b(is|are|means|refers to|defined as|used to|consists of|causes|complexity|formula|theorem|allows|requires)\b/i.test(
      s
    )
  );
  for (const sent of cueSentences) {
    if (flashcards.length >= 5) break;
    const match = sent.match(/^([^,.;:]{4,55}?)\s+(?:is|are|means|refers to|defined as|consists of)\s+(.+)$/i);
    if (match) {
      const subject = match[1].trim();
      const predicate = match[2].trim();
      if (
        !vagueSubjectRx.test(subject) &&
        subject.split(/\s+/).length <= 4 &&
        !/^(a|an|the)\s+/i.test(subject) &&
        !flashcards.some((f) => f.front.includes(subject))
      ) {
        flashcards.push({
          front: `What is ${subject}?`,
          back: `${subject} is ${predicate}`,
          hint: `Key term in ${topic}.`,
        });
      }
    }
  }

  // Build real concept-checking Quiz Questions (term/concept fill & section matching)
  const quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }> = [];

  // Pool of candidate key phrases/terms from sentences & section headings for realistic distractors
  const extractedTerms = extractCandidateTerms(
    allSentences,
    topic,
    chosenSections.map((s) => s.heading)
  );

  for (const sent of allSentences) {
    if (quiz.length >= 4) break;
    const defMatch = sent.match(
      /^([A-Z][\p{L}0-9\s-]{2,38}?)\s+(is|are|refers to|means|uses|converts|measures|represents|describes|states)\s+(.{20,220})$/u
    );
    if (defMatch) {
      const term = defMatch[1].trim();
      const verb = defMatch[2].trim();
      const rest = defMatch[3].trim().replace(/[.!?]$/, '');
      if (vagueSubjectRx.test(term) || /^(a|an)\s+/i.test(term)) continue;
      const distractors = extractedTerms
        .filter((t) => t.toLowerCase() !== term.toLowerCase() && !rest.toLowerCase().includes(t.toLowerCase()))
        .slice(0, 3);

      if (distractors.length >= 3) {
        const options = [term, ...distractors.slice(0, 3)];
        const shift = quiz.length % 4;
        const rotated = options.map((_, idx) => options[(idx - shift + 4) % 4]);
        quiz.push({
          question: `Which concept ${verb} ${rest}?`,
          options: rotated,
          correctIndex: shift,
          explanation: sent,
        });
      }
    }
  }

  // Fill remaining quiz slots with section-concept comprehension MCQs
  for (let i = 0; i < chosenSections.length && quiz.length < 3; i++) {
    const sec = chosenSections[i];
    const fact = splitSentences(sec.body)[0];
    if (!fact) continue;
    const otherFacts = chosenSections
      .filter((_, idx) => idx !== i)
      .map((s) => splitSentences(s.body)[0])
      .filter(Boolean);
    if (otherFacts.length === 0) continue;

    const distractors = [
      ...otherFacts.slice(0, 2).map((f) => `${f.slice(0, 95)}...`),
      `None of the mechanisms described under ${sec.heading} apply to ${topic}.`,
    ].slice(0, 3);
    while (distractors.length < 3) {
      distractors.push(`It operates independently without interacting with ${topic}.`);
    }

    const correctOpt = fact.length > 125 ? `${fact.slice(0, 122)}...` : fact;
    const shift = (quiz.length + 1) % 4;
    const rawOpts = [correctOpt, ...distractors];
    const rotated = rawOpts.map((_, idx) => rawOpts[(idx - shift + 4) % 4]);

    quiz.push({
      question: `Which statement accurately describes "${sec.heading}" in ${topic}?`,
      options: rotated,
      correctIndex: shift,
      explanation: fact,
    });
  }

  return {
    title: topic,
    subtitle: `${description ? `${description} • ` : ''}${commuteMinutes}m ${GOAL_LABELS[goal].short} (${sourceLabel})`,
    summary,
    lessons,
    flashcards:
      flashcards.length > 0
        ? flashcards
        : [
            {
              front: `Key takeaway on ${topic}`,
              back: summary,
              hint: 'Review Lesson 1.',
            },
          ],
    quiz,
  };
}

const IGNORED_TERMS = new Set([
  'latin',
  'greek',
  'ancient greek',
  'french',
  'german',
  'sanskrit',
  'english',
  'however',
  'therefore',
  'moreover',
  'although',
  'because',
  'during',
  'century',
  'historically',
  'generally',
  'typically',
  'initially',
  'eventually',
  'originally',
  'modern',
  'classical',
]);

function extractCandidateTerms(sentences: string[], topic: string, extraHeadings: string[] = []): string[] {
  const terms = new Set<string>();
  const joined = sentences.join(' ');
  const matches = joined.match(/(?<!^|[.!?]\s)\b\p{Lu}[\p{L}0-9-]{3,}(?:\s+\p{Lu}[\p{L}0-9-]{2,})?\b/gu) || [];
  for (const m of [...matches, ...extraHeadings]) {
    const clean = m.trim();
    const low = clean.toLowerCase();
    if (
      low !== topic.toLowerCase() &&
      !IGNORED_TERMS.has(low) &&
      !low.startsWith('core overview') &&
      clean.length >= 4 &&
      clean.length <= 36
    ) {
      terms.add(clean);
    }
  }
  return Array.from(terms).slice(0, 14);
}

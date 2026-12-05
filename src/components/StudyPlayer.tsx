import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Layers,
  CheckSquare,
  FileText,
  Volume2,
  VolumeX,
  CheckCircle2,
  Circle,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  HardDriveDownload,
  Headphones,
  Lightbulb,
  Trash2,
  Award,
  Sparkles,
  Loader2,
  Languages,
} from 'lucide-react';
import type { Language, StudyPack } from '../types';
import { GOAL_LABELS, LANGUAGE_LABELS } from '../data/starterPacks';
import { playTransitChime, speakText, stopSpeaking } from '../services/audio';

interface StudyPlayerProps {
  pack: StudyPack;
  initialSection?: 'lessons' | 'flashcards' | 'quiz' | 'summary';
  speechRate: number;
  onBack: () => void;
  onToggleLessonComplete: (packId: string, lessonId: string) => void;
  onReviewFlashcard: (packId: string, cardId: string, mastered: boolean) => void;
  onCompleteQuiz: (packId: string, score: number, total: number) => void;
  onToggleOffline: (packId: string) => void;
  onDeletePack: (packId: string) => void;
  onLaunchAudioMode: (pack: StudyPack) => void;
  onGenerateFreshQuiz: (pack: StudyPack) => Promise<void>;
  onTranslatePack: (pack: StudyPack, targetLang: Language) => Promise<void>;
}

export const StudyPlayer: React.FC<StudyPlayerProps> = ({
  pack,
  initialSection = 'lessons',
  speechRate,
  onBack,
  onToggleLessonComplete,
  onReviewFlashcard,
  onCompleteQuiz,
  onToggleOffline,
  onDeletePack,
  onLaunchAudioMode,
  onGenerateFreshQuiz,
  onTranslatePack,
}) => {
  const [section, setSection] = useState<'lessons' | 'summary' | 'flashcards' | 'quiz'>(initialSection);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [translatingLang, setTranslatingLang] = useState<Language | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  // Flashcard state
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [audioCardsActive, setAudioCardsActive] = useState(false);

  // Quiz state
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    setSection(initialSection);
    setCardIndex(0);
    setFlipped(false);
    setAnswers({});
    setQuizSubmitted(false);
    setAudioCardsActive(false);
    return () => {
      stopSpeaking();
    };
  }, [pack.id, initialSection]);

  const handleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    speakText(text, {
      language: pack.language,
      rate: speechRate,
      onEnd: () => setSpeakingId((cur) => (cur === id ? null : cur)),
      onError: () => setSpeakingId(null),
    });
  };

  // Audio-First Flashcard Drill (speaks Front -> pauses 3.5s -> chimes -> speaks Back -> advances)
  useEffect(() => {
    if (!audioCardsActive || section !== 'flashcards' || pack.flashcards.length === 0) return;

    let cancelled = false;
    let timer: number | undefined;
    const card = pack.flashcards[cardIndex];
    setFlipped(false);

    speakText(card.front, {
      language: pack.language,
      rate: speechRate,
      onEnd: () => {
        if (cancelled) return;
        timer = window.setTimeout(() => {
          if (cancelled) return;
          playTransitChime('flip');
          setFlipped(true);
          speakText(card.back, {
            language: pack.language,
            rate: speechRate,
            onEnd: () => {
              if (cancelled) return;
              onReviewFlashcard(pack.id, card.id, card.mastered);
              timer = window.setTimeout(() => {
                if (cancelled) return;
                if (cardIndex < pack.flashcards.length - 1) {
                  setCardIndex((i) => i + 1);
                } else {
                  setAudioCardsActive(false);
                }
              }, 2000);
            },
          });
        }, 3200);
      },
      onError: () => setAudioCardsActive(false),
    });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      stopSpeaking();
    };
  }, [audioCardsActive, cardIndex, section, pack.id, pack.language, speechRate]);

  const currentCard = pack.flashcards[cardIndex];
  const goalMeta = GOAL_LABELS[pack.goal];
  const langMeta = LANGUAGE_LABELS[pack.language];

  const handleSubmitQuiz = () => {
    if (quizSubmitted) return;
    let correct = 0;
    pack.quiz.forEach((q) => {
      if (answers[q.id] === q.correctIndex) correct++;
    });
    setQuizSubmitted(true);
    playTransitChime('soft');
    onCompleteQuiz(pack.id, correct, pack.quiz.length);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => {
            stopSpeaking();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0f2942] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onLaunchAudioMode(pack)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
          >
            <Headphones className="w-3.5 h-3.5" /> Full Audio Mode
          </button>

          <button
            onClick={() => onToggleOffline(pack.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              pack.savedOffline
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-amber-400 hover:bg-amber-300 text-[#0f2942] border-amber-500 shadow-xs'
            }`}
          >
            <HardDriveDownload className="w-3.5 h-3.5" />
            <span>{pack.savedOffline ? 'Saved in Offline Pack ✓' : 'Save for Offline Pack'}</span>
          </button>

          <button
            onClick={() => onDeletePack(pack.id)}
            title="Delete study pack"
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Pack Header Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${goalMeta.bg} ${goalMeta.color}`}>
            {goalMeta.label}
          </span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
            {langMeta.native} ({langMeta.name})
          </span>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            {pack.commuteMinutes} min commute
          </span>
          {pack.geminiPowered && (
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
              Gemini AI
            </span>
          )}
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{pack.title}</h1>
        <p className="text-sm text-slate-600">{pack.subtitle}</p>

        {/* Multi-Language Switcher (English / Hindi / Marathi) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 pb-1 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Languages className="w-4 h-4 text-amber-600" />
            <span>View Concept &amp; Lessons in:</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['en', 'hi', 'mr'] as Language[]).map((lang) => {
              const active = pack.language === lang;
              const isCached = Boolean(pack.translations?.[lang]) || pack.language === lang;
              const isTranslating = translatingLang === lang;
              return (
                <button
                  key={lang}
                  type="button"
                  disabled={translatingLang !== null}
                  onClick={async () => {
                    if (active) return;
                    stopSpeaking();
                    setSpeakingId(null);
                    setTranslatingLang(lang);
                    setTranslateError(null);
                    try {
                      await onTranslatePack(pack, lang);
                    } catch (err) {
                      setTranslateError(
                        err instanceof Error ? err.message : 'Could not switch language.'
                      );
                    } finally {
                      setTranslatingLang(null);
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0f2942] text-white border-[#0f2942]'
                      : 'bg-slate-50 hover:bg-amber-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {isTranslating && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{LANGUAGE_LABELS[lang].native}</span>
                  {isCached && !active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Cached offline" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {translateError && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {translateError}
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div className="grid grid-cols-4 gap-1.5 pt-2">
          {[
            { id: 'lessons' as const, label: 'Lessons', icon: BookOpen, count: pack.lessons.length },
            { id: 'summary' as const, label: 'Summary', icon: FileText },
            { id: 'flashcards' as const, label: 'Flashcards', icon: Layers, count: pack.flashcards.length },
            { id: 'quiz' as const, label: 'Quiz', icon: CheckSquare, count: pack.quiz.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  stopSpeaking();
                  setSpeakingId(null);
                  setAudioCardsActive(false);
                  setSection(tab.id);
                }}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0f2942] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`hidden sm:inline text-[11px] px-1.5 py-0.2 rounded-full ${active ? 'bg-white/20' : 'bg-white text-slate-700'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section: Bite-Sized Lessons */}
      {section === 'lessons' && (
        <div className="space-y-4">
          {pack.lessons.map((lesson) => {
            const isSpeaking = speakingId === lesson.id;
            const spokenScript = `${lesson.title}. Key takeaway: ${lesson.keyTakeaway}. ${lesson.content}. Analogy: ${lesson.analogy}`;
            return (
              <div
                key={lesson.id}
                className={`bg-white border rounded-3xl p-5 sm:p-6 shadow-xs transition-all space-y-4 ${
                  lesson.completed ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                        {lesson.durationMinutes} min read/listen
                      </span>
                      {lesson.completed && (
                        <span className="text-xs font-bold text-emerald-700">Completed</span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">{lesson.title}</h2>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-center">
                    <button
                      onClick={() => handleSpeak(lesson.id, spokenScript)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        isSpeaking
                          ? 'bg-amber-400 text-[#0f2942]'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                      }`}
                    >
                      {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      <span>{isSpeaking ? 'Stop Audio' : 'Listen'}</span>
                    </button>

                    <button
                      onClick={() => onToggleLessonComplete(pack.id, lesson.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        lesson.completed
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white hover:bg-emerald-50 text-slate-700 border-slate-300'
                      }`}
                    >
                      {lesson.completed ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                      <span>{lesson.completed ? 'Done' : 'Mark Done'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#0f2942]/5 border border-[#0f2942]/10 text-sm font-semibold text-[#0f2942]">
                  Key Takeaway: {lesson.keyTakeaway}
                </div>

                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{lesson.content}</p>

                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs sm:text-sm text-amber-950">
                  <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Commute Analogy: </span>
                    {lesson.analogy}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Section: Summary */}
      {section === 'summary' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">Quick Revision Summary</h2>
            <button
              onClick={() => handleSpeak('summary', pack.summary)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                speakingId === 'summary' ? 'bg-amber-400 text-[#0f2942]' : 'bg-[#0f2942] text-white'
              }`}
            >
              {speakingId === 'summary' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{speakingId === 'summary' ? 'Stop' : 'Read Summary Aloud'}</span>
            </button>
          </div>
          <p className="text-base text-slate-700 leading-relaxed">{pack.summary}</p>
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">All Key Takeaways</h3>
            <ul className="space-y-2">
              {pack.lessons.map((l) => (
                <li key={l.id} className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{l.keyTakeaway}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Section: Flashcards + Audio Flashcard Mode */}
      {section === 'flashcards' && currentCard && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Card {cardIndex + 1} of {pack.flashcards.length}
              </div>
              <div className="text-xs text-slate-500">
                Tap card to flip, or enable Hands-Free Audio Flashcards.
              </div>
            </div>

            <button
              onClick={() => setAudioCardsActive((v) => !v)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                audioCardsActive
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-amber-400 hover:bg-amber-300 text-[#0f2942]'
              }`}
            >
              <Headphones className="w-4 h-4" />
              <span>{audioCardsActive ? 'Stop Audio Flashcards' : 'Start Audio Flashcards'}</span>
            </button>
          </div>

          {/* 3D Flip Card */}
          <div
            onClick={() => {
              setFlipped((f) => !f);
              playTransitChime('flip');
            }}
            className="perspective-1000 cursor-pointer"
          >
            <div
              className={`relative min-h-[240px] sm:min-h-[270px] w-full transition-transform duration-500 preserve-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden bg-gradient-to-br from-[#0f2942] to-[#1e4368] text-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-lg">
                <div className="flex items-center justify-between text-xs text-amber-300 font-semibold uppercase tracking-wider">
                  <span>Prompt • Tap to reveal</span>
                  {currentCard.mastered && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                      Mastered
                    </span>
                  )}
                </div>
                <p className="text-lg sm:text-2xl font-bold text-center leading-snug my-4">{currentCard.front}</p>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowHint((h) => !h);
                    }}
                    className="text-xs font-semibold text-amber-200 hover:text-amber-100 underline"
                  >
                    {showHint ? `Hint: ${currentCard.hint}` : 'Show hint'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSpeak(currentCard.id + '-f', currentCard.front);
                    }}
                    className="p-2 rounded-full bg-white/15 hover:bg-white/25"
                    aria-label="Speak prompt"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-white border-2 border-amber-400 rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-lg">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <span>Answer</span>
                  <RotateCw className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-base sm:text-xl font-semibold text-slate-900 text-center leading-relaxed my-4">
                  {currentCard.back}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Reviewed {currentCard.reviewCount} times</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSpeak(currentCard.id + '-b', currentCard.back);
                    }}
                    className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700"
                    aria-label="Speak answer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setFlipped(false);
                  setShowHint(false);
                  setCardIndex((i) => (i > 0 ? i - 1 : pack.flashcards.length - 1));
                }}
                className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <button
                onClick={() => {
                  setFlipped(false);
                  setShowHint(false);
                  setCardIndex((i) => (i + 1) % pack.flashcards.length);
                }}
                className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onReviewFlashcard(pack.id, currentCard.id, false);
                  setFlipped(false);
                  setShowHint(false);
                  setCardIndex((i) => (i + 1) % pack.flashcards.length);
                }}
                className="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-sm font-bold cursor-pointer"
              >
                Review Again
              </button>
              <button
                onClick={() => {
                  onReviewFlashcard(pack.id, currentCard.id, true);
                  setFlipped(false);
                  setShowHint(false);
                  setCardIndex((i) => (i + 1) % pack.flashcards.length);
                }}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
              >
                Got It!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section: Quiz */}
      {section === 'quiz' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-slate-900">Concept Mastery Test</div>
              <div className="text-xs text-slate-500">
                Questions test only concepts from &quot;{pack.title}&quot;.
              </div>
            </div>
            <button
              type="button"
              disabled={generatingQuiz}
              onClick={async () => {
                setGeneratingQuiz(true);
                setQuizError(null);
                try {
                  await onGenerateFreshQuiz(pack);
                  setAnswers({});
                  setQuizSubmitted(false);
                } catch (err) {
                  setQuizError(err instanceof Error ? err.message : 'Could not generate new quiz questions.');
                } finally {
                  setGeneratingQuiz(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#0f2942] text-xs font-bold cursor-pointer"
            >
              {generatingQuiz ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{generatingQuiz ? 'Generating Questions...' : 'Generate New Concept Questions'}</span>
            </button>
          </div>

          {quizError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {quizError}
            </div>
          )}

          {pack.quiz.map((q, idx) => {
            const selected = answers[q.id];
            return (
              <div key={q.id} className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-base text-slate-900">
                    Q{idx + 1}. {q.question}
                  </h3>
                  <button
                    onClick={() => handleSpeak(q.id, `${q.question}. Options: ${q.options.join('. ')}`)}
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 shrink-0"
                    title="Read question aloud"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = selected === optIdx;
                    const isCorrect = q.correctIndex === optIdx;
                    let cls = 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800';
                    if (quizSubmitted) {
                      if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                      else if (isPicked) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                    } else if (isPicked) {
                      cls = 'border-[#0f2942] bg-[#0f2942] text-white font-semibold';
                    }
                    return (
                      <button
                        key={optIdx}
                        disabled={quizSubmitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`text-left px-4 py-3 rounded-2xl border text-sm transition-all cursor-pointer ${cls}`}
                      >
                        <span className="font-bold mr-2">{String.fromCharCode(65 + optIdx)}.</span>
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {quizSubmitted && (
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700">
                    <span className="font-bold text-slate-900">Explanation: </span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          {!quizSubmitted ? (
            <button
              onClick={handleSubmitQuiz}
              disabled={Object.keys(answers).length < pack.quiz.length}
              className="w-full py-3.5 rounded-2xl bg-[#0f2942] hover:bg-[#173b5d] disabled:opacity-50 text-white font-bold text-sm sm:text-base shadow-md cursor-pointer"
            >
              Submit Quiz ({Object.keys(answers).length}/{pack.quiz.length} answered)
            </button>
          ) : (
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
              <div className="flex items-center gap-3">
                <Award className="w-9 h-9 text-amber-300 shrink-0" />
                <div>
                  <div className="text-lg font-extrabold">
                    Score:{' '}
                    {pack.quiz.filter((q) => answers[q.id] === q.correctIndex).length} / {pack.quiz.length}
                  </div>
                  <div className="text-xs text-emerald-100">Progress saved to your commute learning dashboard!</div>
                </div>
              </div>
              <button
                onClick={() => {
                  setAnswers({});
                  setQuizSubmitted(false);
                }}
                className="px-4 py-2 rounded-xl bg-white text-emerald-900 font-bold text-xs sm:text-sm cursor-pointer"
              >
                Retake Quiz
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

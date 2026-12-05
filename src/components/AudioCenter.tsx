import React, { useState, useEffect } from 'react';
import {
  Headphones,
  Play,
  Square,
  SkipBack,
  SkipForward,
  Layers,
  BookOpen,
  Gauge,
  Volume2,
  CheckCircle2,
} from 'lucide-react';
import type { StudyPack } from '../types';
import { LANGUAGE_LABELS } from '../data/starterPacks';
import { getVoicesForLanguage, isSpeechSupported, playTransitChime, speakText, stopSpeaking } from '../services/audio';

interface AudioCenterProps {
  packs: StudyPack[];
  initialPackId?: string;
  speechRate: number;
  onChangeSpeechRate: (rate: number) => void;
  onMarkLessonComplete: (packId: string, lessonId: string) => void;
  onReviewFlashcard: (packId: string, cardId: string, mastered: boolean) => void;
}

export const AudioCenter: React.FC<AudioCenterProps> = ({
  packs,
  initialPackId,
  speechRate,
  onChangeSpeechRate,
  onMarkLessonComplete,
  onReviewFlashcard,
}) => {
  const [selectedPackId, setSelectedPackId] = useState<string>(initialPackId || packs[0]?.id || '');
  const [mode, setMode] = useState<'lessons' | 'flashcards'>('lessons');
  const [itemIndex, setItemIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [flashcardPhase, setFlashcardPhase] = useState<'front' | 'pause' | 'back'>('front');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');

  const pack = packs.find((p) => p.id === selectedPackId) || packs[0];

  useEffect(() => {
    if (initialPackId) setSelectedPackId(initialPackId);
  }, [initialPackId]);

  useEffect(() => {
    if (!pack || !isSpeechSupported()) return;
    const refreshVoices = () => {
      const list = getVoicesForLanguage(pack.language);
      setVoices(list);
      if (list.length > 0 && !list.some((v) => v.voiceURI === selectedVoiceURI)) {
        setSelectedVoiceURI(list[0].voiceURI);
      }
    };
    refreshVoices();
    window.speechSynthesis.onvoiceschanged = refreshVoices;
    return () => {
      stopSpeaking();
    };
  }, [pack?.id, pack?.language]);

  useEffect(() => {
    if (!playing || !pack) return;

    let cancelled = false;
    let timer: number | undefined;

    if (mode === 'lessons') {
      const lesson = pack.lessons[itemIndex];
      if (!lesson) {
        setPlaying(false);
        return;
      }
      const script = `${lesson.title}. Key takeaway: ${lesson.keyTakeaway}. ${lesson.content}. Commute analogy: ${lesson.analogy}`;
      speakText(script, {
        language: pack.language,
        rate: speechRate,
        voiceURI: selectedVoiceURI,
        onEnd: () => {
          if (cancelled) return;
          onMarkLessonComplete(pack.id, lesson.id);
          if (itemIndex < pack.lessons.length - 1) {
            playTransitChime('soft');
            timer = window.setTimeout(() => {
              if (!cancelled) setItemIndex((i) => i + 1);
            }, 900);
          } else {
            setPlaying(false);
          }
        },
        onError: () => setPlaying(false),
      });
    } else {
      const card = pack.flashcards[itemIndex];
      if (!card) {
        setPlaying(false);
        return;
      }
      setFlashcardPhase('front');
      speakText(`Question ${itemIndex + 1}: ${card.front}`, {
        language: pack.language,
        rate: speechRate,
        voiceURI: selectedVoiceURI,
        onEnd: () => {
          if (cancelled) return;
          setFlashcardPhase('pause');
          timer = window.setTimeout(() => {
            if (cancelled) return;
            playTransitChime('flip');
            setFlashcardPhase('back');
            speakText(`Answer: ${card.back}`, {
              language: pack.language,
              rate: speechRate,
              voiceURI: selectedVoiceURI,
              onEnd: () => {
                if (cancelled) return;
                onReviewFlashcard(pack.id, card.id, card.mastered);
                timer = window.setTimeout(() => {
                  if (cancelled) return;
                  if (itemIndex < pack.flashcards.length - 1) {
                    setItemIndex((i) => i + 1);
                  } else {
                    setPlaying(false);
                  }
                }, 1600);
              },
            });
          }, 3000);
        },
        onError: () => setPlaying(false),
      });
    }

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      stopSpeaking();
    };
  }, [playing, mode, itemIndex, pack?.id, speechRate, selectedVoiceURI]);

  if (!pack) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center border border-slate-200">
        <p className="text-slate-600 font-semibold">Create or select a study pack to start Audio Mode.</p>
      </div>
    );
  }

  const list = mode === 'lessons' ? pack.lessons : pack.flashcards;
  const safeIndex = Math.min(itemIndex, Math.max(0, list.length - 1));

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Audio-First Commute Mode</h1>
          <p className="text-sm text-slate-500">
            Eyes-free learning: listen to lessons or hands-free flashcard drills while commuting.
          </p>
        </div>

        <select
          aria-label="Select study pack"
          value={pack.id}
          onChange={(e) => {
            stopSpeaking();
            setPlaying(false);
            setItemIndex(0);
            setSelectedPackId(e.target.value);
          }}
          className="text-xs sm:text-sm font-semibold bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 max-w-xs"
        >
          {packs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title} ({LANGUAGE_LABELS[p.language].native})
            </option>
          ))}
        </select>
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
        <button
          onClick={() => {
            stopSpeaking();
            setPlaying(false);
            setItemIndex(0);
            setMode('lessons');
          }}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
            mode === 'lessons' ? 'bg-[#0f2942] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Audio Lessons ({pack.lessons.length})</span>
        </button>
        <button
          onClick={() => {
            stopSpeaking();
            setPlaying(false);
            setItemIndex(0);
            setMode('flashcards');
          }}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
            mode === 'flashcards' ? 'bg-[#0f2942] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Audio Flashcards ({pack.flashcards.length})</span>
        </button>
      </div>

      {/* Big Commuter Player */}
      <div className="bg-gradient-to-br from-[#0f2942] via-[#173b5e] to-[#0f2942] text-white rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-center justify-between text-xs text-amber-300 font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <Headphones className="w-4 h-4" />
            {mode === 'lessons' ? 'Bite-Sized Audio Lesson' : 'Hands-Free Recall Loop'}
          </span>
          <span>
            {safeIndex + 1} / {list.length}
          </span>
        </div>

        <div className="min-h-[140px] flex flex-col justify-center space-y-3">
          {mode === 'lessons' ? (
            <>
              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">
                {pack.lessons[safeIndex]?.title}
              </h2>
              <p className="text-sm text-amber-100/90 leading-relaxed">
                {pack.lessons[safeIndex]?.keyTakeaway}
              </p>
            </>
          ) : (
            <>
              <div className="inline-flex self-start text-[11px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full bg-white/15 text-amber-200">
                {flashcardPhase === 'front'
                  ? 'Listening to Prompt'
                  : flashcardPhase === 'pause'
                  ? 'Think of the answer...'
                  : 'Answer Revealed'}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">
                {pack.flashcards[safeIndex]?.front}
              </h2>
              {(flashcardPhase === 'back' || !playing) && (
                <p className="text-sm text-emerald-200 bg-white/10 rounded-2xl p-3.5">
                  {pack.flashcards[safeIndex]?.back}
                </p>
              )}
            </>
          )}
        </div>

        {/* Large Commute Controls */}
        <div className="flex items-center justify-center gap-5">
          <button
            onClick={() => {
              stopSpeaking();
              setItemIndex((i) => (i > 0 ? i - 1 : list.length - 1));
            }}
            aria-label="Previous item"
            className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            onClick={() => {
              if (playing) {
                stopSpeaking();
                setPlaying(false);
              } else {
                setPlaying(true);
              }
            }}
            className="w-16 h-16 rounded-full bg-amber-400 hover:bg-amber-300 text-[#0f2942] flex items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer"
            aria-label={playing ? 'Stop playback' : 'Play audio'}
          >
            {playing ? <Square className="w-6 h-6 fill-current" /> : <Play className="w-7 h-7 fill-current ml-0.5" />}
          </button>

          <button
            onClick={() => {
              stopSpeaking();
              setItemIndex((i) => (i + 1) % list.length);
            }}
            aria-label="Next item"
            className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>

        {/* Speed & Voice */}
        <div className="pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-amber-300" />
            <span className="text-slate-200">Speed:</span>
            {[0.85, 1.0, 1.25, 1.5].map((r) => (
              <button
                key={r}
                onClick={() => onChangeSpeechRate(r)}
                className={`px-2 py-1 rounded-lg font-bold cursor-pointer ${
                  speechRate === r ? 'bg-amber-400 text-[#0f2942]' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {r}x
              </button>
            ))}
          </div>

          {voices.length > 0 && (
            <div className="flex items-center gap-2 min-w-0 max-w-full sm:max-w-[240px]">
              <Volume2 className="w-4 h-4 text-amber-300 shrink-0" />
              <select
                aria-label="Select speech voice"
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                className="bg-white/10 border border-white/20 rounded-lg px-2 py-1 text-white w-full min-w-0 truncate"
              >
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI} className="text-slate-900">
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Queue list */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
          Up Next in Queue
        </h3>
        <div className="space-y-1.5">
          {list.map((item, idx) => {
            const active = idx === safeIndex;
            const title = 'title' in item ? item.title : item.front;
            const done = 'completed' in item ? item.completed : item.mastered;
            return (
              <button
                key={item.id}
                onClick={() => {
                  stopSpeaking();
                  setItemIndex(idx);
                  setPlaying(true);
                }}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl text-left text-sm transition-colors cursor-pointer ${
                  active ? 'bg-amber-50 border border-amber-300 font-bold text-[#0f2942]' : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xs font-bold w-5 text-slate-400">{idx + 1}.</span>
                  <span className="truncate">{title}</span>
                </div>
                {done && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

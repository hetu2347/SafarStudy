import React, { useState } from 'react';
import {
  Sparkles,
  Headphones,
  HardDriveDownload,
  BellRing,
  BarChart3,
  Clock,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  TrainFront,
  WifiOff,
  Compass,
  Play,
  Search,
} from 'lucide-react';
import type { ActiveJourney, AppTab, Language, LearningGoal, ProgressStats, StudyPack } from '../types';
import { GOAL_LABELS, LANGUAGE_LABELS } from '../data/starterPacks';
import { formatDistance } from '../services/geo';

interface HomeDashboardProps {
  packs: StudyPack[];
  progress: ProgressStats;
  activeJourney: ActiveJourney | null;
  effectiveOnline: boolean;
  onNavigate: (tab: AppTab) => void;
  onSearchConcept: (topic: string) => void;
  onOpenPack: (pack: StudyPack, initialSection?: 'lessons' | 'flashcards' | 'quiz' | 'summary') => void;
  onOpenAudioPack: (pack: StudyPack) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  packs,
  progress,
  activeJourney,
  effectiveOnline,
  onNavigate,
  onSearchConcept,
  onOpenPack,
  onOpenAudioPack,
}) => {
  const [goalFilter, setGoalFilter] = useState<'all' | LearningGoal>('all');
  const [langFilter, setLangFilter] = useState<'all' | Language>('all');
  const [conceptQuery, setConceptQuery] = useState('');

  const offlineCount = packs.filter((p) => p.savedOffline).length;
  const filteredPacks = packs.filter((p) => {
    if (goalFilter !== 'all' && p.goal !== goalFilter) return false;
    if (langFilter !== 'all' && p.language !== langFilter) return false;
    return true;
  });

  const avgQuizScore =
    progress.totalQuestionsSum > 0
      ? Math.round((progress.totalScoreSum / progress.totalQuestionsSum) * 100)
      : 0;

  const latestPack = packs[0];

  return (
    <div className="space-y-6">
      {/* Travel Boarding-Pass Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f2942] via-[#163b5c] to-[#1e4d73] text-white p-5 sm:p-7 shadow-lg">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-amber-400/10 blur-2xl pointer-events-none" />
        <div className="absolute right-8 bottom-4 opacity-10 pointer-events-none hidden sm:block">
          <Compass className="w-36 h-36" />
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-amber-200">
              <TrainFront className="w-3.5 h-3.5 text-amber-400" />
              <span>Commute Study Boarding Pass</span>
              {!effectiveOnline && (
                <span className="inline-flex items-center gap-1 ml-1 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-[10px]">
                  <WifiOff className="w-3 h-3" /> Offline Ready
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
              Turn today&apos;s commute into focused mastery.
            </h1>
            <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed">
              Search any concept, upload PDFs or notes in English, हिन्दी, or मराठी—listen hands-free and get smart destination alerts before your stop.
            </p>

            {/* Quick Unlimited Concept Search */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (conceptQuery.trim()) {
                  onSearchConcept(conceptQuery.trim());
                } else {
                  onNavigate('create');
                }
              }}
              className="flex gap-2 max-w-xl"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={conceptQuery}
                  onChange={(e) => setConceptQuery(e.target.value)}
                  placeholder="Search any concept (e.g. Quantum Tunneling, GST, React Fiber)..."
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0f2942] font-bold text-xs sm:text-sm shrink-0 cursor-pointer"
              >
                Explore
              </button>
            </form>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                onClick={() => onNavigate('create')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0f2942] font-bold text-sm shadow-sm transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Create AI Study Pack</span>
              </button>
              {latestPack && (
                <button
                  onClick={() => onOpenAudioPack(latestPack)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm border border-white/20 transition-all cursor-pointer"
                >
                  <Headphones className="w-4 h-4 text-amber-300" />
                  <span>Audio Mode</span>
                </button>
              )}
              <button
                onClick={() => onNavigate('alerts')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 font-semibold text-sm border border-emerald-400/30 transition-all cursor-pointer"
              >
                <BellRing className="w-4 h-4 text-emerald-300" />
                <span>{activeJourney ? 'Live Radar' : 'Set Destination Alert'}</span>
              </button>
            </div>
          </div>

          {/* Mini Journey Ticket Card */}
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 min-w-[260px] space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-200">
              <span className="uppercase tracking-wider font-semibold text-amber-300">Journey Status</span>
              <span>{progress.streakDays}-day streak</span>
            </div>
            {activeJourney ? (
              <div className="space-y-1.5">
                <div className="font-bold text-sm sm:text-base text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span className="truncate">
                    {activeJourney.pickup.name} → {activeJourney.destination.name}
                  </span>
                </div>
                <p className="text-xs text-slate-200">
                  {activeJourney.mode === 'gps'
                    ? activeJourney.gpsStatus === 'error'
                      ? 'GPS unavailable — tap Open radar to retry or switch to Timer'
                      : activeJourney.distanceMeters !== undefined
                      ? `${formatDistance(activeJourney.distanceMeters)} away • Alert at ${activeJourney.destination.radiusMeters}m`
                      : 'Acquiring live GPS fix...'
                    : activeJourney.mode === 'timer'
                    ? `Fallback timer: ${Math.floor(activeJourney.timerRemainingSec / 60)}m ${
                        activeJourney.timerRemainingSec % 60
                      }s remaining`
                    : `Demo simulation: ${Math.round(activeJourney.demoProgress)}% complete`}
                </p>
                <button
                  onClick={() => onNavigate('alerts')}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 pt-1"
                >
                  Open radar <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="font-semibold text-sm text-white">No active destination alert</p>
                <p className="text-xs text-slate-300">
                  Set your stop with GPS, timer fallback, or demo mode so you never miss your station.
                </p>
              </div>
            )}
            <div className="pt-2 border-t border-white/15 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-base font-bold text-white">{progress.totalLessonsCompleted}</div>
                <div className="text-[10px] text-slate-300">Lessons</div>
              </div>
              <div>
                <div className="text-base font-bold text-amber-300">{avgQuizScore}%</div>
                <div className="text-[10px] text-slate-300">Quiz Avg</div>
              </div>
              <div>
                <div className="text-base font-bold text-emerald-300">{offlineCount}</div>
                <div className="text-[10px] text-slate-300">Offline Packs</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Access Tiles */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          {
            tab: 'create' as AppTab,
            title: 'AI Studio',
            sub: 'PDF, Notes, Topic',
            icon: Sparkles,
            accent: 'bg-indigo-50 text-indigo-600 border-indigo-100',
          },
          {
            tab: 'offline' as AppTab,
            title: 'Offline Vault',
            sub: `${offlineCount} saved packs`,
            icon: HardDriveDownload,
            accent: 'bg-emerald-50 text-emerald-600 border-emerald-100',
          },
          {
            tab: 'audio' as AppTab,
            title: 'Audio Mode',
            sub: 'Listen hands-free',
            icon: Headphones,
            accent: 'bg-amber-50 text-amber-600 border-amber-100',
          },
          {
            tab: 'alerts' as AppTab,
            title: 'Stop Radar',
            sub: 'GPS, Timer, Demo',
            icon: BellRing,
            accent: 'bg-rose-50 text-rose-600 border-rose-100',
          },
          {
            tab: 'progress' as AppTab,
            title: 'Progress',
            sub: `${progress.commuteMinutesLogged}m studied`,
            icon: BarChart3,
            accent: 'bg-sky-50 text-sky-600 border-sky-100',
          },
        ].map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.tab}
              onClick={() => onNavigate(tile.tab)}
              className="group bg-white hover:bg-slate-50/90 border border-slate-200/90 rounded-2xl p-3 sm:p-3.5 text-left shadow-xs hover:shadow-md transition-all flex items-center gap-2.5 sm:gap-3 cursor-pointer"
            >
              <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 ${tile.accent}`}>
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-[#0f2942] truncate">
                  {tile.title}
                </div>
                <div className="text-[11px] sm:text-xs text-slate-500 truncate">{tile.sub}</div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Study Packs Library */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Your Commute Study Packs</h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Pick a pack matching your travel time, goal, and preferred language.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by goal"
              value={goalFilter}
              onChange={(e) => setGoalFilter(e.target.value as 'all' | LearningGoal)}
              className="text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="all">All Goals</option>
              <option value="exam">Exam Prep</option>
              <option value="coding">Coding</option>
              <option value="aptitude">Aptitude</option>
              <option value="interview">Interview Prep</option>
            </select>

            <select
              aria-label="Filter by language"
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value as 'all' | Language)}
              className="text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value="all">All Languages</option>
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="mr">Marathi (मराठी)</option>
            </select>
          </div>
        </div>

        {filteredPacks.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-700">No study packs match those filters yet.</p>
            <button
              onClick={() => onNavigate('create')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0f2942] text-white text-sm font-semibold"
            >
              <Sparkles className="w-4 h-4 text-amber-400" /> Generate one now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPacks.map((pack) => {
              const goalMeta = GOAL_LABELS[pack.goal];
              const langMeta = LANGUAGE_LABELS[pack.language];
              const completedLessons = pack.lessons.filter((l) => l.completed).length;
              const pct = pack.lessons.length > 0 ? Math.round((completedLessons / pack.lessons.length) * 100) : 0;

              return (
                <article
                  key={pack.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${goalMeta.bg} ${goalMeta.color}`}>
                          {goalMeta.short}
                        </span>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {langMeta.native}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          <Clock className="w-3 h-3" /> {pack.commuteMinutes}m
                        </span>
                      </div>

                      {pack.savedOffline && (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0"
                          title="Available offline"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Offline
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-bold text-base sm:text-lg text-slate-900 leading-snug">{pack.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-500 mt-1 line-clamp-2">{pack.subtitle}</p>
                    </div>

                    {/* Progress bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>
                          {completedLessons}/{pack.lessons.length} lessons • {pack.flashcards.length} cards • {pack.quiz.length} quiz
                        </span>
                        <span className="font-semibold text-slate-700">{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0f2942] to-emerald-500 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => onOpenPack(pack, 'lessons')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0f2942] hover:bg-[#183b5d] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Study Pack</span>
                    </button>
                    <button
                      onClick={() => onOpenAudioPack(pack)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                      title="Listen in Audio-First Mode"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Listen</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

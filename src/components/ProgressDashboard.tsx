import React from 'react';
import { Flame, CheckCircle2, Layers, Award, Clock, TrendingUp } from 'lucide-react';
import type { ProgressStats, StudyPack } from '../types';
import { GOAL_LABELS } from '../data/starterPacks';

interface ProgressDashboardProps {
  progress: ProgressStats;
  packs: StudyPack[];
  onOpenPack: (pack: StudyPack) => void;
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({ progress, packs, onOpenPack }) => {
  const avgScore =
    progress.totalQuestionsSum > 0
      ? Math.round((progress.totalScoreSum / progress.totalQuestionsSum) * 100)
      : 0;

  // Last 7 days bar chart data
  const days: Array<{ label: string; minutes: number; iso: string }> = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString(undefined, { weekday: 'short' });
    days.push({ label, minutes: progress.dailyActivity[iso] || 0, iso });
  }
  const maxMinutes = Math.max(30, ...days.map((d) => d.minutes));

  const totalMasteredCards = packs.reduce(
    (sum, p) => sum + p.flashcards.filter((f) => f.mastered).length,
    0
  );
  const totalCards = packs.reduce((sum, p) => sum + p.flashcards.length, 0);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Learning Progress Dashboard</h1>
        <p className="text-sm text-slate-500">
          See how every bus, metro, and train ride compounds into lasting knowledge.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: 'Learning Streak',
            value: `${progress.streakDays} Days`,
            sub: 'Keep riding & revising',
            icon: Flame,
            color: 'text-amber-600 bg-amber-50 border-amber-200',
          },
          {
            label: 'Lessons Completed',
            value: String(progress.totalLessonsCompleted),
            sub: `${progress.commuteMinutesLogged} commute mins`,
            icon: CheckCircle2,
            color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
          },
          {
            label: 'Quiz Accuracy',
            value: `${avgScore}%`,
            sub: `${progress.quizzesTaken} quizzes completed`,
            icon: Award,
            color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
          },
          {
            label: 'Flashcards Reviewed',
            value: String(progress.totalFlashcardsReviewed),
            sub: `${totalMasteredCards}/${totalCards} mastered`,
            icon: Layers,
            color: 'text-rose-600 bg-rose-50 border-rose-200',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${kpi.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-slate-900">{kpi.value}</div>
              <div className="text-xs text-slate-500">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Weekly Activity Bar Chart + Goal Mastery */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Weekly Commute Study Minutes</span>
            </h2>
            <span className="text-xs font-semibold text-slate-500">Last 7 days</span>
          </div>

          <div className="h-48 flex items-end justify-between gap-2 sm:gap-4 pt-4">
            {days.map((d) => {
              const heightPct = Math.round((d.minutes / maxMinutes) * 100);
              return (
                <div key={d.iso} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-600">{d.minutes}m</span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end bg-slate-100 rounded-xl overflow-hidden">
                    <div
                      className="w-full rounded-t-xl bg-gradient-to-t from-[#0f2942] to-amber-400 transition-all duration-500"
                      style={{ height: `${Math.max(6, heightPct)}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-500">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pack Breakdown */}
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-base text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Study Pack Completion</span>
          </h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {packs.map((pack) => {
              const done = pack.lessons.filter((l) => l.completed).length;
              const pct = pack.lessons.length > 0 ? Math.round((done / pack.lessons.length) * 100) : 0;
              return (
                <button
                  key={pack.id}
                  onClick={() => onOpenPack(pack)}
                  className="w-full text-left p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200/70 space-y-1.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">{pack.title}</span>
                    <span className="text-xs font-bold text-[#0f2942]">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{GOAL_LABELS[pack.goal].short}</span>
                    <span>
                      {pack.quizScores.length > 0
                        ? `Last quiz: ${pack.quizScores[pack.quizScores.length - 1]}%`
                        : 'Quiz pending'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

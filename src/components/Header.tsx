import React from 'react';
import {
  Compass,
  Wifi,
  WifiOff,
  Flame,
  Settings,
  Navigation,
  Sparkles,
  Home,
  PlusCircle,
  Headphones,
  BellRing,
  HardDriveDownload,
  BarChart3,
} from 'lucide-react';
import type { ActiveJourney, AppTab } from '../types';
import { formatDistance } from '../services/geo';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isOnline: boolean;
  simulatedOffline: boolean;
  onToggleSimulatedOffline: () => void;
  streakDays: number;
  activeJourney: ActiveJourney | null;
  hasGeminiKey: boolean;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'create', label: 'AI Studio', icon: PlusCircle },
  { id: 'audio', label: 'Audio', icon: Headphones },
  { id: 'alerts', label: 'Alerts', icon: BellRing },
  { id: 'offline', label: 'Offline', icon: HardDriveDownload },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  isOnline,
  simulatedOffline,
  onToggleSimulatedOffline,
  streakDays,
  activeJourney,
  hasGeminiKey,
  onOpenSettings,
}) => {
  const effectiveOnline = isOnline && !simulatedOffline;

  return (
    <header className="sticky top-0 z-40 bg-[#0f2942] text-white shadow-md border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-3 text-left group focus:outline-none"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-[#0f2942] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
            <Compass className="w-6 h-6 stroke-[2.3]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight leading-none">SafarStudy</span>
              {hasGeminiKey && (
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider bg-sky-400/20 text-sky-200 border border-sky-300/30 px-1.5 py-0.5 rounded-full">
                  <Sparkles className="w-2.5 h-2.5" /> Gemini
                </span>
              )}
            </div>
            <p className="text-[11px] text-amber-200/90 leading-tight mt-0.5">
              Every journey is a learning opportunity.
            </p>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id || (activeTab === 'study' && item.id === 'home');
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-amber-400 text-[#0f2942] shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Status pills */}
        <div className="flex items-center gap-2">
          {activeJourney && (
            <button
              onClick={() => onSelectTab('alerts')}
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                activeJourney.alertTriggered
                  ? 'bg-rose-500 text-white border-rose-300 animate-pulse'
                  : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30 hover:bg-emerald-500/30'
              }`}
              title="View active destination alert"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span className="max-w-[110px] truncate">{activeJourney.destination.name}</span>
              {activeJourney.mode === 'gps' && activeJourney.distanceMeters !== undefined && (
                <span className="opacity-90">({formatDistance(activeJourney.distanceMeters)})</span>
              )}
              {activeJourney.mode === 'timer' && (
                <span>
                  ({Math.floor(activeJourney.timerRemainingSec / 60)}:
                  {String(activeJourney.timerRemainingSec % 60).padStart(2, '0')})
                </span>
              )}
              {activeJourney.mode === 'demo' && <span>({Math.round(activeJourney.demoProgress)}%)</span>}
            </button>
          )}

          <button
            onClick={onToggleSimulatedOffline}
            title={
              simulatedOffline
                ? 'Simulated Offline Mode active (click to go back online)'
                : isOnline
                ? 'Online — click to test Offline Mode'
                : 'Device is offline'
            }
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
              effectiveOnline
                ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30 hover:bg-emerald-500/25'
                : 'bg-amber-500/20 text-amber-200 border-amber-400/40 hover:bg-amber-500/30'
            }`}
          >
            {effectiveOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{effectiveOnline ? 'Online' : 'Offline Mode'}</span>
          </button>

          <button
            onClick={() => onSelectTab('progress')}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/30 hover:bg-amber-400/25"
            title="Learning streak"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>{streakDays}d</span>
          </button>

          <button
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

import React from 'react';
import { Home, PlusCircle, Headphones, BellRing, HardDriveDownload, BarChart3 } from 'lucide-react';
import type { AppTab } from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  hasActiveAlert: boolean;
}

const ITEMS: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'create', label: 'Create', icon: PlusCircle },
  { id: 'audio', label: 'Audio', icon: Headphones },
  { id: 'alerts', label: 'Alerts', icon: BellRing },
  { id: 'offline', label: 'Offline', icon: HardDriveDownload },
  { id: 'progress', label: 'Stats', icon: BarChart3 },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab, hasActiveAlert }) => {
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,41,66,0.08)]">
      <div className="max-w-xl mx-auto grid grid-cols-6 gap-1 py-1.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id || (activeTab === 'study' && item.id === 'home');
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-all ${
                active ? 'text-[#0f2942] bg-amber-100/80' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4] text-amber-600' : ''}`} />
                {item.id === 'alerts' && hasActiveAlert && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                )}
              </div>
              <span className="mt-0.5 leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

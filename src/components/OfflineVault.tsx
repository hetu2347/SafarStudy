import React, { useState } from 'react';
import {
  HardDriveDownload,
  WifiOff,
  BookOpen,
  Headphones,
  Trash2,
  CheckCircle2,
  CloudOff,
  Search,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { Language, StudyPack } from '../types';
import { GOAL_LABELS, LANGUAGE_LABELS } from '../data/starterPacks';

interface OfflineVaultProps {
  packs: StudyPack[];
  simulatedOffline: boolean;
  effectiveOnline: boolean;
  onToggleSimulatedOffline: () => void;
  onOpenPack: (pack: StudyPack) => void;
  onOpenAudio: (pack: StudyPack) => void;
  onToggleOffline: (packId: string) => void;
  onQuickSaveConceptOffline: (topic: string, language: Language) => Promise<void>;
}

export const OfflineVault: React.FC<OfflineVaultProps> = ({
  packs,
  simulatedOffline,
  effectiveOnline,
  onToggleSimulatedOffline,
  onOpenPack,
  onOpenAudio,
  onToggleOffline,
  onQuickSaveConceptOffline,
}) => {
  const [searchTopic, setSearchTopic] = useState('');
  const [searchLang, setSearchLang] = useState<Language>('en');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const savedPacks = packs.filter((p) => p.savedOffline);
  const unsavedPacks = packs.filter((p) => !p.savedOffline);

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTopic.trim()) return;
    setSaving(true);
    setSaveError(null);
    setSavedNotice(null);
    try {
      await onQuickSaveConceptOffline(searchTopic.trim(), searchLang);
      setSavedNotice(`Saved "${searchTopic.trim()}" (${LANGUAGE_LABELS[searchLang].native}) to your Offline Pack!`);
      setSearchTopic('');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save concept offline.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Offline Study Pack Vault</h1>
          <p className="text-sm text-slate-500">
            Search any concept to save it offline, or manage packs cached locally in IndexedDB.
          </p>
        </div>

        <button
          onClick={onToggleSimulatedOffline}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-colors self-start cursor-pointer ${
            simulatedOffline
              ? 'bg-amber-400 text-[#0f2942] border-amber-500'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <WifiOff className="w-4 h-4" />
          <span>{simulatedOffline ? 'Exit Offline Test Mode' : 'Test Offline Mode'}</span>
        </button>
      </div>

      {/* Manually Search & Save Concept for Offline Pack */}
      <form
        onSubmit={handleQuickSave}
        className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <Search className="w-4 h-4 text-amber-600" />
            <span>Search Any Concept &amp; Save to Offline Pack</span>
          </h2>
          {!effectiveOnline && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
              Offline (cached bank only)
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={searchTopic}
            onChange={(e) => setSearchTopic(e.target.value)}
            placeholder="Type any concept (e.g. Newton's Laws, GST, Binary Search, Recursion)..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
          />

          <select
            aria-label="Language for saved offline concept"
            value={searchLang}
            onChange={(e) => setSearchLang(e.target.value as Language)}
            className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold bg-white"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="mr">मराठी (Marathi)</option>
          </select>

          <button
            type="submit"
            disabled={saving || !searchTopic.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0f2942] hover:bg-[#173b5d] disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer shrink-0"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
            ) : (
              <HardDriveDownload className="w-4 h-4 text-amber-400" />
            )}
            <span>{saving ? 'Saving...' : 'Search & Save Offline'}</span>
          </button>
        </div>

        {savedNotice && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        {saveError && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}
      </form>

      {/* Offline Status Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-emerald-700 to-teal-700 text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <HardDriveDownload className="w-6 h-6 text-emerald-200" />
          </div>
          <div>
            <div className="font-extrabold text-lg">{savedPacks.length} Packs Cached Offline</div>
            <div className="text-xs sm:text-sm text-emerald-100">
              Service Worker + IndexedDB active. All saved packs work in tunnels, flights, and low-network zones.
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 text-xs font-bold self-start sm:self-center">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Ready for Travel
        </span>
      </div>

      {/* Saved Offline List */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Available Without Internet ({savedPacks.length})
        </h2>

        {savedPacks.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-sm text-slate-500">
            No packs saved offline yet. Search a concept above or tap &quot;Save Offline&quot; on any pack below.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedPacks.map((pack) => (
              <div key={pack.id} className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                      <span>{GOAL_LABELS[pack.goal].short}</span>
                      <span>•</span>
                      <span>{LANGUAGE_LABELS[pack.language].native}</span>
                      <span>•</span>
                      <span>{pack.commuteMinutes}m</span>
                    </div>
                    <h3 className="font-bold text-base text-slate-900 mt-0.5">{pack.title}</h3>
                  </div>
                  <button
                    onClick={() => onToggleOffline(pack.id)}
                    title="Remove from offline vault"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-500">
                  {pack.lessons.length} lessons • {pack.flashcards.length} flashcards • {pack.quiz.length} quiz questions
                </p>

                <div className="flex gap-2">
                  <button
                    onClick={() => onOpenPack(pack)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#0f2942] text-white text-xs font-bold cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> Open
                  </button>
                  <button
                    onClick={() => onOpenAudio(pack)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold cursor-pointer"
                  >
                    <Headphones className="w-3.5 h-3.5" /> Listen
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {unsavedPacks.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Not Saved Offline Yet ({unsavedPacks.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {unsavedPacks.map((pack) => (
              <div
                key={pack.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-900 truncate">{pack.title}</div>
                  <div className="text-xs text-slate-500">
                    {GOAL_LABELS[pack.goal].short} • {pack.commuteMinutes}m
                  </div>
                </div>
                <button
                  onClick={() => onToggleOffline(pack.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold shrink-0 cursor-pointer"
                >
                  <CloudOff className="w-3.5 h-3.5" /> Save Offline
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

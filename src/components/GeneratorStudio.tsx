import React, { useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Type,
  Upload,
  Sparkles,
  Clock,
  Languages,
  Target,
  CheckCircle2,
  AlertCircle,
  Loader2,
  KeyRound,
} from 'lucide-react';
import type { CommuteDuration, InputMode, Language, LearningGoal, StudyPack } from '../types';
import { GOAL_LABELS, LANGUAGE_LABELS } from '../data/starterPacks';
import { generateStudyPack } from '../services/gemini';
import { saveUploadedFile } from '../services/db';

interface GeneratorStudioProps {
  apiKey: string;
  model: string;
  effectiveOnline: boolean;
  autoSaveOffline: boolean;
  initialTopic?: string;
  onSaveApiKey: (key: string) => void;
  onPackCreated: (pack: StudyPack) => void;
  onOpenSettings: () => void;
}

const DURATIONS: CommuteDuration[] = [10, 15, 20, 30, 45];

const TOPIC_SUGGESTIONS: Record<LearningGoal, string[]> = {
  exam: ['Photosynthesis', 'Indian Constitution: Preamble & Parliament', 'Thermodynamics'],
  coding: ['Binary Search', 'Dynamic Programming & Knapsack', 'SQL Joins & Indexing'],
  aptitude: ['Percentages, Profit & Loss', 'Permutations and combinations', 'Probability'],
  interview: ['System Design: Caching & Load Balancing', 'OS Deadlocks & Concurrency', 'REST vs GraphQL'],
};

export const GeneratorStudio: React.FC<GeneratorStudioProps> = ({
  apiKey,
  model,
  effectiveOnline,
  autoSaveOffline,
  initialTopic = '',
  onSaveApiKey,
  onPackCreated,
  onOpenSettings,
}) => {
  const [sourceType, setSourceType] = useState<InputMode>('topic');
  const [topic, setTopic] = useState(initialTopic);
  const [quickKey, setQuickKey] = useState('');
  const [showKeyConnect, setShowKeyConnect] = useState(false);

  React.useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
      setSourceType('topic');
    }
  }, [initialTopic]);
  const [notesText, setNotesText] = useState('');
  const [goal, setGoal] = useState<LearningGoal>('coding');
  const [language, setLanguage] = useState<Language>('en');
  const [commuteMinutes, setCommuteMinutes] = useState<CommuteDuration>(15);
  const [saveOffline, setSaveOffline] = useState(autoSaveOffline);

  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [selectedFileMime, setSelectedFileMime] = useState<string>('');
  const [selectedFileBase64, setSelectedFileBase64] = useState<string>('');
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (file.size > 12 * 1024 * 1024) {
      setError('Please pick a file under 12 MB for fast commute processing.');
      return;
    }

    setSelectedFileName(file.name);
    setSelectedFileMime(file.type || (sourceType === 'pdf' ? 'application/pdf' : 'image/png'));

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(',')[1] || '';
      setSelectedFileBase64(base64);
      if (file.type.startsWith('image/')) {
        setImagePreviewUrl(dataUrl);
      } else {
        setImagePreviewUrl('');
      }
      if (!topic.trim()) {
        setTopic(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      }
      await saveUploadedFile({
        id: `file-${Date.now()}`,
        name: file.name,
        mimeType: file.type,
        size: file.size,
        dataUrl,
        createdAt: Date.now(),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (sourceType === 'topic' && !topic.trim()) {
      setError('Please enter a topic or pick one of the quick suggestions.');
      return;
    }
    if ((sourceType === 'pdf' || sourceType === 'notes') && !selectedFileBase64 && !notesText.trim() && !topic.trim()) {
      setError('Please upload a PDF/note image or describe the material.');
      return;
    }

    setLoading(true);
    try {
      const pack = await generateStudyPack({
        topic: topic.trim() || selectedFileName || 'Commute Study Topic',
        goal,
        language,
        commuteMinutes,
        sourceType,
        fileName: selectedFileName || undefined,
        fileMimeType: selectedFileMime || undefined,
        fileBase64: selectedFileBase64 || undefined,
        extractedNotesText: notesText.trim() || undefined,
        apiKey: effectiveOnline ? apiKey : undefined,
        model,
        allowOnlineKnowledge: effectiveOnline,
      });
      pack.savedOffline = saveOffline;
      onPackCreated(pack);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message}. Tip: Verify your Gemini API key in Settings or clear it to use Offline Mode.`
          : 'Failed to generate study pack.'
      );
    } finally {
      setLoading(false);
    }
  };

  const usingLiveGemini = Boolean(apiKey.trim()) && effectiveOnline;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">AI Commute Study Studio</h1>
          <p className="text-sm text-slate-500">
            Upload PDFs, handwritten notes, or a topic to craft a personalized journey pack.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (usingLiveGemini ? onOpenSettings() : setShowKeyConnect((v) => !v))}
          className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors self-start cursor-pointer ${
            usingLiveGemini
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>
            {usingLiveGemini
              ? `Gemini Connected (${model})`
              : 'Connect Gemini API Key'}
          </span>
        </button>
      </div>

      {!apiKey.trim() && (showKeyConnect || !effectiveOnline) && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 text-xs text-amber-950">
            <span className="font-bold">Connect Gemini AI for unlimited concept search &amp; custom quizzes: </span>
            Paste your Gemini API key (saved locally in your browser). Without a key, online topics use the open Knowledge Engine.
          </div>
          <div className="flex gap-2">
            <input
              type="password"
              value={quickKey}
              onChange={(e) => setQuickKey(e.target.value)}
              placeholder="Paste AQ... or AIza... Gemini key"
              className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs w-48 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="button"
              onClick={() => {
                if (quickKey.trim()) {
                  onSaveApiKey(quickKey.trim());
                  setQuickKey('');
                  setShowKeyConnect(false);
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-[#0f2942] text-white text-xs font-bold cursor-pointer"
            >
              Connect
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleGenerate} className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-xs space-y-6">
        {/* Step 1: Input Source */}
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
            1. Choose Study Material
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'topic' as InputMode, label: 'Enter Topic', icon: Type },
              { id: 'pdf' as InputMode, label: 'Upload PDF', icon: FileText },
              { id: 'notes' as InputMode, label: 'Handwritten Notes', icon: ImageIcon },
            ].map((m) => {
              const Icon = m.icon;
              const active = sourceType === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSourceType(m.id);
                    setError(null);
                  }}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-3 rounded-2xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0f2942] text-white border-[#0f2942] shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-slate-500'}`} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {sourceType !== 'topic' && (
            <div className="space-y-3 pt-1">
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-amber-400 rounded-2xl p-5 bg-slate-50/70 cursor-pointer transition-colors">
                <Upload className="w-7 h-7 text-amber-600 mb-2" />
                <span className="text-sm font-semibold text-slate-800">
                  {selectedFileName
                    ? `Selected: ${selectedFileName}`
                    : sourceType === 'pdf'
                    ? 'Click to upload PDF notes or textbook chapter'
                    : 'Click to upload photo/scan of handwritten notes'}
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  {sourceType === 'pdf' ? 'Supports .pdf (saved locally for offline study)' : 'Supports .jpg, .png, .webp'}
                </span>
                <input
                  type="file"
                  accept={sourceType === 'pdf' ? 'application/pdf,.pdf' : 'image/*'}
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {imagePreviewUrl && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <img src={imagePreviewUrl} alt="Handwritten note preview" className="w-16 h-16 object-cover rounded-lg border" />
                  <div className="text-xs text-slate-600">
                    <div className="font-semibold text-slate-800">{selectedFileName}</div>
                    <div>Ready for multimodal Gemini OCR & summarization.</div>
                  </div>
                </div>
              )}

              <textarea
                rows={2}
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
                placeholder="Optional: paste key bullet points or highlight what to emphasize..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          )}

          <div className="space-y-2">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={
                sourceType === 'topic'
                  ? 'e.g., Dynamic Programming Knapsack, Indian Polity Article 356, Ratio & Proportion...'
                  : 'Give this upload a clear title or topic focus...'
              }
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            {sourceType === 'topic' && (
              <div className="flex flex-wrap gap-1.5">
                {TOPIC_SUGGESTIONS[goal].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTopic(s)}
                    className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 transition-colors cursor-pointer"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Learning Goal */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <Target className="w-3.5 h-3.5" /> 2. Learning Goal
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(['exam', 'coding', 'aptitude', 'interview'] as LearningGoal[]).map((g) => {
              const meta = GOAL_LABELS[g];
              const active = goal === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#0f2942] bg-[#0f2942]/5 ring-2 ring-[#0f2942]/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="font-bold text-xs sm:text-sm text-slate-900">{meta.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{meta.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Duration & Language */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Clock className="w-3.5 h-3.5" /> 3. Commute Duration
            </label>
            <div className="flex flex-wrap gap-2">
              {DURATIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setCommuteMinutes(d)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    commuteMinutes === d
                      ? 'bg-amber-400 text-[#0f2942] border-amber-500 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {d} min
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Languages className="w-3.5 h-3.5" /> 4. Preferred Language
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['en', 'hi', 'mr'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    language === lang
                      ? 'bg-[#0f2942] text-white border-[#0f2942]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div>{LANGUAGE_LABELS[lang].native}</div>
                  <div className="text-[10px] opacity-75 font-normal">{LANGUAGE_LABELS[lang].name}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Save Offline Option */}
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <div className="text-xs sm:text-sm font-bold text-emerald-950">Save automatically for Offline Mode</div>
              <div className="text-[11px] text-emerald-800">
                Stores lessons, flashcards, and quizzes in IndexedDB for underground metro rides.
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={saveOffline}
            onChange={(e) => setSaveOffline(e.target.checked)}
            className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#0f2942] to-[#1d4b75] hover:from-[#153657] hover:to-[#24598a] disabled:opacity-60 text-white font-bold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
              <span>Crafting your {commuteMinutes}-min {LANGUAGE_LABELS[language].name} study pack...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 text-amber-400" />
              <span>
                {usingLiveGemini ? 'Generate with Gemini AI' : 'Generate Commute Study Pack'}
              </span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};

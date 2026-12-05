import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  Volume2,
  VolumeX,
  Trash2,
  KeyRound,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import type { Language, StudyPack } from '../types';
import { LANGUAGE_LABELS } from '../data/starterPacks';
import { askGeminiAssistant, type AssistantTurn } from '../services/gemini';
import { speakText, stopSpeaking } from '../services/audio';

interface GeminiAssistantProps {
  apiKey: string;
  model: string;
  effectiveOnline: boolean;
  activePack: StudyPack | null;
  speechRate: number;
  onSaveApiKey: (key: string) => void;
}

interface ChatMessage extends AssistantTurn {
  id: string;
  usedGemini?: boolean;
}

/** Lightweight safe inline formatter for **bold** and `code` inside assistant bubbles */
function renderFormattedText(text: string): React.ReactNode {
  const blocks = text.split(/(```[\s\S]*?```)/g);
  return blocks.map((block, bIdx) => {
    if (block.startsWith('```') && block.endsWith('```')) {
      const code = block.replace(/^```[a-zA-Z0-9]*\n?/, '').replace(/```$/, '');
      return (
        <pre
          key={bIdx}
          className="my-2 p-2.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto"
        >
          <code>{code}</code>
        </pre>
      );
    }

    const parts = block.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <span key={bIdx}>
        {parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="font-bold text-slate-900">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={pIdx}
                className="px-1 py-0.5 rounded bg-slate-100 text-[#0f2942] font-mono text-[11px]"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <React.Fragment key={pIdx}>{part}</React.Fragment>;
        })}
      </span>
    );
  });
}

export const GeminiAssistant: React.FC<GeminiAssistantProps> = ({
  apiKey,
  model,
  effectiveOnline,
  activePack,
  speechRate,
  onSaveApiKey,
}) => {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Language>(activePack?.language || 'en');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [showKeyBox, setShowKeyBox] = useState(!apiKey.trim());
  const [keyDraft, setKeyDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! Ask me anything—concepts, coding, math, exam prep, or general questions in English, हिन्दी, or मराठी.',
      usedGemini: Boolean(apiKey.trim()),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const hasKey = Boolean(apiKey.trim());

  useEffect(() => {
    if (hasKey) {
      setShowKeyBox(false);
    }
  }, [hasKey]);

  useEffect(() => {
    if (activePack?.language) {
      setLang(activePack.language);
    }
  }, [activePack?.id, activePack?.language]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const quickPrompts = activePack
    ? [
        `Explain ${activePack.title} simply`,
        `Give me a real-world example of ${activePack.title}`,
        `Quiz me with 1 hard question on ${activePack.title}`,
      ]
    : [
        'Explain Binary Search with time complexity',
        'Difference between REST and GraphQL',
        'What are the Laws of Thermodynamics?',
      ];

  const handleSend = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!promptText) setInput('');
    setLoading(true);

    try {
      const res = await askGeminiAssistant({
        question: q,
        history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        language: lang,
        activePack,
        apiKey,
        model,
        effectiveOnline,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.answer,
          usedGemini: res.usedGemini,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text:
            err instanceof Error
              ? `Error: ${err.message}`
              : 'Could not get an answer right now. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = (msg: ChatMessage) => {
    if (speakingMsgId === msg.id) {
      stopSpeaking();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    speakText(msg.text.replace(/[*`#]/g, ''), {
      language: lang,
      rate: speechRate,
      onEnd: () => setSpeakingMsgId((cur) => (cur === msg.id ? null : cur)),
      onError: () => setSpeakingMsgId(null),
    });
  };

  return (
    <div className="fixed right-4 bottom-20 lg:bottom-6 z-40 flex flex-col items-end gap-3">
      {/* Chat Drawer */}
      {open && (
        <section
          aria-label="Ask AI Assistant"
          className="w-[calc(100vw-2rem)] sm:w-[400px] max-h-[74vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0f2942] to-[#1a4369] text-white px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-400 text-[#0f2942] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm leading-tight flex items-center gap-1.5">
                  <span>Ask</span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      hasKey && effectiveOnline ? 'bg-emerald-400' : 'bg-amber-300'
                    }`}
                    title={hasKey ? 'Gemini Direct Connected' : 'Connect Gemini Key for full AI'}
                  />
                </div>
                <div className="text-[11px] text-slate-200 truncate">
                  {activePack
                    ? `Context: ${activePack.title}`
                    : hasKey
                    ? `Connected • ${model}`
                    : 'Any question • Connect Gemini key'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <select
                aria-label="Assistant language"
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                className="bg-white/10 border border-white/20 rounded-lg px-1.5 py-1 text-[11px] font-semibold text-white"
              >
                <option value="en" className="text-slate-900">EN</option>
                <option value="hi" className="text-slate-900">हिन्दी</option>
                <option value="mr" className="text-slate-900">मराठी</option>
              </select>

              <button
                type="button"
                onClick={() => setShowKeyBox((v) => !v)}
                title={hasKey ? 'Update Gemini API Key' : 'Connect Gemini API Key'}
                className="p-1.5 rounded-lg hover:bg-white/15 text-amber-300 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setMessages([
                    {
                      id: 'welcome-reset',
                      role: 'assistant',
                      text: 'Chat cleared! Ask me any question.',
                      usedGemini: hasKey,
                    },
                  ]);
                }}
                title="Clear chat"
                className="p-1.5 rounded-lg hover:bg-white/15 text-slate-200 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setOpen(false);
                }}
                aria-label="Close Ask AI"
                className="p-1.5 rounded-lg hover:bg-white/15 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Direct Gemini API Key Connector */}
          {showKeyBox && (
            <div className="bg-amber-50 border-b border-amber-200 px-3.5 py-2.5 space-y-1.5">
              <div className="text-[11px] font-semibold text-amber-950">
                {hasKey
                  ? 'Gemini connected. Update key below if needed:'
                  : 'Connect Gemini API key for full ChatGPT/Gemini answers to every question:'}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  placeholder="Paste Gemini API key (AQ... or AIza...)"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (keyDraft.trim()) {
                      onSaveApiKey(keyDraft.trim());
                      setKeyDraft('');
                      setShowKeyBox(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0f2942] text-white text-xs font-bold cursor-pointer"
                >
                  Connect
                </button>
              </div>
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0f2942] text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-2xs'
                  }`}
                >
                  {m.role === 'assistant' ? renderFormattedText(m.text) : m.text}
                </div>

                {m.role === 'assistant' && (
                  <div className="flex items-center gap-2 mt-1 px-1">
                    <button
                      type="button"
                      onClick={() => handleSpeak(m)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0f2942] cursor-pointer"
                    >
                      {speakingMsgId === m.id ? (
                        <>
                          <VolumeX className="w-3 h-3 text-amber-600" /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3" /> Listen
                        </>
                      )}
                    </button>
                    {m.usedGemini && (
                      <span className="text-[10px] font-semibold text-emerald-600">Gemini</span>
                    )}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600" />
                <span>Thinking in {LANGUAGE_LABELS[lang].native}...</span>
              </div>
            )}
          </div>

          {/* Quick Suggestion Chips */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto no-scrollbar">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => handleSend(qp)}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 hover:bg-amber-100 text-slate-700 shrink-0 cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask any question (${LANGUAGE_LABELS[lang].native})...`}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
              className="p-2.5 rounded-xl bg-[#0f2942] hover:bg-[#173b5d] disabled:opacity-50 text-amber-400 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Bottom-Right Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close Ask assistant' : 'Open Ask assistant'}
        className="group inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#0f2942] to-[#1d4b75] hover:from-[#163858] hover:to-[#245a8c] text-white shadow-xl border border-amber-400/40 transition-all active:scale-95 cursor-pointer"
      >
        <div className="relative">
          {open ? (
            <X className="w-5 h-5 text-amber-300" />
          ) : (
            <Sparkles className="w-5 h-5 text-amber-400 group-hover:rotate-12 transition-transform" />
          )}
          <span
            className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
              hasKey && effectiveOnline ? 'bg-emerald-400' : 'bg-amber-300'
            }`}
          />
        </div>
        <span className="text-xs sm:text-sm font-bold tracking-tight">
          {open ? 'Close' : 'Ask'}
        </span>
        {!open && <MessageSquare className="w-3.5 h-3.5 text-slate-300 hidden sm:inline" />}
      </button>
    </div>
  );
};

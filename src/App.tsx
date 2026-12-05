import { useEffect, useRef, useState } from 'react';
import { BellRing, MapPin, X } from 'lucide-react';
import type {
  ActiveJourney,
  AlertSettings,
  AppSettings,
  AppTab,
  DestinationPreset,
  ProgressStats,
  StudyPack,
} from './types';
import {
  DEFAULT_ALERT_SETTINGS,
  DEFAULT_PROGRESS,
  DEFAULT_SETTINGS,
  DESTINATION_PRESETS,
} from './data/starterPacks';
import {
  deletePack,
  loadAlertSettings,
  loadCustomDestinations,
  loadPacks,
  loadProgress,
  loadSettings,
  resetDemoData,
  saveAlertSettings,
  saveCustomDestinations,
  savePack,
  saveProgress,
  saveSettings,
} from './services/db';
import { formatGeolocationError, haversineMeters, isGeolocationSupported } from './services/geo';
import { generateFreshQuizQuestions, generateStudyPack } from './services/gemini';
import { translateStudyPack } from './services/translate';
import { playTransitChime, triggerBrowserNotification, triggerVibration } from './services/audio';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HomeDashboard } from './components/HomeDashboard';
import { GeneratorStudio } from './components/GeneratorStudio';
import { StudyPlayer } from './components/StudyPlayer';
import { AudioCenter } from './components/AudioCenter';
import { DestinationAlerts } from './components/DestinationAlerts';
import { OfflineVault } from './components/OfflineVault';
import { ProgressDashboard } from './components/ProgressDashboard';
import { SettingsModal } from './components/SettingsModal';
import { GeminiAssistant } from './components/GeminiAssistant';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [packs, setPacks] = useState<StudyPack[]>([]);
  const [activePackId, setActivePackId] = useState<string | null>(null);
  const [pendingTopic, setPendingTopic] = useState<string>('');
  const [studyInitialSection, setStudyInitialSection] = useState<'lessons' | 'flashcards' | 'quiz' | 'summary'>('lessons');
  const [audioInitialPackId, setAudioInitialPackId] = useState<string | undefined>(undefined);

  const [progress, setProgress] = useState<ProgressStats>(DEFAULT_PROGRESS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [alertSettings, setAlertSettings] = useState<AlertSettings>(DEFAULT_ALERT_SETTINGS);
  const [destinations, setDestinations] = useState<DestinationPreset[]>(DESTINATION_PRESETS);

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [activeJourney, setActiveJourney] = useState<ActiveJourney | null>(null);
  const [gpsRetryToken, setGpsRetryToken] = useState(0);
  const geoWatchRef = useRef<number | null>(null);

  const effectiveOnline = isOnline && !simulatedOffline;

  // Initial hydration from IndexedDB
  useEffect(() => {
    Promise.all([
      loadPacks(),
      loadProgress(),
      loadSettings(),
      loadAlertSettings(),
      loadCustomDestinations(),
    ]).then(([loadedPacks, loadedProgress, loadedSettings, loadedAlerts, loadedDests]) => {
      setPacks(loadedPacks);
      setProgress(loadedProgress);
      setSettings(loadedSettings);
      setAlertSettings(loadedAlerts);
      setDestinations(loadedDests);
    });
  }, []);

  // Online/offline listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Fire multi-modal arrival alert
  const fireArrivalAlert = (destName: string) => {
    if (alertSettings.sound) {
      playTransitChime('arrival');
    }
    if (alertSettings.vibration) {
      triggerVibration([350, 140, 350, 140, 500]);
    }
    if (alertSettings.notification) {
      triggerBrowserNotification(
        `Approaching ${destName}!`,
        'SafarStudy Alert: Wrap up your lesson and prepare to step off.'
      );
    }
  };

  // Active journey monitor (GPS / Timer / Demo)
  useEffect(() => {
    if (geoWatchRef.current !== null && isGeolocationSupported()) {
      navigator.geolocation.clearWatch(geoWatchRef.current);
      geoWatchRef.current = null;
    }

    if (!activeJourney) return;

    const startWatch = (highAccuracy: boolean) => {
      if (!isGeolocationSupported()) {
        setActiveJourney((prev) =>
          prev
            ? {
                ...prev,
                gpsStatus: 'error',
                gpsError: 'Geolocation is not supported in this browser.',
              }
            : null
        );
        return;
      }

      geoWatchRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setActiveJourney((prev) => {
            if (!prev) return null;
            const dist = haversineMeters(
              pos.coords.latitude,
              pos.coords.longitude,
              prev.destination.lat,
              prev.destination.lng
            );
            const shouldTrigger = !prev.alertTriggered && dist <= alertSettings.radiusMeters;
            if (shouldTrigger) {
              fireArrivalAlert(prev.destination.name);
            }
            return {
              ...prev,
              gpsStatus: 'locked',
              gpsError: undefined,
              gpsAccuracyMeters: Math.round(pos.coords.accuracy || 0),
              lastGpsUpdate: Date.now(),
              currentLat: pos.coords.latitude,
              currentLng: pos.coords.longitude,
              distanceMeters: dist,
              alertTriggered: prev.alertTriggered || shouldTrigger,
            };
          });
        },
        (err) => {
          // If high-accuracy GPS timed out or unavailable, fall back to Wi-Fi/network watchPosition
          if (highAccuracy && (err.code === 2 || err.code === 3)) {
            if (geoWatchRef.current !== null) {
              navigator.geolocation.clearWatch(geoWatchRef.current);
              geoWatchRef.current = null;
            }
            startWatch(false);
            return;
          }
          setActiveJourney((prev) =>
            prev
              ? {
                  ...prev,
                  gpsStatus: 'error',
                  gpsError: formatGeolocationError(err),
                }
              : null
          );
        },
        {
          enableHighAccuracy: highAccuracy,
          maximumAge: highAccuracy ? 10000 : 30000,
          timeout: highAccuracy ? 8000 : 15000,
        }
      );
    };

    if (activeJourney.mode === 'gps') {
      startWatch(true);
    }

    const interval = window.setInterval(() => {
      setActiveJourney((prev) => {
        if (!prev) return null;

        if (prev.mode === 'timer' && !prev.alertTriggered) {
          const nextSec = Math.max(0, prev.timerRemainingSec - 1);
          const trigger = nextSec === 0;
          if (trigger) fireArrivalAlert(prev.destination.name);
          return { ...prev, timerRemainingSec: nextSec, alertTriggered: prev.alertTriggered || trigger };
        }

        if (prev.mode === 'demo' && !prev.alertTriggered) {
          const nextPct = Math.min(100, prev.demoProgress + 5);
          const ratio = nextPct / 100;
          const simLat = prev.pickup.lat + (prev.destination.lat - prev.pickup.lat) * ratio;
          const simLng = prev.pickup.lng + (prev.destination.lng - prev.pickup.lng) * ratio;
          const simDist = haversineMeters(simLat, simLng, prev.destination.lat, prev.destination.lng);
          const trigger = nextPct >= 92 || simDist <= alertSettings.radiusMeters;
          if (trigger) fireArrivalAlert(prev.destination.name);
          return {
            ...prev,
            demoProgress: nextPct,
            currentLat: simLat,
            currentLng: simLng,
            distanceMeters: simDist,
            alertTriggered: prev.alertTriggered || trigger,
          };
        }

        return prev;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      if (geoWatchRef.current !== null && isGeolocationSupported()) {
        navigator.geolocation.clearWatch(geoWatchRef.current);
        geoWatchRef.current = null;
      }
    };
  }, [
    activeJourney?.startedAt,
    activeJourney?.mode,
    gpsRetryToken,
    alertSettings.radiusMeters,
    alertSettings.sound,
    alertSettings.vibration,
    alertSettings.notification,
  ]);

  // Helper to update daily streak & minutes
  const logStudyMinutes = async (minutes: number) => {
    const today = new Date().toISOString().slice(0, 10);
    setProgress((prev) => {
      const yesterdayDate = new Date();
      yesterdayDate.setDate(yesterdayDate.getDate() - 1);
      const yesterday = yesterdayDate.toISOString().slice(0, 10);

      let nextStreak = prev.streakDays;
      if (prev.lastStudyDate !== today) {
        nextStreak = prev.lastStudyDate === yesterday ? prev.streakDays + 1 : 1;
      }

      const next: ProgressStats = {
        ...prev,
        streakDays: nextStreak,
        lastStudyDate: today,
        commuteMinutesLogged: prev.commuteMinutesLogged + minutes,
        dailyActivity: {
          ...prev.dailyActivity,
          [today]: (prev.dailyActivity[today] || 0) + minutes,
        },
      };
      saveProgress(next);
      return next;
    });
  };

  const handlePackCreated = async (pack: StudyPack) => {
    await savePack(pack);
    setPacks((prev) => [pack, ...prev]);
    setActivePackId(pack.id);
    setStudyInitialSection('lessons');
    setActiveTab('study');
  };

  const handleToggleLessonComplete = async (packId: string, lessonId: string) => {
    let deltaCompleted = 0;
    let lessonMinutes = 5;
    const updated = packs.map((p) => {
      if (p.id !== packId) return p;
      const nextLessons = p.lessons.map((l) => {
        if (l.id !== lessonId) return l;
        deltaCompleted = l.completed ? -1 : 1;
        lessonMinutes = l.durationMinutes;
        return { ...l, completed: !l.completed };
      });
      const nextPack = { ...p, lessons: nextLessons };
      savePack(nextPack);
      return nextPack;
    });
    setPacks(updated);

    if (deltaCompleted !== 0) {
      setProgress((prev) => {
        const next = {
          ...prev,
          totalLessonsCompleted: Math.max(0, prev.totalLessonsCompleted + deltaCompleted),
        };
        saveProgress(next);
        return next;
      });
      if (deltaCompleted > 0) {
        logStudyMinutes(lessonMinutes);
      }
    }
  };

  const handleReviewFlashcard = async (packId: string, cardId: string, mastered: boolean) => {
    const updated = packs.map((p) => {
      if (p.id !== packId) return p;
      const nextCards = p.flashcards.map((c) =>
        c.id === cardId
          ? { ...c, mastered: mastered || c.mastered, reviewCount: c.reviewCount + 1 }
          : c
      );
      const nextPack = { ...p, flashcards: nextCards };
      savePack(nextPack);
      return nextPack;
    });
    setPacks(updated);

    setProgress((prev) => {
      const next = {
        ...prev,
        totalFlashcardsReviewed: prev.totalFlashcardsReviewed + 1,
      };
      saveProgress(next);
      return next;
    });
    logStudyMinutes(1);
  };

  const handleCompleteQuiz = async (packId: string, score: number, total: number) => {
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    const updated = packs.map((p) => {
      if (p.id !== packId) return p;
      const nextPack = { ...p, quizScores: [...p.quizScores, pct] };
      savePack(nextPack);
      return nextPack;
    });
    setPacks(updated);

    setProgress((prev) => {
      const next = {
        ...prev,
        quizzesTaken: prev.quizzesTaken + 1,
        totalScoreSum: prev.totalScoreSum + score,
        totalQuestionsSum: prev.totalQuestionsSum + total,
      };
      saveProgress(next);
      return next;
    });
    logStudyMinutes(3);
  };

  const handleToggleOffline = async (packId: string) => {
    const updated = packs.map((p) => {
      if (p.id !== packId) return p;
      const nextPack = { ...p, savedOffline: !p.savedOffline };
      savePack(nextPack);
      return nextPack;
    });
    setPacks(updated);
  };

  const handleDeletePack = async (packId: string) => {
    await deletePack(packId);
    setPacks((prev) => prev.filter((p) => p.id !== packId));
    if (activePackId === packId) {
      setActivePackId(null);
      setActiveTab('home');
    }
  };

  const activePack = packs.find((p) => p.id === activePackId) || packs[0] || null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeTab]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f9] pb-20 lg:pb-8">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOnline={isOnline}
        simulatedOffline={simulatedOffline}
        onToggleSimulatedOffline={() => setSimulatedOffline((v) => !v)}
        streakDays={progress.streakDays}
        activeJourney={activeJourney}
        hasGeminiKey={Boolean(settings.geminiApiKey.trim())}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5 sm:py-7">
        {activeTab === 'home' && (
          <HomeDashboard
            packs={packs}
            progress={progress}
            activeJourney={activeJourney}
            effectiveOnline={effectiveOnline}
            onNavigate={setActiveTab}
            onSearchConcept={(topic) => {
              setPendingTopic(topic);
              setActiveTab('create');
            }}
            onOpenPack={(pack, sec = 'lessons') => {
              setActivePackId(pack.id);
              setStudyInitialSection(sec);
              setActiveTab('study');
            }}
            onOpenAudioPack={(pack) => {
              setAudioInitialPackId(pack.id);
              setActiveTab('audio');
            }}
          />
        )}

        {activeTab === 'create' && (
          <GeneratorStudio
            apiKey={settings.geminiApiKey}
            model={settings.geminiModel}
            effectiveOnline={effectiveOnline}
            autoSaveOffline={settings.autoSaveOffline}
            initialTopic={pendingTopic}
            onSaveApiKey={(key) => {
              const next = { ...settings, geminiApiKey: key };
              setSettings(next);
              saveSettings(next);
            }}
            onPackCreated={(pack) => {
              setPendingTopic('');
              handlePackCreated(pack);
            }}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'study' && activePack && (
          <StudyPlayer
            pack={activePack}
            initialSection={studyInitialSection}
            speechRate={settings.speechRate}
            onBack={() => setActiveTab('home')}
            onToggleLessonComplete={handleToggleLessonComplete}
            onReviewFlashcard={handleReviewFlashcard}
            onCompleteQuiz={handleCompleteQuiz}
            onToggleOffline={handleToggleOffline}
            onDeletePack={handleDeletePack}
            onLaunchAudioMode={(pack) => {
              setAudioInitialPackId(pack.id);
              setActiveTab('audio');
            }}
            onGenerateFreshQuiz={async (pack) => {
              const newQuestions = await generateFreshQuizQuestions(
                pack,
                effectiveOnline ? settings.geminiApiKey : undefined,
                settings.geminiModel
              );
              const updated = packs.map((p) => {
                if (p.id !== pack.id) return p;
                const nextPack = { ...p, quiz: newQuestions };
                savePack(nextPack);
                return nextPack;
              });
              setPacks(updated);
            }}
            onTranslatePack={async (pack, targetLang) => {
              const translatedPack = await translateStudyPack(
                pack,
                targetLang,
                effectiveOnline ? settings.geminiApiKey : undefined,
                settings.geminiModel
              );
              await savePack(translatedPack);
              setPacks((prev) => prev.map((p) => (p.id === translatedPack.id ? translatedPack : p)));
            }}
          />
        )}

        {activeTab === 'audio' && (
          <AudioCenter
            packs={packs}
            initialPackId={audioInitialPackId}
            speechRate={settings.speechRate}
            onChangeSpeechRate={(rate) => {
              const next = { ...settings, speechRate: rate };
              setSettings(next);
              saveSettings(next);
            }}
            onMarkLessonComplete={handleToggleLessonComplete}
            onReviewFlashcard={handleReviewFlashcard}
          />
        )}

        {activeTab === 'alerts' && (
          <DestinationAlerts
            presets={destinations}
            alertSettings={alertSettings}
            activeJourney={activeJourney}
            effectiveOnline={effectiveOnline}
            onUpdateAlertSettings={(next) => {
              setAlertSettings(next);
              saveAlertSettings(next);
            }}
            onAddDestination={(dest) => {
              const exists = destinations.some(
                (d) =>
                  d.name.trim().toLowerCase() === dest.name.trim().toLowerCase() &&
                  haversineMeters(d.lat, d.lng, dest.lat, dest.lng) < 150
              );
              if (exists) return;
              const next = [dest, ...destinations];
              setDestinations(next);
              saveCustomDestinations(next);
            }}
            onStartJourney={(pickup, destination, mode, customMinutes) => {
              const totalRouteMeters = Math.max(
                1,
                haversineMeters(pickup.lat, pickup.lng, destination.lat, destination.lng)
              );
              const mins = customMinutes || destination.estimatedMinutes || alertSettings.fallbackTimerMinutes;
              setActiveJourney({
                pickup,
                destination,
                totalRouteMeters,
                mode,
                startedAt: Date.now(),
                alertTriggered: false,
                alertDismissed: false,
                gpsStatus: mode === 'gps' ? 'acquiring' : 'idle',
                distanceMeters: totalRouteMeters,
                demoProgress: 10,
                timerRemainingSec: mins * 60,
                totalTimerSec: mins * 60,
              });
            }}
            onStopJourney={() => setActiveJourney(null)}
            onSwitchToTimerFallback={() => {
              setActiveJourney((prev) =>
                prev
                  ? {
                      ...prev,
                      mode: 'timer',
                      gpsStatus: 'idle',
                      gpsError: undefined,
                      timerRemainingSec: alertSettings.fallbackTimerMinutes * 60,
                      totalTimerSec: alertSettings.fallbackTimerMinutes * 60,
                    }
                  : null
              );
            }}
            onRetryGps={() => {
              setActiveJourney((prev) =>
                prev ? { ...prev, gpsStatus: 'acquiring', gpsError: undefined } : null
              );
              setGpsRetryToken((n) => n + 1);
            }}
            onTriggerDemoArrivalNow={() => {
              if (!activeJourney) return;
              fireArrivalAlert(activeJourney.destination.name);
              setActiveJourney({
                ...activeJourney,
                demoProgress: 96,
                distanceMeters: Math.min(250, alertSettings.radiusMeters),
                alertTriggered: true,
                alertDismissed: false,
              });
            }}
          />
        )}

        {activeTab === 'offline' && (
          <OfflineVault
            packs={packs}
            simulatedOffline={simulatedOffline}
            effectiveOnline={effectiveOnline}
            onToggleSimulatedOffline={() => setSimulatedOffline((v) => !v)}
            onOpenPack={(pack) => {
              setActivePackId(pack.id);
              setStudyInitialSection('lessons');
              setActiveTab('study');
            }}
            onOpenAudio={(pack) => {
              setAudioInitialPackId(pack.id);
              setActiveTab('audio');
            }}
            onToggleOffline={handleToggleOffline}
            onQuickSaveConceptOffline={async (topic, language) => {
              const pack = await generateStudyPack({
                topic,
                goal: 'exam',
                language,
                commuteMinutes: 15,
                sourceType: 'topic',
                apiKey: effectiveOnline ? settings.geminiApiKey : undefined,
                model: settings.geminiModel,
                allowOnlineKnowledge: effectiveOnline,
              });
              pack.savedOffline = true;
              await savePack(pack);
              setPacks((prev) => [pack, ...prev]);
            }}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressDashboard
            progress={progress}
            packs={packs}
            onOpenPack={(pack) => {
              setActivePackId(pack.id);
              setStudyInitialSection('lessons');
              setActiveTab('study');
            }}
          />
        )}
      </main>

      {/* Prominent Arrival Alert Modal */}
      {activeJourney?.alertTriggered && !activeJourney.alertDismissed && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border-4 border-amber-400 space-y-5 text-center">
            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto animate-bounce">
              <BellRing className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-rose-600">
                Smart Destination Alert
              </div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Approaching {activeJourney.destination.name}!
              </h2>
              <p className="text-sm text-slate-600">
                Your progress is auto-saved offline. Gather your belongings and get ready to alight safely.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={() =>
                  setActiveJourney((prev) => (prev ? { ...prev, alertDismissed: true } : null))
                }
                className="flex-1 py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm cursor-pointer"
              >
                Keep Studying
              </button>
              <button
                onClick={() => setActiveJourney(null)}
                className="flex-1 py-3 px-4 rounded-2xl bg-[#0f2942] hover:bg-[#173a5c] text-white font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-amber-400" />
                <span>End Journey</span>
              </button>
            </div>
            <button
              onClick={() => setActiveJourney(null)}
              aria-label="Close alert"
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={(next) => {
            setSettings(next);
            saveSettings(next);
          }}
          onResetDemo={async () => {
            await resetDemoData();
            const [p, pr, al, ds] = await Promise.all([
              loadPacks(),
              loadProgress(),
              loadAlertSettings(),
              loadCustomDestinations(),
            ]);
            setPacks(p);
            setProgress(pr);
            setAlertSettings(al);
            setDestinations(ds);
            setActiveJourney(null);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <GeminiAssistant
        apiKey={settings.geminiApiKey}
        model={settings.geminiModel}
        effectiveOnline={effectiveOnline}
        activePack={activeTab === 'study' ? activePack : null}
        speechRate={settings.speechRate}
        onSaveApiKey={(key) => {
          const next = { ...settings, geminiApiKey: key };
          setSettings(next);
          saveSettings(next);
        }}
      />

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasActiveAlert={Boolean(activeJourney)}
      />
    </div>
  );
}

export default App;

export type LearningGoal = 'exam' | 'coding' | 'aptitude' | 'interview';
export type Language = 'en' | 'hi' | 'mr';
export type CommuteDuration = 10 | 15 | 20 | 30 | 45;
export type InputMode = 'topic' | 'pdf' | 'notes';
export type AppTab = 'home' | 'create' | 'study' | 'audio' | 'alerts' | 'offline' | 'progress';

export interface StudyLesson {
  id: string;
  title: string;
  durationMinutes: number;
  keyTakeaway: string;
  content: string;
  analogy: string;
  completed: boolean;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hint: string;
  mastered: boolean;
  reviewCount: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LocalizedPackContent {
  title: string;
  subtitle: string;
  summary: string;
  lessons: Array<{
    id: string;
    title: string;
    keyTakeaway: string;
    content: string;
    analogy: string;
  }>;
  flashcards: Array<{
    id: string;
    front: string;
    back: string;
    hint: string;
  }>;
  quiz: Array<{
    id: string;
    question: string;
    options: string[];
    explanation: string;
  }>;
}

export interface StudyPack {
  id: string;
  title: string;
  subtitle: string;
  topic: string;
  goal: LearningGoal;
  language: Language;
  commuteMinutes: CommuteDuration;
  sourceType: InputMode;
  sourceFileName?: string;
  createdAt: number;
  savedOffline: boolean;
  summary: string;
  lessons: StudyLesson[];
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  quizScores: number[];
  geminiPowered: boolean;
  translations?: Partial<Record<Language, LocalizedPackContent>>;
}

export interface DestinationPreset {
  id: string;
  name: string;
  line: string;
  city: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  estimatedMinutes: number;
}

export interface AlertSettings {
  sound: boolean;
  vibration: boolean;
  notification: boolean;
  radiusMeters: number;
  fallbackTimerMinutes: number;
}

export interface ActiveJourney {
  pickup: DestinationPreset;
  destination: DestinationPreset;
  totalRouteMeters: number;
  mode: 'gps' | 'timer' | 'demo';
  startedAt: number;
  alertTriggered: boolean;
  alertDismissed: boolean;
  gpsStatus: 'idle' | 'acquiring' | 'locked' | 'error';
  gpsAccuracyMeters?: number;
  gpsError?: string;
  lastGpsUpdate?: number;
  currentLat?: number;
  currentLng?: number;
  distanceMeters?: number;
  demoProgress: number; // 0 to 100
  timerRemainingSec: number;
  totalTimerSec: number;
}

export interface ProgressStats {
  totalLessonsCompleted: number;
  totalFlashcardsReviewed: number;
  quizzesTaken: number;
  totalScoreSum: number;
  totalQuestionsSum: number;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  commuteMinutesLogged: number;
  dailyActivity: Record<string, number>; // YYYY-MM-DD -> minutes
}

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: string;
  speechRate: number;
  autoSaveOffline: boolean;
}

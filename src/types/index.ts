export interface Definition {
  id: string;
  term: string;
  definition: string;
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
  createdAt: string;
  reviewCount: number;
  knownCount: number;
}

// Flashcard libre (type Quizlet), indÃ©pendante des dÃ©finitions des cours.
// front = recto, back = verso
export interface QuizFlashcard {
  id: string;
  front: string;
  back: string;
  starred?: boolean;
  createdAt: string;
}

export interface FlashcardProgress {
  definitionId: string;
  status: "known" | "review" | "unseen";
  reviewCount: number;
  lastReviewedAt: string | null;
}

// Progression de la Masking Method
export type MaskingLevel = 1 | 2 | 3;

export interface MaskingSession {
  id: string;
  level: MaskingLevel;
  date: string;
  successfulDefinitions: number;
  totalDefinitions: number;
  score: number;
}

// Progression par cours
export interface MaskingProgress {
  unlockedLevel: MaskingLevel;
  bestScores: {
    1: number | null;
    2: number | null;
    3: number | null;
  };
  sessions: MaskingSession[];
}

// Ancien type conservÃ© pour compatibilitÃ©
export interface MaskingExercise {
  id: string;
  title: string;
  hiddenWords: string[];
  createdAt: string;
  completed: boolean;
}

export interface Course {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;

  definitions: Definition[];
  flashcards: Flashcard[];
  maskingExercises: MaskingExercise[];

  // Progression des Flashcards
  flashcardProgress?: FlashcardProgress[];

  // Progression de la Masking Method
  maskingProgress?: MaskingProgress;
}

// =====================================
// TEXTES Ã€ APPRENDRE
// Contenus longs utilisant la Masking Method
// =====================================

export interface Text {
  id: string;
  title: string;
  content: string;
  folderId: string | null;
  createdAt: string;
  updatedAt: string;

  // Progression de la Masking Method sur ce texte
  maskingProgress?: TextMaskingProgress;
}

export type TextMaskingLevel = 1 | 2 | 3;

export interface TextMaskingSession {
  id: string;
  level: TextMaskingLevel;
  mode: "words" | "sentences" | "paragraphs";
  date: string;
  maskPercentage: number;
  successfulPassages: number;
  totalPassages: number;
  score: number;
}

export interface TextMaskingProgress {
  unlockedLevel: TextMaskingLevel;
  bestScores: {
    1: number | null;
    2: number | null;
    3: number | null;
  };
  sessions: TextMaskingSession[];
}

function getInitialTextMaskingProgress(): TextMaskingProgress {
  return {
    unlockedLevel: 1,
    bestScores: {
      1: null,
      2: null,
      3: null,
    },
    sessions: [],
  };
}

export { getInitialTextMaskingProgress };

// =====================================
// DOSSIERS
// Un dossier regroupe des rÃ©fÃ©rences vers des Ã©lÃ©ments existants
// (listes de dÃ©finitions, flashcards libres, podcasts) sans les dupliquer :
// un mÃªme Ã©lÃ©ment peut Ãªtre prÃ©sent dans plusieurs dossiers.
// =====================================

export type FolderItemKind = "course" | "quizFlashcard" | "podcast" | "text";

export interface StudyFolder {
  id: string;
  name: string;
  description: string;
  courseIds: string[];
  quizFlashcardIds: string[];
  podcastIds: string[];
  textIds: string[];
  createdAt: string;
  updatedAt: string;
}

// =====================================
// TEMPS DE RÃ‰VISION
// =====================================

export type StudyMethod = "flashcards" | "masking";

export interface DailyStudyTime {
  date: string;
  courseId: string;
  flashcardsSeconds: number;
  maskingSeconds: number;
}

export interface StudyTimeData {
  days: DailyStudyTime[];
}

// =====================================
// PROFIL & HISTORIQUE
// Statistiques persistantes indÃ©pendantes du contenu actif
// =====================================

export interface HistoricalCourseStats {
  courseId: string;
  courseTitle: string;
  deletedAt: string | null; // null = cours encore actif
  
  // Temps passÃ©
  totalSeconds: number;
  flashcardsSeconds: number;
  maskingSeconds: number;
  
  // Progression dÃ©finitions
  totalDefinitions: number;
  evaluatedDefinitions: number;
  knownDefinitions: number;
  reviewDefinitions: number;
  totalReviews: number;
  
  // Masking Method
  maskingSessions: number;
  maskingBestScore: number | null;
  maskingLastScore: number | null;
  maskingAverageScore: number | null;
  
  // Sessions dÃ©taillÃ©es conservÃ©es
  maskingSessionsHistory: Array<{
    id: string;
    level: number;
    date: string;
    successfulDefinitions: number;
    totalDefinitions: number;
    score: number;
  }>;
  
  // Flashcard progress dÃ©taillÃ©
  flashcardProgressHistory: Array<{
    definitionId: string;
    status: "known" | "review" | "unseen";
    reviewCount: number;
    lastReviewedAt: string | null;
  }>;
}

export interface HistoricalTextStats {
  textId: string;
  textTitle: string;
  deletedAt: string | null;
  
  totalSeconds: number;
  maskingSessions: number;
  maskingBestScore: number | null;
  maskingLastScore: number | null;
  maskingAverageScore: number | null;
  
  maskingSessionsHistory: Array<{
    id: string;
    level: number;
    mode: "words" | "sentences" | "paragraphs";
    date: string;
    maskPercentage: number;
    successfulPassages: number;
    totalPassages: number;
    score: number;
  }>;
}

export interface HistoricalPodcastStats {
  podcastId: string;
  podcastTitle: string;
  deletedAt: string | null;
  
  totalSeconds: number;
  totalSessions: number;
  lastListenedAt: string | null;
  
  dailyHistory: Array<{
    date: string;
    seconds: number;
  }>;
}

export interface HistoricalStats {
  courses: HistoricalCourseStats[];
  texts: HistoricalTextStats[];
  podcasts: HistoricalPodcastStats[];
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
  lastActiveDate: string | null; // YYYY-MM-DD local
  activeDaysHistory: string[]; // Liste des dates actives YYYY-MM-DD
}

export interface ProfileData {
  userName: string | null;
  createdAt: string; // ISO date
  avatarInitial: string; // PremiÃ¨re lettre du nom ou "U"
  streak: StreakData;
}

export interface ExtendedDailyProgressStats {
  date: string;
  flashcardsSeconds: number;
  maskingSeconds: number;
  textMaskingSeconds: number;
  podcastSeconds: number;
  totalSeconds: number;
  isActive: boolean; // Au moins une activitÃ© d'apprentissage rÃ©elle
}



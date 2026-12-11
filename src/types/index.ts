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

// Flashcard libre (type Quizlet), indépendante des définitions des cours.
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

// Ancien type conservé pour compatibilité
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
// DOSSIERS
// Un dossier regroupe des références vers des éléments existants
// (listes de définitions, flashcards libres, podcasts) sans les dupliquer :
// un même élément peut être présent dans plusieurs dossiers.
// =====================================

export type FolderItemKind = "course" | "quizFlashcard" | "podcast";

export interface StudyFolder {
  id: string;
  name: string;
  description: string;
  courseIds: string[];
  quizFlashcardIds: string[];
  podcastIds: string[];
  createdAt: string;
  updatedAt: string;
}

// =====================================
// TEMPS DE RÉVISION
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
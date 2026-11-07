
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

export interface FlashcardProgress {
  definitionId: string;
  status: "known" | "review" | "unseen";
  reviewCount: number;
  lastReviewedAt: string | null;
}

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
}

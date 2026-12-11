
import type { QuizFlashcard } from "../types";

const QUIZ_FLASHCARDS_STORAGE_KEY = "costasis_quiz_flashcards_v1";

// =====================================
// STOCKAGE DES FLASHCARDS LIBRES
// (séparé des cours et de leurs définitions)
// =====================================

function isValidQuizFlashcard(value: unknown): value is QuizFlashcard {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "front" in value &&
    typeof value.front === "string" &&
    value.front.trim().length > 0 &&
    "back" in value &&
    typeof value.back === "string" &&
    value.back.trim().length > 0
  );
}

export function sanitizeQuizFlashcards(value: unknown): QuizFlashcard[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(isValidQuizFlashcard)
    .map((card) => ({
      id: card.id,
      front: card.front,
      back: card.back,
      starred: card.starred === true,
      createdAt:
        typeof card.createdAt === "string" && card.createdAt
          ? card.createdAt
          : new Date().toISOString(),
    }));
}

export function getQuizFlashcards(): QuizFlashcard[] {
  try {
    const storedData = localStorage.getItem(QUIZ_FLASHCARDS_STORAGE_KEY);

    if (!storedData) return [];

    return sanitizeQuizFlashcards(JSON.parse(storedData) as unknown);
  } catch (error) {
    console.error(
      "Erreur lors de la récupération des flashcards libres :",
      error
    );
    return [];
  }
}

export function saveQuizFlashcards(cards: QuizFlashcard[]): void {
  try {
    localStorage.setItem(
      QUIZ_FLASHCARDS_STORAGE_KEY,
      JSON.stringify(sanitizeQuizFlashcards(cards))
    );
  } catch (error) {
    console.error(
      "Erreur lors de la sauvegarde des flashcards libres :",
      error
    );
  }
}

// =====================================
// FORMAT "recto:verso" (une carte par ligne)
// Le premier ":" sépare le recto du verso, le verso peut donc
// contenir d'autres ":" (ex. une heure, une proportion...)
// =====================================

export interface ParsedFlashcardLines {
  cards: Array<{ front: string; back: string }>;
  errors: string[];
  invalidLines: string[];
}

export function parseFlashcardLines(text: string): ParsedFlashcardLines {
  const cards: Array<{ front: string; back: string }> = [];
  const errors: string[] = [];
  const invalidLines: string[] = [];

  text.split(/\r?\n/).forEach((line, index) => {
    const trimmedLine = line.trim();

    if (!trimmedLine) return;

    const separatorIndex = trimmedLine.indexOf(":");

    if (separatorIndex === -1) {
      errors.push(`Ligne ${index + 1} : séparateur ":" manquant.`);
      invalidLines.push(line);
      return;
    }

    const front = trimmedLine.slice(0, separatorIndex).trim();
    const back = trimmedLine.slice(separatorIndex + 1).trim();

    if (!front || !back) {
      errors.push(`Ligne ${index + 1} : recto ou verso manquant.`);
      invalidLines.push(line);
      return;
    }

    cards.push({ front, back });
  });

  return { cards, errors, invalidLines };
}

export function serializeQuizFlashcards(cards: QuizFlashcard[]): string {
  return cards.map((card) => `${card.front} : ${card.back}`).join("\n");
}

export function createQuizFlashcard(
  front: string,
  back: string
): QuizFlashcard {
  return {
    id: crypto.randomUUID(),
    front: front.trim(),
    back: back.trim(),
    starred: false,
    createdAt: new Date().toISOString(),
  };
}

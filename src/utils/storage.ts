import type { Course, StudyTimeData } from "../types";

const STORAGE_KEY = "costasis_courses";
const STUDY_TIME_STORAGE_KEY = "costasis_study_time";

// =====================================
// GESTION DES COURS
// =====================================

export function getCourses(): Course[] {
  try {
    const storedData = localStorage.getItem(STORAGE_KEY);

    if (!storedData) return [];

    const parsedData: unknown = JSON.parse(storedData);

    if (!Array.isArray(parsedData)) return [];

    return parsedData as Course[];
  } catch (error) {
    console.error("Erreur lors de la récupération des cours :", error);
    return [];
  }
}

export function saveCourses(courses: Course[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
  } catch (error) {
    console.error("Erreur lors de la sauvegarde des cours :", error);
  }
}

// =====================================
// GESTION DU TEMPS DE RÉVISION
// =====================================

export function getStudyTime(): StudyTimeData {
  try {
    const storedData = localStorage.getItem(STUDY_TIME_STORAGE_KEY);

    if (!storedData) {
      return { days: [] };
    }

    const parsedData: unknown = JSON.parse(storedData);

    if (
      typeof parsedData !== "object" ||
      parsedData === null ||
      !("days" in parsedData) ||
      !Array.isArray(parsedData.days)
    ) {
      return { days: [] };
    }

    const validDays = parsedData.days.filter((day) => {
      return (
        typeof day === "object" &&
        day !== null &&
        typeof day.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(day.date) &&
        typeof day.flashcardsSeconds === "number" &&
        Number.isFinite(day.flashcardsSeconds) &&
        day.flashcardsSeconds >= 0 &&
        typeof day.maskingSeconds === "number" &&
        Number.isFinite(day.maskingSeconds) &&
        day.maskingSeconds >= 0
      );
    });

    return {
      days: validDays,
    } as StudyTimeData;

  } catch (error) {
    console.error(
      "Erreur lors de la récupération du temps de révision :",
      error
    );

    return { days: [] };
  }
}

// =====================================
// FLASHCARDS LIBRES (type Quizlet)
// Ré-exportés ici pour l'import/export global des paramètres.
// =====================================

export {
  getQuizFlashcards,
  saveQuizFlashcards,
  sanitizeQuizFlashcards,
} from "./quizFlashcards";
export type { QuizFlashcard } from "../types";

// =====================================
// DOSSIERS
// Ré-exportés ici pour l'import/export global des paramètres.
// =====================================

export {
  getFolders,
  saveFolders,
  sanitizeFolders,
} from "./folders";
export type { StudyFolder, FolderItemKind } from "../types";

export function saveStudyTime(data: StudyTimeData): void {
  try {
    localStorage.setItem(
      STUDY_TIME_STORAGE_KEY,
      JSON.stringify(data)
    );
  } catch (error) {
    console.error(
      "Erreur lors de la sauvegarde du temps de révision :",
      error
    );
  }
}

// =====================================
// TEXTES
// Ré-exportés ici pour l'import/export global des paramètres.
// =====================================

export {
  getTexts,
  saveTexts,
  sanitizeTexts,
  createText,
  duplicateText,
} from "./texts";
export type { Text } from "../types";

// =====================================
// HISTORIQUE & PROFIL
// =====================================

export {
  getHistoricalStats,
  saveHistoricalStats,
  archiveCourseStats,
  archiveTextStats,
  archivePodcastStats,
  getProfileData,
  updateProfileName,
  updateStreakOnActivity,
  getStreakData,
  buildExtendedActivity,
} from "./historicalStats";
export type { HistoricalStats, ProfileData, StreakData, ExtendedDailyProgressStats } from "../types";
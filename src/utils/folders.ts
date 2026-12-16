
import type { StudyFolder } from "../types";

const FOLDERS_STORAGE_KEY = "costasis_folders_v1";

// =====================================
// STOCKAGE DES DOSSIERS
// Les dossiers ne contiennent que des identifiants (références)
// vers les cours, flashcards libres, podcasts et textes existants.
// =====================================

function uniqueIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const ids = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  return [...new Set(ids)];
}

function isValidFolder(value: unknown): value is StudyFolder {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    "name" in value &&
    typeof value.name === "string" &&
    value.name.trim().length > 0
  );
}

function validDate(value: unknown): string {
  return typeof value === "string" && value && !Number.isNaN(Date.parse(value))
    ? value
    : new Date().toISOString();
}

export function sanitizeFolders(value: unknown): StudyFolder[] {
  if (!Array.isArray(value)) return [];

  return value.filter(isValidFolder).map((folder) => ({
    id: folder.id,
    name: folder.name.trim(),
    description:
      typeof folder.description === "string" ? folder.description.trim() : "",
    courseIds: uniqueIds(folder.courseIds),
    quizFlashcardIds: uniqueIds(folder.quizFlashcardIds),
    podcastIds: uniqueIds(folder.podcastIds),
    textIds: uniqueIds(folder.textIds),
    createdAt: validDate(folder.createdAt),
    updatedAt: validDate(folder.updatedAt),
  }));
}

export function getFolders(): StudyFolder[] {
  try {
    const storedData = localStorage.getItem(FOLDERS_STORAGE_KEY);

    if (!storedData) return [];

    return sanitizeFolders(JSON.parse(storedData) as unknown);
  } catch (error) {
    console.error("Erreur lors de la récupération des dossiers :", error);
    return [];
  }
}

export function saveFolders(folders: StudyFolder[]): void {
  try {
    localStorage.setItem(
      FOLDERS_STORAGE_KEY,
      JSON.stringify(sanitizeFolders(folders))
    );
  } catch (error) {
    console.error("Erreur lors de la sauvegarde des dossiers :", error);
  }
}

export function createStudyFolder(
  name: string,
  description = ""
): StudyFolder {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    name: name.trim(),
    description: description.trim(),
    courseIds: [],
    quizFlashcardIds: [],
    podcastIds: [],
    textIds: [],
    createdAt: now,
    updatedAt: now,
  };
}

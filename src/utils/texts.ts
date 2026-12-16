import type { Text } from "../types";

const TEXTS_STORAGE_KEY = "costasis_texts";

// =====================================
// STOCKAGE DES TEXTES
// Tous les textes sont stockés exclusivement dans localStorage.
// =====================================

function isValidText(value: unknown): value is Text {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Text).id === "string" &&
    (value as Text).id.trim().length > 0 &&
    typeof (value as Text).title === "string" &&
    (value as Text).title.trim().length > 0 &&
    typeof (value as Text).content === "string" &&
    typeof (value as Text).createdAt === "string" &&
    typeof (value as Text).updatedAt === "string"
  );
}

function validDate(value: unknown): string {
  return typeof value === "string" && value && !Number.isNaN(Date.parse(value))
    ? value
    : new Date().toISOString();
}

export function sanitizeTexts(value: unknown): Text[] {
  if (!Array.isArray(value)) return [];

  return value.filter(isValidText).map((text) => ({
    id: text.id,
    title: text.title.trim(),
    content: text.content,
    folderId:
      typeof text.folderId === "string" ? text.folderId : null,
    createdAt: validDate(text.createdAt),
    updatedAt: validDate(text.updatedAt),
    maskingProgress: text.maskingProgress,
  }));
}

export function getTexts(): Text[] {
  try {
    const storedData = localStorage.getItem(TEXTS_STORAGE_KEY);

    if (!storedData) return [];

    return sanitizeTexts(JSON.parse(storedData) as unknown);
  } catch (error) {
    console.error("Erreur lors de la récupération des textes :", error);
    return [];
  }
}

export function saveTexts(texts: Text[]): void {
  try {
    localStorage.setItem(
      TEXTS_STORAGE_KEY,
      JSON.stringify(sanitizeTexts(texts))
    );
  } catch (error) {
    console.error("Erreur lors de la sauvegarde des textes :", error);
  }
}

export function createText(
  title: string,
  content: string,
  folderId: string | null = null
): Text {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    content,
    folderId,
    createdAt: now,
    updatedAt: now,
  };
}

export function duplicateText(text: Text): Text {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    title: `${text.title} (copie)`,
    content: text.content,
    folderId: text.folderId,
    createdAt: now,
    updatedAt: now,
  };
}
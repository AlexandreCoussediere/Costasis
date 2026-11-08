
import type { MaskingLevel } from "../types";

/**
 * Détecte automatiquement les mots potentiellement complexes.
 *
 * Critères :
 * - 9 caractères ou plus
 * - Mots contenant des caractères accentués ou composés
 * - Quelques mots académiques fréquents
 *
 * Cette détection est une heuristique modifiable par l'utilisateur.
 */
const COMPLEX_WORDS = new Set([
  "photosynthèse",
  "métabolisme",
  "mitochondrie",
  "organisation",
  "institution",
  "phénomène",
  "constitution",
  "développement",
  "transformation",
  "communication",
  "civilisation",
  "philosophie",
  "épistémologie",
  "démocratie",
  "souveraineté",
  "interdépendance",
  "différenciation",
]);

export function detectComplexWords(text: string): string[] {
  const words = text.match(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu) ?? [];

  const uniqueWords = new Map<string, string>();

  words.forEach((word) => {
    const normalized = word.toLocaleLowerCase("fr");

    if (
      word.length >= 9 ||
      COMPLEX_WORDS.has(normalized)
    ) {
      if (!uniqueWords.has(normalized)) {
        uniqueWords.set(normalized, word);
      }
    }
  });

  return Array.from(uniqueWords.values());
}

/**
 * Remplace un mot par sa première lettre et des underscores.
 * Les accents et la première lettre sont conservés.
 */
function maskWord(word: string): string {
  const characters = Array.from(word);

  if (characters.length <= 1) return word;

  return characters[0] + "_".repeat(characters.length - 1);
}

/**
 * Niveau 1 :
 * Masque uniquement les mots sélectionnés.
 */
export function maskLevel1(
  text: string,
  hiddenWords: string[]
): string {
  if (hiddenWords.length === 0) return text;

  const hiddenSet = new Set(
    hiddenWords.map((word) => word.toLocaleLowerCase("fr"))
  );

  return text.replace(
    /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu,
    (word) => {
      if (hiddenSet.has(word.toLocaleLowerCase("fr"))) {
        return maskWord(word);
      }

      return word;
    }
  );
}

/**
 * Niveau 2 :
 * Masque tous les mots en conservant leur première lettre.
 */
export function maskLevel2(text: string): string {
  return text.replace(
    /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu,
    maskWord
  );
}

/**
 * Niveau 3 :
 * Conserve uniquement la première lettre de chaque phrase.
 * Les espaces et la ponctuation restent visibles.
 */
export function maskLevel3(text: string): string {
  return text.replace(
    /(^|[.!?…]\s*)([^.!?…]+)/gu,
    (match: string, separator: string, sentence: string) => {
      const firstLetterIndex = sentence.search(/[\p{L}\p{M}]/u);

      if (firstLetterIndex === -1) {
        return match;
      }

      const characters = Array.from(sentence);

      const masked = characters
        .map((character, index) => {
          if (index === firstLetterIndex) {
            return character;
          }

          if (/[\p{L}\p{M}\p{N}]/u.test(character)) {
            return "_";
          }

          return character;
        })
        .join("");

      return separator + masked;
    }
  );
}

/**
 * Fonction centrale :
 * Applique le masquage selon le niveau choisi.
 */
export function maskDefinition(
  text: string,
  level: MaskingLevel,
  hiddenWords: string[] = []
): string {
  switch (level) {
    case 1:
      return maskLevel1(text, hiddenWords);

    case 2:
      return maskLevel2(text);

    case 3:
      return maskLevel3(text);

    default:
      return text;
  }
}

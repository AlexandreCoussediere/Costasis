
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

// =====================================
// MASQUAGE POUR LES TEXTES LONGS
// Réutilise le même moteur de masquage que les définitions.
// =====================================

export type TextMaskingMode = "words" | "sentences" | "paragraphs";

export interface TextPassage {
  id: string;
  type: TextMaskingMode;
  content: string;
  isMasked: boolean;
}

/**
 * Découpe un texte en mots individuels avec leurs positions.
 */
export function splitIntoWords(text: string): { word: string; index: number }[] {
  const words: { word: string; index: number }[] = [];
  const regex = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    words.push({ word: match[0], index: match.index });
  }

  return words;
}

/**
 * Découpe un texte en phrases.
 */
export function splitIntoSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

/**
 * Découpe un texte en paragraphes.
 */
export function splitIntoParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

/**
 * Masque un passage (mot, phrase ou paragraphe) en gardant la première lettre.
 * Réutilise la même logique que maskWord du moteur existant.
 */
function maskPassage(content: string): string {
  const characters = Array.from(content);

  if (characters.length <= 1) return content;

  return characters
    .map((character, index) => {
      if (index === 0) return character;
      if (/[\p{L}\p{M}\p{N}]/u.test(character)) return "_";
      return character;
    })
    .join("");
}

/**
 * Génère un texte partiellement masqué selon le mode, le pourcentage et les passages sélectionnés.
 *
 * @param text - Texte complet
 * @param mode - "words" | "sentences" | "paragraphs"
 * @param maskPercentage - Pourcentage de passages à masquer (0-100)
 * @param selectedPassageIds - IDs des passages à forcer au masquage (mode manuel)
 * @returns Texte avec les passages sélectionnés masqués, et liste des IDs masqués
 */
export function maskTextByMode(
  text: string,
  mode: TextMaskingMode,
  maskPercentage: number,
  selectedPassageIds: string[] = []
): { maskedText: string; maskedPassageIds: string[] } {
  const allPassages = generateTextPassages(text, mode);

  if (allPassages.length === 0) {
    return { maskedText: text, maskedPassageIds: [] };
  }

  const percentage = Math.max(0, Math.min(100, maskPercentage));
  const countToMask = Math.ceil((allPassages.length * percentage) / 100);
  const selectedSet = new Set(selectedPassageIds);

  let idsToMask: string[];

  if (selectedPassageIds.length > 0) {
    idsToMask = allPassages
      .filter((p) => selectedSet.has(p.id))
      .map((p) => p.id);
  } else {
    const shuffled = [...allPassages].sort(() => 0.5 - Math.random());
    idsToMask = shuffled.slice(0, countToMask).map((p) => p.id);
  }

  const maskSet = new Set(idsToMask);

  if (mode === "words") {
    const { maskedText } = applyWordMasking(text, maskSet);
    return { maskedText, maskedPassageIds: Array.from(maskSet) };
  }

  if (mode === "sentences") {
    const { maskedText } = applySentenceMasking(text, maskSet);
    return { maskedText, maskedPassageIds: Array.from(maskSet) };
  }

  const { maskedText } = applyParagraphMasking(text, maskSet);
  return { maskedText, maskedPassageIds: Array.from(maskSet) };
}

function applyWordMasking(
  text: string,
  maskSet: Set<string>
): { maskedText: string } {
  let wordCounter = 0;
  const maskedText = text.replace(
    /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu,
    (word) => {
      const wordId = `word-${word.toLocaleLowerCase("fr")}-${wordCounter}`;
      wordCounter++;
      if (maskSet.has(wordId)) {
        return maskPassage(word);
      }
      return word;
    }
  );
  return { maskedText };
}

function applySentenceMasking(
  text: string,
  maskSet: Set<string>
): { maskedText: string } {
  let sentenceIndex = 0;
  const maskedText = text.replace(/([^.!?…]*[.!?…]?)/g, (match) => {
    const trimmed = match.trim();
    if (trimmed.length === 0) return match;
    const sentenceId = `sentence-${sentenceIndex}`;
    sentenceIndex++;
    if (maskSet.has(sentenceId)) {
      return maskPassage(match);
    }
    return match;
  });
  return { maskedText };
}

function applyParagraphMasking(
  text: string,
  maskSet: Set<string>
): { maskedText: string } {
  let paragraphIndex = 0;
  const maskedText = text.replace(/([\s\S]*?)(?=\n\s*\n|$)/g, (match) => {
    const trimmed = match.trim();
    if (trimmed.length === 0) return match;
    const paragraphId = `paragraph-${paragraphIndex}`;
    paragraphIndex++;
    if (maskSet.has(paragraphId)) {
      return maskPassage(match);
    }
    return match;
  });
  return { maskedText };
}

/**
 * Détecte les mots complexes d'un texte pour pré-sélection (mode mots).
 * Réutilise detectComplexWords du moteur existant.
 */
export function detectTextComplexWords(text: string): string[] {
  return detectComplexWords(text);
}

/**
 * Génère les passages d'un texte selon le mode choisi, pour l'interface d'apprentissage.
 */
export function generateTextPassages(
  text: string,
  mode: TextMaskingMode
): TextPassage[] {
  if (mode === "words") {
    return splitIntoWords(text).map((w, i) => ({
      id: `word-${w.word.toLocaleLowerCase("fr")}-${i}`,
      type: "words",
      content: w.word,
      isMasked: false,
    }));
  }

  if (mode === "sentences") {
    return splitIntoSentences(text).map((s, i) => ({
      id: `sentence-${i}`,
      type: "sentences",
      content: s,
      isMasked: false,
    }));
  }

  return splitIntoParagraphs(text).map((p, i) => ({
    id: `paragraph-${i}`,
    type: "paragraphs",
    content: p,
    isMasked: false,
  }));
}

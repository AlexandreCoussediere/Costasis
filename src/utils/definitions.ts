
import type { Definition } from "../types";

export function parseDefinitions(text: string): {
  definitions: Definition[];
  errors: string[];
} {
  const definitions: Definition[] = [];
  const errors: string[] = [];

  const lines = text.split(/\r?\n/);

  lines.forEach((line, index) => {
    const trimmedLine = line.trim();

    if (!trimmedLine) return;

    const separatorIndex = trimmedLine.indexOf(":");

    if (separatorIndex === -1) {
      errors.push(`Ligne ${index + 1} : séparateur ":" manquant.`);
      return;
    }

    const term = trimmedLine.slice(0, separatorIndex).trim();
    const definition = trimmedLine.slice(separatorIndex + 1).trim();

    if (!term || !definition) {
      errors.push(`Ligne ${index + 1} : nom ou définition manquant.`);
      return;
    }

    definitions.push({
      id: crypto.randomUUID(),
      term,
      definition,
    });
  });

  return { definitions, errors };
}

/**
 * Text normalisation shared by the macro transformers.
 */

export function normalizeWhitespace(text: string) {
  return text.trim().replace(/\s+/g, ' ');
}

export function normalizeDateText(text: string) {
  return normalizeWhitespace(text.replaceAll('--', ' – '));
}

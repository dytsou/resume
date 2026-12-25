/**
 * Text normalisation shared by the macro transformers.
 */

export function normalizeWhitespace(text) {
  return text.trim().replace(/\s+/g, ' ');
}

export function normalizeDateText(text) {
  return normalizeWhitespace(text.replaceAll('--', ' – '));
}

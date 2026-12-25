/**
 * HTML transformation helper functions
 */

import { ICON_MAP } from '../../shared/config.mts';

/**
 * Replaces FontAwesome icon macros with proper HTML elements
 */
export function replaceIconMacros(html: string) {
  return html.replace(
    /<span class="macro macro-(fa\w+)"><\/span>/g,
    (_, macro: string) =>
      `<i class="${ICON_MAP[macro] || 'fas fa-circle'}"></i>`
  );
}

/**
 * Cleans up text by removing line breaks and normalizing spaces
 */
export function cleanText(text: string) {
  return text
    .replaceAll('<br class="linebreak">', ' ')
    .replaceAll(
      '<span class="inline-math">|</span>',
      '<span class="sep">·</span>'
    )
    .replaceAll('class="href"', '')
    .trim();
}

/**
 * Extracts URL and display text from LaTeX \href command
 */
export function parseHrefCommand(hrefString: string) {
  const match = hrefString.match(/\\href\{([^}]+)\}\{([^}]+)\}/);
  if (!match) return null;

  // The text capture stops at the first "}", so \uline{...} is always unclosed here.
  const [, url, text] = match;
  return { url, text: text.replace(String.raw`\uline{`, '') };
}

/**
 * Converts href command to HTML anchor element
 */
export function hrefToAnchor(hrefString: string, makeBold = false) {
  const link = parseHrefCommand(hrefString);
  const text = link ? link.text : hrefString;
  const content = makeBold ? `<strong>${text}</strong>` : text;

  return link
    ? `<a href="${link.url}" target="_blank" rel="noopener noreferrer">${content}</a>`
    : content;
}

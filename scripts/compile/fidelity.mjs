/**
 * Minimal automated fidelity checks for certified HTML/PDF.
 */

const TITLE_HINTS = ['resume', 'curriculum', 'experience', 'education'];

/**
 * @param {string} html
 * @returns {{ ok: boolean, reason?: string }}
 */
export function assertHtmlLandmarks(html) {
  if (html.trim().length < 32) {
    return { ok: false, reason: 'html_empty_or_too_short' };
  }
  const lowered = html.toLowerCase();
  const hasLandmark =
    /<title\b[^>]*>\s*[^<]+/i.test(html) ||
    /<h[1-3]\b/i.test(html) ||
    TITLE_HINTS.some((hint) => lowered.includes(hint));
  return hasLandmark
    ? { ok: true }
    : { ok: false, reason: 'html_missing_title_or_section_landmarks' };
}

/**
 * @param {Buffer | null | undefined} bytes
 * @returns {{ ok: boolean, reason?: string }}
 */
export function assertPdfNonEmpty(bytes) {
  if (!bytes?.length) {
    return { ok: false, reason: 'pdf_empty' };
  }
  return bytes.subarray(0, 4).toString('latin1') === '%PDF'
    ? { ok: true }
    : { ok: false, reason: 'pdf_not_pdf_header' };
}

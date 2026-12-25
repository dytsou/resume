/**
 * Document-level transformations: title block, headings, abstract, separators.
 */

import type { DocumentMetadata } from '../../../shared/utils.mts';

/**
 * Replaces \maketitle placeholder with proper title block
 */
export function processTitleBlock(html: string, metadata: DocumentMetadata) {
  return html.replace(
    /<p><span class="macro macro-maketitle"><\/span><\/p>/,
    `
<h1 class="title">${metadata.title}</h1>
<div class="author">${metadata.author}</div>
<div class="date">${metadata.date}</div>
`
  );
}

/**
 * Promotes sections and subsections (h3, h4) to h2
 */
export function promoteHeadings(html: string) {
  return html
    .replace(/<h[34](\b[^>]*)>/g, '<h2$1>')
    .replace(/<\/h[34]>/g, '</h2>');
}

/**
 * Adds Abstract heading before abstract environment
 */
export function processAbstract(html: string) {
  return html.replace(
    /(<div class="environment abstract">)/,
    '<h2>Abstract</h2>$1'
  );
}

/**
 * Replaces math pipe separators with typographic dots
 */
export function replaceMathPipes(html: string) {
  return html.replaceAll(
    '<span class="inline-math">|</span>',
    '<span class="sep">·</span>'
  );
}

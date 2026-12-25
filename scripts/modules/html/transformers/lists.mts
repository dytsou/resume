import { LIST_MARKERS } from '../../../shared/config.mts';

/**
 * Converts custom list macros to semantic HTML lists
 */
export function processListMacros(html: string) {
  const list = new RegExp(
    String.raw`${LIST_MARKERS.start}([\s\S]*?)${LIST_MARKERS.end}`,
    'g'
  );

  return html.replace(list, (_, inner: string) => {
    const items = inner
      .split(LIST_MARKERS.item)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => `<li>${part}</li>`)
      .join('');
    return `<ul class="resume-items">${items}</ul>`;
  });
}

/**
 * Processes heading list macros
 */
export function processHeadingListMacros(html: string) {
  return html
    .replaceAll(
      '<span class="macro macro-resumeHeadingListStart"></span>',
      '<div class="resume-heading-list">'
    )
    .replaceAll(
      '<span class="macro macro-resumeHeadingListEnd"></span>',
      '</div>'
    );
}

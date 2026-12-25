/**
 * Last-stage cleanup of the markup left behind by the macro transformers.
 */

const LAYOUT_BLOCK =
  '<div class="(?:resume-heading-list|trio|quad|quad-details)">';

function stripTagBefore(html, tag, following) {
  return html.replace(new RegExp(String.raw`${tag}\s*(?=${following})`, 'g'), '');
}

/**
 * A quad heading directly before a trio swallows the trio's title.
 * Drops the tech and link columns that are left behind.
 */
function dropTruncatedTrio(html) {
  return html.replace(
    /(<\/div>\s*<\/div>\s*)<div class="trio-tech">[\s\S]*?<\/div>\s*<div class="trio-link">[\s\S]*?<\/div>/,
    '$1'
  );
}

/**
 * Strips the paragraph tags left around block elements
 */
export function cleanupParagraphWrappers(html) {
  let result = stripTagBefore(html, '<p>', LAYOUT_BLOCK);
  result = stripTagBefore(result, '</p>', LAYOUT_BLOCK);
  // Dropping the "</p>" of an empty paragraph exposes its "<p>"
  result = stripTagBefore(result, '<p>', LAYOUT_BLOCK);
  result = stripTagBefore(result, '<p>', '<ul class="resume-items">');
  result = result
    .replace(/(<\/ul>)\s*<\/p>/g, '$1')
    .replace(/(<\/div>)(?:\s*<\/p>){1,2}/g, '$1');
  result = stripTagBefore(result, '</p>', '<div class="trio">');
  result = dropTruncatedTrio(result);
  return stripTagBefore(result, '<p>', '</div>');
}

/**
 * Applies final HTML cleanup and fixes
 */
export function applyFinalCleanups(html) {
  return removeDuplicateRoleText(
    html
      // Leftover tail of a trio link that processTrioHeadings already rendered
      .replaceAll(
        '<span class="macro macro-uline"></span>Source Code</a>',
        ''
      )
      .replaceAll('class="href"', '')
      .replaceAll('<a  href=', '<a href=')
      // Open external links in a new tab, unless hrefToAnchor already did
      .replace(
        /<a href="(https?:\/\/[^"]+)"(?! target=)/g,
        '<a href="$1" target="_blank" rel="noopener noreferrer"'
      )
      // "50%of" -> "50% of"
      .replace(/(?<=\d)%(?=[a-zA-Z]|$)/g, '% ')
  );
}

/**
 * Drops the plain-text role that follows a rendered role line
 */
function removeDuplicateRoleText(html) {
  const listStart = '<ul class="resume-items">';
  const [beforeFirstList, ...segments] = html.split(listStart);
  return [beforeFirstList, ...segments.map(dropRoleAfterRoleLine)].join(listStart);
}

function dropRoleAfterRoleLine(segment) {
  const roleStart = '<div class="role"><em>';
  const roleEnd = '</em></div>';

  const endIndex = segment.lastIndexOf(roleEnd);
  const startIndex = segment.lastIndexOf(roleStart, endIndex);
  if (endIndex === -1 || startIndex === -1) return segment;

  const blockEnd = endIndex + roleEnd.length;
  const role = segment.slice(startIndex + roleStart.length, endIndex);
  const duplicate = segment.slice(blockEnd).split('<')[0].trim();
  return role === duplicate ? `${segment.slice(0, blockEnd)}\n` : segment;
}

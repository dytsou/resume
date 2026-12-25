/**
 * Replaces entry macro placeholders with their layout components.
 */

import { renderQuad, renderQuadDetails, renderTrio } from '../components/entries.mjs';
import { renderSkills } from '../components/skills.mjs';
import { hrefToAnchor } from '../helpers.mjs';
import { normalizeDateText, normalizeWhitespace } from './text.mjs';

/**
 * Replaces the nth `pattern` match with the nth parsed macro.
 * Matches without a parsed macro are left untouched.
 */
function replaceMacros(html, pattern, macros, render) {
  let index = 0;
  return html.replace(pattern, (match) => {
    const macro = macros[index++];
    return macro ? render(macro) : match;
  });
}

/**
 * Processes resumeTrioHeadingTitle macros (4-argument version)
 */
export function processTrioHeadings(html, macros) {
  return replaceMacros(
    html,
    /<span class="macro macro-resumeTrioHeadingTitle"><\/span>[\s\S]*?(?=<ul|<span|<\/div|<\/p)/g,
    macros,
    ([, title, tech, link, role]) =>
      renderTrio({ title, tech, link: hrefToAnchor(link), role })
  );
}

/**
 * Processes resumeQuadHeadingDetails macros
 */
export function processQuadDetails(html, macros) {
  return replaceMacros(
    html,
    /<span class="macro macro-resumeQuadHeadingDetails"><\/span>[\s\S]*?(?=<ul|<span|<\/div|<\/p)/g,
    macros,
    ([, link, dateText, role]) =>
      renderQuadDetails({
        link: hrefToAnchor(link, true),
        dateRange: normalizeDateText(dateText),
        role: normalizeWhitespace(role),
      })
  );
}

/**
 * Processes resumeQuadHeading macros (for Education section)
 */
export function processQuadHeadings(html, macros) {
  return replaceMacros(
    html,
    /<span class="macro macro-resumeQuadHeading"><\/span>[\s\S]*?(?=<ul|<span|<\/div|<\/p|$)/g,
    macros,
    ([, school, location, degree, dateText]) =>
      renderQuad({ school, location, degree, dateRange: normalizeDateText(dateText) })
  );
}

/**
 * Processes Technical Skills section with sectionType macros
 */
export function processTechnicalSkills(html, macros) {
  const skills = macros.map(([, label, separator, content]) => ({
    label: label.trim().replaceAll(String.raw`\&`, '&'),
    separator: separator.trim(),
    content: content.trim(),
  }));

  return html.replace(
    /<h2>Technical Skills<\/h2>[\s\S]*?(?=<h2>|$)/,
    renderSkills(skills)
  );
}

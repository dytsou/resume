/**
 * Replaces entry macro placeholders with their layout components.
 */

import type { MacroMatch } from '../../latex/parser.mts';
import {
  renderQuad,
  renderQuadDetails,
  renderTrio,
} from '../components/entries.mts';
import { renderSkills } from '../components/skills.mts';
import { hrefToAnchor } from '../helpers.mts';
import { normalizeDateText, normalizeWhitespace } from './text.mts';

// Where the plain-text arguments of a heading end. An earlier step may already have
// rendered the next heading, so its markup counts too.
const HEADING_END = '<ul|<span|<div class="(?:trio|quad)|</div|</p|$';

/**
 * Replaces the nth `macroName` placeholder with the nth parsed macro.
 * Placeholders without a parsed macro are left untouched.
 */
function replaceMacros(
  html: string,
  macroName: string,
  macros: MacroMatch[],
  render: (macro: MacroMatch) => string
) {
  const placeholder = new RegExp(
    String.raw`<span class="macro macro-${macroName}"></span>[\s\S]*?(?=${HEADING_END})`,
    'g'
  );
  let index = 0;
  return html.replace(placeholder, (match) => {
    const macro = macros[index++];
    return macro ? render(macro) : match;
  });
}

/**
 * Processes resumeTrioHeadingTitle macros (4-argument version)
 */
export function processTrioHeadings(html: string, macros: MacroMatch[]) {
  return replaceMacros(
    html,
    'resumeTrioHeadingTitle',
    macros,
    ([, title, tech, link, role]) =>
      renderTrio({ title, tech, link: hrefToAnchor(link), role })
  );
}

/**
 * Processes resumeQuadHeadingDetails macros
 */
export function processQuadDetails(html: string, macros: MacroMatch[]) {
  return replaceMacros(
    html,
    'resumeQuadHeadingDetails',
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
export function processQuadHeadings(html: string, macros: MacroMatch[]) {
  return replaceMacros(
    html,
    'resumeQuadHeading',
    macros,
    ([, school, location, degree, dateText]) =>
      renderQuad({
        school,
        location,
        degree,
        dateRange: normalizeDateText(dateText),
      })
  );
}

/**
 * Processes Technical Skills section with sectionType macros
 */
export function processTechnicalSkills(html: string, macros: MacroMatch[]) {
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

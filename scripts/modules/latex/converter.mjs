/**
 * Main conversion logic
 * Orchestrates the LaTeX to HTML conversion process
 */

import { parse } from '@unified-latex/unified-latex-util-parse';
import { unified } from 'unified';
import { unifiedLatexToHast } from '@unified-latex/unified-latex-to-hast';
import { toHtml } from 'hast-util-to-html';

import { extractMetadata } from '../../shared/utils.mjs';
import { extractMacroMatches } from './parser.mjs';
import { replaceIconMacros } from '../html/helpers.mjs';
import { applyFinalCleanups, cleanupParagraphWrappers } from '../html/transformers/cleanup.mjs';
import { processContactHeader } from '../html/transformers/contact-header.mjs';
import {
  processAbstract,
  processTitleBlock,
  promoteHeadings,
  replaceMathPipes,
} from '../html/transformers/document.mjs';
import {
  processQuadDetails,
  processQuadHeadings,
  processTechnicalSkills,
  processTrioHeadings,
} from '../html/transformers/entries.mjs';
import { processHeadingListMacros, processListMacros } from '../html/transformers/lists.mjs';
import { wrapInHtmlTemplate } from '../html/template.mjs';

/**
 * Converts LaTeX content to styled HTML
 */
export function convertLatexToHtml(latexContent) {
  try {
    const hast = unified().use(unifiedLatexToHast).runSync(parse(latexContent));
    const metadata = extractMetadata(latexContent);
    const macros = extractMacroMatches(latexContent);

    // Order matters: later steps match the markup that earlier ones emit
    let html = toHtml(hast);
    html = processTitleBlock(html, metadata);
    html = promoteHeadings(html);
    html = processAbstract(html);
    html = replaceMathPipes(html);
    html = processContactHeader(html);
    html = processTrioHeadings(html, macros.trioTitle);
    html = processQuadDetails(html, macros.quadDetails);
    html = processTechnicalSkills(html, macros.sectionType);
    html = processQuadHeadings(html, macros.quadHeading);
    html = processListMacros(html);
    html = processHeadingListMacros(html);
    html = cleanupParagraphWrappers(html);
    html = replaceIconMacros(html);
    html = applyFinalCleanups(html);

    return {
      html: wrapInHtmlTemplate(html, metadata),
      metadata,
      success: true,
      error: null,
    };
  } catch (error) {
    return { html: null, metadata: null, success: false, error: error.message };
  }
}

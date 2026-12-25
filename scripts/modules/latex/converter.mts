/**
 * Main conversion logic
 * Orchestrates the LaTeX to HTML conversion process
 */

import { parse } from '@unified-latex/unified-latex-util-parse';
import { type Plugin, unified } from 'unified';
import { unifiedLatexToHast } from '@unified-latex/unified-latex-to-hast';
import { toHtml } from 'hast-util-to-html';

import { type DocumentMetadata, extractMetadata } from '../../shared/utils.mts';
import { extractMacroMatches } from './parser.mts';
import { replaceIconMacros } from '../html/helpers.mts';
import {
  applyFinalCleanups,
  cleanupParagraphWrappers,
} from '../html/transformers/cleanup.mts';
import { processContactHeader } from '../html/transformers/contact-header.mts';
import {
  processAbstract,
  processTitleBlock,
  promoteHeadings,
  replaceMathPipes,
} from '../html/transformers/document.mts';
import {
  processQuadDetails,
  processQuadHeadings,
  processTechnicalSkills,
  processTrioHeadings,
} from '../html/transformers/entries.mts';
import {
  processHeadingListMacros,
  processListMacros,
} from '../html/transformers/lists.mts';
import { wrapInHtmlTemplate } from '../html/template.mts';

export type HtmlConversion =
  | { success: true; html: string; metadata: DocumentMetadata; error: null }
  | { success: false; html: null; metadata: null; error: string };

// unified-latex is typed for unified 10, but the plugin also runs on 11.
const latexToHast = unifiedLatexToHast as unknown as Plugin;

/**
 * Converts LaTeX content to styled HTML
 */
export function convertLatexToHtml(latexContent: string): HtmlConversion {
  try {
    const hast = unified()
      .use(latexToHast)
      .runSync(parse(latexContent)) as Parameters<typeof toHtml>[0];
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
    return {
      html: null,
      metadata: null,
      success: false,
      error: (error as Error).message,
    };
  }
}

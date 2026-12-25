/**
 * Fuzzy lane: HTML from `@unified-latex`, never replacing a certified PDF of the same source.
 */

import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { HtmlConversion } from '../latex/converter.mts';
import {
  manifestEntry,
  shouldPreserveCertifiedArtifacts,
} from './manifest.mts';
import type {
  ConvertContext,
  ManifestEntry,
  SourceDocument,
} from './types.mts';

function preserveCertified(
  source: SourceDocument,
  prior: ManifestEntry,
  web: Extract<HtmlConversion, { success: true }>,
  { outputDir, messages }: ConvertContext
) {
  const htmlOut = join(outputDir, `${source.fileBasename}.html`);
  if (!existsSync(htmlOut)) {
    writeFileSync(htmlOut, web.html);
  }
  const pdfOut = join(outputDir, `${source.fileBasename}.pdf`);
  messages.push(
    `Preserved certified PDF for ${source.file}; refused fuzzy overwrite of ${pdfOut}`
  );
  const metadata = {
    title: prior.title ?? web.metadata.title,
    author: prior.author ?? web.metadata.author,
    date: prior.date ?? web.metadata.date,
  };
  return manifestEntry(source, metadata, prior);
}

/**
 * @returns manifest entry, or null when the conversion failed
 */
export function convertFuzzy(
  source: SourceDocument,
  prior: ManifestEntry | undefined,
  context: ConvertContext
): ManifestEntry | null {
  const { file, fileBasename, sourceHash, latexContent } = source;
  const { outputDir, renderHtml, messages } = context;

  const web = renderHtml(latexContent);
  if (!web.success) {
    messages.push(`Fuzzy convert failed for ${file}: ${web.error}`);
    return null;
  }
  if (
    prior &&
    shouldPreserveCertifiedArtifacts(outputDir, fileBasename, sourceHash, prior)
  ) {
    return preserveCertified(source, prior, web, context);
  }

  writeFileSync(join(outputDir, `${fileBasename}.html`), web.html);
  messages.push(`Fuzzy convert OK for ${file}`);
  return manifestEntry(source, web.metadata);
}

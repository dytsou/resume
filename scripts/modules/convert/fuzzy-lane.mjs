/**
 * Fuzzy lane: HTML from `@unified-latex`, never replacing a certified PDF of the same source.
 */

import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { manifestEntry, shouldPreserveCertifiedArtifacts } from './manifest.mjs';

function preserveCertified(source, prior, web, { outputDir, messages }) {
  const htmlOut = join(outputDir, `${source.fileBasename}.html`);
  if (!existsSync(htmlOut)) {
    writeFileSync(htmlOut, web.html);
  }
  const pdfOut = join(outputDir, `${source.fileBasename}.pdf`);
  messages.push(`Preserved certified PDF for ${source.file}; refused fuzzy overwrite of ${pdfOut}`);
  const metadata = {
    title: prior.title ?? web.metadata.title,
    author: prior.author ?? web.metadata.author,
    date: prior.date ?? web.metadata.date,
  };
  return manifestEntry(source, metadata, prior);
}

/**
 * @returns {object | null} manifest entry, or null when the conversion failed
 */
export function convertFuzzy(source, prior, context) {
  const { file, fileBasename, sourceHash, latexContent } = source;
  const { outputDir, renderHtml, messages } = context;

  const web = renderHtml(latexContent);
  if (!web.success) {
    messages.push(`Fuzzy convert failed for ${file}: ${web.error}`);
    return null;
  }
  if (shouldPreserveCertifiedArtifacts(outputDir, fileBasename, sourceHash, prior)) {
    return preserveCertified(source, prior, web, context);
  }

  writeFileSync(join(outputDir, `${fileBasename}.html`), web.html);
  messages.push(`Fuzzy convert OK for ${file}`);
  return manifestEntry(source, web.metadata);
}

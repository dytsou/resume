/**
 * Certified lane: reuse or compile the PDF with TeX, web HTML via the resume framework.
 */

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { CertifiedResult } from '../../compile/tex-engine.mts';
import { convertFuzzy } from './fuzzy-lane.mts';
import { canReuseCertifiedArtifacts, manifestEntry } from './manifest.mts';
import type {
  ConvertContext,
  ManifestEntry,
  SourceDocument,
} from './types.mts';

function reportFailure(
  file: string,
  compiled: CertifiedResult,
  { requireCertified, messages }: ConvertContext
) {
  const tool = compiled.tool ? ` (tool=${compiled.tool})` : '';
  messages.push(
    `Certified convert failed for ${file}: ${compiled.error}${tool}`
  );
  if (requireCertified) {
    messages.push(compiled.diagnosticsJson);
    if (compiled.log) {
      messages.push(
        `Certified compile log (tail):\n${compiled.log.slice(-4000)}`
      );
    }
  }
}

function writeWebHtml(
  source: SourceDocument,
  tool: string | null,
  { outputDir, renderHtml, messages }: ConvertContext
) {
  const web = renderHtml(source.latexContent);
  if (!web.success) {
    messages.push(
      `Certified PDF OK for ${source.file}, but web HTML framework convert failed: ${web.error}`
    );
    return null;
  }
  writeFileSync(join(outputDir, `${source.fileBasename}.html`), web.html);
  messages.push(
    `Certified PDF OK for ${source.file} via ${tool}; web HTML via resume framework`
  );
  return manifestEntry(source, web.metadata, { converter: tool });
}

/**
 * Falls back to the fuzzy lane without TeX, or when compiling fails and certified is optional.
 * @returns manifest entry, or null when the conversion failed
 */
export function convertCertified(
  source: SourceDocument,
  prior: ManifestEntry | undefined,
  context: ConvertContext
): ManifestEntry | null {
  const { file, sourcePath, fileBasename, sourceHash } = source;
  const { outputDir, tools, compileCertified, requireCertified, messages } =
    context;

  if (
    prior &&
    canReuseCertifiedArtifacts(outputDir, fileBasename, sourceHash, prior)
  ) {
    messages.push(`Reused certified artifacts for ${file} (sourceHash match)`);
    return manifestEntry(source, prior, prior);
  }
  if (!tools.make4ht) {
    return convertFuzzy(source, prior, context);
  }

  const compiled = compileCertified({
    sourcePath,
    outputDir,
    basename: fileBasename,
    tools,
  });
  if (compiled.success) {
    return writeWebHtml(source, compiled.tool, context);
  }
  reportFailure(file, compiled, context);
  return requireCertified ? null : convertFuzzy(source, prior, context);
}

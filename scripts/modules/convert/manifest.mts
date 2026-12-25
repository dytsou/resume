/**
 * Conversion manifest entries and the certified artifacts they vouch for.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { DocumentMetadata } from '../../shared/utils.mts';
import type { ManifestEntry, SourceDocument } from './types.mts';

type CertifiedClaim = Pick<ManifestEntry, 'lane' | 'sourceHash'>;

/**
 * True when a certified PDF for this sourceHash must not be replaced by fuzzy.
 * @param prior existing manifest entry
 */
export function shouldPreserveCertifiedArtifacts(
  outputDir: string,
  fileBasename: string,
  sourceHash: string,
  prior: CertifiedClaim | undefined
) {
  return (
    prior?.lane === 'certified' &&
    prior.sourceHash === sourceHash &&
    existsSync(join(outputDir, `${fileBasename}.pdf`))
  );
}

/**
 * True when both certified artifacts for this sourceHash are already on disk.
 * @param prior existing manifest entry
 */
export function canReuseCertifiedArtifacts(
  outputDir: string,
  fileBasename: string,
  sourceHash: string,
  prior: CertifiedClaim | undefined
) {
  return (
    shouldPreserveCertifiedArtifacts(
      outputDir,
      fileBasename,
      sourceHash,
      prior
    ) && existsSync(join(outputDir, `${fileBasename}.html`))
  );
}

export function loadExistingManifest(manifestFile: string): ManifestEntry[] {
  try {
    const parsed = JSON.parse(readFileSync(manifestFile, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Missing or corrupt: start over.
    return [];
  }
}

/**
 * @param certified omit for the fuzzy lane
 */
export function manifestEntry(
  source: SourceDocument,
  { title, author, date }: DocumentMetadata,
  certified?: Partial<Pick<ManifestEntry, 'converter' | 'lastConverted'>>
): ManifestEntry {
  return {
    id: source.fileBasename,
    filename: source.file,
    title,
    author,
    date,
    htmlPath: `converted-docs/${source.fileBasename}.html`,
    pdfPath: certified && `converted-docs/${source.fileBasename}.pdf`,
    lane: certified ? 'certified' : 'fuzzy',
    sourceHash: source.sourceHash,
    converter: certified?.converter,
    lastConverted: certified?.lastConverted ?? new Date().toISOString(),
  };
}

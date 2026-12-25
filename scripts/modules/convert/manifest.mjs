/**
 * Conversion manifest entries and the certified artifacts they vouch for.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * True when a certified PDF for this sourceHash must not be replaced by fuzzy.
 * @param {string} outputDir
 * @param {string} fileBasename
 * @param {string} sourceHash
 * @param {object | undefined} prior existing manifest entry
 */
export function shouldPreserveCertifiedArtifacts(outputDir, fileBasename, sourceHash, prior) {
  return (
    prior?.lane === 'certified' &&
    prior.sourceHash === sourceHash &&
    existsSync(join(outputDir, `${fileBasename}.pdf`))
  );
}

/**
 * True when both certified artifacts for this sourceHash are already on disk.
 * @param {string} outputDir
 * @param {string} fileBasename
 * @param {string} sourceHash
 * @param {object | undefined} prior existing manifest entry
 */
export function canReuseCertifiedArtifacts(outputDir, fileBasename, sourceHash, prior) {
  return (
    shouldPreserveCertifiedArtifacts(outputDir, fileBasename, sourceHash, prior) &&
    existsSync(join(outputDir, `${fileBasename}.html`))
  );
}

export function loadExistingManifest(manifestFile) {
  try {
    const parsed = JSON.parse(readFileSync(manifestFile, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    // Missing or corrupt: start over.
    return [];
  }
}

/**
 * @param {{ file: string, fileBasename: string, sourceHash: string }} source
 * @param {{ title: string, author: string, date: string }} metadata
 * @param {{ converter?: string, lastConverted?: string }} [certified] omit for the fuzzy lane
 */
export function manifestEntry(source, { title, author, date }, certified) {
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

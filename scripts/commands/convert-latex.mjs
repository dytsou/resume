/**
 * LaTeX conversion command — certified TeX lane preferred, fuzzy fallback.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';

import { compileCertifiedResume } from '../compile/tex-engine.mjs';
import { detectTexTools } from '../compile/tex-tools.mjs';
import { convertCertified } from '../modules/convert/certified-lane.mjs';
import { convertFuzzy } from '../modules/convert/fuzzy-lane.mjs';
import { loadExistingManifest } from '../modules/convert/manifest.mjs';
import { convertLatexToHtml } from '../modules/latex/converter.mjs';
import { hashSourceContent } from '../modules/latex/source-hash.mjs';
import { CONFIG } from '../shared/config.mjs';

function readSource(latexDir, file) {
  const sourcePath = join(latexDir, file);
  const latexContent = readFileSync(sourcePath, 'utf8');
  return {
    file,
    sourcePath,
    fileBasename: basename(file, '.tex'),
    latexContent,
    sourceHash: hashSourceContent(latexContent),
  };
}

/**
 * Convert a single `.tex` file; only the resume has a certified lane.
 * @returns {object | null} manifest entry, or null when the conversion failed
 */
function convertOneFile(file, existingManifest, context) {
  const source = readSource(context.latexDir, file);
  const prior = existingManifest.find((item) => item.id === source.fileBasename);
  const convert = source.fileBasename === 'resume' ? convertCertified : convertFuzzy;
  return convert(source, prior, context);
}

/**
 * @param {{
 *   latexDir?: string,
 *   outputDir?: string,
 *   manifestFile?: string,
 *   tools?: ReturnType<typeof detectTexTools>,
 *   compileCertified?: typeof compileCertifiedResume,
 *   renderHtml?: typeof convertLatexToHtml,
 *   requireCertified?: boolean,
 * }} [options]
 */
export function convertAll({
  latexDir = CONFIG.latexDir,
  outputDir = CONFIG.outputDir,
  manifestFile = CONFIG.manifestFile,
  tools = detectTexTools(),
  compileCertified = compileCertifiedResume,
  renderHtml = convertLatexToHtml,
  requireCertified = process.env.CONVERT_REQUIRE_CERTIFIED === '1',
} = {}) {
  mkdirSync(outputDir, { recursive: true });
  mkdirSync(dirname(manifestFile), { recursive: true });

  if (!existsSync(latexDir)) {
    const error = `LaTeX directory not found: ${latexDir}`;
    return { ok: false, error, manifest: [], messages: [] };
  }

  const files = readdirSync(latexDir).filter((file) => extname(file) === '.tex');
  const messages = files.length === 0 ? ['No LaTeX files found'] : [];
  const existingManifest = loadExistingManifest(manifestFile);
  const context = {
    latexDir,
    outputDir,
    tools,
    compileCertified,
    renderHtml,
    requireCertified,
    messages,
  };
  const manifest = files
    .map((file) => convertOneFile(file, existingManifest, context))
    .filter(Boolean);

  writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
  return { ok: manifest.length === files.length, manifest, messages };
}

/**
 * CLI entry — processes all LaTeX files and generates HTML/PDF.
 */
export function main() {
  console.log('Starting LaTeX conversion (certified preferred, fuzzy fallback)...');
  const tools = detectTexTools();
  console.log(
    `TeX tools: make4ht=${Boolean(tools.make4ht)} latexmk=${Boolean(tools.latexmk)} xelatex=${Boolean(tools.xelatex)}`
  );
  const result = convertAll({ tools });
  for (const message of result.messages) {
    console.log(message);
  }
  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }
  console.log(`Manifest written to: ${CONFIG.manifestFile}`);
  if (!result.ok) {
    console.error('Some files failed to convert. Fix errors before deployment.');
    process.exit(1);
  }
  console.log('All LaTeX files converted successfully!');
  process.exit(0);
}

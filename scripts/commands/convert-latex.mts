/**
 * LaTeX conversion command — certified TeX lane preferred, fuzzy fallback.
 */

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';

import { compileCertifiedResume } from '../compile/tex-engine.mts';
import { detectTexTools } from '../compile/tex-tools.mts';
import { convertCertified } from '../modules/convert/certified-lane.mts';
import { convertFuzzy } from '../modules/convert/fuzzy-lane.mts';
import { loadExistingManifest } from '../modules/convert/manifest.mts';
import type {
  ConvertContext,
  ManifestEntry,
  SourceDocument,
} from '../modules/convert/types.mts';
import { convertLatexToHtml } from '../modules/latex/converter.mts';
import { hashSourceContent } from '../modules/latex/source-hash.mts';
import { CONFIG } from '../shared/config.mts';

interface ConvertOptions extends Partial<Omit<ConvertContext, 'messages'>> {
  manifestFile?: string;
}

interface ConvertResult {
  ok: boolean;
  error?: string;
  manifest: ManifestEntry[];
  messages: string[];
}

function readSource(latexDir: string, file: string): SourceDocument {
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
 * @returns manifest entry, or null when the conversion failed
 */
function convertOneFile(
  file: string,
  existingManifest: ManifestEntry[],
  context: ConvertContext
) {
  const source = readSource(context.latexDir, file);
  const prior = existingManifest.find(
    (item) => item.id === source.fileBasename
  );
  const convert =
    source.fileBasename === 'resume' ? convertCertified : convertFuzzy;
  return convert(source, prior, context);
}

export function convertAll({
  latexDir = CONFIG.latexDir,
  outputDir = CONFIG.outputDir,
  manifestFile = CONFIG.manifestFile,
  tools = detectTexTools(),
  compileCertified = compileCertifiedResume,
  renderHtml = convertLatexToHtml,
  requireCertified = process.env.CONVERT_REQUIRE_CERTIFIED === '1',
}: ConvertOptions = {}): ConvertResult {
  mkdirSync(outputDir, { recursive: true });
  mkdirSync(dirname(manifestFile), { recursive: true });

  if (!existsSync(latexDir)) {
    const error = `LaTeX directory not found: ${latexDir}`;
    return { ok: false, error, manifest: [], messages: [] };
  }

  const files = readdirSync(latexDir).filter(
    (file) => extname(file) === '.tex'
  );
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
    .filter((entry) => entry !== null);

  writeFileSync(manifestFile, JSON.stringify(manifest, null, 2));
  return { ok: manifest.length === files.length, manifest, messages };
}

/**
 * CLI entry — processes all LaTeX files and generates HTML/PDF.
 */
export function main() {
  console.log(
    'Starting LaTeX conversion (certified preferred, fuzzy fallback)...'
  );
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
    console.error(
      'Some files failed to convert. Fix errors before deployment.'
    );
    process.exit(1);
  }
  console.log('All LaTeX files converted successfully!');
  process.exit(0);
}

/**
 * Certified TeX-running convert adapter (make4ht + latexmk XeLaTeX PDF).
 * PDF is the certified artifact; web HTML comes from the resume framework.
 */

import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { findBudgetViolations } from '../modules/latex/diagnostics.mjs';
import { assertHtmlLandmarks, assertPdfNonEmpty } from './fidelity.mjs';
import { compileWithMake4ht } from './make4ht.mjs';
import { detectTexTools } from './tex-tools.mjs';

function certifiedDiagnostic({ code, message }) {
  return { code, message, lane: 'certified' };
}

function certifiedResult({ tool = null, pdfPath = null, diagnostics = [], log = '' }) {
  return {
    success: diagnostics.length === 0,
    lane: 'certified',
    tool,
    htmlPath: null,
    pdfPath,
    diagnostics,
    diagnosticsJson: JSON.stringify(diagnostics),
    error: diagnostics[0]?.message ?? null,
    log,
  };
}

/**
 * First reason the compile output cannot be certified, or null when it can.
 * @param {ReturnType<typeof compileWithMake4ht>} compiled
 * @returns {{ code: string, message: string } | null}
 */
function findCompileProblem(compiled) {
  if (!compiled.success) {
    return { code: 'tex_compile_failed', message: compiled.error ?? 'certified compile failed' };
  }

  const html = assertHtmlLandmarks(readFileSync(compiled.htmlPath, 'utf8'));
  if (!html.ok) {
    return { code: html.reason, message: `Certified HTML failed fidelity check: ${html.reason}` };
  }

  if (!compiled.pdfPath) {
    return { code: 'pdf_missing', message: 'Certified convert produced HTML but no PDF' };
  }

  const pdf = assertPdfNonEmpty(readFileSync(compiled.pdfPath));
  return pdf.ok
    ? null
    : { code: pdf.reason, message: `Certified PDF failed fidelity check: ${pdf.reason}` };
}

/**
 * PDF is the certified publish artifact. Web HTML is written by convert
 * via the resume layout framework (fuzzy) so page layout stays usable.
 */
function publishPdf(compiledPdf, outputDir, basename) {
  mkdirSync(outputDir, { recursive: true });
  const pdfPath = join(outputDir, `${basename}.pdf`);
  copyFileSync(compiledPdf, pdfPath);
  return pdfPath;
}

/**
 * @param {{
 *   sourcePath: string,
 *   outputDir: string,
 *   basename?: string,
 *   tools?: ReturnType<typeof detectTexTools>,
 *   compileMake4ht?: typeof compileWithMake4ht,
 * }} options
 */
export function compileCertifiedResume({
  sourcePath,
  outputDir,
  basename = 'resume',
  tools = detectTexTools(),
  compileMake4ht = compileWithMake4ht,
}) {
  const violations = findBudgetViolations(readFileSync(sourcePath, 'utf8'));
  if (violations.length > 0) {
    return certifiedResult({ diagnostics: violations });
  }

  if (!tools.make4ht) {
    const message = 'No TeX-running converter available (make4ht)';
    return certifiedResult({
      diagnostics: [certifiedDiagnostic({ code: 'tex_unavailable', message })],
    });
  }

  const workDir = mkdtempSync(join(tmpdir(), 'resume-certified-'));
  try {
    const compiled = compileMake4ht({
      workDir,
      sourcePath,
      make4htPath: tools.make4ht,
      latexmkPath: tools.latexmk,
    });
    const run = { tool: 'make4ht', log: compiled.log };
    const problem = findCompileProblem(compiled);
    return problem
      ? certifiedResult({ ...run, diagnostics: [certifiedDiagnostic(problem)] })
      : certifiedResult({ ...run, pdfPath: publishPdf(compiled.pdfPath, outputDir, basename) });
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

/**
 * make4ht HTML + latexmk XeLaTeX PDF (certified convert lane).
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { texSpawnEnv } from './tex-tools.mjs';

function spawnLog(result) {
  return [result.error?.message, result.stdout, result.stderr].filter(Boolean).join('\n');
}

function texSpawnOptions(binary, workDir) {
  return {
    cwd: workDir,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
    env: texSpawnEnv(binary),
  };
}

/**
 * @param {{
 *   workDir: string,
 *   sourcePath: string,
 *   run?: typeof spawnSync,
 *   make4htPath?: string | null,
 *   latexmkPath?: string | null,
 * }} options `workDir` must exist
 * @returns {{ success: boolean, htmlPath?: string, pdfPath?: string, log: string, error?: string }}
 */
export function compileWithMake4ht({
  workDir,
  sourcePath,
  run = spawnSync,
  make4htPath,
  latexmkPath,
}) {
  const base = basename(sourcePath, '.tex');
  const htmlPath = join(workDir, `${base}.html`);
  const pdfPath = join(workDir, `${base}.pdf`);
  const runTex = (binary, args) =>
    run(binary, [...args, `${base}.tex`], texSpawnOptions(binary, workDir));

  writeFileSync(join(workDir, `${base}.tex`), readFileSync(sourcePath, 'utf8'));

  // -x selects XeLaTeX; do not pass "xelatex" as a positional (make4ht treats it as the input file).
  const htmlResult = runTex(make4htPath ?? 'make4ht', ['-x']);
  const htmlLog = spawnLog(htmlResult);
  if (htmlResult.status !== 0) {
    return { success: false, log: htmlLog, error: `make4ht exited ${htmlResult.status}` };
  }
  if (!existsSync(htmlPath)) {
    return { success: false, log: htmlLog, error: 'make4ht html output missing' };
  }

  const pdfResult = runTex(latexmkPath ?? 'latexmk', ['-xelatex', '-interaction=nonstopmode']);
  const log = `${htmlLog}\n${spawnLog(pdfResult)}`;
  if (pdfResult.status !== 0 || !existsSync(pdfPath)) {
    return { success: false, log, error: 'latexmk xelatex pdf failed or missing' };
  }

  return { success: true, htmlPath, pdfPath, log };
}

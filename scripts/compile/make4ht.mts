/**
 * make4ht HTML + latexmk XeLaTeX PDF (certified convert lane).
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { texSpawnEnv } from './tex-tools.mts';

type SpawnTex = (
  binary: string,
  args: string[],
  options: ReturnType<typeof texSpawnOptions>
) => Pick<SpawnSyncReturns<string>, 'status' | 'stdout' | 'stderr' | 'error'>;

interface Make4htOptions {
  /** Must exist. */
  workDir: string;
  sourcePath: string;
  run?: SpawnTex;
  make4htPath?: string | null;
  latexmkPath?: string | null;
}

export type Make4htResult =
  | { success: true; htmlPath: string; pdfPath?: string; log: string }
  | { success: false; pdfPath?: undefined; log: string; error?: string };

function spawnLog(result: ReturnType<SpawnTex>) {
  return [result.error?.message, result.stdout, result.stderr]
    .filter(Boolean)
    .join('\n');
}

function texSpawnOptions(binary: string, workDir: string) {
  return {
    cwd: workDir,
    encoding: 'utf8' as const,
    maxBuffer: 10 * 1024 * 1024,
    env: texSpawnEnv(binary),
  };
}

export function compileWithMake4ht({
  workDir,
  sourcePath,
  run = spawnSync,
  make4htPath,
  latexmkPath,
}: Make4htOptions): Make4htResult {
  const base = basename(sourcePath, '.tex');
  const htmlPath = join(workDir, `${base}.html`);
  const pdfPath = join(workDir, `${base}.pdf`);
  const runTex = (binary: string, args: string[]) =>
    run(binary, [...args, `${base}.tex`], texSpawnOptions(binary, workDir));

  writeFileSync(join(workDir, `${base}.tex`), readFileSync(sourcePath, 'utf8'));

  // -x selects XeLaTeX; do not pass "xelatex" as a positional (make4ht treats it as the input file).
  const htmlResult = runTex(make4htPath ?? 'make4ht', ['-x']);
  const htmlLog = spawnLog(htmlResult);
  if (htmlResult.status !== 0) {
    return {
      success: false,
      log: htmlLog,
      error: `make4ht exited ${htmlResult.status}`,
    };
  }
  if (!existsSync(htmlPath)) {
    return {
      success: false,
      log: htmlLog,
      error: 'make4ht html output missing',
    };
  }

  const pdfResult = runTex(latexmkPath ?? 'latexmk', [
    '-xelatex',
    '-interaction=nonstopmode',
  ]);
  const log = `${htmlLog}\n${spawnLog(pdfResult)}`;
  if (pdfResult.status !== 0 || !existsSync(pdfPath)) {
    return {
      success: false,
      log,
      error: 'latexmk xelatex pdf failed or missing',
    };
  }

  return { success: true, htmlPath, pdfPath, log };
}

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';

import {
  compileWithMake4ht,
  type Make4htResult,
} from '../scripts/compile/make4ht.mts';
import { compileCertifiedResume } from '../scripts/compile/tex-engine.mts';
import { detectTexTools, texSpawnEnv } from '../scripts/compile/tex-tools.mts';

const sampleTex = String.raw`\documentclass{article}
\usepackage{titlesec}
\begin{document}
\title{Resume}
\section{Experience}
Hello
\end{document}
`;
const sampleHtml =
  '<html><head><title>Resume</title></head><body><h1>Experience</h1></body></html>';
const tools = {
  make4ht: '/tex/make4ht',
  latexmk: '/tex/latexmk',
  xelatex: '/tex/xelatex',
};

function tempDir(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'resume-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeTemp(t: TestContext, name: string, content: string) {
  const path = join(tempDir(t), name);
  writeFileSync(path, content);
  return path;
}

function compile(
  t: TestContext,
  {
    source = sampleTex,
    compileMake4ht,
  }: { source?: string; compileMake4ht: () => Make4htResult }
) {
  return compileCertifiedResume({
    sourcePath: writeTemp(t, 'resume.tex', source),
    outputDir: tempDir(t),
    tools,
    compileMake4ht,
  });
}

function compileOutput(t: TestContext, pdf: string): Make4htResult {
  return {
    success: true,
    htmlPath: writeTemp(t, 'resume.html', sampleHtml),
    pdfPath: writeTemp(t, 'resume.pdf', pdf),
    log: 'ok',
  };
}

test('texSpawnEnv prepends absolute binary dir to PATH', () => {
  const env = texSpawnEnv('/home/runner/texlive/bin/x86_64-linux/make4ht', {
    PATH: '/usr/bin',
  });
  assert.match(env.PATH ?? '', /^\/home\/runner\/texlive\/bin\/x86_64-linux/);
  assert.match(env.PATH ?? '', /\/usr\/bin$/);
  assert.equal(texSpawnEnv('make4ht', { PATH: '/usr/bin' }).PATH, '/usr/bin');
});

test('make4ht uses -x flag without a xelatex positional input', (t) => {
  const run = t.mock.fn((_binary: string, _args: string[]) => ({
    status: 1,
    stdout: '',
    stderr: 'boom',
  }));
  compileWithMake4ht({
    workDir: tempDir(t),
    sourcePath: writeTemp(t, 'resume.tex', sampleTex),
    run,
  });
  assert.equal(run.mock.callCount(), 1);
  assert.deepEqual(run.mock.calls[0].arguments[1], ['-x', 'resume.tex']);
});

test('out-of-budget package fails before shelling out', (t) => {
  const result = compile(t, {
    source: String.raw`\documentclass{article}
\usepackage{totallyunknown}
\begin{document}\end{document}`,
    compileMake4ht: () => {
      throw new Error('should not run');
    },
  });
  assert.equal(result.success, false);
  assert.equal(result.diagnostics[0].package, 'totallyunknown');
});

test('fatal TeX error returns structured failure without certified claim', (t) => {
  const result = compile(t, {
    compileMake4ht: () => ({
      success: false,
      log: 'fatal error',
      error: 'make4ht exited 1',
    }),
  });
  assert.equal(result.success, false);
  assert.equal(result.lane, 'certified');
  assert.equal(result.htmlPath, null);
  assert.match(result.diagnosticsJson, /tex_compile_failed/);
});

test('adapter refuses success when PDF is zero bytes', (t) => {
  const result = compile(t, { compileMake4ht: () => compileOutput(t, '') });
  assert.equal(result.success, false);
  assert.match(result.diagnosticsJson, /pdf_empty|pdf_not_pdf_header/);
});

test('happy path mock writes the PDF under outputDir', (t) => {
  const result = compile(t, {
    compileMake4ht: () => compileOutput(t, '%PDF-1.5\n%%EOF\n'),
  });
  assert.equal(result.success, true);
  assert.equal(result.tool, 'make4ht');
  assert.equal(result.lane, 'certified');
  assert.equal(result.htmlPath, null);
  assert.ok(result.pdfPath);
  assert.ok(readFileSync(result.pdfPath).length > 0);
});

test('live TeX resume convert when tools are installed', {
  skip: !detectTexTools().make4ht,
}, (t) => {
  const result = compileCertifiedResume({
    sourcePath: join('latex', 'resume.tex'),
    outputDir: tempDir(t),
  });
  assert.equal(result.success, true, result.error ?? result.log);
  assert.equal(result.htmlPath, null);
  assert.ok(result.pdfPath);
  assert.ok(readFileSync(result.pdfPath).length > 0);
});

import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';

import { convertAll } from '../scripts/commands/convert-latex.mts';
import type {
  CertifiedOptions,
  CertifiedResult,
} from '../scripts/compile/tex-engine.mts';
import {
  canReuseCertifiedArtifacts,
  shouldPreserveCertifiedArtifacts,
} from '../scripts/modules/convert/manifest.mts';
import type { HtmlConversion } from '../scripts/modules/latex/converter.mts';
import { hashSourceContent } from '../scripts/modules/latex/source-hash.mts';

const resumeBody = String.raw`\documentclass{article}
\usepackage{titlesec}
\title{Resume}
\author{Ada}
\date{2026}
\begin{document}\maketitle\section{Experience}Hi\end{document}
`;
const sourceHash = hashSourceContent(resumeBody);
const metadata = { title: 'Resume', author: 'Ada', date: '2026' };
const texTools = {
  make4ht: '/tex/make4ht',
  latexmk: '/tex/latexmk',
  xelatex: '/tex/xelatex',
};
const noTools = { make4ht: null, latexmk: null, xelatex: null };

function makeWorkspace(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'dual-lane-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const latexDir = join(root, 'latex');
  const outputDir = join(root, 'public', 'converted-docs');
  const manifestFile = join(root, 'public', 'documents-manifest.json');
  mkdirSync(latexDir, { recursive: true });
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(latexDir, 'resume.tex'), resumeBody);
  return { latexDir, outputDir, manifestFile };
}

const renderAs = (html: string) => (): HtmlConversion => ({
  success: true,
  html,
  metadata,
  error: null,
});
const readHtml = (outputDir: string) =>
  readFileSync(join(outputDir, 'resume.html'), 'utf8');

function fakeCertifiedCompile({
  outputDir,
  basename,
}: CertifiedOptions): CertifiedResult {
  const pdfPath = join(outputDir, `${basename}.pdf`);
  writeFileSync(pdfPath, '%PDF-1.5\n%%EOF\n');
  return {
    success: true,
    lane: 'certified',
    tool: 'make4ht',
    htmlPath: null,
    pdfPath,
    diagnostics: [],
    diagnosticsJson: '[]',
    error: null,
    log: '',
  };
}

test('TeX path writes HTML+PDF and manifest lane=certified with matching sourceHash', (t) => {
  const workspace = makeWorkspace(t);
  const result = convertAll({
    ...workspace,
    tools: texTools,
    compileCertified: fakeCertifiedCompile,
    renderHtml: renderAs('<html>fuzzy</html>'),
  });

  assert.equal(result.ok, true);
  assert.equal(result.manifest[0].lane, 'certified');
  assert.equal(result.manifest[0].sourceHash, sourceHash);
  assert.ok(existsSync(join(workspace.outputDir, 'resume.pdf')));
  assert.match(readHtml(workspace.outputDir), /fuzzy/);
});

test('TeX-less with matching prebuilt certified artifacts skips fuzzy overwrite', (t) => {
  const workspace = makeWorkspace(t);
  writeFileSync(
    join(workspace.outputDir, 'resume.html'),
    '<html>certified</html>'
  );
  writeFileSync(join(workspace.outputDir, 'resume.pdf'), '%PDF-1.5\n%%EOF\n');
  writeFileSync(
    workspace.manifestFile,
    JSON.stringify([
      { id: 'resume', ...metadata, lane: 'certified', sourceHash },
    ])
  );
  const renderHtml = t.mock.fn(renderAs('<html>fuzzy-overwrite</html>'));

  const result = convertAll({ ...workspace, tools: noTools, renderHtml });

  assert.equal(result.ok, true);
  assert.equal(result.manifest[0].lane, 'certified');
  assert.equal(renderHtml.mock.callCount(), 0);
  assert.equal(readHtml(workspace.outputDir), '<html>certified</html>');
});

test('TeX-less without matching prebuilts produces fuzzy HTML and does not invent certified lane', (t) => {
  const workspace = makeWorkspace(t);
  const result = convertAll({
    ...workspace,
    tools: noTools,
    renderHtml: renderAs('<html>fuzzy-only</html>'),
  });

  assert.equal(result.ok, true);
  assert.equal(result.manifest[0].lane, 'fuzzy');
  assert.equal(result.manifest[0].pdfPath, undefined);
  assert.match(readHtml(workspace.outputDir), /fuzzy-only/);
});

test('fuzzy run refuses to replace certified PDF when sourceHash still matches', (t) => {
  const { outputDir } = makeWorkspace(t);
  writeFileSync(join(outputDir, 'resume.pdf'), '%PDF-1.5\ncertified\n');
  const prior = { lane: 'certified' as const, sourceHash };

  assert.equal(
    shouldPreserveCertifiedArtifacts(outputDir, 'resume', sourceHash, prior),
    true
  );
  assert.equal(
    canReuseCertifiedArtifacts(outputDir, 'resume', sourceHash, prior),
    false
  );
});

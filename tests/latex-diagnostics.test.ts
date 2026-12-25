import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import {
  extractUsedPackages,
  findBudgetViolations,
} from '../scripts/modules/latex/diagnostics.mts';

const resumeTex = readFileSync(join('latex', 'resume.tex'), 'utf8');

test('resume preamble packages are all present in the allowlist', () => {
  assert.ok(extractUsedPackages(resumeTex).length > 0);
  assert.deepEqual(findBudgetViolations(resumeTex), []);
});

test('invented package is reported with the package name in diagnostics', () => {
  const latex = String.raw`\documentclass{article}
\usepackage{titlesec}
\usepackage{totallyunknown}
\begin{document}\end{document}`;
  const diagnostics = findBudgetViolations(latex);
  assert.equal(diagnostics.length, 1);
  assert.equal(diagnostics[0].code, 'out_of_budget_package');
  assert.equal(diagnostics[0].package, 'totallyunknown');
  assert.equal(diagnostics[0].lane, 'certified');
  assert.match(diagnostics[0].message, /totallyunknown/);
});

/**
 * Structured convert diagnostics for certified / fuzzy lanes.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const texDir = join(import.meta.dirname, '../../tex');

export interface Diagnostic {
  code: string;
  message: string;
  package?: string;
  lane: string;
}

function loadAllowlist(filename: string): string[] {
  return JSON.parse(readFileSync(join(texDir, filename), 'utf8'));
}

/**
 * Extract `\usepackage` base names from LaTeX source.
 */
export function extractUsedPackages(latexContent: string) {
  const names = [
    ...latexContent.matchAll(/\\usepackage(?:\[[^\]]*\])?\{([^}]+)\}/g),
  ].flatMap((match) => match[1].split(',').map((name) => name.trim()));
  return [...new Set(names.filter(Boolean))];
}

/**
 * Return diagnostics for packages / class outside the certified budget.
 */
export function findBudgetViolations(latexContent: string) {
  const allowedPackages = loadAllowlist('allowed-packages.json');
  const allowedClasses = loadAllowlist('allowed-document-classes.json');
  const diagnostics: Diagnostic[] = [];

  const documentClass = /\\documentclass(?:\[[^\]]*\])?\{([^}]+)\}/
    .exec(latexContent)?.[1]
    .trim();
  if (documentClass && !allowedClasses.includes(documentClass)) {
    diagnostics.push({
      code: 'out_of_budget_documentclass',
      message: `Document class "${documentClass}" is outside the certified fidelity budget`,
      package: documentClass,
      lane: 'certified',
    });
  }

  for (const name of extractUsedPackages(latexContent)) {
    if (!allowedPackages.includes(name)) {
      diagnostics.push({
        code: 'out_of_budget_package',
        message: `Package "${name}" is outside the certified fidelity budget`,
        package: name,
        lane: 'certified',
      });
    }
  }

  return diagnostics;
}

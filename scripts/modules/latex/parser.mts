/**
 * LaTeX macro parsing functions
 * Handles parsing of custom resume macros with proper brace counting
 */

/** Full macro text, then its arguments. */
export type MacroMatch = string[];

/**
 * Parses LaTeX macro arguments with proper brace counting
 * Handles nested braces correctly
 */
export function parseLatexMacro(
  content: string,
  macroName: string,
  argCount: number
) {
  const matches: MacroMatch[] = [];

  for (const match of content.matchAll(
    new RegExp(String.raw`\\${macroName}\{`, 'g')
  )) {
    const args: string[] = [];
    let openingBrace = match.index + match[0].length - 1;
    let end = openingBrace;

    while (openingBrace !== -1 && args.length < argCount) {
      const argument = readBraceArgument(content, openingBrace);
      if (!argument) break;

      args.push(argument.value);
      end = argument.end;
      openingBrace = findNextArgumentStart(content, end);
    }

    if (args.length === argCount) {
      matches.push([content.slice(match.index, end + 1), ...args]);
    }
  }

  return matches;
}

function readBraceArgument(content: string, openingBrace: number) {
  let depth = 0;

  for (let pos = openingBrace; pos < content.length; pos++) {
    if (content[pos] === '{') {
      depth++;
    } else if (content[pos] === '}') {
      depth--;
      if (depth === 0) {
        return { value: content.slice(openingBrace + 1, pos).trim(), end: pos };
      }
    }
  }

  return null;
}

/**
 * Finds the "{" of the next argument, skipping % comments.
 * A letter or a backslash first means the macro has no further arguments.
 */
function findNextArgumentStart(content: string, closingBrace: number) {
  const gap = /(?:%[^\r\n]*[\r\n]|[^%{\\a-zA-Z])*\{/y;
  gap.lastIndex = closingBrace + 1;
  return gap.test(content) ? gap.lastIndex - 1 : -1;
}

/**
 * Extracts all resume macro matches from LaTeX content
 */
export function extractMacroMatches(latexContent: string) {
  return {
    trioTitle: parseLatexMacro(latexContent, 'resumeTrioHeadingTitle', 4),
    quadDetails: parseLatexMacro(latexContent, 'resumeQuadHeadingDetails', 3),
    quadHeading: parseLatexMacro(latexContent, 'resumeQuadHeading', 4),
    sectionType: [
      ...latexContent.matchAll(
        /\\resumeSectionType\{([^}]*)\}\{([^}]*)\}\{([^}]*)\}/g
      ),
    ],
  };
}

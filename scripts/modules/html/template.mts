/**
 * HTML template — wraps converted resume body with the resume framework CSS.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { SITE } from '../../shared/config.mts';
import type { DocumentMetadata } from '../../shared/utils.mts';

const stylesDir = join(import.meta.dirname, 'styles');

/** Cascade order: later files override earlier ones. */
const STYLE_FILES = [
  'tokens.css',
  'base.css',
  'contact.css',
  'entries.css',
  'footer.css',
  'responsive.css',
];

/**
 * Returns the CSS styles for the HTML document (resume layout framework).
 */
export function getStyles() {
  return STYLE_FILES.map((file) =>
    readFileSync(join(stylesDir, file), 'utf8')
  ).join('');
}

/**
 * Wraps content in full HTML document template
 */
export function wrapInHtmlTemplate(
  content: string,
  metadata: Pick<DocumentMetadata, 'title'>
) {
  const currentYear = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${metadata.title}</title>
    <script id="MathJax-script" async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Source+Sans+Pro:ital,wght@0,200;0,300;0,400;0,600;0,700;0,900;1,200;1,300;1,400;1,600;1,700;1,900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Public+Sans:ital,wght@0,400;0,600;0,700;1,400;1,600;1,700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://use.fontawesome.com/releases/v6.5.2/css/all.css" integrity="sha384-B4dIYHKNBt8Bc12p+WXckhzcICo0wtJAoU8YZTY5qE0Id1GSseTk6S+L3BlXeVIU" crossorigin="anonymous" />
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" crossorigin="anonymous" referrerpolicy="no-referrer" />
    <style>${getStyles()}</style>
</head>
<body>
    <main class="resume-page">${content}</main>
    <div class="converter-footer">
        Generated with <a href="${SITE.repositoryUrl}" target="_blank" rel="noopener">LaTeX to HTML Converter</a><br>
        © ${currentYear} ${SITE.copyrightHolder}. Licensed under <a href="${SITE.repositoryUrl}/blob/main/LICENSE" target="_blank" rel="noopener">MIT License</a>
    </div>
</body>
</html>`;
}

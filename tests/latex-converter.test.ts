import assert from 'node:assert/strict';
import test from 'node:test';

import { convertLatexToHtml } from '../scripts/modules/latex/converter.mts';

test('converts valid LaTeX input and returns metadata', () => {
  const result = convertLatexToHtml(
    String.raw`\title{Resume}\author{Ada Lovelace}\date{2026}\begin{document}\maketitle\end{document}`
  );

  assert.equal(result.success, true);
  assert.equal(result.metadata.title, 'Resume');
  assert.match(result.html, /<span class="macro macro-maketitle"><\/span>/);
});

const headings = {
  quad: String.raw`\resumeQuadHeading{School}{City}{Degree}{2020 -- 2021}`,
  details: String.raw`\resumeQuadHeadingDetails{\href{https://org.example}{Org}}{2022}{Role}`,
  trio: String.raw`\resumeTrioHeadingTitle{Project}{Go}{\href{https://p.example}{Code}}{Lead}`,
};

for (const [first, second] of [
  ['quad', 'trio'],
  ['quad', 'details'],
  ['details', 'trio'],
] as const) {
  test(`keeps a ${second} heading that directly follows a ${first} heading`, () => {
    const { html } = convertLatexToHtml(
      String.raw`\begin{document}\section{Work}${headings[first]}
${headings[second]}\end{document}`
    );
    assert.ok(html);
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const names = { quad: 'School', details: 'Org', trio: 'Project' };

    assert.ok(main.includes(`<strong>${names[first]}</strong>`));
    assert.ok(main.includes(`<strong>${names[second]}</strong>`));
    assert.equal(main.split('<div').length, main.split('</div>').length);
  });
}

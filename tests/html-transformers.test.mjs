import assert from 'node:assert/strict';
import test from 'node:test';

import {
  applyFinalCleanups,
  cleanupParagraphWrappers,
} from '../scripts/modules/html/transformers/cleanup.mjs';
import { promoteHeadings } from '../scripts/modules/html/transformers/document.mjs';
import {
  processHeadingListMacros,
  processListMacros,
} from '../scripts/modules/html/transformers/lists.mjs';

test('promotes headings and converts custom list markers', () => {
  assert.equal(
    promoteHeadings('<h4>Education</h4><h3>Experience</h3>'),
    '<h2>Education</h2><h2>Experience</h2>'
  );
  assert.equal(
    processListMacros(
      '<p><span class="macro macro-resumeItemListStart"></span>First<span class="macro macro-resumeItem"></span>Second<span class="macro macro-resumeItemListEnd"></span></p>'
    ),
    '<p><ul class="resume-items"><li>First</li><li>Second</li></ul></p>'
  );
});

test('converts heading list markers', () => {
  assert.equal(
    processHeadingListMacros(
      '<span class="macro macro-resumeHeadingListStart"></span>Skills<span class="macro macro-resumeHeadingListEnd"></span>'
    ),
    '<div class="resume-heading-list">Skills</div>'
  );
});

test('removes duplicate external-link attributes during final cleanup', () => {
  assert.equal(
    applyFinalCleanups(
      '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Link</a>'
    ),
    '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Link</a>'
  );
});

test('unwraps paragraphs around layout blocks, including empty ones', () => {
  assert.equal(
    cleanupParagraphWrappers('<p>Intro</p><p></p><p><div class="quad">A</div></p>'),
    '<p>Intro</p><div class="quad">A</div>'
  );
});

test('drops the leftover columns of a trio whose title was swallowed', () => {
  assert.equal(
    cleanupParagraphWrappers(
      '<div class="quad"><div>A</div></div>\n<div class="trio-tech"><em>T</em></div>\n<div class="trio-link">L</div>\n</div>'
    ),
    '<div class="quad"><div>A</div></div>\n\n</div>'
  );
});

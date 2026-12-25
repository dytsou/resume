import assert from 'node:assert/strict';
import test from 'node:test';

import { getStyles } from '../scripts/modules/html/template.mjs';
import { createStaticIndex, fillSiteMeta } from '../scripts/shared/static-index.mjs';

test('injects generated resume content and styles into the static page', () => {
  const result = createStaticIndex(
    '<html><head><!-- RESUME_STYLES --></head><body><main><!-- RESUME_CONTENT --></main><!-- DOWNLOAD_BUTTON --></body></html>',
    '<html><head><style>.resume-page { color: red; }</style></head><body><article>Resume</article><div class="converter-footer">Footer</div></body></html>',
    '/converted-docs/resume.pdf',
  );

  assert.match(result, /href="\/converted-docs\/resume\.pdf"/);
  assert.match(result, /<style>\.resume-page \{ color: red; \}<\/style>/);
  assert.match(result, /<article>Resume<\/article>/);
  assert.match(result, /download="resume\.pdf"/);
  assert.match(result, /download-resume-button/);
  assert.match(
    result,
    /<div class="converter-footer">\s*<div class="theme-control">\s*<button type="button" class="theme-toggle" aria-pressed="false" aria-label="Switch to dark mode">Switch to dark mode<\/button>\s*<\/div>Footer\s*<\/div>/,
  );
});

test('uses certified PDF path for download href', () => {
  const result = createStaticIndex(
    '<html><body><!-- DOWNLOAD_BUTTON --></body></html>',
    '<html><body><div class="converter-footer">Footer</div></body></html>',
    '/resume/converted-docs/resume.pdf',
  );

  assert.match(result, /href="\/resume\/converted-docs\/resume\.pdf"/);
});

test('omits download button when PDF href is absent', () => {
  const result = createStaticIndex(
    '<html><body><!-- DOWNLOAD_BUTTON --></body></html>',
    '<html><body></body></html>',
    '',
  );

  assert.doesNotMatch(result, /download-resume-button/);
});

test('preserves generated theme tokens when injecting resume styles', () => {
  const result = createStaticIndex(
    '<html><head><!-- RESUME_STYLES --></head><body></body></html>',
    `<html><head><style>${getStyles()}</style></head><body></body></html>`,
  );

  assert.match(result, /--page-bg:\s*#faf8f2/);
  assert.match(result, /:root\[data-theme=["']dark["']\]/);
});

test('preserves script assets with attributes on the closing tag', () => {
  const result = createStaticIndex(
    '<html><head><!-- RESUME_ASSETS --></head><body></body></html>',
    '<html><head><script src="/mathjax.js"></script ></head><body></body></html>',
  );

  assert.match(result, /<script src="\/mathjax\.js"><\/script >/);
});

test('fills site placeholders and escapes them for attributes', () => {
  const template = '<title>{{title}}</title><meta content="{{description}}">';

  assert.equal(
    fillSiteMeta(template, { title: 'A & B', description: 'Says "hi"' }),
    '<title>A &amp; B</title><meta content="Says &quot;hi&quot;">'
  );
  assert.throws(() => fillSiteMeta('{{unknown}}', {}));
});

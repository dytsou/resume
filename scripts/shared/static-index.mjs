function extractSection(source, tagName) {
  const match = new RegExp(
    String.raw`<${tagName}[^>]*>([\s\S]*?)</${tagName}>`,
    'i'
  ).exec(source);
  return match?.[1]?.trim() ?? '';
}

function extractStyles(source) {
  return [...source.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((match) => `<style>${match[1]}</style>`)
    .join('\n');
}

function extractHeadAssets(source) {
  const head = extractSection(source, 'head');
  return [
    ...head.matchAll(/<link\b[^>]*>/gi),
    ...head.matchAll(/<script\b[^>]*>[\s\S]*?<\/script(?:\s[^>]*)?>/gi),
  ]
    .map((match) => match[0])
    .join('\n');
}

const themeToggle = `<div class="theme-control">
            <button type="button" class="theme-toggle" aria-pressed="false" aria-label="Switch to dark mode">Switch to dark mode</button>
        </div>`;

function injectThemeToggle(body) {
  if (body.includes('class="theme-toggle"')) {
    return body;
  }

  return body.replace(
    /<div\b[^>]*class=["'][^"']*\bconverter-footer\b[^"']*["'][^>]*>/i,
    (footerTag) => `${footerTag}\n        ${themeToggle}`,
  );
}

function escapeAttribute(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
}

const downloadIcon = `<span class="button-icon" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></span>`;

function renderDownloadButton(pdfHref) {
  const href = pdfHref.trim();
  if (!href) {
    return '';
  }

  return `<div class="download-button-wrapper"><a class="download-resume-button" href="${escapeAttribute(href)}" download="resume.pdf" aria-label="Download Resume">${downloadIcon}</a></div>`;
}

/**
 * Fills the {{name}} placeholders of index.html.
 *
 * @param {string} template
 * @param {{ title: string, description: string, url: string }} meta
 */
export function fillSiteMeta(template, meta) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, name) =>
    escapeAttribute(meta[name]),
  );
}

/**
 * Build the static index HTML.
 * Download button uses the certified in-tree PDF when `pdfHref` is set.
 *
 * @param {string} template
 * @param {string} resumeHtml
 * @param {string} [pdfHref] site-relative or absolute href to resume PDF
 */
export function createStaticIndex(template, resumeHtml, pdfHref = '') {
  const body = injectThemeToggle(extractSection(resumeHtml, 'body'));

  return template
    .replace('<!-- RESUME_ASSETS -->', extractHeadAssets(resumeHtml))
    .replace('<!-- RESUME_STYLES -->', extractStyles(resumeHtml))
    .replace('<!-- RESUME_CONTENT -->', body)
    .replace('<!-- DOWNLOAD_BUTTON -->', renderDownloadButton(pdfHref));
}

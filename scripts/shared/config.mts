/**
 * Configuration constants for LaTeX to HTML conversion
 */

export const CONFIG = {
  latexDir: './latex',
  outputDir: './public/converted-docs',
  manifestFile: './public/documents-manifest.json',
};

/** Public identity shown on the site. */
export const SITE = {
  title: 'Dong-You Tsou — Resume',
  description:
    'Resume of Dong-You Tsou, including software engineering experience at LINE Taiwan Limited, research at NYCU labs, and selected projects.',
  copyrightHolder: 'Tsou, Dong-You',
  repositoryUrl: 'https://github.com/dytsou/resume',
};

export const ICON_MAP: Record<string, string> = {
  faLinkedin: 'fab fa-linkedin',
  faGithub: 'fab fa-github',
  faEnvelope: 'fas fa-envelope',
  faMobile: 'fas fa-mobile',
};

export const LIST_MARKERS = {
  start: '<span class="macro macro-resumeItemListStart"></span>',
  end: '<span class="macro macro-resumeItemListEnd"></span>',
  item: '<span class="macro macro-resumeItem"></span>',
};

// Worker settings for the Cloudflare Vite plugin (build output) and `cf deploy --prebuilt`.
// The public path and origin are defined only here: the Worker reads them from bindings,
// and vite.config.ts imports BASE_PATH, so nothing else should hardcode them.
export const BASE_PATH = '/resume';
export const CANONICAL_ORIGIN = 'https://dy.tsou.me';
export const CANONICAL_HOST_SUFFIX = 'tsou.me';
// Zone name the deploy workflow looks up to enable Cloudflare Markdown for Agents.
export const MARKDOWN_ZONE_NAME = 'dy.tsou.me';

export default {
  worker: {
    name: 'resume',
    compatibilityDate: '2026-06-25',
    compatibilityFlags: ['nodejs_compat'],
    // Only runs for requests outside BASE_PATH (assets answer everything under it).
    entrypoint: './worker/redirect.mjs',
    env: {
      BASE_PATH: { type: 'text', value: BASE_PATH },
      CANONICAL_ORIGIN: { type: 'text', value: CANONICAL_ORIGIN },
      CANONICAL_HOST_SUFFIX: { type: 'text', value: CANONICAL_HOST_SUFFIX },
    },
    observability: {
      enabled: true,
      headSamplingRate: 1,
      logs: {
        enabled: true,
        headSamplingRate: 1,
        invocationLogs: true,
        persist: true,
      },
      traces: { enabled: true, headSamplingRate: 1, persist: true },
    },
    // Served at dy.tsou.me/resume/. Files stay at the root of the build output; Vite's base is BASE_PATH + '/'.
    assets: {
      basePath: BASE_PATH,
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: 'single-page-application',
    },
    domains: ['resume.tsou.me'],
    triggers: [
      // More specific than the dytsou/site front door's dy.tsou.me/*.
      { type: 'fetch', pattern: 'dy.tsou.me/resume', zone: 'tsou.me' },
      { type: 'fetch', pattern: 'dy.tsou.me/resume/*', zone: 'tsou.me' },
    ],
  },
};

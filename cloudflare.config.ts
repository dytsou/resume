// Read by the Cloudflare Vite plugin (v2), which no longer reads wrangler.toml.
// shortcut: wrangler.toml duplicates these values because wrangler cannot read the v2 build output yet; delete wrangler.toml once deploy uses `cf deploy --prebuilt`.
export default {
  worker: {
    name: 'resume',
    compatibilityDate: '2026-06-25',
    compatibilityFlags: ['nodejs_compat'],
    // Only runs for requests outside /resume (assets.basePath answers everything under it).
    entrypoint: './worker/canonical.mjs',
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
    // Served at dy.tsou.me/resume/. Files stay at the root of the build output; Vite's base is /resume/.
    assets: {
      basePath: '/resume',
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

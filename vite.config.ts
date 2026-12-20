import { readFileSync, existsSync } from 'node:fs';
import { defineConfig } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import { createStaticIndex } from './scripts/shared/static-index.mjs';
import { BASE_PATH } from './cloudflare.config.ts';

// Served at dy.tsou.me/resume/ (BASE_PATH in cloudflare.config.ts), in dev too.
const deployBase = process.env.BASE_PATH ?? `${BASE_PATH}/`;

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    {
      name: 'static-resume-index',
      transformIndexHtml(html: string) {
        const resumePath = 'public/converted-docs/resume.html';
        const resumePdfPath = 'public/converted-docs/resume.pdf';
        const source = existsSync(resumePath)
          ? readFileSync(resumePath, 'utf8')
          : '';
        const pdfHref = existsSync(resumePdfPath)
          ? `${deployBase}converted-docs/resume.pdf`.replace(/\/{2,}/g, '/')
          : '';
        return createStaticIndex(html, source, pdfHref);
      },
    },
    cloudflare(),
  ],
  base: deployBase,
  optimizeDeps: {},
});

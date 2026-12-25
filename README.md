# LaTeX Resume Converter

This project converts LaTeX documents into styled, responsive HTML and serves the generated resume as a static HTML page with a small Vanilla JS enhancement. The production site is deployed as a Cloudflare Worker with static assets and is available at [dy.tsou.me/resume](https://dy.tsou.me/resume/).

## Features

- Converts every `.tex` file in `latex/` to a standalone HTML document
- **Dual-lane convert for `resume.tex`:** certified TeX-running lane (`make4ht` + XeLaTeX) when TeX is available; fuzzy `@unified-latex` otherwise
- Certified lane also writes `public/converted-docs/resume.pdf` and records `lane` / `sourceHash` in the manifest
- TeX-less builds may reuse hash-matched certified prebuilts without fuzzy overwrite
- Preserves resume-specific macros for headings, skills, lists, contacts, links, and icons
- Renders math in the generated documents with MathJax
- Embeds the generated resume content directly in the static page for SEO
- PDF download uses the certified in-tree `converted-docs/resume.pdf` when present
- Fails the build when any LaTeX document cannot be converted (CI sets `CONVERT_REQUIRE_CERTIFIED=1`)
- Deploys through GitHub Actions after CI succeeds

## Requirements

- Node.js 26.15.1 or newer
- pnpm 11 (enabled with Corepack)
- Optional for certified convert: TeX Live with XeLaTeX and `make4ht` — see `scripts/tex/tl_packages`

```bash
corepack enable
pnpm install
```

## Adding or Updating a Resume

Put source documents in `latex/`. The default document is `latex/resume.tex`; the converter also processes any other files with a `.tex` extension.

```text
latex/
└── resume.tex
```

The converter extracts `\title{...}`, `\author{...}`, and `\date{...}` metadata. Missing values fall back to `Untitled Document`, `Unknown Author`, and the current date.

## Development

Convert the LaTeX sources without building the application:

```bash
pnpm run convert
```

Start the Vite development server:

```bash
pnpm run dev
```

Build the application (conversion runs automatically first), then preview the production output with Wrangler:

```bash
pnpm run build
pnpm run preview
```

Generated HTML (and certified PDF) files are written to `public/converted-docs/` and the conversion manifest to `public/documents-manifest.json`. These generated files, along with `dist/`, are ignored by Git. Fidelity budget allowlists live under `scripts/tex/`.

## Configuration

The site is served at `/resume/` everywhere, including `pnpm run dev`. The public path (`BASE_PATH`) and canonical origin are defined only in `cloudflare.config.ts`; the Worker receives them as bindings, and `vite.config.ts` imports `BASE_PATH`. `assets.basePath` uses it too, so the build output keeps its files at the root while Workers Static Assets serves them under the prefix. Vite's `base` (overridable with the `BASE_PATH` env var) matches it. Paths in `public/_headers` use the full public path, including `/resume`.

The site title, description and footer details are in `SITE` in `scripts/shared/config.mts`.

When `public/converted-docs/resume.pdf` exists after convert, the download button links to that file under the site base path.

## Commands

| Command                  | Description                                        |
| ------------------------ | -------------------------------------------------- |
| `pnpm run dev`           | Start the Vite development server                  |
| `pnpm run convert`       | Convert all LaTeX files                            |
| `pnpm run convert:latex` | Run the LaTeX conversion module directly           |
| `pnpm run build`         | Convert LaTeX files and build the Vite application |
| `pnpm run preview`       | Build and serve locally with Wrangler              |
| `pnpm run lint`          | Run Biome lint (150 lines/file, 40/function max)   |
| `pnpm run check`         | Check formatting and lint rules with Biome         |
| `pnpm run typecheck`     | Run the TypeScript checker                         |
| `pnpm test`              | Run Node.js tests                                  |
| `pnpm run format`        | Format supported source files with Biome           |
| `pnpm run format:check`  | Check Biome formatting                             |
| `pnpm run deploy`        | Build and deploy with Wrangler                     |

## CI and Deployment

`.github/workflows/ci.yml` runs Biome formatting and lint checks, tests, type checking, and a production build on pushes and pull requests. The main-branch build verifies `.cloudflare/output/v1/workers/default/assets/index.html` and `worker.config.json` (the Cloudflare Vite plugin's Build Output Specification), and checks the `/resume/` asset prefix.

`.github/workflows/deploy.yml` runs after successful CI on `main` (or manually). It builds the Worker with `vite build`, replaces the static files with the artifact's `v1/workers/default/assets`, and runs `cf deploy --prebuilt`: the Worker code and config come from the checked-out commit, and the build artifact (downloaded outside the workspace) only supplies the static files. Only CI runs triggered by a push to this repository's `main` deploy. The `resume` Worker takes the routes `dy.tsou.me/resume` and `dy.tsou.me/resume/*`, which are more specific than the `dytsou/site` front door's `dy.tsou.me/*`, so those requests reach it directly. `worker/redirect.ts` only sees requests outside `/resume` and redirects them to `https://dy.tsou.me/resume/`.

The configured deployment URLs are:

- Canonical: `https://dy.tsou.me/resume/`
- Custom domain: `https://resume.tsou.me` (redirects to the canonical URL)

To deploy locally with Wrangler:

```bash
pnpm run deploy
```

The GitHub Actions deployment requires `CLOUDFLARE_API_TOKEN` (Workers Scripts edit on the account, Workers Routes edit on the `tsou.me` zone) and `CLOUDFLARE_ACCOUNT_ID` secrets.

The publish workflow publishes the `@dytsou/resume-converter` package to npmjs and GitHub Packages when its package or converter sources change. `prepack` compiles `scripts/` and `src/` to JavaScript first, because Node.js does not run TypeScript from `node_modules`.

## Project Structure

```text
resume/
├── latex/                         # LaTeX source documents
├── scripts/
│   ├── convert-latex.mts          # CLI entry point (`pnpm run convert`)
│   ├── commands/                  # Conversion command
│   ├── compile/                   # Certified TeX compile and fidelity checks
│   ├── modules/convert/           # Certified and fuzzy lanes, manifest
│   ├── modules/latex/             # LaTeX parsing and conversion
│   ├── modules/html/
│   │   ├── components/            # Contact, entry and skill markup
│   │   ├── transformers/          # LaTeX HTML -> component markup, cleanup
│   │   └── styles/                # Resume CSS, joined in template.mts
│   └── shared/                    # Shared configuration and utilities
├── src/
│   ├── main.ts                    # Small Vanilla JS enhancements
│   └── components/                # Theme toggle and download button
├── public/                        # Static assets and generated conversion output
├── tests/                         # Node.js unit tests
├── vite.config.ts                 # Vite and deployment path configuration
├── worker/redirect.ts             # Redirects requests outside /resume to the canonical URL
└── cloudflare.config.ts           # Cloudflare Worker, assets and routes
```

## Technologies

- Static HTML with Vanilla JS
- Vite 8 with `@cloudflare/vite-plugin`
- Cloudflare Pages and Wrangler
- `@unified-latex` and `unified`
- MathJax
- GitHub Actions

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).

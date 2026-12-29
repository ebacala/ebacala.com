# AGENTS.md

Personal website and blog: static Astro site, Tailwind v4, deployed on Cloudflare.

## Node version

Start every shell command that runs Node, pnpm or Astro with `source ~/.nvm/nvm.sh && nvm use`, which switches to the version in `.nvmrc`. Each command runs in a fresh shell, so chain it in the same command:

```sh
source ~/.nvm/nvm.sh && nvm use && pnpm test:smoke
```

`.nvmrc` is the project's Node version; the shell's default Node may differ. Without `nvm use`, Astro can exit with "Node.js vX is not supported by Astro!".

## Verifying changes

`pnpm test:smoke` is the done-check for any change: it runs the full build (OG images, `astro check`, Astro build) and then the Playwright tests against the built `dist/`.

- `pnpm test:e2e` tests whatever is already in `dist/`. After editing source, rebuild first, or the tests pass against stale output.
- Screenshot baselines live in `tests/visual.spec.ts-snapshots/`, one set per platform: `-darwin.png` for local runs, `-linux.png` for CI. When a visual test fails, open the expected/actual/diff images in `test-results/` (in CI, the run's `test-results` artifact).
- Update baselines only when the visual change is intended, update both sets, and say so in the PR. For macOS, run `pnpm test:e2e --update-snapshots`. For Linux, push, then copy each `<name>-actual.png` from the failed run's artifact (`gh run download <run-id> -n test-results`) over `<name>-chromium-linux.png`: the fonts must be the GitHub runner's.

## Blog posts

Each post lives in `blog/<slug>/<slug>.md`, next to its images. The frontmatter `id` equals `<slug>` and sets the URL `/blog/<id>/`; the schema is in `src/content.config.ts`.

To add a post's OG image: run `pnpm generate-og-images` (it only renders posts with no `og_image.png` yet), add `ogImage: ./og_image.png` to the frontmatter, and commit the PNG.

`scripts/generate-og-image.js` is minified output from the separate `ebacala/ebacala.com-OG-Image-Generator` repo; make template changes there. `scripts/generate-all-og-images.js` is the editable driver.

## Styling and markup

- Tailwind v4 has no config file: global styles are in `src/assets/css/main.css`, and component `<style>` blocks that use `@apply` start with `@reference` to it.
- Astro strips whitespace between inline elements in `.astro` templates, so text between links on separate lines gets glued together. Write the spaces explicitly: `</a>{" or "}<a>`.
- `trailingSlash` is `"always"`: write internal links with a trailing slash (`/blog/`, `/credits/`).
- `public/tools/minimalist-wallpapers-generator/` is a standalone Alpine.js app served as-is, outside Astro; it reaches the sitemap through `customPages` in `astro.config.mjs`.
- The CV is `public/cv.pdf`; updating it means replacing that file.

## Dependencies

- TypeScript stays on 6: `astro check` does not support TypeScript 7 yet, and Dependabot ignores TypeScript majors until it does.
- Upgrade majors one per branch, and check the package's migration guide before running the smoke tests.

## Git

Branch from `main` and open one PR per concern. Commit messages use conventional prefixes: `feat`, `fix`, `chore`, `deps`, `docs`, `test`, `style`.

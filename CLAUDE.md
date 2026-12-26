# nextjs-portfolio

Edward Urban's portfolio, edwardurban.com. Next.js App Router, Tailwind and Motion. There is no database,
no login and no environment variables. Pages are in `app/`, and their content is written inline in each `page.tsx`.

## Commands

| Task | Command |
| --- | --- |
| Install | `pnpm install` |
| Dev server | `pnpm dev --port <free port>` |
| Unit tests | `pnpm test`, or `pnpm test <path>` for one file |
| E2E | `pnpm test:e2e`, or `pnpm test:e2e <spec>`. Builds the app and serves it on port 3210 (`E2E_PORT` to change it) |
| E2E against a running server or a deployment | `E2E_BASE_URL=<url> pnpm test:e2e` |
| Typecheck | `pnpm typecheck` |
| Lint | `pnpm lint` |
| Final checks | `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm audit` |

The first E2E run on a machine needs `pnpm exec playwright install chromium`.

Branches are `feat/<slug>` or `fix/<slug>`, cut from `main` and merged into it.

## Traps

- **Filename case.** macOS ignores it and Linux doesn't. `ui/Button` for `button.tsx`, or `/ge.png` for
  `GE.png`, works on a Mac and breaks elsewhere. `tests/unit/file-casing.test.ts` catches both.
- **`<main>` is a stacking context**, because of its `viewTransitionName`. No z-index inside it can rise
  above the navbar. Anything that covers the page has to be portalled to `document.body`.
- **A mouse drag ends in a click.** An element that is both draggable and clickable has to ignore it.
- **The resume needs the internet.** `ResumePdf.tsx` loads the pdf.js worker from unpkg at the version
  `react-pdf` depends on. The E2E fixture serves that file locally, so after a `react-pdf` upgrade also
  check that the unpkg URL exists.
- **pdf.js has to be its legacy build**, set in `next.config.js` and in the worker URL. The modern one crashes
  the resume page in browsers from 2025 and earlier, and current Chromium won't show it.
  `pdfjs-dist` is a direct dependency only so that alias resolves: keep it at exactly the version `react-pdf` uses.
- **`ResumePdf` must stay behind `ssr: false`.** Importing `react-pdf` on the server throws, and fails the build.
- **The homepage phone plays `public/merch-widget.mp4` if that file exists at build time.** Without it, the phone shows a drawing.
  The real widget can't be framed: DraftKings sends `X-Frame-Options: SAMEORIGIN`.
- **The App Store numbers on the homepage are read from Apple** in `lib/app-store.ts`, at build and then daily. If Apple can't be
  reached, the page shows the link without them. Apple has no embed for them.
- **`SkillPool` draws outside React.** `lib/honeycomb.ts` holds the motion and the component writes styles straight to the
  dots each frame. Rendering 46 dots 60 times a second through React state would be slow.
- **The page scrolls inside a `div` in `layout.tsx`, which has to stay `relative`.** Otherwise absolute elements, `sr-only` ones
  included, stretch the document behind it, and scrolling to a section can carry the navbar off screen.
- **Link to a section of the same page with `ScrollLink`**, not a plain `<a href="#…">`. `next-view-transitions` freezes on a
  repeated hash link and breaks Back after one.
- **Two packages are held back.** `typescript` stays on 6 until `typescript-eslint` supports 7 (its peer
  range is `<6.1.0`). `@types/node` stays on the major in `.nvmrc`, which is also what Vercel runs.
- **`pnpm lint` already fails**, with 15 errors in `app/`, mostly React Compiler rules. A change should add none.
- **`typecheck` and `build` can't run at once.** The build rewrites `.next/types`, which `tsc` reads.
- **A push may not deploy.** Past deployments look like they came from the Vercel CLI, and PRs get no preview.

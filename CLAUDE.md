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
- **The resume needs the internet.** `Resume.tsx` loads the pdf.js worker from unpkg at the version
  `react-pdf` depends on. The E2E fixture serves that file locally, so after a `react-pdf` upgrade also
  check that the unpkg URL exists.
- **`pnpm lint` already fails**, with 17 errors in `app/`, mostly React Compiler rules. A change should add none.
- **`typecheck` and `build` can't run at once.** The build rewrites `.next/types`, which `tsc` reads.
- **A push may not deploy.** Deployments so far were made with the Vercel CLI, not by a push to `main`.

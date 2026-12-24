---
name: implement
description: Take a change to this portfolio end to end. Cut a worktree off main, plan it and audit the plan, implement it, get the unit and E2E tests passing, check it in a browser on desktop and mobile, and open a reviewed PR against main. Use when asked to implement a described change and open the PR.
argument-hint: <the brief, or a link to it>
---

# Implement a change

One piece of work, one worktree, one PR into `main`. You get a brief and come back with a PR that can
merge as it is. You decide everything in between.

**Invoking this skill authorizes you to commit and push the work's own branch and open its PR.** It
does not authorize merging, pushing to `main`, or deploying.

**The bar:** the reviewer decides whether they want the change, not whether it works. If something
stops you reaching that, finish everything else and say exactly what is missing. Skip a step when it
does not apply, and say so in the report: a skipped step and a finished one look the same from outside.

Commands, ports and traps are in the root `CLAUDE.md`. Read it first.

## 1. Read the brief

Look at every image, follow every link, and open every file it names. If two readings would produce
materially different results, ask now. Otherwise pick one and record it as a decision.

## 2. Cut a worktree

```sh
git fetch origin main
git worktree add .claude/worktrees/<slug> -b <feat|fix>/<slug> origin/main
cd .claude/worktrees/<slug>
git branch --unset-upstream    # otherwise a bare `git push` targets main
pnpm install                   # dependencies are not shared between worktrees
```

Work that depends on an open PR is cut from that PR's branch, and its PR is based on it.

## 3. Plan, then audit the plan

Name the files you will change, each decision the brief left open, how you will prove each part works,
and the edge cases: a phone, touch without hover, keyboard only, dark mode, a slow image, a project
with no images and one with many.

For anything a visitor sees, name the precedent you are copying. Search `app/components` before you
build something new.

Then audit it:

- What does the plan assume that nobody has checked? Check it now.
- Which steps could fail **silently**, so that a passing test proves nothing? A `quality` that Next
  ignores, a class Tailwind never generated, a z-index trapped in a stacking context. Those need
  observed behaviour.
- Is there a simpler way? A suggested fix in the brief is a first idea, not a requirement.
- Does it widen or narrow the brief? Both are wrong. Fixing a defect the work uncovers is not
  widening it, unless the fix is large, risky or a product decision: then ask.

## 4. Implement, proving each part before you build on it

Run the scoped test as you finish each unit, not everything once at the end. Implement it yourself
and delegate only work that is truly independent.

**Dependency upgrades** have their own order:

1. The suite must pass on the old versions first. Write missing coverage before you upgrade.
2. Read the migration guide for every major version you cross. For Next.js, start at
   `node_modules/next/dist/docs/` once the new version is installed.
3. Check peer ranges with `npm view <pkg> peerDependencies`. The newest version of one package may
   not support the newest version of another. Hold back the smaller one and write down why.
4. Upgrade in groups that can be tested and reverted separately, riskiest last.
5. Finish with `pnpm audit` and `pnpm outdated`. Prefer a real upgrade to a `pnpm.overrides` entry,
   and delete overrides the upgrade made unnecessary.

## 5. Test

- **Unit** (`tests/unit`): logic, state, and what a component renders for its props.
- **E2E** (`tests/e2e`): anything needing a real browser, meaning layout, animation, image loading,
  the PDF, downloads and navigation. Specs run on desktop and on an emulated phone.

A test for a bug must fail without the fix. Watch it fail. Import `test` from `tests/e2e/fixtures.ts`,
which fails a spec on any console error or broken request.

## 6. Look at it in a browser

A green suite does not show that a page looks right. Open what you changed at phone and desktop widths,
in light and dark, and use it the way a visitor would. Look at every screenshot you take.

The PR carries a before and after of any visible change, and a recording when the change is motion.
Attach them with `gh pr create --attach`. Never commit them.

## 7. Review, then open the PR

Run the final checks from `CLAUDE.md` one at a time on the final commit. Then:

1. Run `/simplify` over the diff, then `/code-review medium`. Try to disprove each finding against the
   code, fix what survives, and re-run the checks.
2. Commit only this work's files, push once, and open a **draft**:
   `gh pr create --draft --base main --title "<imperative>" --body-file <path>`.
   Sections: Summary, Decisions, Evidence, Test plan, Merge danger (what could break, and how to undo it).
3. Have a **fresh agent that did not write the code** review it, read-only, with this brief:

   > Review PR #<N> as an independent reviewer. Read the code, not the description's claims. Run
   > `/code-review medium <N>`, then try to disprove every finding and drop any without a concrete
   > failure. Label the rest Important or Nit, with file:line. Don't edit, push or comment. An empty
   > list is a fine answer.

   Fix every Important finding. If the fixes come to more than about 20 lines outside tests, have
   another fresh agent review the output of `review-delta.sh <reviewed-sha>`. Stop after three rounds.
4. Record the review and the check results in the Test plan with their commit, then `gh pr ready`.

Stop there. Merging and deploying belong to the owner.

## 8. Report

Start with `Ready to merge: #N`, `Needs you: #N, <one question>` or `Blocked: #N, <by what>`. Then,
briefly: what you built, the decisions you made, test results as numbers, what the reviews found, which
docs you checked for staleness, and anything you left out and why.

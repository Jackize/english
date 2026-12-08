---
name: fix-and-pr
description: Fix or change code on a new branch and open a GitHub PR with before/after screenshots embedded. Use when the user asks to "sửa rồi tạo PR", "fix and open a PR", or wants a PR with before/after images.
---

# Fix → branch → PR with before/after screenshots

Scripts live in `scripts/pr/`. Screenshots go to `.pr-shots/` (gitignored) and are uploaded to the `pr-assets` branch, so they never enter the feature diff.

## Prerequisites (check once, stop and tell the user if missing)

- `node -e "require('playwright')"` succeeds — else ask the user to run `npm i -D playwright@1.65.2`.
- `gh auth status` succeeds — else ask the user to run `brew install gh` then `gh auth login`.
- Dev server running: `preview_start {name: "web-dev"}` (port 3000).
- For pages behind login: `.pr-shots/auth.json` exists — else run `node scripts/pr/shoot.mjs login` (signs in headlessly as the seeded demo user; override with `PR_SHOT_EMAIL` / `PR_SHOT_PASSWORD`). Re-run it if shots redirect to `/login`.

## Steps

1. **Branch.** From an up-to-date `main`: `git switch main && git pull && git switch -c <type>/<short-slug>` (`fix/`, `feat/`, `chore/`). Never work on `main`.
2. **Pick the pages** the change affects (URL paths such as `/vocabulary`, `/review`). Pick the narrowest set that shows the change.
3. **Before shots — before editing anything:** `rm -rf .pr-shots/before .pr-shots/after && node scripts/pr/shoot.mjs before <path> [path...]`
4. **Make the change.** Follow `AGENTS.md` / `DESIGN.md`. Run `npm run lint` and verify in the preview.
5. **After shots** with the same paths: `node scripts/pr/shoot.mjs after <path> [path...]`. Look at a pair of the PNGs with Read to confirm the difference is visible and nothing redirected to `/login`.
6. **Commit** with a conventional message (`fix(scope): ...`), ending with the attribution line from the system reminder.
7. **PR body.** Write to the scratchpad: `## Summary` (what and why, 1–3 bullets) and `## Test plan` (what was checked). The script appends the screenshot table.
8. **Open the PR:** `scripts/pr/open-pr.sh "<title>" <body-file>` — pushes the branch, uploads images, creates the PR (or comments the new table on an existing PR). Report the PR URL to the user.

## Notes

- Shots are full-page, desktop 1280×800 and mobile 390×844 at 2×. `PR_SHOT_MOBILE=0` skips mobile; `PR_SHOT_BASE` changes the host.
- For a non-visual change (API, logic), skip steps 2–3 and 5 and open the PR with `gh pr create` directly.
- Images link to `github.com/<repo>/blob/pr-assets/...?raw=true`, so on a private repo only people with access see them.

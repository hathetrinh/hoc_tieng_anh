# CLAUDE.md

For Daylish V8, start with the [current handoff, build commands and remaining tasks](docs/tutor/v8/HANDOFF.md).

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Daylish is a static, offline-capable web app that teaches English to Vietnamese speakers. It is plain HTML, CSS and JS. The only build step compiles lesson JSON. There is no `package.json`, linter or bundler. UI copy and docs are in Vietnamese; code and comments are in English.

`AGENTS.md` still describes an empty workspace. Its conventions apply (short imperative commit subjects, a regression test with each bug fix), but its statements about structure and missing commands are out of date.

## Commands

Run everything from the repository root (tests read files by relative path). Needs Python 3.11+ and Node.js 24.

```sh
python3 scripts/build_lessons.py               # compile lesson JSON; run after cloning and after editing it
python3 -m http.server 8080 --bind 127.0.0.1   # serve the source (index.html also opens via file://)
python3 scripts/package_site.py                # build dist/daylish, the published site
python3 scripts/package_preview.py             # build dist/preview and its zip (T09–T12 preview)

node tests/flow.cjs                            # one JS test: each file is a standalone script
for t in flow progress assessment today teacher meet pages adventure time-machine week activity pathways merge profiles sync account; do node tests/$t.cjs || break; done
python3 -m unittest discover -s tests
python3 -m unittest tests.test_pilot.PilotTest.test_bad_observations   # one Python test
python3 scripts/task_status.py --check         # fails if the task board is stale
```

- `pages.cjs` and `adventure.cjs` check `dist/daylish`, so rerun `package_site.py` first after changing source files.
- `history-dom.cjs` and `preview-dom.cjs` need `npm install --no-save --package-lock=false jsdom@16.7.0`.
- `smoke.cjs` and `pilot-browser.cjs` need Google Chrome and `npm install --no-save --package-lock=false playwright`.
- `preview-dom.cjs` and `pilot-browser.cjs` also need `python3 scripts/pilot.py --form`, which overwrites `pilot/observer.html`.

## Architecture

**Shared global scope.** `index.html` loads classic `<script>` files in a fixed order: content (`src/lesson-data.js`, `scenes.js`, `challenges.js`), then feature modules in `src/`, then `app.js`, which calls `startApp()`. There are no imports; files use each other's globals (`state`, `modal`, `button`, `render`, `progress`, `expose`, `logAttempt`). Views are HTML strings with inline `onclick` handlers, so handler functions must stay global. The Node tests load these files into a `vm` context with a stubbed `document`, and several list the files by hand.

A new runtime file must therefore be added to `index.html`, `preview.html`, the allowlist in `scripts/package_site.py` and the tests that list scripts manually.

**State and persistence.** One mutable `state` object holds the learner's progress. `save()` persists and re-renders; `persist()` only writes. `src/progress.js` owns storage:

- IndexedDB `daylish-progress` has two stores: `profiles` (the progress snapshot) and `memories` (Time Machine writing and recordings). localStorage keys `daylish2` and `daylish1` are the fallback and the legacy migration source.
- `encode`/`decode` validate against strict field allowlists. A new `state` field, enum value or item ID makes every save fail until its validator is updated. Make new fields optional so older v1 and v2 backups still import.
- Writes compare a revision number so a stale tab cannot overwrite newer progress.
- Each write also leaves a copy in localStorage (`daylish-unsaved`) until IndexedDB has stored it. `read()` replays a leftover copy, so a reload right after an action keeps it.
- In memory, `state.cards` and `state.studio` are keyed by numeric slot; stored snapshots use stable IDs such as `greet.morning`.

**Accounts and sync.** Optional Google sign-in through Supabase, off while `src/account-config.js` is empty (setup in `docs/account.md`). The device copy stays primary; each account has its own IndexedDB database, and the guest profile keeps the original one. `src/sync.js` downloads, merges and uploads one snapshot per user. Account writes are merged with the stored copy, so two rules apply to every change of `state`:

- A new field needs a rule in `mergeProgress` (`src/merge.js`), otherwise it is dropped. The merge must not depend on argument order and must give the same result when repeated.
- An action that lowers or removes a value must call `stamp(...)`, otherwise the next merge restores the old value.

**Learning evidence.** `logAttempt` in `app.js` appends to `state.attempts`. `src/assessment.js` tracks which prompts have been seen (`expose`, `isNewItem`), grades introductions by intent and labels what an attempt proves. `src/teacher.js` derives feedback and review suggestions from that history. Keep the distinctions between correct, incorrect, skipped and ungraded, and between independent and assisted attempts. Self-practice and recordings are never treated as graded speaking ability.

**Stable content IDs.** Lesson content lives in `assets/lessons/` as JSON. `scripts/build_lessons.py` compiles it to the gitignored `src/lesson-data.js` and `src/preview-data.js`, which the app and tests load. Card slots are permanent because they name the audio files: for slot k, `kok-k` is the answer, `kok-(28+k)` the cue and `vi-k` the Vietnamese meaning. Challenge keys and turn order in `missions/` and `repairs.json` are also fixed, since saved errors and audio depend on them.

**Main app and preview.** `preview.html` runs the same code plus `src/pathways.js` (tasks T09–T12). Shared code detects it with `typeof pathways !== 'undefined'`, and storage gets a `preview-` prefix. This work is not released to learners: `pages.cjs` asserts that preview files stay out of `dist/daylish`.

## Privacy constraints

- The cloud copy excludes Time Machine entries and `memory.*` prompt marks. Never commit a Supabase `secret` or `service_role` key.
- Regular exercises never store raw answers, names or recordings. Only Time Machine does, after the learner explicitly saves, and those entries are excluded from JSON backups.
- `assets/assessment/` (held-back prompts) and pilot materials must not reach the Pages package. `/pilot/` holds local volunteer observations and is gitignored.

## Task tracking

`docs/tasks/TINH-TRANG.md` is generated. Edit the individual `docs/tasks/NN-*.md` files, then run `python3 scripts/task_status.py`. The script checks that the checkbox count, progress field, status, dependencies and last log row agree; `docs/tasks/README.md` describes the update steps. `package_site.py` also runs this validation while rendering `bao-cao.html`, so an inconsistent task file breaks the site build. New tasks need an entry in `BRIEFS` in `scripts/web_report.py`.

## Deployment

Pushing to `main` runs `.github/workflows/pages.yml`: package, test, deploy to GitHub Pages, then verify the live site with `tests/live-pages.cjs`. New Node tests must be added to that workflow's list or to `browser.yml`. Keep the site URL stable, since learner progress lives in browser storage for that origin.

Further detail is in `docs/development.md` (testing, release, audio generation), `docs/progress.md` (storage format and migration) and `docs/preview.md`.


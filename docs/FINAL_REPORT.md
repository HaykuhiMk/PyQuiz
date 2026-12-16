# PyQuiz — Final report: from the Phase 0 audit to the live v2.2.2

**Scope.** This report covers the work from the Phase 0 audit (`d8ad91e`, 2026-09-28) to the state
of 2026-12-16: `v2.2.2` (`993af38`) live in production, with both rounds of content fixes applied.
It summarises; the evidence is in the other documents:
- `docs/AUDIT.md`: the 16 audit items, one addendum per phase, the stress test;
- `docs/FIX_PLAN.md`: the current status block, the index of every decision, the deployment
  preparation and the real-data audit;
- `docs/CONCEPT_GRAPH.md`: the concept graph and misconception tags;
- `docs/CONTENT_FIXES.md`: the question fixes, round 1 and round 2;
- `docs/DEPLOY_RUNBOOK.md`: the production conversion (§1–8), the deploy (§9), routine updates
  (§10) and content-only updates (§11), with the record of each run;
- `docs/PYQUIZ_CURRENT_SYSTEM_DESCRIPTION.md`: the system as it is.

An earlier version of this report (2026-09-30, at `3f0ec00`) covered only the audit and
remediation. It is in the git history (`git show 61159f8:docs/FINAL_REPORT.md`); its decision
tables are kept in full in `FIX_PLAN.md` ("Every decision made so far").

**Who did what.** Claude Code wrote the code, the scripts and the documents, and rehearsed every
database change on local copies. The project owner made the decisions, reviewed and approved the
content, and ran everything on production: the conversion, the fix scripts and the deploys. By the
project's rule (`CLAUDE.md`), Claude Code doesn't connect to the production database or server.

## 1. Timeline

| Date | What | Where |
|---|---|---|
| 2026-09-28 | Phase 0: audit of 16 suspected weaknesses | `d8ad91e`, `docs/AUDIT.md` |
| 2026-09-28 – 09-30 | Phases 1–6: remediation, tests and tooling, system description | `fix/review-weaknesses`, merged as `bd231eb` |
| 2026-09-30 – 10-01 | Concept graph (3 stages), stable topic ids, reference Python version and `verify-questions` | `feature/concept-graph` |
| 2026-10-01 | Production conversion script and runbook, rehearsal; **the owner converts production to v2**; real-data audit and round 1 of the content fixes | `fix/real-data-audit`, merged as `2a7d11a` (includes the concept graph) |
| 2026-10-02 | QA of v2.1, fixes, CI in three browsers | `qa/v2.1`, merged as `f12456b` |
| 2026-10-05 – 11-13 | Admin panel redesign | `fix/admin-ui`, merged as `19affe1` (2026-11-27) |
| 2026-11-27 – 12-04 | Local setup, dependency audit fix, nodemailer 10, Node 22, `HOST` and client IP, runbook §9 | merges `6c3581d`, `883fdae`, `f1ae934`, `1061cfe`, `4a3634c`, `ecf20e0` |
| 2026-12-04 – 12-07 | CI: Ubuntu 24.04 pin, migration-test hang, logger, e2e flakes | `ci/pin-ubuntu-2404`, merged as `5efdc8a`; `3a61ebc`, `ebd07fa` |
| 2026-12-09 | Docs update; round 2 part 1 approved; runbook review | `01dcc24`, `37d3972`, `79283c9` |
| **2026-12-11** | **Deploy of `v2.2.0` (`79283c9`)**, with round 2 part 1 applied before the apps started | runbook §9, record `bc298ff` |
| 2026-12-14 | Routine update `v2.2.1` (`dba6c3f`, password-reset email); production `npm audit` assessed; round 2 part 2 approved | runbook §10, `8d06c9a`, `214a00e`, `993af38` |
| **2026-12-16** | **Routine update `v2.2.2` (`993af38`)**, then round 2 part 2 applied as a content-only update | runbook §10 and §11, record `61159f8` |

## 2. The audit and its remediation (Phases 0–6)

The Phase 0 audit (`d8ad91e`) checked 16 suspected weaknesses against the code: 14 were
confirmed, 2 partially. All 16 were fixed on `fix/review-weaknesses`, merged into `main` on
2026-09-30 (`bd231eb`).

| # | Audited item | Fix | Commit(s) |
|---|---|---|---|
| 1 | Scoring decided by the client | Server-side `QuizSession`: the server serves each question and decides correctness, attempts, timing and points | `551a7d4`, `3c0445b` |
| 2 | Quiz mode supplied by the client | Mode fixed at session start; `POST /users/user-progress` removed | `551a7d4` |
| 3 | Repeat-answer points farming | Points only for a first-attempt correct answer, once per question (`everCorrect`) | `551a7d4`, `3c0445b` |
| 4 | Study mode public, leaking the day's Daily answers | Study requires login and excludes today's Daily set; `POST /questions/:id/check` removed | `9b35735`, `c71a7d4` |
| 5 | Daily Challenge seed, time zone, freezing | Asia/Yerevan day, secret HMAC-SHA256 seed, frozen `DailyChallengeSet`, 503 without the secret | `9b35735`, `f38ea66` |
| 6 | `topicStats` counted attempts | Mastery computed live from `UserAnsweredQuestion` and `AnswerEvent` | `3c0445b`, `442ca04`, `120e5ae` |
| 7 | Orphaned data on question or account deletion | Cascades on question deletion; account deletion removes every user-linked record | `442ca04`, `c12a630` |
| 8 | Classic exclusion client-side | Server excludes first-attempt-correct questions; "Practice again (no points)" | `551a7d4`, `442ca04` |
| 9 | Username case, avatar projection, leaderboard row | Case-insensitive unique `usernameLower`, avatar not read by default, server-computed `isCurrentUser` | `442ca04` |
| 10 | No token invalidation | `tokenVersion` in every JWT, bumped on ban, password change and reset | `98b06d7` |
| 11 | Admin token in `localStorage` | Separate httpOnly admin cookie with admin-bound CSRF | `98b06d7` |
| 12 | CSRF and cookie hardening, login-state detection | `__Host-` cookies in production, HMAC-bound CSRF token, `GET /auth/me` | `98b06d7`, `efe859c`, `2ca18a0` |
| 13 | Contact auto-reply echoed content | Auto-reply dropped; message stored and sent to the admin only | `98b06d7` |
| 14 | Reset tokens in plain text | SHA-256 hash stored, compared in constant time | `98b06d7` |
| 15 | `/metrics`, `/api-docs` public; no `trust proxy` | `TRUST_PROXY` hop count, limiters keyed by user/IP, `/metrics` bearer token, `/api-docs` flag | `f38ea66`, `120e5ae`, `98b06d7` |
| 16 | 92 free-text tags on 47 questions | 11 canonical topics (16 after the conversion), one required primary topic | `39aa508`, `732d281` |

**Found and fixed along the way** (not among the 16; detail in `AUDIT.md`): the `MONGODB_URI`
name (`13fce23`), the About page's question count (`1d379b4`), the avatar size limit and its
picker (`93dafed`, `0942d13`), the change-password rule (`c6eb877`), admin login and user login
revealing which accounts exist (`576b69b`, `36f0ae3`), the password rule defined once
(`e32468e`), the landing-page race (`2ca18a0`), password trimming (`9486d78`), account-deletion
scope (`c12a630`) and the dashboard's two accuracy labels (`d16e14d`).

**Verified-findings round** (findings of the Phase 5 annotation pass, re-checked with live
requests): admin auth answers 401 for no valid session and 403 only for a non-admin (`bf930af`);
every error uses the central envelope, rate limiters included (`3c09044`); cookie-only user
authentication (`1994baf`); one user lookup per request (`8432a3d`); the Daily Challenge schema
moved into `validators/` (`4fa9563`); Zod validation for the leaderboard `limit` and admin `:id`
(`3f0ec00`).

**Phase 5** added coverage measurement, the first Playwright suite, Swagger annotations for every
endpoint with a sync test, and a local benchmark (`6a29b92`). **Phase 6** rewrote the system
description to match the code (`290a7c5`).

**Breaking API changes**, each shipped with its frontend update in the same commit: scoring only
through `/quiz/sessions` (`551a7d4`, `3c0445b`); Study login and `nextResetAt` (`9b35735`);
`primaryTopic`/`secondaryTopics` (`39aa508`); admin cookie authentication and the CSRF scheme
(`98b06d7`); removed `/questions/:id/check` (`c71a7d4`); auth status codes and the error envelope
(`576b69b`, `bf930af`, `3c09044`, `1994baf`, `3f0ec00`); stable topic ids (`b4350f5`). The full
table is in the earlier report (`git show 61159f8:docs/FINAL_REPORT.md`, §3). For users the
deploy meant a one-time logout (new cookie names) and invalidated reset links.

## 3. Concept graph

Branch `feature/concept-graph`, merged with `fix/real-data-audit` (`2a7d11a`); detail in
`docs/CONCEPT_GRAPH.md`.
- **Stage 1** (`8859378`): the design, approved by the owner.
- **Stable topic ids** (`b4350f5`): topics are stored and passed by id, display names live only in
  the config. This also fixed a live bug: filtering by "Names, Mutability & Identity" split the
  name on its comma and failed with 400.
- **Stage 2** (`55d4cca`, `2c35c6f`): `backend/config/conceptGraph.js` with 16 topic nodes, 14
  prerequisite edges and 57 misconceptions, checked acyclic by tests; optional `distractors`
  (wrong-option tags) on questions; the misconception and time-out recorded on each answer event;
  `GET /concept-graph`.
- **Stage 3** (`d5fa957`): 39 of the seed questions' 275 wrong options tagged (on 18 of the 47
  questions), reviewed and approved by the owner.
- **Reference Python version and `npm run verify-questions`** (`33f8fe6`, `37d37c0`): every
  question's snippet is run on each available Python and its real output compared with the stored
  answer. Seed fixes followed for the snippets whose output depended on the Python version or
  on set order (`0228f55`, `3b02090`).

No learner-facing feedback uses the tags yet, and no adaptive selection exists (system
description §19).

## 4. Production conversion and the real-data audit (2026-10-01)

Production ran commit `9b0d8b4` (2025-04-05) plus 11 files changed on the server, with data the
code didn't explain: answers stored as `correctAnswer`, 98 questions not in the seed set, 247
quiz sessions of an old model, and 8 accounts whose usernames collide case-insensitively, in 4
pairs (`FIX_PLAN.md`, "Deployment preparation"; `DEPLOY_RUNBOOK.md` §6).
- **`backend/scripts/productionMigration.js`** (`8af0dbb`): one ordered, idempotent conversion in
  10 steps plus verification, from `correctAnswer → answer` to building every v2 index. The
  connection string comes only from `--uri`; it is a dry run by default, `--apply` asks for the
  database name, it refuses before any write on unexpected data, and it prints counts and ids
  only. The five new topics (Classes & Objects, Inheritance & MRO, Scope & Namespaces, Generators
  & Iterators, Exceptions) joined the taxonomy for the 67 production questions that belong to
  them (`3a831d0`).
- **Rehearsal** (`bea21ba`): the backup restored into a fresh local database, dry run, apply, a
  second apply changing nothing, and v2 smoke-tested against it in a browser.
- **The owner converted production on 2026-10-01**: READY TO REOPEN. The migration's
  `username-lower` step backfilled 52 of the 60 users and skipped the 8 colliding accounts; the
  owner then resolved the 4 pairs (`DEPLOY_RUNBOOK.md` §6), since READY TO REOPEN requires every
  user to have `usernameLower`.
- **Real-data audit** on an exact local copy (`fix/real-data-audit`): case-sensitive emails
  (now lowercase everywhere, and `scripts/lowercaseEmails.js` for the 3 stored mixed-case
  emails, `a5682b2`), the empty last page of paged lists (`c555c04`), Next and exhausted-attempt
  states in Classic/Survival (`a4cb3c2`), explanation line breaks (`a4e1641`), id and code in the
  admin question list (`aac5988`), the favicon (`322cca6`), CORS limited to `CLIENT_URI` in
  production (`fcb7677`), and the verifier's rule for output followed by an error (`ae563bb`).
- **Round 1 of the content fixes** (§8 below) was applied on production by the owner on
  2026-10-01; the backup `pyquiz-with-content-fixes.gz` was taken from production after it, at
  21:14 that day.

## 5. QA of v2.1 (2026-10-02)

Branch `qa/v2.1`, merged as `f12456b`. The QA report (`tmp/qa/QA_REPORT.md`, local, not
committed) has **48 findings, no blocker**: 11 code and site findings (F-01 to F-11: 2 major, 5
minor, 4 cosmetic) and 37 content findings (C-01 to C-37: 5 major, 22 minor, 10 cosmetic). The
fixes:
- quiz: a correct retry replaces "try again", and the result is announced to screen readers
  (`6791baa`, `1be7fef`);
- forgot password accepts every address registration accepts (`6ea7c8c`); avatars only real JPG,
  PNG or WebP (`a5d7255`);
- the general rate limit 1000 requests per 15 minutes per logged-in user, as for guests
  (`0457dd7`, finding F-01);
- dark theme contrast on hovered buttons (`2f31adf`); `inline code` in explanations (`b1dcf20`);
- requests cancelled by leaving a page no longer run error handling (`851f370`); the latest
  request wins in the question, users, contacts and Study lists (`223456d`, `7791ab1`,
  `3cdc117`, `9e11ea6`);
- the content findings C-01 to C-37, proposed as round 2 of the content fixes (§8);
- CI on GitHub Actions (`dd3ab9d`): backend, `verify-questions` on Python 3.9 and 3.14, and
  Playwright in Chromium, Firefox and WebKit, with rate-limit tests on servers of their own
  (`38a6533`) and one retry in CI (`f304b26`).

## 6. Admin panel (merged 2026-11-27)

Branch `fix/admin-ui`, merged as `19affe1`:
- the learner app's shell on every admin page, cards and readable tables, editing in a side
  panel, errors shown inline instead of `alert()` (`dac613d`);
- the answer picked by clicking an option, secondary topics as checkboxes, totals and page
  numbers on every list, a reworked sign-in (`da2a3cb`).
New Playwright tests: `adminLayout.spec.js`, `adminForms.spec.js`.

## 7. Dependencies, runtime and server preparation (2026-11-27 to 12-04)

- `npm audit fix` in backend and frontend, within the existing ranges (`80dc296`); nodemailer
  6.10.1 → 10.6.2 for 22 advisories, with tests of the emails it builds (`c24681d`); cross-spawn
  7.1.2, dev only (`3b32c10`).
- CI on Node 22.22.0 and MongoDB 8.0.11, the production server's versions (`4202845`).
- An optional `HOST` listen address and the client IP on every request-log line (`c029cb2`,
  `5749a55`).
- Runbook §9 for the server: nginx, pm2 as `haykuhi`, Node 22 (`1a28424`, `24f79b0`).
- Local setup: MongoDB in `~/mongodb`, the repository out of iCloud-synced folders (`6c3581d`).

## 8. Content fixes

All by script (`backend/scripts/applyContentFixes.js`, `d91302e`): each question changes only if
every field still has its expected value; it refuses everything on any unexpected state or a
dropped misconception tag, writes are guarded, every fixed question must pass the validators, and
a second run changes nothing. Rehearsed on local copies first, applied on production by the owner.

| Round | File | Questions | Approved | On production |
|---|---|---|---|---|
| 1 (real-data audit) | `contentFixes.json` | 20 | 2026-10-01 | 2026-10-01 (backup after it: `pyquiz-with-content-fixes.gz`, 21:14) |
| 2, part 1 (v2.1 QA: the 5 majors and every "answer stands out by its format" item) | `contentFixes2.json` | 13 | 2026-12-09 | 2026-12-11, before the apps started (runbook 9.3b) |
| 2, part 2 (wording, error naming, difficulty labels, typos, weak distractors; C-09's explanation) | `contentFixes3.json` | 26 + C-09 (27 entries) | 2026-12-14 | 2026-12-16, content-only update (runbook §11) |

The seed questions among them (C-09, C-13, C-14) were synced into `backend/database/questions.json`
in the commit of each approval (`37d3972`, `43106d4`), so local and dev databases can't get the old
text back. Every rehearsal ended with all 145 questions passing `verify-questions` on Python 3.9
and 3.14 and the migration dry run saying READY TO REOPEN.

## 9. CI work (2026-12-04 to 12-07)

- **Ubuntu 24.04 pin** (`0d00d28`): `ubuntu-latest` moved to Ubuntu 26.04, which has no Python
  3.9 for the verifier job (failing at setup since 2026-11-27). Every job now runs on
  `ubuntu-24.04`, the production server's Ubuntu.
- **The migration-test hang** (`02f60d8`, `f0bc8ac`, `c548bb6`, `48235a1`): on MongoDB 8.0.11 the
  `--apply` child of `productionMigration.test.js` stalled in step 10 (indexes) and was killed at
  240 s. The test ran it with `spawnSync`, which blocks Jest's event loop, while the memory
  server's `mongod` writes its log to a pipe read on that loop. All script tests now run their
  scripts asynchronously through `tests/testUtils/runScript.js`; `--apply` then took 562 ms. The
  exact stall mechanism isn't proven (that run logged 45,527 bytes, under the 64 KiB pipe
  buffer); not blocking the loop is what fixed it.
- **Jest not exiting** (`7be7407`, `a3294af`): after every test passed, a `MessagePort` kept Jest
  alive. It was pino's `pino-pretty` worker thread, which `config/logger.js` started in every
  non-production environment, `NODE_ENV=test` included. Under test there is no transport now.
  The test step got a 10-minute limit.
- **Flaky e2e tests**: a cancelled fetch reported by WebKit as an access-control failure, which
  isn't a CORS block (`3a61ebc`); the admin edit-panel race and clicks lost to smooth scrolling
  in WebKit, fixed with smooth scrolling only under `prefers-reduced-motion: no-preference` and
  the suite running with reduced motion (`ebd07fa`; before: 3 missed clicks in 75 flows, after:
  0 in 75). Browser-internal `page.goto` load-event hangs, mostly in Firefox, are absorbed by the
  one CI retry (`dcc3a04`); no fix is planned.

## 10. Deploy and updates

- **2026-12-11, `v2.2.0` (`79283c9`), runbook §9** (by the owner): the code, both `.env` files,
  nginx forwarding the client's address, pm2; round 2 part 1 applied before the apps started;
  every 9.5 smoke-test check passed. Corrections from the real deploy went into the runbook
  (`a65ffda`): PyQuiz's own database user with `authSource=admin`, a login test first (9.3a), the
  scripts run on the server against `127.0.0.1:27017`, `MONGODB_URI` with `127.0.0.1`, not
  `localhost`. Backup: `pyquiz-before-round2-2026-12-11.gz`.
- **2026-12-14, `v2.2.1` (`dba6c3f`), runbook §10** (the first routine update): the
  password-reset email had landed in spam with SPF, DKIM and DMARC passing; it now has "PyQuiz"
  as sender and plainer wording (`d55a34c`). Every 10.3 check passed, and the owner's check the
  same day found the reset email in the inbox.
- **2026-12-14, production `npm audit`**: the frontend clean; the backend has 4 advisories
  published 2026-12-04 to 12-10 (MongoDB driver 6.20.0 via mongoose 8: SRV redirection critical,
  `timeoutMS` reply mix-up high, OIDC moderate; glob via swagger-jsdoc moderate). None applies to
  production, whose `MONGODB_URI` is a plain `mongodb://` string to `127.0.0.1` without
  `timeoutMS`, with password authentication. The only fix is mongoose 9 (`FIX_PLAN.md`, open item
  3).
- **2026-12-16, `v2.2.2` (`993af38`), runbook §10**: round 2 part 2 approved and C-09's seed text
  synced. Every 10.3 check passed (`git describe` `v2.2.2`, pm2 online, `/readyz`
  `{"ready":true,"dbState":1}`).
- **2026-12-16, round 2 part 2, runbook §11** (content-only, no restart): 27 to apply, 27 of 27
  applied, a second dry run 0; part 1 still 13 already applied; the migration dry run planned no
  seed change and said READY TO REOPEN with no WARN. Backup:
  `pyquiz-before-round2-part2-2026-12-16.gz`, on the server and the Mac.

## 11. Tests and coverage

Coverage is measured by `npm run test:coverage` over all runtime backend code (everything except
the one-off `scripts/` and `database/` tools).

| | Before (`d8ad91e`) | After the audit (`3f0ec00`) | 2026-12-09 (`ebd07fa`) | Now (`61159f8`) |
|---|---|---|---|---|
| Backend tests (Jest + Supertest) | 89 in 9 suites | 265 in 33 suites | 391 in 46 suites | 394 in 46 suites |
| Playwright tests | none | 16 | 63 in 21 files, per browser | 63 in 21 files, per browser (189 in CI's three browsers) |
| Lines | 77.69% | 90.17% | 90.95% | 90.98% (1473/1619) |
| Branches | 50.39% | 76.15% | 76.92% | 76.92% (550/715) |
| Statements | 77.19% | 89.87% | 90.79% | 90.82% (1515/1668) |
| Functions | 72.57% | 90.80% | 92.09% | 92.12% (269/292) |

The "Now" column was measured on 2026-12-16 at `61159f8`, the commit before this report, locally on
the owner's laptop with **Node 24.22.0**; CI and production run **Node 22.22.0**. All 394 tests
passed under coverage. The three tests added since 2026-12-09: the seed file holding the approved
round-2 fixes (`37d3972`, extended to part 2 in `43106d4`) and two for the password-reset email
(`d55a34c`).

`npm run lint` is clean, and `npm run typecheck` passes, but it is a syntax check only (`checkJs`
off; 1,564 errors if enabled, system description §19). CI on `main` at `61159f8` (run 49773546300):
backend (lint, typecheck, tests, build), question answers on Python 3.9 and 3.14, and Playwright in
Chromium, Firefox and WebKit, all green.

## 12. Open items

**Planned or proposed, not done:**
- **Misconception tags for the 98 production-only questions**: proposed on the branch
  `content/tags-proposal` (`docs/TAG_PROPOSALS.md`: 29 of 728 wrong options tagged, on 19
  questions), awaiting the owner's review; not applied. Its tags for the 13 questions whose options
  part 2 changed use part 2's options, which are now on production.
- **mongoose 9 (MongoDB driver 7.x)** on its own branch, for the 2026-12-14 advisories; until
  then `MONGODB_URI` stays `mongodb://` without `timeoutMS` (`FIX_PLAN.md`, open item 3).
- **Python 3.9 → 3.10** as the oldest verified version: a later decision (`5d5babb`).
- **Content gaps**: Numbers & Arithmetic and Tuples have 1 primary question each, Indexing &
  Slicing 2; Classes & Objects has 17, all easy (system description §19).
- **Known limitations kept deliberately**: `typecheck` without `checkJs`, the unwired BullMQ email
  queue, no adaptive question selection (system description §19).
- **`resetFarmedPoints.js`**: never run; production had no points at the conversion, so it would
  affect 0 users (`FIX_PLAN.md`, "Migration list").

**`TODO(author)` items** (the owner's to fill in):
- `docs/PYQUIZ_CURRENT_SYSTEM_DESCRIPTION.md`: the thesis title; NFR-9 and NFR-10; the hosting
  provider and server size; the accessibility audit; §15 Related Work and its comparison table;
  §16 Pedagogical Background (retrieval practice, gamification), with citations; §17 claims about
  learning outcomes, which need the user study; §18.1 production-like benchmark numbers; §18.2
  the user study itself.
- `docs/evaluation/questionnaire.md`: the final item set and any approval, verifying the SUS
  wording and the two references, how participants are recruited, and who groups the open
  answers.
- `docs/DEPLOY_RUNBOOK.md`: the SSH host and user, how a username collision is renamed (§6), and
  how to stop the app in a rollback (§8).

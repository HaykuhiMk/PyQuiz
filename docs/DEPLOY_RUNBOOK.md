# Deploy runbook: converting the production database to v2

These are the exact steps the owner runs from his Mac to convert the production database and
reopen the site on v2. The conversion is `backend/scripts/productionMigration.js` (one ordered,
idempotent script). The findings and decisions behind every step are in `docs/FIX_PLAN.md`,
"Deployment preparation".

**Rehearsed on 2026-10-01** against a fresh local `pyquiz_rehearsal`, restored from
`~/pyquiz-backups/pyquiz-backup-2026-09-30.gz`:
- a dry run, then `--apply`, then a second `--apply` that changed nothing;
- v2 started against the migrated copy, with the quiz, Study, Daily Challenge, dashboard,
  leaderboard and admin panel smoke-tested in a browser;
- a migrated user's dashboard data checked through the API.

The expected numbers below come from that rehearsal.

> If production's database isn't named `pyquiz`, replace `pyquiz` in every `--nsInclude`,
> `--nsFrom` and the confirmation below with its real name.
>
> **Never point these commands at a database you don't mean to change.** Production's database is
> very likely named `pyquiz` (it's the name inside the backup), **the same name as the local dev
> database**. On the **Mac**, every production command in sections 1–8 goes through the SSH tunnel
> on local port **27018**, never 27017, where the local MongoDB runs. On the **server** (9.3a,
> 9.3b) it's the other way round: PyQuiz's database is `127.0.0.1:27017`, and port 27018 there is
> a different MongoDB, never to be used.

Values only the owner knows are marked `TODO(author)`.

> **Deployed on 2026-12-11.** `v2.2.0` (`79283c9`) is live since 2026-12-11, and every check in
> 9.5 passed. Round 2 part 1 (`contentFixes2.json`, 13 questions) is applied on production. Its
> backup, `pyquiz-before-round2-2026-12-11.gz`, is on the server and on the Mac. The corrections
> from that deploy are in 9.2 (`MONGODB_URI`), 9.3a (login test, new) and 9.3b (run on the
> server).
>
> **Routine update on 2026-12-14** (§10): `v2.2.1` (`dba6c3f`, the password-reset email) is live
> since 2026-12-14, and every check in 10.3 passed.
>
> **2026-12-16:** `v2.2.2` (`993af38`, the seed file synced for C-09) is live since 2026-12-16
> (§10), and every check in 10.3 passed (`git describe` `v2.2.2`, pm2 online, `/readyz`
> `{"ready":true,"dbState":1}`). Then round 2 part 2 (`contentFixes3.json`, 27 entries) was applied on production (§11):
> 27 of 27, a second dry run planned 0, the migration dry run planned no seed change and said
> READY TO REOPEN with no WARN. Its backup, `pyquiz-before-round2-part2-2026-12-16.gz`, is on the
> server and on the Mac.

## 0. Before you start

- The production site is stopped (no app process is writing to the database).
- On the Mac: the repository on the v2 commit to deploy, with `cd backend && npm ci` done. You also
  need `mongodump`/`mongorestore` (installed) and, for the optional queries, `mongosh`
  (`brew install mongosh`).
- **Connection details:**
  - SSH host: `TODO(author)`;
  - SSH user: `TODO(author)`;
  - MongoDB host and port as seen from the server: `127.0.0.1:27017` (confirmed on 2026-12-11).
    On the server, **port 27018 is a different MongoDB, not PyQuiz's**: 27018 is only the Mac's
    tunnel port;
  - database user: since 2026-12-11, PyQuiz's own database user (`authSource=admin`). Its
    credentials are only in the server's `/var/www/PyQuiz/backend/.env` (`MONGODB_URI`). The user
    in the old `.env` no longer works.

## 1. Open the SSH tunnel

In a separate terminal, which stays open for every step that follows:

```bash
ssh -N -L 27018:127.0.0.1:27017 TODO(author)-user@TODO(author)-host
```

(If MongoDB on the server isn't on `127.0.0.1:27017`, change the right-hand side.)

Then, in your working terminal, put the connection string in a variable without it reaching the
shell history or the screen:

```bash
read -rs "PYQUIZ_URI?Production URI: "; echo
# type: mongodb://<db-user>:<password>@127.0.0.1:27018/pyquiz?authSource=admin
export PYQUIZ_URI
```

(`read -rs` is the zsh form; in bash, use `read -rsp "Production URI: " PYQUIZ_URI`.)

## 2. Take a fresh backup

```bash
mkdir -p ~/pyquiz-backups
BACKUP=~/pyquiz-backups/pyquiz-backup-$(date +%F)-predeploy.gz
mongodump --uri="$PYQUIZ_URI" --archive="$BACKUP" --gzip
```

**Check the backup** by restoring it into a scratch database on the **local** MongoDB, never
production, and counting its documents:

```bash
mongorestore --uri="mongodb://127.0.0.1:27017" --archive="$BACKUP" --gzip \
  --nsInclude='pyquiz.*' --nsFrom='pyquiz.*' --nsTo='pyquiz_backupcheck.*'
mongosh --quiet "mongodb://127.0.0.1:27017/pyquiz_backupcheck" \
  --eval 'db.getCollectionNames().sort().forEach(c => print(c, db[c].countDocuments()))'
```

Expected (as on 2026-09-30): `questions 146`, `users 60`, `quizsessions 247`, `contacts 0`,
`quizprogresses 0`, `resetpasswords 0`. Different numbers mean the database changed since the rehearsal. That's fine,
but compare the dry run below carefully. Drop the scratch copy afterwards:
`mongosh --quiet "mongodb://127.0.0.1:27017/pyquiz_backupcheck" --eval 'db.dropDatabase()'`.

## 3. Dry run

```bash
cd backend
node scripts/productionMigration.js --uri "$PYQUIZ_URI"
```

**The first lines must show the tunnel and the production database:**

```
Target host: mongodb://127.0.0.1:27018
Database:    pyquiz
Questions:   146
Users:       60
Mode:        dry run (no writes)
```

If the port isn't 27018 or the counts are unexpected, stop.

**Expected plan** (from the rehearsal, if production hasn't changed since the backup of 2026-09-30):

| Step | Count | Notes |
|---|---|---|
| 1 `answer-field` | 146 | |
| 2 `duplicate-q25` | 1 | history moved for 2 users, duplicate entry removed for 4 |
| 3 `seed-questions` | 47 | one line per seed question |
| 4 `other-questions` | 98 | |
| 5 `username-lower` | 52 | 8 accounts skipped, listed by id |
| 6 `user-defaults` | 60 | |
| 7 `answer-history` | 60 | 43 with entries, 994 entries, 0 dangling |
| 8 `old-sessions` | 247 | |
| 9 `quizprogresses` | 1 | |
| 10 `indexes` | 13 | |

The verification section of a dry run shows FAIL lines. That is expected before the migration.

If the script prints `Refusing: … unexpected finding(s)`, nothing was changed. Don't apply; send the
listed findings (ids only) for review.

## 4. Apply

```bash
node scripts/productionMigration.js --uri "$PYQUIZ_URI" --apply
```

It asks: `Type the database name (pyquiz) to apply the migration:`. Type `pyquiz` and press Enter.
Anything else aborts without writing.

**Expected result** (from the rehearsal):
- **Steps:** they report 146, 1, 47, 98, 52, 60, 60, 247, 1 and 13 changed.
- **Verification:** every check is PASS.
- **One WARN:** `1 to fix in a content pass: 67e2f3bff5addb214fc6a82d` (see section 7).
- **Counts:** `misconception tags stored: 39` and `answer-history rows: 990`.
- **Verdict:** `NOT READY TO REOPEN`, with 8 users without `usernameLower`, listed by id. This is
  expected until step 6.

**Exit code:**
- **2:** migrated, but not ready to reopen;
- **0:** migrated and ready;
- **1:** failed or refused.

To see it, run `echo $?` right after the command.

The script is idempotent. If it stops partway (a dropped tunnel, for example), reopen the tunnel
and run the same `--apply` again; it only does what is still missing.

## 5. Verification queries

The script's own checks are the main verification. Re-run the dry run at any time:
`node scripts/productionMigration.js --uri "$PYQUIZ_URI"`. After the apply, every step plans 0.

**Optional spot checks** with `mongosh` (use the same `$PYQUIZ_URI`, so through the tunnel):

```bash
mongosh --quiet "$PYQUIZ_URI" --eval '
print("questions", db.questions.countDocuments());                                     // 145
print("legacy question fields", db.questions.countDocuments({ $or: [
  { correctAnswer: { $exists: true } }, { topics: { $exists: true } } ] }));            // 0
print("questions with tags", db.questions.countDocuments({ "distractors.0": { $exists: true } })); // 18
print("answer history rows", db.useransweredquestions.countDocuments());                 // 990
print("users with legacy array", db.users.countDocuments({ answeredQuestions: { $exists: true } })); // 0
print("users without usernameLower", db.users.countDocuments({ usernameLower: { $exists: false } })); // 8
print("quiz sessions", db.quizsessions.countDocuments());                               // 0
printjson(db.getCollectionNames().sort());
// answerevents, contacts, dailychallengesets, questions, quizsessions, resetpasswords,
// useransweredquestions, users
printjson(db.questions.aggregate([{ $group: { _id: "$primaryTopic", n: { $sum: 1 } } },
  { $sort: { n: -1, _id: 1 } }]).toArray());'
```

**Expected primary-topic counts (145):** functions 25, inheritance 19, classes 17, mutability 15,
scope 13, generators 11, dicts 8, exceptions 7, loops 7, types 6, strings 5, lists 4, sets 4,
slicing 2, numbers 1, tuples 1.

## 6. Resolve the username collisions

The 8 accounts listed under `NOT READY TO REOPEN` form 4 pairs whose usernames differ only in case.
Until each pair is resolved, the second account of a pair to save anything gets a duplicate-key
error, because v2 sets `usernameLower` on save and the unique index refuses the second one.

1. For each pair, decide which account keeps the name, then rename the other (`TODO(author)`: how
   you resolve them). Inspect the pairs with the read-only query in `docs/FIX_PLAN.md`
   ("Username collisions (M6)"), against `$PYQUIZ_URI`.
2. Then set `usernameLower` on each of the 8. The simplest way is to run the runbook again with
   `--apply`: its `username-lower` step backfills every account whose username no longer collides.
3. Run the dry run. It must end with `READY TO REOPEN: every check passed and every user has
   usernameLower.`

## 7. Before reopening the site (checklist)

Don't reopen until every box is ticked.

- [ ] **Dry run says `READY TO REOPEN`** (section 6).
- [ ] **Lowercase the stored emails, before the new code serves logins.** Code from branch
  `fix/real-data-audit` on normalizes emails to lowercase at registration, login and password
  reset. 3 production accounts have capital letters in their stored email, and they couldn't log
  in until this has run. It's a dry run first, then apply; type the database name to confirm:

  ```bash
  cd backend
  node scripts/lowercaseEmails.js --uri "$PYQUIZ_URI"           # expect: Emails to lowercase: 3 account(s)
  node scripts/lowercaseEmails.js --uri "$PYQUIZ_URI" --apply   # expect: Lowercased 3 account email(s)
  ```

  It refuses (and changes nothing) if two accounts would end up with the same email; the copy of
  2026-10-01 has none. A second run reports `Nothing to change`.
- [ ] **Content fixes applied with the script.** The owner-approved fixes for the 20 questions in
  `docs/CONTENT_FIXES.md` (options, answers, explanations and one snippet) are in
  `backend/database/contentFixes.json`. `backend/scripts/applyContentFixes.js` applies them.
  - **Its rules:** it applies a question only if its current content is exactly what the fixes
    expect, skips one that is already fixed, and refuses to change anything at all if any question
    differs (for example, one edited in the admin panel meanwhile). Each refusal lists the id and
    the field. It also refuses if a change would drop a misconception tag.
  - **Run it** with the tunnel open (section 1); it's a dry run first, then apply, typing the
    database name to confirm:

    ```bash
    cd backend
    node scripts/applyContentFixes.js --uri "$PYQUIZ_URI"
    #   expect: 20 content fixes: 20 to apply, 0 already applied, 0 unexpected.
    node scripts/applyContentFixes.js --uri "$PYQUIZ_URI" --apply
    #   expect: Applied 20 of 20 fix(es).
    #           All 20 content fixes are in place, and every fixed question passes the v2 validators.
    ```

  - **Check afterwards:** a second dry run says `0 to apply, 20 already applied`, and the
    runbook's dry run (`node scripts/productionMigration.js --uri "$PYQUIZ_URI"`) ends with
    `READY TO REOPEN` and **no WARN line** (the duplicated Box Magic option was the last one).
  - **Rehearsed** on 2026-10-01 against `pyquiz_verify`, a local copy of production taken after the
    conversion and the email fix:
    - the fixes changed exactly the 20 listed questions, in exactly the approved fields;
    - `npm run verify-questions` passed 145 of 145 questions on Python 3.9 and 3.14;
    - an API round trip over all 145 (a wrong option scores incorrect, the stored answer scores
      correct) passed;
    - the runbook's dry run said READY TO REOPEN with no WARN.

- [x] **v2 deployed:** done via §9 (the code, both `.env` files, nginx, round 2 of the content
  fixes in 9.3b, pm2): `v2.2.0` (`79283c9`), live since 2026-12-11.
- [x] **Smoke test on the live site** (2026-12-11, 9.5: all checks passed): guest quiz; register and log in; a Classic quiz on a new
  topic (e.g. Scope & Namespaces); Study filtered by Classes & Objects; the Daily Challenge; the
  dashboard; the leaderboard; the admin login, question list (filter Inheritance & MRO) and editing a
  question.

## 8. Rollback (only if something is wrong)

The backup from section 2 is the archive of the old database. To return to it:

1. **Stop the app** (`TODO(author)`).
2. **Drop the collections the old site didn't have**: v2 and the migration created them, and the
   backup doesn't contain them, so a restore wouldn't remove them.

   ```bash
   mongosh --quiet "$PYQUIZ_URI" --eval '
   ["answerevents", "dailychallengesets", "useransweredquestions"].forEach(c => {
     if (db.getCollectionNames().includes(c)) { db[c].drop(); print("dropped", c); } });'
   ```

3. **Restore the backup over the production database.** `--drop` replaces every collection that's
   in the archive (questions, users, quizsessions, quizprogresses, contacts and so on, with their
   original indexes).

   > With an archive, `mongorestore` writes into the database names **stored in the archive**
   > (`pyquiz`), whatever database the `--uri` names (checked with `--dryRun` on 2026-10-01). So the
   > `--uri` must point at production **through the tunnel (port 27018)**. Pointed at the local
   > MongoDB (27017), this command would overwrite the local dev database `pyquiz`. Add `--dryRun`
   > first to see where it would restore.

   ```bash
   mongorestore --uri="$PYQUIZ_URI" --archive="$BACKUP" --gzip --drop --nsInclude='pyquiz.*'
   ```

   Check it with the backup-check counts from section 2, now against `$PYQUIZ_URI` (146, 60, 247).
4. **Redeploy the old code**: commit `9b0d8b4` plus `~/pyquiz-backups/pyquiz-server-changes.patch`.

## 9. Putting the new code on the server

> **Done on 2026-12-11** (`v2.2.0`, `79283c9`): all 9.5 checks passed. The steps below are
> corrected from that deploy.

The production **database** is converted, emails lowercased, the first round of content fixes
applied, READY TO REOPEN, with a final backup. This section applies the second round's 13
before-reopening fixes (9.3b), puts the **code**, `main` tagged `v2.2.0`, on the server and starts
it. It is written for this server, as checked read-only on 2026-11-30:

- **nginx** (`/etc/nginx/sites-available/pyquiz.conf`) terminates HTTPS:
  `api-pyquiz.picsartacademy.am` → `127.0.0.1:7498` (backend) and `pyquiz.picsartacademy.am` →
  `127.0.0.1:7499` (frontend). Its location blocks set `Host`, `Upgrade` and `Connection`, but not
  `X-Forwarded-For`, `X-Real-IP` or `X-Forwarded-Proto`.
- **ufw** allows only SSH and "Nginx Full" from outside. Ports 7498/7499 are not listening now.
- **pm2**, as user **`haykuhi`**: PyQuiz ran as the process `pyquiz-backend`. `pm2 ls` is empty
  now (2026-12-04); only its old log files remain. There is no pm2 log of a frontend process.
  **Other projects may share this pm2**, so every pm2 command below names its process. Never run
  `pm2 stop all`, `pm2 restart all`, `pm2 delete all`, `pm2 reload all`, `pm2 kill` or
  `pm2 update` (it restarts every process).
- **Node.js 22.22.0**, and **MongoDB 8.0.11** on the same server (`127.0.0.1:27017`) with
  authorization enabled.

> **Before you start:** deploy the current `main` at one recorded commit, with CI green on that
> commit, tagged `v2.2.0`. Work as `haykuhi` (`whoami`), in a terminal on the server, except where a
> step says "on the Mac". Commands that need root have `sudo`.
>
> `main` must already contain the seed change for C-09, C-13 and C-14 (`docs/CONTENT_FIXES.md` §6):
> the same new options (and C-09's answer) in `backend/database/questions.json` as in
> `contentFixes2.json`. Production doesn't read the seed file; this keeps local and dev databases
> from getting the old text back (`scripts/syncSeedQuestions.js`). On `main` since `37d3972`
> (2026-12-09); the check below prints `seed in sync: 3 of 3`.

**On the Mac, in the repository: record the commit and tag it.**

```bash
git checkout main && git pull --ff-only
git status                                     # "nothing to commit, working tree clean"
git log -1 --format='%H %s'                    # write this commit down
gh run list --branch main --limit 1 --json headSha,conclusion
                                               # headSha = that commit, conclusion "success"
cd backend && node -e '
const seed = require("./database/questions.json");
const fixes = require("./database/contentFixes2.json").fixes.filter((f) => /seed/.test(f.ref));
const ok = fixes.filter((f) => seed.some((q) =>
  Object.entries(f.set).every(([k, v]) => JSON.stringify(q[k]) === JSON.stringify(v))));
console.log(`seed in sync: ${ok.length} of ${fixes.length}`);' && cd ..
                                               # "seed in sync: 3 of 3"
git tag -a v2.2.0 -m "v2.2.0: production deploy (DEPLOY_RUNBOOK.md section 9)"
git push origin v2.2.0
git rev-parse 'v2.2.0^{commit}'                # the commit written down above
```

If CI isn't green on that commit, or the seed check says less than 3 of 3, stop: don't tag.

### 9.1 Back up the old installation, clone fresh

1. **Clear the old pm2 name and logs.** On 2026-12-04 `pm2 ls` was empty, so normally there is no
   `pyquiz-backend` entry, and the first part prints "nothing to record or delete". If an entry
   exists, it points into `/var/www/PyQuiz`, which is about to become the new code, and the new
   backend needs its name. So it is recorded and deleted, by name only:

   ```bash
   pm2 list                                        # note every process; only PyQuiz's change
   if pm2 describe pyquiz-backend > /dev/null 2>&1; then
     pm2 describe pyquiz-backend > ~/pm2-pyquiz-backend-old-2026-11.txt
     pm2 delete pyquiz-backend                     # only this name, never "all"
   else
     echo "no pyquiz-backend in pm2: nothing to record or delete"
   fi
   ```

   The new processes reuse the names, and pm2 would append to the old log files. Move those aside so
   the checks in 9.5 read only new lines:

   ```bash
   cd ~/.pm2/logs && for f in pyquiz-*.log; do [ -e "$f" ] && mv "$f" "old-2026-11-$f"; done; ls
   ```
2. **Keep the server changes.** The Mac already has them in
   `~/pyquiz-backups/pyquiz-server-changes.patch` (11 modified files on top of `9b0d8b4`), and the
   server has its own copy, `~/pyquiz-server-local-changes-2026-11-30.patch` in `haykuhi`'s home.
   Keep both. The renamed folder below keeps them as well, untouched. Nothing is stashed or reset.
3. **Copy the old `.env` files aside:**

   ```bash
   install -d -m 700 ~/pyquiz-env-old-2026-11
   cp -p /var/www/PyQuiz/backend/.env  ~/pyquiz-env-old-2026-11/backend.env
   cp -p /var/www/PyQuiz/frontend/.env ~/pyquiz-env-old-2026-11/frontend.env  # if it exists
   chmod 600 ~/pyquiz-env-old-2026-11/*
   ```

4. **Rename the old folder and clone `v2.2.0` fresh:**

   ```bash
   ls -ld /var/www /var/www/PyQuiz                 # who owns them
   git -C /var/www/PyQuiz remote get-url origin    # the URL to clone from
   sudo mv /var/www/PyQuiz /var/www/PyQuiz-old-2026-11
   sudo install -d -o haykuhi -g "$(id -gn haykuhi)" /var/www/PyQuiz
   git clone <the origin URL> /var/www/PyQuiz
   cd /var/www/PyQuiz
   git checkout v2.2.0                             # "detached HEAD" is expected
   git rev-parse HEAD                              # the commit tagged on the Mac
   ```

   If `haykuhi` can already write to `/var/www`, the `mv` and `install` work without `sudo`.
5. **Copy the old `.env` files into the new checkout** (rewritten in 9.2):

   ```bash
   cp -p ~/pyquiz-env-old-2026-11/backend.env  /var/www/PyQuiz/backend/.env
   cp -p ~/pyquiz-env-old-2026-11/frontend.env /var/www/PyQuiz/frontend/.env  # if it existed
   chmod 600 /var/www/PyQuiz/backend/.env /var/www/PyQuiz/frontend/.env
   ```

### 9.2 Rewrite both `.env` files

Each app reads the `.env` file in its **own directory** (dotenv, from the current directory). That
is why 9.4 starts each app with `--cwd`. List the old names first, without their values:
`cut -d= -f1 backend/.env` and `cut -d= -f1 frontend/.env`. Then edit each file (`nano`) until it
holds **exactly** the names below. Remove every other name, including the old `MONGO_URI` and
`API_URI` in the frontend file.

**Generate new secrets on the server** (`openssl rand -hex 32`). Never paste them into a chat, a
ticket or the repository.

**`/var/www/PyQuiz/backend/.env`:**

| Variable | Value | Where it comes from |
|---|---|---|
| `NODE_ENV` | `production` | Fixed. The build already assumes it. Keeping it here too makes it explicit. |
| `HOST` | `127.0.0.1` | Fixed. The API then listens only on the loopback interface, so it is reachable only through nginx. |
| `PORT` | `7498` | nginx's upstream for `api-pyquiz.picsartacademy.am`. |
| `MONGODB_URI` | `mongodb://<user>:<password>@127.0.0.1:27017/pyquiz?authSource=admin` | **Renamed** from the old `MONGO_URI`; delete the `MONGO_URI` line. Use **PyQuiz's own database user**: the user in the old `MONGO_URI` no longer worked on 2026-12-11. These credentials live only in this file. Write the host as **`127.0.0.1`, not `localhost`** as the old value did: `localhost` can resolve to the IPv6 address `::1`, while MongoDB listens on `127.0.0.1`. MongoDB runs on this server, on `127.0.0.1:27017`, with authorization on, so the credentials are required. No quotes around the value. 9.3a tests the login. |
| `JWT_SECRET` | new random value | `openssl rand -hex 32`. Every existing login ends, as it does anyway with v2's new cookie names. |
| `DAILY_CHALLENGE_SEED_SECRET` | new random value | `openssl rand -hex 32`, different from `JWT_SECRET`. **Required** for the Daily Challenge. |
| `EMAIL_USER` | the Gmail address | Keep the old file's value. Password-reset and contact mails are sent from it. |
| `EMAIL_PASS` | Gmail **app password** | A new one is created in that Google account (Security → App passwords), which needs access to the account and 2-Step Verification turned on. Keeping the old file's value is fine if it still works (9.5's password-reset email proves it) and was never exposed. |
| `CLIENT_URI` | `https://pyquiz.picsartacademy.am` | nginx's frontend `server_name`. In production it is the **only** origin the API accepts (CORS), and the base of password-reset links. |
| `API_URI` | `https://api-pyquiz.picsartacademy.am` | nginx's API `server_name`. |
| `TRUST_PROXY` | `1` | Exactly one reverse proxy (nginx) in front. **Never `true`.** With `1`, `req.ip` is the address nginx adds to `X-Forwarded-For` (9.3). |
| `METRICS_TOKEN` | new random value (optional) | `openssl rand -hex 32`. Without it, `/metrics` returns 404 in production. |
| `LOG_LEVEL` | `info` (optional) | The default. |

Leave out `ENABLE_API_DOCS` (so `/api-docs` stays off), `REDIS_URL` (not used in production) and
`BENCHMARK_DISABLE_RATE_LIMITS` (never on a server).

**`/var/www/PyQuiz/frontend/.env`:**

| Variable | Value | Where it comes from |
|---|---|---|
| `NODE_ENV` | `production` | Fixed. Turns on HSTS and `upgrade-insecure-requests` in the frontend's security headers. |
| `HOST` | `127.0.0.1` | Fixed. The site then listens only on the loopback interface, so it is reachable only through nginx. |
| `PORT` | `7499` | nginx's upstream for `pyquiz.picsartacademy.am`. |

Leave out `PRODUCTION_API_URL`: it defaults to `https://api-pyquiz.picsartacademy.am`. Also leave
out `API_URL` (and the old `API_URI`), which are only used when the page is opened on `localhost`.
The old server's `config.js` hard-coded the API address. v2 serves `/js/config.js` from
`frontend/app.js` instead, so there's nothing to edit in the code.

With `HOST=127.0.0.1` in both files, ports 7498/7499 are closed twice: the apps listen only on
loopback (the old server listened on `0.0.0.0`), and ufw blocks them from outside. 9.5 checks
both. An invalid `HOST` (a URL, a port or spaces) stops the app at startup with a message saying
so.

### 9.3 nginx: forward the client's address

1. **Back up the config**, outside nginx's config folders:

   ```bash
   sudo cp -p /etc/nginx/sites-available/pyquiz.conf ~/pyquiz.conf.bak-2026-11
   ls -l /etc/nginx/sites-enabled/ | grep pyquiz     # the enabled link points to this file
   ```

2. **Add three lines to both `location` blocks** (`sudo nano /etc/nginx/sites-available/pyquiz.conf`),
   next to the existing `proxy_set_header Host …` lines:

   ```nginx
   proxy_set_header X-Real-IP $remote_addr;
   proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
   proxy_set_header X-Forwarded-Proto $scheme;
   ```

   `$proxy_add_x_forwarded_for` appends the address nginx sees to whatever `X-Forwarded-For` the
   client sent. With `TRUST_PROXY=1`, Express uses only that **last** entry, so a client can't spoof
   its address.
3. **Test, then reload** (a reload keeps open connections; never restart on a failed test):

   ```bash
   sudo nginx -t                   # must say "syntax is ok" and "test is successful"
   sudo systemctl reload nginx
   ```

> If the DNS for these hosts goes through a proxy or CDN in front of nginx (e.g. Cloudflare),
> `$remote_addr` is that proxy and `TRUST_PROXY=1` is wrong. The access log in 9.5 shows it: its
> first field must be real visitors' addresses.

### 9.3a Test the database login (on the server)

On 2026-12-11 the database user in the old `.env` no longer worked. Production now has its own
database user for PyQuiz, and its credentials are only in `/var/www/PyQuiz/backend/.env` (9.2).
Test that login before anything reads or writes:

```bash
cd /var/www/PyQuiz/backend
PYQUIZ_URI="$(sed -n 's/^MONGODB_URI=//p' .env)"; export PYQUIZ_URI   # never typed, never echoed
mongodump --uri="$PYQUIZ_URI" --collection=questions --archive=/dev/null 2>&1 \
  | sed -E 's#//[^@/]*@#//<credentials>@#g'
```

Expected: ``done dumping `pyquiz.questions` (145 documents)``. It writes nothing (`/dev/null`).

- `(AuthenticationFailed) Authentication failed.`: the user, the password or `authSource=admin`
  in `.env` is wrong. Fix it (9.2) and test again. Don't continue until it passes: the apps would
  fail the same way.
- Keep the `sed`: when the login fails, `mongodump` prints the whole connection string, password
  included.

### 9.3b Content fixes, round 2: before the apps start (on the server)

The 13 before-reopening fixes of `docs/CONTENT_FIXES.md` §6 (`contentFixes2.json`) go in **now**:
nginx already points at 7498/7499, so the site is live the moment 9.4 starts the apps under pm2.

**Run it on the server, against `127.0.0.1:27017`.** That's how it was done on 2026-12-11:
`mongodump` is installed there, so there's no tunnel to open, and the repository is already at
`v2.2.0` (9.1).

> **On the server, never use port 27018.** It is a different MongoDB, not PyQuiz's. 27018 is only
> the Mac's tunnel port (sections 1–8). On the server, PyQuiz's database is `127.0.0.1:27017`, and
> that **is production**.

1. **The repository and the URI.** `$PYQUIZ_URI` comes from 9.3a, with host `127.0.0.1:27017`.

   ```bash
   cd /var/www/PyQuiz/backend && npm ci     # the scripts need the backend's packages
   ```

2. **A fresh backup**, under its own name:

   ```bash
   mkdir -p ~/pyquiz-backups
   BACKUP2=~/pyquiz-backups/pyquiz-before-round2-$(date +%F).gz
   mongodump --uri="$PYQUIZ_URI" --archive="$BACKUP2" --gzip 2>&1 \
     | sed -E 's#//[^@/]*@#//<credentials>@#g' | tail -3
   ls -l "$BACKUP2"
   ```

   **Copy it to the Mac** (on the Mac, with the SSH user and host from section 0):
   `scp <ssh-user>@<ssh-host>:pyquiz-backups/pyquiz-before-round2-<date>.gz ~/pyquiz-backups/`.
   Check it there as in section 2: restore into the **local** `pyquiz_backupcheck`, count, drop.
   Expect `questions 145`; the other counts are whatever production holds now. Done on 2026-12-11:
   `pyquiz-before-round2-2026-12-11.gz`, on the server and on the Mac.
3. **Dry run:**

   ```bash
   node scripts/applyContentFixes.js --fixes contentFixes2.json --uri "$PYQUIZ_URI"
   ```

   Expected:

   ```
   Target host: mongodb://127.0.0.1:27017
   Database:    pyquiz
   Questions:   145
   Mode:        dry run (no writes)
   Fixes:       database/contentFixes2.json (13 questions)

   13 content fixes: 13 to apply, 0 already applied, 0 unexpected.
     apply  67e2e08bf5addb214fc6a80c (C-01): explanation
     apply  67e06074be7a85e233ca817d (C-02): explanation
     apply  67e17403f5addb214fc6a7db (C-03): options
     apply  67e2ec29f5addb214fc6a81f (C-05, C-23): explanation, difficulty
     apply  67e2d958f5addb214fc6a7f6 (C-06): explanation
     apply  67c45ba322943ce7acd24d22 (C-09 (seed)): options, answer
     apply  67c45ba322943ce7acd24d10 (C-13 (seed)): options
     apply  67c45ba322943ce7acd24d28 (C-14 (seed)): options
     apply  67e05bfebe7a85e233ca816e (C-15): options
     apply  67e2dbc0f5addb214fc6a7fc (C-16): options
     apply  67e2dd0df5addb214fc6a7fe (C-17): options
     apply  67e05a6dbe7a85e233ca816c (C-18): options
     apply  67e06143be7a85e233ca817f (C-19): options
   [dry-run] No changes were made. Re-run with --apply to write.
   ```

   If the target isn't `127.0.0.1:27017` (on the server) or it prints `Refusing: …`, stop: nothing
   was changed, and the apps must not start until it's resolved. For example, on a copy
   **without** the first round it refuses C-15 and C-16 (their options were changed by round 1).
4. **Apply:**

   ```bash
   node scripts/applyContentFixes.js --fixes contentFixes2.json --uri "$PYQUIZ_URI" --apply
   ```

   It asks `Type the database name (pyquiz) to apply the content fixes:`. Type `pyquiz`. Expected:
   `Applied 13 of 13 fix(es).` and `All 13 content fixes are in place, and every fixed question
   passes the v2 validators.` (exit code 0).
5. **Check:**
   - the same dry run again: `13 content fixes: 0 to apply, 13 already applied, 0 unexpected.`;
   - `node scripts/productionMigration.js --uri "$PYQUIZ_URI"` still ends with `READY TO REOPEN`;
   - round 1's dry run (`node scripts/applyContentFixes.js --uri "$PYQUIZ_URI"`) now reports
     `20 content fixes: 0 to apply, 18 already applied, 2 unexpected.` and refuses. That's expected
     (`CONTENT_FIXES.md` §6): round 2 changed C-15's and C-16's options again.
6. **The seed file** already has the same change for C-09, C-13 and C-14 in `v2.2.0` (checked in
   "Before you start"). Nothing to do for production.

**From the Mac instead** (the older way, if the server lacks `mongodump`): open the tunnel and set
`$PYQUIZ_URI` as in section 1 (local port 27018), check out `v2.2.0` and run `npm ci` in
`backend`, take the backup on the Mac as in section 2, then run steps 3–5 from the Mac. The dry
run's first line is then `Target host: mongodb://127.0.0.1:27018`.

**Rehearsed on 2026-12-09** on a throwaway local restore of `pyquiz-with-content-fixes.gz` (the last
backup, taken after round 1): the dry run, `--apply` and the checks above gave exactly this output,
apart from the target host; the copy was dropped. Note: `pyquiz-final-before-reopening.gz` is older
than its name suggests: it was taken before round 1, and round 2 refuses on it. **Applied on
production on 2026-12-11**, on the server.

**If something goes wrong here:** the apps haven't started, so nothing else has changed since the
backup. Restore `$BACKUP2` as in section 8, step 3, with `$BACKUP2` in place of `$BACKUP`. On the
server, `$PYQUIZ_URI` (`127.0.0.1:27017`) is production, which is the target there. Don't continue
with 9.4.

### 9.4 Install, build, start under pm2 (as `haykuhi`)

```bash
node --version                  # v22.22.0
cd /var/www/PyQuiz/backend
npm ci                          # clean install from package-lock.json; no extra steps needed
npm run build                   # webpack -> dist/server.js; 10 "Module not found" warnings
                                # for optional MongoDB packages are expected and harmless
cd /var/www/PyQuiz/frontend
npm ci

pm2 start /var/www/PyQuiz/backend/dist/server.js --name pyquiz-backend  --cwd /var/www/PyQuiz/backend
pm2 start /var/www/PyQuiz/frontend/app.js        --name pyquiz-frontend --cwd /var/www/PyQuiz/frontend
pm2 list                        # both "online"; every other project as before
pm2 logs pyquiz-backend --lines 30 --nostream    # "Server running on 127.0.0.1:7498",
                                                 # "Connected to MongoDB", no errors
pm2 logs pyquiz-frontend --lines 10 --nostream   # "Server running on 127.0.0.1:7499"
```

On 2026-12-11 both `npm ci` runs needed no extra steps, and the build showed the 10 expected
warnings and nothing else.

Nothing in the database needs doing at startup. The indexes already exist (the runbook built them),
so the app's index build at startup finds them all present and changes nothing.

**Keep them running after a reboot:**

```bash
pm2 save                        # saves the current list (every project of haykuhi's pm2)
systemctl is-enabled pm2-haykuhi    # "enabled": done
```

If it isn't enabled, run `pm2 startup systemd -u haykuhi --hp "$HOME"`. It prints one
`sudo env PATH=… pm2 startup …` command: run that command, then `pm2 save` again. Check with
`systemctl is-enabled pm2-haykuhi`.

### 9.5 Smoke test on the live site

1. **Both apps run on Node 22.22.0.** pm2 starts an app with the Node.js its own daemon runs on,
   not the `node` on your `PATH`. This pm2 daemon was started on 2026-11-14 and may run another
   version:

   ```bash
   pm2 describe pyquiz-backend  | grep -i 'node.js version'    # 22.22.0
   pm2 describe pyquiz-frontend | grep -i 'node.js version'    # 22.22.0
   "$(readlink /proc/$(pm2 pid pyquiz-backend)/exe)" --version  # v22.22.0: the binary really running
   ```

   **If not:** don't run `pm2 update` or `pm2 kill` (they restart every project's processes).
   Restart only PyQuiz's two processes with an explicit interpreter:

   ```bash
   NODE22="$(command -v node)"; "$NODE22" --version            # must say v22.22.0
   pm2 delete pyquiz-backend pyquiz-frontend
   pm2 start /var/www/PyQuiz/backend/dist/server.js --name pyquiz-backend  --cwd /var/www/PyQuiz/backend  --interpreter "$NODE22"
   pm2 start /var/www/PyQuiz/frontend/app.js        --name pyquiz-frontend --cwd /var/www/PyQuiz/frontend --interpreter "$NODE22"
   pm2 save
   ```

   Then run the three checks again.
2. **Health, through the public URLs:**

   ```bash
   curl -s https://api-pyquiz.picsartacademy.am/healthz   # {"status":"ok","uptimeSeconds":…}
   curl -s https://api-pyquiz.picsartacademy.am/readyz    # {"ready":true,"dbState":1}
   curl -s -o /dev/null -w "%{http_code}\n" https://pyquiz.picsartacademy.am/   # 200
   ```

3. **Log in** at `https://pyquiz.picsartacademy.am` with a real account. Expect a one-time
   re-login, because the cookies and `JWT_SECRET` are new.
4. **Answer a quiz question:** start a Classic quiz and answer one question. The answer is marked
   and Next becomes active.
5. **`req.ip` is the real client address.** Each request line in the backend log has `"ip"`, the
   client address Express resolved through `TRUST_PROXY`. Compare it with your address as nginx saw
   it:

   ```bash
   sudo tail -n 5 /var/log/nginx/access.log    # first field: your address (step 4's requests)
   pm2 logs pyquiz-backend --lines 50 --nostream | grep -o '"ip":"[^"]*"' | sort | uniq -c
   ```

   The logged `ip` must be **your** address from the access log, **not** `127.0.0.1`.
   `remoteAddress` in the same lines stays `127.0.0.1` (nginx's connection), which is expected.
   - If `ip` is `127.0.0.1`: either nginx doesn't send `X-Forwarded-For` (check `nginx -t` and the
     reload in 9.3), or `TRUST_PROXY` is not `1` in `backend/.env`.
6. **The app ports stay private:**

   ```bash
   ss -tlnp | grep -E ':(7498|7499)'   # both on 127.0.0.1 only: 127.0.0.1:7498 and 127.0.0.1:7499
   ```

   Neither may show `0.0.0.0`, `*` or `[::]`. **From the Mac**, both of these must fail:
   `curl --max-time 5 http://<server address>:7498/healthz` and
   `curl --max-time 5 http://<server address>:7499/`.
7. **Further checks** (from the v2.1 plan):
   - **About** shows **145** questions and **16** topics.
   - **Study:** filter by **Classes & Objects** and **Scope & Namespaces**; line breaks show in
     explanations.
   - **Daily Challenge:** complete it; the result shows bonus points for each correct answer.
   - **Dashboard:** points, rank, accuracy and topic mastery show without `undefined`/`NaN`.
   - **Leaderboard:** shows the top 50 users.
   - **Password reset:** request one for your own account. The email arrives (this proves the new
     Gmail app password) and the link opens on `https://pyquiz.picsartacademy.am`.
   - **Admin panel:**
     - log in;
     - open **Questions** and use **Find by id** on `67e2f3bff5addb214fc6a82d` (18 options);
     - open **Users** and **Messages**.
   - **Security:**
     - `https://api-pyquiz.picsartacademy.am/api-docs` gives `404`;
     - `/metrics` without `Authorization: Bearer <METRICS_TOKEN>` gives `401`, or `404` with no
       token set.
8. **Logs:** `pm2 logs pyquiz-backend --lines 100 --nostream` shows no errors from all of this.

### 9.6 Rollback

> **A rollback is only for an immediate failure right after deploying**, before the site has been
> open to users. The old code (`9b0d8b4` + the server patch) **cannot** run on the converted
> database, so rolling back the code means restoring the **pre-conversion** database backup. That
> **discards everything users did after the site reopened**: every registration, login, quiz answer,
> streak, Daily Challenge and contact message, along with the content fixes. Once real users have
> used the new site, **don't roll back: fix forward** (a fix on `main`, then 9.4's install, build
> and restart by name).

1. **Stop and remove the new processes**, by name only:

   ```bash
   pm2 stop pyquiz-backend pyquiz-frontend
   pm2 delete pyquiz-backend pyquiz-frontend
   ```

   `/var/www/PyQuiz` (the new code) stays as it is, for inspection.
2. **Restore the pre-conversion backup** (`~/pyquiz-backups/pyquiz-before-conversion.gz`, on the
   Mac) as in section 8.
3. **Start the old code from `/var/www/PyQuiz-old-2026-11`**, which still has its own `.env` files
   and the 11 modified files:

   ```bash
   # Backend. Its start command isn't recorded (pm2 had no entry). The old package.json's prod
   # script ran dist/server.js; use it if it exists, otherwise app.js:
   cd /var/www/PyQuiz-old-2026-11/backend
   ls dist/server.js && pm2 start dist/server.js --name pyquiz-backend --cwd "$PWD" \
     || pm2 start app.js --name pyquiz-backend --cwd "$PWD"

   # Frontend. How it ran isn't known either; app.js reads PORT:
   cd /var/www/PyQuiz-old-2026-11/frontend
   PORT=7499 pm2 start app.js --name pyquiz-frontend --cwd "$PWD"
   ```

   If there was a `~/pm2-pyquiz-backend-old-2026-11.txt` from 9.1, its "script path" says which
   backend entry ran before.
4. `pm2 save`, then check the site and `pm2 logs pyquiz-backend --lines 30 --nostream`.

The nginx headers from 9.3 can stay; the old code ignores them. To undo them anyway, copy
`~/pyquiz.conf.bak-2026-11` back, then run `sudo nginx -t` and `sudo systemctl reload nginx`.

## Afterwards

- `unset PYQUIZ_URI` on the server (and on the Mac, after closing the tunnel with Ctrl-C if you
  used it).
- Keep the backups (2026-09-30, the pre-deploy one and `pyquiz-before-round2-2026-12-11.gz` from
  9.3b, on the server and the Mac; `pyquiz-before-round2-part2-2026-12-16.gz` from §11, also on
  both) until v2 has run for a while.
- **Still open after reopening:**
  - done: `contentFixes3.json`, approved on 2026-12-14 and applied on 2026-12-16 (§11);
  - misconception tags for the 98 production-only questions (they need reviewed proposals;
    `docs/CONTENT_FIXES.md` §5).

## 10. Routine updates after launch

For **code-only releases** such as `v2.2.1` (the email wording, deployed this way on 2026-12-14):
no database step, no `.env` change, no nginx change. The site stays up apart from a few seconds
while the changed app restarts.

**Is it routine?** On the Mac, compare the tag that is live with the new commit (`<old>` and
`<new>` below, e.g. `v2.2.0` and `main`):

```bash
git diff --stat <old> <new> -- backend frontend               # which app changed
git diff <old> <new> -- backend frontend | grep -o 'process\.env\.[A-Z_]*' | sort -u
                                                              # env variables the diff mentions
git diff --name-only <old> <new> -- backend/scripts backend/database backend/models
```

**Not routine, use the full §9 instead** (backup, the matching steps, 9.5's checks) when the
release:
- **changes the database**: a script that must run on production (`backend/scripts/`, a new
  `contentFixes*.json` to apply), or a change to `backend/models/` that changes stored data or
  indexes;
- **changes `.env`**: a new or renamed variable, or one that becomes required. The `grep` above
  lists every variable the diff mentions, old ones included (for `v2.2.0` → `v2.2.1` it lists
  only `EMAIL_USER`, already set); compare it with `cut -d= -f1` of the server's `.env` files;
- **changes nginx** (forwarded headers, hosts, ports);
- **changes the Node.js or MongoDB version** CI runs on (`.github/workflows/ci.yml`).

A change to the seed file (`backend/database/questions.json`) alone is routine: production
doesn't read it.

### 10.1 On the Mac: check CI and tag

```bash
git checkout main && git pull --ff-only
git status                                     # "nothing to commit, working tree clean"
git log -1 --format='%H %s'                    # the commit to release
gh run list --branch main --limit 1 --json headSha,conclusion
                                               # headSha = that commit, conclusion "success"
git tag -a v2.2.1 -m "<one line: what the release changes>"
git push origin v2.2.1
git rev-parse 'v2.2.1^{commit}'                # the commit above
```

If CI isn't green on that exact commit, stop: don't tag.

### 10.2 On the server, as `haykuhi`

```bash
cd /var/www/PyQuiz
git describe --tags                            # the tag live now: write it down for rollback
git status --short                             # nothing (the .env files are ignored)
git fetch --tags
git checkout v2.2.1                            # "detached HEAD" is expected
git rev-parse HEAD                             # the commit tagged on the Mac
node --version                                 # v22.22.0
```

**Backend changed** (the usual case):

```bash
cd /var/www/PyQuiz/backend
npm ci                                         # clean install from package-lock.json
npm run build                                  # dist/server.js; the 10 "Module not found"
                                               # warnings are expected
pm2 restart pyquiz-backend                     # by name, never "all"
```

**Frontend changed** (only then):

```bash
cd /var/www/PyQuiz/frontend
npm ci
pm2 restart pyquiz-frontend                    # by name, never "all"
```

Never run `pm2 restart all`, `pm2 reload all`, `pm2 update` or `pm2 kill`: other projects share
this pm2 (§9). A restart keeps the process list, so `pm2 save` isn't needed.

### 10.3 Check

```bash
pm2 list                                       # pyquiz-backend and pyquiz-frontend "online",
                                               # a restart count one higher for the restarted
                                               # app; every other project as before
pm2 logs pyquiz-backend --lines 30 --nostream  # "Server running on 127.0.0.1:7498",
                                               # "Connected to MongoDB", no errors
curl -s https://api-pyquiz.picsartacademy.am/readyz   # {"ready":true,"dbState":1}
curl -s -o /dev/null -w '%{http_code}\n' https://pyquiz.picsartacademy.am/   # 200
```

Then try what the release changed: for `v2.2.1`, request a password reset for your own account
and look at the email (sender "PyQuiz", subject "PyQuiz: reset your password").

### 10.4 Rollback

A routine release changes nothing in the database, so rolling back is only the code: the previous
tag (from `git describe --tags` in 10.2), rebuilt and restarted the same way.

```bash
cd /var/www/PyQuiz
git checkout <previous tag>                    # e.g. v2.2.0
cd backend && npm ci && npm run build && pm2 restart pyquiz-backend
# only if the release changed the frontend:
cd ../frontend && npm ci && pm2 restart pyquiz-frontend
```

Then the checks in 10.3. The tag that was rolled back stays on GitHub; fix forward with a new
tag.

## 11. Content-only update (a `contentFixes*.json` file)

For an **approved** fixes file, such as `contentFixes3.json` (round 2 part 2, approved on
2026-12-14, applied on production this way on 2026-12-16): no code change, no build, **no app restart**. The apps read questions from the
database on every request; nothing caches their content. This is how round 2 part 1 was applied
on 2026-12-11 (9.3b), on the server against `127.0.0.1:27017`, never port 27018.

**Order for part 2:** first deploy `v2.2.2` (`993af38`, the seed file synced for C-09) with §10,
then apply `contentFixes3.json` with this section.

**On the Mac first:** the server must already have the fixes file and the script as approved.
For `contentFixes3.json` they are unchanged from `v2.2.1` to `v2.2.2` (checked on 2026-12-14):

```bash
git diff --stat <live tag> main -- backend/database/contentFixes3.json backend/scripts/applyContentFixes.js
                                               # empty output; otherwise release the code first (§10)
```

**On the server, as `haykuhi`:**

1. **Where you are and the URI** (the login test of 9.3a):

   ```bash
   cd /var/www/PyQuiz && git describe --tags && git status --short   # the live tag; nothing
   cd backend
   PYQUIZ_URI="$(sed -n 's/^MONGODB_URI=//p' .env)"; export PYQUIZ_URI   # never typed, never echoed
   mongodump --uri="$PYQUIZ_URI" --collection=questions --archive=/dev/null 2>&1 \
     | sed -E 's#//[^@/]*@#//<credentials>@#g'    # done dumping `pyquiz.questions` (145 documents)
   ```

2. **Back up first**, under its own name, and copy it to the Mac as in 9.3b step 2. Future
   content updates use the name `pyquiz-before-content-update-<date>.gz` (the 2026-12-16 one is
   `pyquiz-before-round2-part2-2026-12-16.gz`):

   ```bash
   mkdir -p ~/pyquiz-backups
   BACKUP3=~/pyquiz-backups/pyquiz-before-content-update-$(date +%F).gz
   mongodump --uri="$PYQUIZ_URI" --archive="$BACKUP3" --gzip 2>&1 \
     | sed -E 's#//[^@/]*@#//<credentials>@#g' | tail -3
   ls -l "$BACKUP3"
   ```

3. **Dry run:**

   ```bash
   node scripts/applyContentFixes.js --fixes contentFixes3.json --uri "$PYQUIZ_URI"
   ```

   Expected: `Target host: mongodb://127.0.0.1:27017`, `Database:    pyquiz`, `Questions:   145`,
   then `27 content fixes: 27 to apply, 0 already applied, 0 unexpected.` and one `apply` line per
   question. If the target is anything else or it prints `Refusing: …` (for example after a
   question was edited in the admin panel), stop: nothing was changed.

4. **Apply:** the same command with `--apply`; type `pyquiz` when asked. Expected:
   `Applied 27 of 27 fix(es).` and `All 27 content fixes are in place, and every fixed question
   passes the v2 validators.` (exit code 0).

5. **Check:**
   - the same dry run again: `27 content fixes: 0 to apply, 27 already applied, 0 unexpected.`
     (`--fixes contentFixes2.json`: `13 content fixes: 0 to apply, 13 already applied, 0 unexpected.`);
   - `node scripts/productionMigration.js --uri "$PYQUIZ_URI"` (dry run) ends with
     `READY TO REOPEN`. **On `v2.2.2` or later** it plans no seed change (step 3:
     `seed-questions      0`). On `v2.2.1` step 3 would list
     `seed Q26 (67c45ba322943ce7acd24d22): explanation`, because that seed file predates part 2:
     then the server isn't on `v2.2.2` yet. Deploy it (§10) before anything else. **Never run
     `productionMigration.js --apply`** on an older release: it would put C-09's old explanation
     back.
   - optional: open a fixed question in the admin panel, e.g. C-09's explanation.

**Rollback** (only if something is wrong): restore **only the `questions` collection** from
`$BACKUP3`, so users' answers and accounts stay as they are. It also undoes any admin-panel edit to
a question made after the backup. With an archive, `mongorestore` writes into the database named
in it (`pyquiz`), so add `--dryRun` first:

```bash
mongorestore --uri="$PYQUIZ_URI" --archive="$BACKUP3" --gzip --drop --nsInclude='pyquiz.questions' --dryRun
mongorestore --uri="$PYQUIZ_URI" --archive="$BACKUP3" --gzip --drop --nsInclude='pyquiz.questions'
```

Then the step 3 dry run plans `27 to apply` again.

**Rehearsed on 2026-12-14** on throwaway local restores of `pyquiz-before-round2-2026-12-11.gz`
with `contentFixes2.json` applied first, i.e. production's current state: steps 3–5 gave the
output above, with `v2.2.1`'s scripts and seed file for the migration dry run; the questions-only
restore put back the backup's 145 questions and left the other collections unchanged. Both copies
were dropped (`CONTENT_FIXES.md` §6).

### 11.1 Misconception tags: `contentFixesTags.json`

The 15 approved tags for production-only questions (14 questions; `CONTENT_FIXES.md` §5, approved
on 2026-12-16; the 14 uncertain tags are deferred and not in the file). Each entry expects the
exact options and answer its tags were proposed for, and no tags yet (production's questions have
no `distractors` field, which counts as none), and sets only `distractors`.

**First a release (§10).** `v2.2.2` has neither `contentFixesTags.json` nor the script change that
checks every expected field and reads a missing `distractors` field as no tags. So tag the commit
that brings them, deploy it with §10, then check on the Mac:

```bash
git diff --stat <live tag> main -- backend/database/contentFixesTags.json backend/scripts/applyContentFixes.js
                                               # empty output
```

**On the server:** steps 1–5 above, with `--fixes contentFixesTags.json` and these outputs:
- step 2: a fresh backup, `pyquiz-before-content-update-<date>.gz`;
- step 3 (dry run): `Fixes:       database/contentFixesTags.json (14 questions)` and
  `14 content fixes: 14 to apply, 0 already applied, 0 unexpected.`, one `apply  <id> (T-NN):
  distractors` line per question. `Refusing: …` (for example a question whose options were edited
  in the admin panel since the proposal): stop, nothing was changed;
- step 4 (`--apply`, type `pyquiz`): `Applied 14 of 14 fix(es).` and `All 14 content fixes are
  in place, and every fixed question passes the v2 validators.`;
- step 5: the dry run again `14 content fixes: 0 to apply, 14 already applied, 0 unexpected.`;
  `--fixes contentFixes2.json` and `--fixes contentFixes3.json` still `0 to apply`; the migration
  dry run ends with `READY TO REOPEN`, its step 3 `seed-questions      0`, and its verification
  says `PASS misconception tags stored: 54` (the 39 seed tags plus these 15);
- optional: open `67e2dbc0f5addb214fc6a7fc` in the admin panel; the option `what` carries
  `classes.self-is-optional`.

No restart: the next answer to a tagged option records its misconception on the `AnswerEvent`.
**Rollback** as above (the `questions` collection from the new backup); the dry run then plans
`14 to apply` again.

**Rehearsed on 2026-12-16** on a throwaway local restore of
`pyquiz-before-round2-part2-2026-12-16.gz` with `contentFixes3.json` applied first (production's
current state): steps 3–5 gave exactly the outputs above, and all 145 questions passed
`verify-questions --require-checked` on Python 3.9.6 and 3.14.7. The copy was dropped.

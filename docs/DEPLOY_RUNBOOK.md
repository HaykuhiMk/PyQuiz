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
> database**. Every production command below goes through the SSH tunnel on local port **27018**,
> never 27017, where the local MongoDB runs.

Values only the owner knows are marked `TODO(author)`.

## 0. Before you start

- The production site is stopped (no app process is writing to the database).
- On the Mac: the repository on the v2 commit to deploy, with `cd backend && npm ci` done. You also
  need `mongodump`/`mongorestore` (installed) and, for the optional queries, `mongosh`
  (`brew install mongosh`).
- **Connection details:**
  - SSH host: `TODO(author)`;
  - SSH user: `TODO(author)`;
  - MongoDB host and port as seen from the server: `TODO(author)` (usually `127.0.0.1:27017`);
  - database user: `TODO(author)` (`authSource=admin`).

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

- [ ] **v2 deployed** (`TODO(author)`: how the app is deployed and started on the server, e.g. the
  process manager):
  - code at the deployed v2 commit; `cd backend && npm ci && npm run build`; start with
    `npm run prod` (`NODE_ENV=production`). The frontend is served by `frontend/app.js`.
  - **Backend `.env`:** keys from `backend/env.example`.
    - Keep these from the old site: `MONGO_URI` (or rename it to `MONGODB_URI`), `PORT`,
      `CLIENT_URI` (the frontend origin, now the **only** CORS origin in production), `API_URI`,
      `JWT_SECRET`, `EMAIL_USER`, `EMAIL_PASS`.
    - **New:** `DAILY_CHALLENGE_SEED_SECRET` (required for the Daily Challenge); `TRUST_PROXY=1`
      if a reverse proxy (e.g. nginx) is in front; `METRICS_TOKEN` (optional; without it
      `/metrics` returns 404).
    - Leave `ENABLE_API_DOCS` unset.
  - **Frontend:** `PRODUCTION_API_URL` defaults to `https://api-pyquiz.picsartacademy.am`, the
    current API address, so nothing to set unless it changes.
  - **No extra MongoDB packages needed:** the production connection string only uses
    `authSource=admin`.
  - **Everyone logs in again once:** v2 uses new cookie names, so existing logins end.
- [ ] **Smoke test on the live site:** guest quiz; register and log in; a Classic quiz on a new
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

The production **database** is done: converted, emails lowercased, content fixes applied, READY TO
REOPEN, with a final backup. This section puts the **code**, the current `main`, on the server and
starts it. It is written for this server, as checked read-only on 2026-11-30:

- **nginx** (`/etc/nginx/sites-available/pyquiz.conf`) terminates HTTPS:
  `api-pyquiz.picsartacademy.am` → `127.0.0.1:7498` (backend) and `pyquiz.picsartacademy.am` →
  `127.0.0.1:7499` (frontend). Its location blocks set `Host`, `Upgrade` and `Connection`, but not
  `X-Forwarded-For`, `X-Real-IP` or `X-Forwarded-Proto`.
- **ufw** allows only SSH and "Nginx Full" from outside. Ports 7498/7499 are not listening now.
- **pm2**, as user **`haykuhi`**: PyQuiz ran as the process `pyquiz-backend`. There is no pm2 log
  of a frontend process. **Other projects share this pm2**, so every pm2 command below names its
  process. Never run `pm2 stop all`, `pm2 restart all`, `pm2 delete all`, `pm2 reload all`,
  `pm2 kill` or `pm2 update` (it restarts every process).
- **Node.js 22.22.0** and **MongoDB 8.0.11** with authorization enabled.

> **Before you start:**
> - **What gets deployed:** `main` at the moment of the clone. If the dependency updates
>   (`chore/deps-audit-fix`) and the nodemailer upgrade (`chore/nodemailer-upgrade`) should be part
>   of it, merge and push them first: `TODO(author)`.
> - **Node 22:** the code was tested on Node 20.11 and 24.22, not on 22. `TODO(author)`: run the
>   backend tests and the e2e suite on Node 22 locally first, or accept that gap.
> - Work as `haykuhi` (`whoami`), in a terminal on the server. Commands that need root have `sudo`.

### 9.1 Back up the old installation, clone fresh

1. **Record the old pm2 process, then remove it.** It points into `/var/www/PyQuiz`, which is about
   to become the new code, and its name is needed for the new backend:

   ```bash
   pm2 list                                        # note every process; only PyQuiz's change
   pm2 describe pyquiz-backend > ~/pm2-pyquiz-backend-old-2026-11.txt
   # Look up "script path", "exec cwd" and "interpreter args" in that file (for 9.6).
   pm2 delete pyquiz-backend                       # only this name, never "all"
   ```

   If `pm2 describe` says the process doesn't exist, there's nothing to delete. Skip both commands.
2. **Keep the server changes.** The Mac already has them in
   `~/pyquiz-backups/pyquiz-server-changes.patch` (11 modified files on top of `9b0d8b4`). Keep it.
   The renamed folder below keeps them as well, untouched. Nothing is stashed or reset.
3. **Copy the old `.env` files aside:**

   ```bash
   install -d -m 700 ~/pyquiz-env-old-2026-11
   cp -p /var/www/PyQuiz/backend/.env  ~/pyquiz-env-old-2026-11/backend.env
   cp -p /var/www/PyQuiz/frontend/.env ~/pyquiz-env-old-2026-11/frontend.env  # if it exists
   chmod 600 ~/pyquiz-env-old-2026-11/*
   ```

4. **Rename the old folder and clone `main` fresh:**

   ```bash
   ls -ld /var/www /var/www/PyQuiz                 # who owns them
   git -C /var/www/PyQuiz remote get-url origin    # the URL to clone from
   sudo mv /var/www/PyQuiz /var/www/PyQuiz-old-2026-11
   sudo install -d -o haykuhi -g "$(id -gn haykuhi)" /var/www/PyQuiz
   git clone <the origin URL> /var/www/PyQuiz
   cd /var/www/PyQuiz
   git checkout main
   git log -1 --oneline                            # write this commit down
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
| `PORT` | `7498` | nginx's upstream for `api-pyquiz.picsartacademy.am`. |
| `MONGODB_URI` | `mongodb://<user>:<password>@<host>:<port>/pyquiz?authSource=admin` | **Renamed** from the old `MONGO_URI` (delete that line). MongoDB 8.0.11 has authorization on, so the user and password are required: the database user and its **new** password. `<host>:<port>`: `TODO(author)`, check `net.bindIp`/`net.port` in `/etc/mongod.conf` (normally `127.0.0.1:27017`). |
| `JWT_SECRET` | new random value | `openssl rand -hex 32`. Every existing login ends, as it does anyway with v2's new cookie names. |
| `DAILY_CHALLENGE_SEED_SECRET` | new random value | `openssl rand -hex 32`, different from `JWT_SECRET`. **Required** for the Daily Challenge. |
| `EMAIL_USER` | the Gmail address | Keep the old file's value. Password-reset and contact mails are sent from it. |
| `EMAIL_PASS` | new Gmail **app password** | Create it in that Google account (Security → App passwords). |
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
| `PORT` | `7499` | nginx's upstream for `pyquiz.picsartacademy.am`. |

Leave out `PRODUCTION_API_URL`: it defaults to `https://api-pyquiz.picsartacademy.am`. Also leave
out `API_URL` (and the old `API_URI`), which are only used when the page is opened on `localhost`.
The old server's `config.js` hard-coded the API address. v2 serves `/js/config.js` from
`frontend/app.js` instead, so there's nothing to edit in the code.

**Binding to 127.0.0.1:** neither app has a setting for the listen address yet. Both call
`app.listen(PORT)`, which listens on all interfaces, as the old server's `app.listen(PORT, '0.0.0.0')`
did. Until a `HOST` setting is added (`TODO(author)`: decide), **ufw is what keeps 7498/7499
private**. 9.5 checks it.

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

### 9.4 Install, build, start under pm2 (as `haykuhi`)

```bash
node --version                  # v22.22.0
cd /var/www/PyQuiz/backend
npm ci                          # clean install from package-lock.json
npm run build                   # webpack -> dist/server.js; about 10 "Module not found" warnings
                                # for optional MongoDB packages are expected and harmless
cd /var/www/PyQuiz/frontend
npm ci

pm2 start /var/www/PyQuiz/backend/dist/server.js --name pyquiz-backend  --cwd /var/www/PyQuiz/backend
pm2 start /var/www/PyQuiz/frontend/app.js        --name pyquiz-frontend --cwd /var/www/PyQuiz/frontend
pm2 list                        # both "online"; every other project as before
pm2 logs pyquiz-backend --lines 30 --nostream    # "Connected to MongoDB", no errors
pm2 logs pyquiz-frontend --lines 10 --nostream   # "Server running on port 7499"
```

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

1. **Health, through the public URLs:**

   ```bash
   curl -s https://api-pyquiz.picsartacademy.am/healthz   # {"status":"ok","uptimeSeconds":…}
   curl -s https://api-pyquiz.picsartacademy.am/readyz    # {"ready":true,"dbState":1}
   curl -s -o /dev/null -w "%{http_code}\n" https://pyquiz.picsartacademy.am/   # 200
   ```

2. **Log in** at `https://pyquiz.picsartacademy.am` with a real account. Expect a one-time
   re-login, because the cookies and `JWT_SECRET` are new.
3. **Answer a quiz question:** start a Classic quiz and answer one question. The answer is marked
   and Next becomes active.
4. **`req.ip` is the real client address:**
   - the request log has no `req.ip` field: its `remoteAddress` is the connection from nginx and
     stays `127.0.0.1`, which is expected;
   - what Express uses as `req.ip` with `TRUST_PROXY=1` is the **last** address in the logged
     `x-forwarded-for` header, which nginx sets.

   Compare it with your address as nginx saw it:

   ```bash
   sudo tail -n 5 /var/log/nginx/access.log    # first field: your address (step 3's requests)
   pm2 logs pyquiz-backend --lines 50 --nostream | grep -o '"x-forwarded-for":"[^"]*"' | tail -n 3
   ```

   The last address in `x-forwarded-for` must be **your** address from the access log, **not**
   `127.0.0.1`. If the header is missing, the nginx step didn't take effect: check `nginx -t` and
   the reload.
5. **The app ports stay private.** On the server, `ss -tlnp | grep -E ':(7498|7499)'` shows both
   listening. **From the Mac**, both of these must time out (ufw):
   `curl --max-time 5 http://<server address>:7498/healthz` and
   `curl --max-time 5 http://<server address>:7499/`.
6. **Further checks** (from the v2.1 plan):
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
7. **Logs:** `pm2 logs pyquiz-backend --lines 100 --nostream` shows no errors from all of this.

### 9.6 Rollback

The old code (`9b0d8b4` + the server patch) **cannot** run on the converted database. Rolling back
the code means rolling back the data as well, and everything since the conversion is lost: the
content fixes, and any new users or answers. Prefer fixing forward.

1. **Stop and remove the new processes**, by name only:

   ```bash
   pm2 stop pyquiz-backend pyquiz-frontend
   pm2 delete pyquiz-backend pyquiz-frontend
   ```

2. **Return to the old folder**, keeping the new one for inspection:

   ```bash
   sudo mv /var/www/PyQuiz /var/www/PyQuiz-new-failed-2026-11
   sudo mv /var/www/PyQuiz-old-2026-11 /var/www/PyQuiz
   ```

   The old folder still has its own `.env` files and the 11 modified files.
3. **Restore the pre-conversion backup** (`~/pyquiz-backups/pyquiz-before-conversion.gz`, on the
   Mac) as in section 8.
4. **Start the old backend** as it ran before. Use the "script path", "exec cwd" and "interpreter
   args" saved in `~/pm2-pyquiz-backend-old-2026-11.txt` in 9.1:
   `pm2 start <script path> --name pyquiz-backend --cwd <exec cwd>`. How the old frontend on port
   7499 was run isn't known (there's no pm2 log for it): `TODO(author)`.
5. `pm2 save`, then check the site.

The nginx headers from 9.3 can stay; the old code ignores them. To undo them anyway, copy
`~/pyquiz.conf.bak-2026-11` back, then run `sudo nginx -t` and `sudo systemctl reload nginx`.

## Afterwards

- Close the tunnel (Ctrl-C in its terminal) and `unset PYQUIZ_URI`.
- Keep both backups (2026-09-30 and the pre-deploy one) until v2 has run for a while.
- **Still open after reopening:** misconception tags for the 98 production-only questions (they
  need reviewed proposals; `docs/FIX_PLAN.md`), and the remaining content fixes listed in
  `docs/FIX_PLAN.md`, M4.

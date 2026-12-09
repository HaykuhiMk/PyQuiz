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
- **pm2**, as user **`haykuhi`**: PyQuiz ran as the process `pyquiz-backend`. `pm2 ls` is empty
  now (2026-12-04); only its old log files remain. There is no pm2 log of a frontend process.
  **Other projects may share this pm2**, so every pm2 command below names its process. Never run
  `pm2 stop all`, `pm2 restart all`, `pm2 delete all`, `pm2 reload all`, `pm2 kill` or
  `pm2 update` (it restarts every process).
- **Node.js 22.22.0**, and **MongoDB 8.0.11** on the same server (`127.0.0.1:27017`) with
  authorization enabled.

> **Before you start:** `main` must contain, merged and pushed, the branches this section relies
> on:
> - `chore/deps-audit-fix` (dependency security updates);
> - `chore/nodemailer-upgrade` (nodemailer 10, which needs Node 20 or newer);
> - `chore/node-22` (CI on Node 22.22.0 and MongoDB 8.0.11, the server's versions);
> - `feat/host-and-client-ip` (the `HOST` setting and the client IP in the request log, used in 9.2
>   and 9.5).
>
> They are stacked in that order, so merging `feat/host-and-client-ip` brings in all four. CI must be
> green on `main` first. Work as `haykuhi` (`whoami`), in a terminal on the server. Commands that
> need root have `sudo`.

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
| `HOST` | `127.0.0.1` | Fixed. The API then listens only on the loopback interface, so it is reachable only through nginx. |
| `PORT` | `7498` | nginx's upstream for `api-pyquiz.picsartacademy.am`. |
| `MONGODB_URI` | `mongodb://<user>:<password>@127.0.0.1:27017/pyquiz?authSource=admin` | **Renamed** from the old `MONGO_URI`: copy its user and password (and its `authSource`) into this form, then delete the `MONGO_URI` line. MongoDB runs on this server, on `127.0.0.1:27017`, with authorization on, so the credentials are required. |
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
pm2 logs pyquiz-backend --lines 30 --nostream    # "Server running on 127.0.0.1:7498",
                                                 # "Connected to MongoDB", no errors
pm2 logs pyquiz-frontend --lines 10 --nostream   # "Server running on 127.0.0.1:7499"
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
4. **`req.ip` is the real client address.** Each request line in the backend log has `"ip"`, the
   client address Express resolved through `TRUST_PROXY`. Compare it with your address as nginx saw
   it:

   ```bash
   sudo tail -n 5 /var/log/nginx/access.log    # first field: your address (step 3's requests)
   pm2 logs pyquiz-backend --lines 50 --nostream | grep -o '"ip":"[^"]*"' | sort | uniq -c
   ```

   The logged `ip` must be **your** address from the access log, **not** `127.0.0.1`.
   `remoteAddress` in the same lines stays `127.0.0.1` (nginx's connection), which is expected.
   - If `ip` is `127.0.0.1`: either nginx doesn't send `X-Forwarded-For` (check `nginx -t` and the
     reload in 9.3), or `TRUST_PROXY` is not `1` in `backend/.env`.
5. **The app ports stay private:**

   ```bash
   ss -tlnp | grep -E ':(7498|7499)'   # both on 127.0.0.1 only: 127.0.0.1:7498 and 127.0.0.1:7499
   ```

   Neither may show `0.0.0.0`, `*` or `[::]`. **From the Mac**, both of these must fail:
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

- Close the tunnel (Ctrl-C in its terminal) and `unset PYQUIZ_URI`.
- Keep both backups (2026-09-30 and the pre-deploy one) until v2 has run for a while.
- **Still open after reopening:** misconception tags for the 98 production-only questions (they
  need reviewed proposals; `docs/CONTENT_FIXES.md` §5), and the second round of content fixes,
  `docs/CONTENT_FIXES.md` §6 (`contentFixes2.json` and `contentFixes3.json`, applied with
  `applyContentFixes.js --fixes …` once approved).

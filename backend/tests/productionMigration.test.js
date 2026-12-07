// scripts/productionMigration.js: the ordered production runbook, run here
// against the local test database on data shaped like production's (old
// question fields, old answer history, old quiz sessions).
process.env.SKIP_DB_CONNECT = 'true';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

const path = require('path');
const { spawn } = require('child_process');
const mongoose = require('mongoose');
const db = require('./testUtils/db');
const seed = require('../database/questions.json');
const codeHistory = require('../database/seedCodeHistory.json');
const { questions: topicMapping } = require('../database/productionTopicMapping.json');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'productionMigration.js');
const Q25_KEEP = '67dd1ccbe41a42083801b230';
const Q25_REMOVE = '67c45ba322943ce7acd24d21';
const OTHER_ID = Object.keys(topicMapping)[0];
const Q11_OLD_CODE = codeHistory.find((h) => h.code === seed[10].code).previousCodes[0];
const oid = (id) => new mongoose.Types.ObjectId(id);

beforeAll(async () => {
  await db.connect();
}, 30000);

// The script writes natively to collections no model in this process
// registers, so clearDatabase() (registered models only) isn't enough.
// A time limit on the drop: after a killed child it can block behind the
// child's unfinished index build (CI, MongoDB 8.0). Failing here is better
// than hanging the hook.
afterEach(async () => {
  let timer;
  await Promise.race([
    mongoose.connection.db.dropDatabase().finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('dropDatabase did not finish within 20 s')), 20000);
    }),
  ]);
}, 30000);

// Always closes the connection and stops the memory server, even after a
// killed child, so Jest exits.
afterAll(async () => {
  await db.forceCloseDatabase();
}, 60000);

const uri = () => {
  const { host, port, name } = mongoose.connection;
  return `mongodb://${host}:${port}/${name}`;
};

// How long one run of the script may take before it is killed. CI raises it
// (MIGRATION_SCRIPT_TIMEOUT_MS in .github/workflows/ci.yml).
const SCRIPT_TIMEOUT_MS = Number(process.env.MIGRATION_SCRIPT_TIMEOUT_MS) || 60000;
// The longest test runs the script three times.
const LONG_TEST_TIMEOUT_MS = 3 * SCRIPT_TIMEOUT_MS + 30000;

// Runs the script as a child process. Asynchronous on purpose, not
// spawnSync: the memory server's mongod writes its log to a pipe that this
// (Jest's) process reads on its event loop. spawnSync blocks the event loop
// for the whole run, nobody drains the pipe, and once it is full (64 KiB on
// Linux) mongod blocks on its next log line and stops answering. One --apply
// logs about 60 KB on MongoDB 7.0, more on 8.0 (CI hung in step 10).
function run(args, input, extraEnv = {}) {
  const started = Date.now();
  const mongodLog = db.countMongodOutput();
  const child = spawn(process.execPath, [SCRIPT, ...args], {
    env: { ...process.env, MONGODB_URI: 'mongodb://127.0.0.1:1/must-not-be-used', MONGO_URI: '', ...extraEnv },
  });
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8').on('data', (d) => (stdout += d));
  child.stderr.setEncoding('utf8').on('data', (d) => (stderr += d));
  child.stdin.on('error', () => {}); // the script may exit before reading it
  child.stdin.end(input === undefined ? '' : input);
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    child.kill('SIGTERM');
  }, SCRIPT_TIMEOUT_MS);
  return new Promise((resolve) => {
    child.on('close', (status, signal) => {
      clearTimeout(timer);
      const ms = Date.now() - started;
      const mongodBytes = mongodLog.stop();
      // How the child ended, shown when an expectation on its output fails.
      const diagnostics = [
        `--- child: exit status ${status}, signal ${signal}, ${ms} ms (timeout ${SCRIPT_TIMEOUT_MS} ms)` +
          `${timedOut ? ' -- KILLED on timeout, output cut short' : ''}` +
          `; mongod wrote ${mongodBytes === null ? 'n/a (no memory server)' : `${mongodBytes} bytes`} to its log pipe meanwhile`,
        `--- child stderr:\n${stderr || '(empty)'}`,
      ].join('\n');
      resolve({ code: status, signal, ms, mongodBytes, out: `${stdout}${stderr}`, stdout, stderr, diagnostics });
    });
  });
}

// Like expect(res.out).toMatch(re), but a failure also shows the child's
// exit status, signal, duration and stderr.
function expectOutput(res, re) {
  if (!re.test(res.out)) {
    throw new Error(`output does not match ${re}\n--- child output:\n${res.out}\n${res.diagnostics}`);
  }
}

// Production's old shape: correctAnswer, free-form topics, createdBy and
// timestamps on questions; answeredQuestions arrays and no v2 fields on users.
function legacyQuestion(q, extra = {}) {
  return {
    question: q.question,
    code: q.code,
    options: q.options,
    correctAnswer: q.answer,
    difficulty: q.difficulty,
    explanation: 'old explanation',
    topics: ['Old Tag'],
    createdBy: 'admin',
    createdAt: new Date('2025-07-22'),
    updatedAt: new Date('2025-07-22'),
    ...extra,
  };
}

async function insertLegacy() {
  const c = (name) => mongoose.connection.db.collection(name);
  const ids = { q1: new mongoose.Types.ObjectId(), q11: new mongoose.Types.ObjectId() };
  await c('questions').insertMany([
    { _id: ids.q1, ...legacyQuestion(seed[0]) },
    { _id: ids.q11, ...legacyQuestion(seed[10], { code: Q11_OLD_CODE, options: ['a', 'b'], correctAnswer: 'a' }) },
    { _id: oid(Q25_KEEP), ...legacyQuestion(seed[24]) },
    { _id: oid(Q25_REMOVE), ...legacyQuestion(seed[24], { options: [...seed[24].options].reverse() }) },
    { _id: oid(OTHER_ID), question: 'Q', code: 'print(1)', options: ['1', '2'], correctAnswer: '1', difficulty: 'easy', explanation: 'e', topics: ['Old'] },
  ]);
  const users = await c('users').insertMany([
    { username: 'Solo', email: 'solo@example.com', password: 'x', role: 'user', answeredQuestions: [Q25_REMOVE, String(ids.q1)] },
    { username: 'Both', email: 'both@example.com', password: 'x', role: 'user', answeredQuestions: [Q25_REMOVE, Q25_KEEP] },
    { username: 'Alex', email: 'a1@example.com', password: 'x', role: 'user', answeredQuestions: [] },
    { username: 'alex', email: 'a2@example.com', password: 'x', role: 'admin' },
  ]);
  await c('quizsessions').insertMany([
    { email: 'solo@example.com', startTime: new Date(), status: 'active' },
    { email: 'both@example.com', startTime: new Date(), status: 'done' },
  ]);
  await mongoose.connection.db.createCollection('quizprogresses');
  return { ...ids, users: Object.values(users.insertedIds) };
}

const snapshot = async () => {
  const out = {};
  for (const name of ['questions', 'users', 'quizsessions', 'useransweredquestions']) {
    out[name] = await mongoose.connection.db.collection(name).find({}).sort({ _id: 1 }).toArray();
  }
  return JSON.stringify(out);
};

describe('scripts/productionMigration.js', () => {
  it('refuses without --uri, even when MONGODB_URI is set', async () => {
    const res = await run([]);
    expect(res.code).toBe(1);
    expect(res.out).toMatch(/pass the connection string with --uri/);
  });

  it('dry run: prints the target, database and question count first, plans, and writes nothing', async () => {
    await insertLegacy();
    const before = await snapshot();
    const res = await run(['--uri', uri()]);
    expect(res.code).toBe(0);
    const lines = res.out.split('\n');
    expect(lines[0]).toMatch(/^Target host: mongodb:\/\/(127\.0\.0\.1|localhost):\d+$/);
    expect(lines[1]).toBe(`Database:    ${mongoose.connection.name}`);
    expect(lines[2]).toBe('Questions:   5');
    expect(res.out).toMatch(/answer-field\s+5/);
    expect(res.out).toMatch(/history moved for 1 user\(s\), duplicate entry removed for 1/);
    expect(res.out).toMatch(/username-lower\s+2 .*\n.*2 account\(s\) skipped/);
    expect(res.out).toMatch(/old-sessions\s+2/);
    expect(res.out).toMatch(/\[dry-run\] No changes were made/);
    expect(await snapshot()).toBe(before);
  });

  it('--apply aborts without writing when the typed name does not match', async () => {
    await insertLegacy();
    const before = await snapshot();
    const res = await run(['--uri', uri(), '--apply'], 'pyquiz\n');
    expect(res.code).toBe(1);
    expect(res.out).toMatch(/Confirmation did not match the database name. Nothing was changed./);
    expect(await snapshot()).toBe(before);
  });

  it('--apply migrates everything, then a second run changes nothing', async () => {
    const ids = await insertLegacy();
    const res = await run(['--uri', uri(), '--apply'], `${mongoose.connection.name}\n`);
    expectOutput(res, /Migration complete; every check passed/);
    // Migrated, but the two colliding accounts keep it from being ready.
    expect(res.code).toBe(2);

    const c = (name) => mongoose.connection.db.collection(name);
    // Questions: answer field, seed content/topics/tags, duplicate merged, mapping topics.
    const q1 = await c('questions').findOne({ _id: ids.q1 });
    expect(q1).toMatchObject({ answer: seed[0].answer, primaryTopic: seed[0].primaryTopic, explanation: seed[0].explanation, distractors: seed[0].distractors, createdBy: 'admin' });
    expect(q1.correctAnswer).toBeUndefined();
    expect(q1.topics).toBeUndefined();
    const q11 = await c('questions').findOne({ _id: ids.q11 });
    expect(q11).toMatchObject({ code: seed[10].code, options: seed[10].options, answer: seed[10].answer, distractors: seed[10].distractors });
    expect(await c('questions').findOne({ _id: oid(Q25_REMOVE) })).toBeNull();
    expect((await c('questions').findOne({ _id: oid(Q25_KEEP) })).options).toEqual(seed[24].options);
    const other = await c('questions').findOne({ _id: oid(OTHER_ID) });
    expect(other).toMatchObject({ answer: '1', primaryTopic: topicMapping[OTHER_ID].primaryTopic, secondaryTopics: topicMapping[OTHER_ID].secondaryTopics });

    // Users: history moved (Q25 repointed and deduplicated), defaults, usernameLower except collisions.
    const [solo, both, alex1, alex2] = await Promise.all(ids.users.map((_id) => c('users').findOne({ _id })));
    for (const u of [solo, both, alex1, alex2]) {
      expect(u.answeredQuestions).toBeUndefined();
      expect(u).toMatchObject({ banned: false, tokenVersion: 0, achievements: [], stats: { totalPoints: 0, timedModes: { blitzBestScore: 0 } } });
    }
    expect(alex2.role).toBe('admin');
    expect([solo.usernameLower, both.usernameLower]).toEqual(['solo', 'both']);
    expect(alex1.usernameLower).toBeUndefined();
    expect(alex2.usernameLower).toBeUndefined();
    const history = await c('useransweredquestions').find({}).toArray();
    const rows = (user) => history.filter((h) => String(h.userId) === String(user._id)).map((h) => h.questionId).sort();
    expect(rows(solo)).toEqual([String(ids.q1), Q25_KEEP].sort());
    expect(rows(both)).toEqual([Q25_KEEP]);
    expect(history.every((h) => h.everCorrect === false)).toBe(true);

    // Old sessions and quizprogresses gone; v2 indexes built.
    expect(await c('quizsessions').countDocuments()).toBe(0);
    expect((await mongoose.connection.db.listCollections({ name: 'quizprogresses' }).toArray()).length).toBe(0);
    const names = (await c('users').indexes()).map((i) => i.name);
    expect(names).toEqual(expect.arrayContaining(['usernameLower_1', 'email_1']));
    expect((await c('quizsessions').indexes()).map((i) => i.name)).toContain('token_1');
    expect(res.out).toMatch(
      new RegExp(`NOT READY TO REOPEN:\\n  - 2 user\\(s\\) without usernameLower \\(resolve their username collisions first\\): ${alex1._id}, ${alex2._id}`)
    );

    const again = await run(['--uri', uri(), '--apply'], `${mongoose.connection.name}\n`);
    for (const step of ['answer-field', 'duplicate-q25', 'seed-questions', 'other-questions', 'username-lower', 'user-defaults', 'answer-history', 'old-sessions', 'quizprogresses', 'indexes']) {
      expectOutput(again, new RegExp(`${step}\\s+done \\(0 changed\\)`));
    }
    expect(again.code).toBe(2);

    // The owner resolves the collision (renames one account); a dry run then
    // reports the database ready to reopen.
    await c('users').updateOne({ _id: alex2._id }, { $set: { username: 'alex2', usernameLower: 'alex2' } });
    await c('users').updateOne({ _id: alex1._id }, { $set: { usernameLower: 'alex' } });
    const check = await run(['--uri', uri()]);
    expectOutput(check, /READY TO REOPEN: every check passed and every user has usernameLower\./);
    expect(check.code).toBe(0);
    expect(check.out).not.toMatch(/NOT READY/);
    // Timings, to see in the CI log how long each run takes on its MongoDB.
    console.log(`productionMigration runs: --apply ${res.ms} ms (mongod log ${res.mongodBytes} bytes), second --apply ${again.ms} ms (${again.mongodBytes} bytes), dry run ${check.ms} ms (${check.mongodBytes} bytes)`);
  }, LONG_TEST_TIMEOUT_MS);

  // CI diagnostic (PYQUIZ_MIGRATION_TRACE_INDEXES): it logs every index step
  // 10 builds, and on its time limit reports and exits with code 3.
  describe('index build trace (diagnostic)', () => {
    it('logs the start and finish of every index, and changes nothing else', async () => {
      await insertLegacy();
      const res = await run(['--uri', uri(), '--apply'], `${mongoose.connection.name}\n`, { PYQUIZ_MIGRATION_TRACE_INDEXES: String(SCRIPT_TIMEOUT_MS) });
      expectOutput(res, /Migration complete; every check passed/);
      expect(res.code).toBe(2);
      expectOutput(res, /\[trace [^\]]+\] users \{"usernameLower":1\}: start/);
      expectOutput(res, /\[trace [^\]]+\] users \{"usernameLower":1\} \{"unique":true,"sparse":true\}: done as usernameLower_1/);
      expectOutput(res, /\[trace [^\]]+\] User: createIndexes returned/);
      expect(res.out).not.toMatch(/TIMEOUT|FAILED/);
    }, LONG_TEST_TIMEOUT_MS);

    it('on its time limit, reports the server state and exits with code 3', async () => {
      await insertLegacy();
      const res = await run(['--uri', uri(), '--apply'], `${mongoose.connection.name}\n`, { PYQUIZ_MIGRATION_TRACE_INDEXES: '1' });
      expectOutput(res, /TIMEOUT: users .*nothing happened for 1 ms/);
      expectOutput(res, /server ping: ok/);
      expectOutput(res, /in-progress index operations: \d+/);
      expectOutput(res, /exiting with code 3/);
      expect(res.code).toBe(3);
    }, LONG_TEST_TIMEOUT_MS);
  });

  it('refuses before any write when a question is neither a seed question nor in the reviewed mapping', async () => {
    await insertLegacy();
    await mongoose.connection.db.collection('questions').insertOne({ question: 'Mystery', code: 'print(2)', options: ['2'], correctAnswer: '2', difficulty: 'easy', explanation: 'e' });
    const before = await snapshot();
    const res = await run(['--uri', uri(), '--apply'], `${mongoose.connection.name}\n`);
    expect(res.code).toBe(1);
    expect(res.out).toMatch(/Refusing: 1 unexpected finding\(s\); nothing was changed/);
    expect(res.out).toMatch(/neither a seed question nor in productionTopicMapping.json/);
    expect(await snapshot()).toBe(before);
  });
});

// scripts/applyContentFixes.js: applies the approved content fixes
// (database/contentFixes.json) only to questions in the expected state.
process.env.SKIP_DB_CONNECT = 'true';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

const path = require('path');
const mongoose = require('mongoose');
const db = require('./testUtils/db');
const { runScript } = require('./testUtils/runScript');
const { fixes } = require('../database/contentFixes.json');
const { fixes: fixes2 } = require('../database/contentFixes2.json');
const { fixes: fixes3 } = require('../database/contentFixes3.json');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'applyContentFixes.js');
// Tests here run the script several times, and run() is asynchronous (so
// Jest's timer now counts that time, which spawnSync used to hide): the
// default 5 s is too tight on a busy machine.
jest.setTimeout(30000);
const oid = (id) => new mongoose.Types.ObjectId(id);
const questions = () => mongoose.connection.db.collection('questions');

beforeAll(async () => {
  await db.connect();
}, 30000);

afterEach(async () => {
  await mongoose.connection.db.dropDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const uri = () => {
  const { host, port, name } = mongoose.connection;
  return `mongodb://${host}:${port}/${name}`;
};
// Asynchronous (testUtils/runScript.js explains why not spawnSync).
const run = (args, input = '') => runScript(SCRIPT, args, { input });

// The 20 questions as production has them now: the expected values, plus
// valid stand-ins for the fields the fixes don't touch.
async function insertCurrent() {
  await questions().insertMany(
    fixes.map((f) => {
      const options = f.expect.options || ['a', 'b'];
      return {
        _id: oid(f.id),
        question: 'What will be the output of the following code?',
        code: 'print(1)',
        options,
        answer: options[0],
        difficulty: 'easy',
        primaryTopic: 'functions',
        secondaryTopics: [],
        explanation: 'old',
        createdBy: 'admin',
        ...f.expect,
      };
    })
  );
}
const snapshot = async () => JSON.stringify(await questions().find({}).sort({ _id: 1 }).toArray());

describe('scripts/applyContentFixes.js', () => {
  it('refuses without --uri', async () => {
    const res = await run([]);
    expect(res.code).toBe(1);
    expect(res.out).toMatch(/pass the connection string with --uri/);
  });

  it('dry run: prints the target first, plans all 20, writes nothing', async () => {
    await insertCurrent();
    const before = await snapshot();
    const res = await run(['--uri', uri()]);
    expect(res.code).toBe(0);
    expect(res.out).toMatch(/^Target host: mongodb:\/\/(127\.0\.0\.1|localhost):\d+\nDatabase: {4}\S+\nQuestions: {3}20\n/);
    expect(res.out).toContain(`${fixes.length} content fixes: ${fixes.length} to apply, 0 already applied, 0 unexpected.`);
    expect(res.out).toMatch(/\[dry-run\]/);
    expect(await snapshot()).toBe(before);
  });

  it('a wrong confirmation changes nothing', async () => {
    await insertCurrent();
    const before = await snapshot();
    const res = await run(['--uri', uri(), '--apply'], 'pyquiz\n');
    expect(res.code).toBe(1);
    expect(res.out).toMatch(/Nothing was changed/);
    expect(await snapshot()).toBe(before);
  });

  it('--apply sets every new value and keeps other fields; a second run changes nothing', async () => {
    await insertCurrent();
    const res = await run(['--uri', uri(), '--apply'], `${mongoose.connection.name}\n`);
    expect(res.out).toMatch(/All 20 content fixes are in place, and every fixed question passes the v2 validators\./);
    expect(res.code).toBe(0);
    for (const f of fixes) {
      const q = await questions().findOne({ _id: oid(f.id) });
      for (const [field, value] of Object.entries(f.set)) expect({ id: f.id, field, value: q[field] }).toEqual({ id: f.id, field, value });
      expect(q.createdBy).toBe('admin');
    }
    const again = await run(['--uri', uri(), '--apply'], `${mongoose.connection.name}\n`);
    expect(again.code).toBe(0);
    expect(again.out).toContain(`${fixes.length} content fixes: 0 to apply, ${fixes.length} already applied, 0 unexpected.`);
    expect(again.out).toMatch(/Nothing to change/);
  });

  it('refuses everything if one question was edited meanwhile', async () => {
    await insertCurrent();
    const edited = fixes.find((f) => f.expect.explanation);
    await questions().updateOne({ _id: oid(edited.id) }, { $set: { explanation: 'edited in the admin panel' } });
    const before = await snapshot();
    const res = await run(['--uri', uri(), '--apply'], `${mongoose.connection.name}\n`);
    expect(res.code).toBe(1);
    expect(res.out).toContain(`${edited.id} (${edited.ref}): current content doesn't match the expected value of: explanation`);
    expect(await snapshot()).toBe(before);
  });

  it('refuses if new options would drop a misconception tag', async () => {
    await insertCurrent();
    const fix = fixes.find((f) => f.ref === '#18');
    await questions().updateOne({ _id: oid(fix.id) }, { $set: { distractors: [{ option: 'Name: James Age: 25', misconceptionId: 'dicts.iteration-yields-pairs' }] } });
    const res = await run(['--uri', uri()]);
    expect(res.code).toBe(1);
    expect(res.out).toContain(`${fix.id} (#18): the new options would drop 1 misconception tag(s)`);
  });

  it('refuses if a question is missing', async () => {
    await insertCurrent();
    await questions().deleteOne({ _id: oid(fixes[0].id) });
    const res = await run(['--uri', uri()]);
    expect(res.code).toBe(1);
    expect(res.out).toContain(`${fixes[0].id} (${fixes[0].ref}): question not found`);
  });
});

// The second round (v2.1 QA), split in two independent files: contentFixes2
// (to fix before reopening) and contentFixes3 (the rest), each run with
// --fixes. Same rules; they expect the state the first round leaves.
const SECOND_ROUND = { 'contentFixes2.json': fixes2, 'contentFixes3.json': fixes3 };

// The given second-round questions as they are once the first round is applied.
// A question in both files (C-09) is one document holding both files' expected
// values.
async function insertRound2Current(list) {
  const byId = new Map();
  for (const f of list) {
    const seen = byId.get(f.id);
    byId.set(f.id, seen ? { ...f, expect: { ...seen.expect, ...f.expect }, set: { ...seen.set, ...f.set } } : f);
  }
  await questions().insertMany(
    [...byId.values()].map((f) => {
      const options = f.expect.options || f.set.options || ['a', 'b'];
      const kept = (f.set.options || options).filter((o) => options.includes(o));
      return {
        _id: oid(f.id),
        question: 'What will be the output of the following code?',
        code: 'print(1)',
        options,
        answer: f.expect.answer || kept[0],
        difficulty: 'easy',
        primaryTopic: 'functions',
        secondaryTopics: [],
        explanation: 'old',
        createdBy: 'admin',
        ...f.expect,
      };
    })
  );
}

describe('the second-round files', () => {
  it('split the 39 questions 13 / 26; only C-09 is in both, with different fields in each', () => {
    const ids3 = new Set(fixes3.map((f) => f.id));
    const both = fixes2.filter((f) => ids3.has(f.id));
    expect(both.map((f) => f.ref)).toEqual(['C-09 (seed)']);
    expect([fixes2.length, fixes3.length - both.length]).toEqual([13, 26]);
    const in3 = fixes3.find((f) => f.id === both[0].id);
    expect(Object.keys(in3.set)).toEqual(['explanation']);
    expect(Object.keys(both[0].set)).not.toContain('explanation');
  });

  it('apply in either order', async () => {
    for (const order of [['contentFixes2.json', 'contentFixes3.json'], ['contentFixes3.json', 'contentFixes2.json']]) {
      await insertRound2Current([...fixes2, ...fixes3]);
      for (const name of order) {
        const res = await run(['--uri', uri(), '--fixes', name, '--apply'], `${mongoose.connection.name}\n`);
        expect({ name, code: res.code }).toEqual({ name, code: 0 });
      }
      for (const name of order) expect((await run(['--uri', uri(), '--fixes', name])).out).toMatch(/0 to apply, \d+ already applied, 0 unexpected/);
      await mongoose.connection.db.dropDatabase();
    }
  }, 60000); // eight script runs

  // Approved fixes to seed questions go into database/questions.json in the
  // same commit, or syncSeedQuestions.js would put the old text back in local
  // and dev databases (docs/CONTENT_FIXES.md section 6).
  // contentFixes2 (C-09, C-13, C-14) approved 2026-12-09; contentFixes3 (C-09's
  // explanation) approved 2026-12-14.
  it('the seed file has the approved fixes to seed questions (C-09, C-13, C-14; C-09 again in part 2)', () => {
    const seed = require('../database/questions.json');
    const seedFixes = [...fixes2, ...fixes3].filter((f) => /\(seed\)/.test(f.ref));
    expect(seedFixes.map((f) => f.ref.split(' ')[0])).toEqual(['C-09', 'C-13', 'C-14', 'C-09']);
    for (const fix of seedFixes) {
      const matches = seed.filter((q) => Object.entries(fix.set).every(([field, value]) => JSON.stringify(q[field]) === JSON.stringify(value)));
      expect({ ref: fix.ref, matches: matches.length }).toEqual({ ref: fix.ref, matches: 1 });
      const stale = seed.filter((q) => Object.entries(fix.expect).every(([field, value]) => JSON.stringify(q[field]) === JSON.stringify(value)));
      expect({ ref: fix.ref, stale: stale.length }).toEqual({ ref: fix.ref, stale: 0 });
    }
  });
});

describe.each(Object.entries(SECOND_ROUND))('scripts/applyContentFixes.js --fixes %s', (name, list) => {
  const ARGS = ['--fixes', name];

  it('dry run: names the fixes file, plans all of them, writes nothing', async () => {
    await insertRound2Current(list);
    const before = await snapshot();
    const res = await run(['--uri', uri(), ...ARGS]);
    expect(res.code).toBe(0);
    expect(res.out).toContain(`Fixes:       database/${name} (${list.length} questions)`);
    expect(res.out).toContain(`${list.length} content fixes: ${list.length} to apply, 0 already applied, 0 unexpected.`);
    expect(await snapshot()).toBe(before);
  });

  it('a wrong confirmation changes nothing', async () => {
    await insertRound2Current(list);
    const before = await snapshot();
    const res = await run(['--uri', uri(), ...ARGS, '--apply'], 'pyquiz\n');
    expect(res.code).toBe(1);
    expect(res.out).toMatch(/Nothing was changed/);
    expect(await snapshot()).toBe(before);
  });

  it('--apply sets every new value; a second run changes nothing', async () => {
    await insertRound2Current(list);
    const res = await run(['--uri', uri(), ...ARGS, '--apply'], `${mongoose.connection.name}\n`);
    expect(res.out).toMatch(new RegExp(`All ${list.length} content fixes are in place`));
    expect(res.code).toBe(0);
    for (const f of list) {
      const q = await questions().findOne({ _id: oid(f.id) });
      for (const [field, value] of Object.entries(f.set)) expect({ id: f.id, field, value: q[field] }).toEqual({ id: f.id, field, value });
    }
    const again = await run(['--uri', uri(), ...ARGS, '--apply'], `${mongoose.connection.name}\n`);
    expect(again.code).toBe(0);
    expect(again.out).toMatch(/Nothing to change/);
  });

  it('refuses everything if one question was edited meanwhile', async () => {
    await insertRound2Current(list);
    await questions().updateOne({ _id: oid(list[0].id) }, { $set: { [Object.keys(list[0].set)[0]]: 'edited in the admin panel' } });
    const before = await snapshot();
    const res = await run(['--uri', uri(), ...ARGS, '--apply'], `${mongoose.connection.name}\n`);
    expect(res.code).toBe(1);
    expect(res.out).toContain(`${list[0].id} (${list[0].ref}): current content doesn't match the expected value of:`);
    expect(await snapshot()).toBe(before);
  });
});

describe('scripts/applyContentFixes.js --fixes contentFixes2.json', () => {
  const FIXES2 = ['--fixes', 'contentFixes2.json'];
  const insertRound2Current2 = () => insertRound2Current(fixes2);

  it('expects the first round to have been applied: questions still in the old state are refused', async () => {
    await insertRound2Current2();
    // #26 (67e05bfe…) before the first round: the old options.
    const first = fixes.find((f) => f.id === '67e05bfebe7a85e233ca816e');
    await questions().updateOne({ _id: oid(first.id) }, { $set: first.expect });
    const before = await snapshot();
    const res = await run(['--uri', uri(), ...FIXES2, '--apply'], `${mongoose.connection.name}\n`);
    expect(res.code).toBe(1);
    expect(res.out).toContain(`${first.id} (C-15): current content doesn't match the expected value of: options`);
    expect(await snapshot()).toBe(before);
  });

  it('keeps every misconception-tagged option', async () => {
    await insertRound2Current2();
    const tagged = fixes2.find((f) => f.ref.startsWith('C-14'));
    await questions().updateOne(
      { _id: oid(tagged.id) },
      { $set: { answer: 'None | None | None |', distractors: [{ option: '{0, 1, 2}', misconceptionId: 'sets.add-returns-set' }, { option: '{0, 1, 2, 0, 1, 2}', misconceptionId: 'sets.add-returns-set' }] } }
    );
    // As production has them (C-14 changes the other options only).
    const res = await run(['--uri', uri(), ...FIXES2, '--apply'], `${mongoose.connection.name}\n`);
    expect(res.out).not.toMatch(/would drop/);
    expect(res.code).toBe(0);
    expect((await questions().findOne({ _id: oid(tagged.id) })).distractors.map((d) => d.option)).toEqual(['{0, 1, 2}', '{0, 1, 2, 0, 1, 2}']);
  });

  it('refuses a fixes file outside database/ before connecting', async () => {
    for (const name of ['../package.json', 'questions.json', '']) {
      const res = await run(['--uri', 'mongodb://127.0.0.1:1/never', '--fixes', name]);
      expect(res.code).toBe(1);
      expect(res.out).toMatch(/--fixes takes a file name in database\/ like contentFixes2\.json/);
      expect(res.out).not.toMatch(/Target host/);
    }
  });
});

// Misconception tags for production-only questions (approved 2026-12-16: the
// 15 "sure" tags of docs/TAG_PROPOSALS.md; the 14 uncertain ones are
// deferred). Each entry expects the exact options and answer the tags were
// proposed for, and no tags yet; production's questions have no distractors
// field at all, which counts as no tags.
describe('scripts/applyContentFixes.js --fixes contentFixesTags.json', () => {
  const { fixes: tagFixes } = require('../database/contentFixesTags.json');
  const { proposals } = require('../database/tagProposals.json');
  const TAGS = ['--fixes', 'contentFixesTags.json'];

  // As production has them: the expected options and answer, no distractors field.
  async function insertTagsCurrent() {
    await questions().insertMany(
      tagFixes.map((f) => ({
        _id: oid(f.id),
        question: 'What will be the output of the following code?',
        code: 'print(1)',
        options: f.expect.options,
        answer: f.expect.answer,
        difficulty: 'easy',
        primaryTopic: 'classes',
        secondaryTopics: [],
        explanation: 'old',
        createdBy: 'admin',
      }))
    );
  }

  it('holds exactly the 15 sure tags of the proposal, on wrong options, and no uncertain tag', () => {
    const sure = proposals.flatMap((p) => p.tags.filter((t) => t.confidence === 'sure').map((t) => `${p.id} ${t.option} ${t.misconceptionId}`));
    const inFile = tagFixes.flatMap((f) => f.set.distractors.map((t) => `${f.id} ${t.option} ${t.misconceptionId}`));
    expect(inFile.sort()).toEqual(sure.sort());
    expect([tagFixes.length, inFile.length]).toEqual([14, 15]);
    for (const f of tagFixes) {
      const proposal = proposals.find((p) => p.id === f.id);
      expect(f.expect).toEqual({ ...proposal.expect, distractors: [] });
      for (const t of f.set.distractors) {
        expect(f.expect.options).toContain(t.option);
        expect(t.option).not.toBe(f.expect.answer);
      }
    }
  });

  it('a missing distractors field counts as no tags: --apply sets every tag; a second run changes nothing', async () => {
    await insertTagsCurrent();
    const dry = await run(['--uri', uri(), ...TAGS]);
    expect(dry.out).toContain('14 content fixes: 14 to apply, 0 already applied, 0 unexpected.');
    const res = await run(['--uri', uri(), ...TAGS, '--apply'], `${mongoose.connection.name}\n`);
    expect(res.out).toContain('All 14 content fixes are in place, and every fixed question passes the v2 validators.');
    expect(res.code).toBe(0);
    for (const f of tagFixes) expect((await questions().findOne({ _id: oid(f.id) })).distractors).toEqual(f.set.distractors);
    expect((await run(['--uri', uri(), ...TAGS])).out).toContain('14 content fixes: 0 to apply, 14 already applied, 0 unexpected.');
  });

  it('refuses everything if a question\'s options changed, although the fix sets only distractors', async () => {
    await insertTagsCurrent();
    const [first] = tagFixes;
    await questions().updateOne({ _id: oid(first.id) }, { $set: { options: [...first.expect.options.slice(0, -1), 'edited in the admin panel'] } });
    const before = await snapshot();
    const res = await run(['--uri', uri(), ...TAGS, '--apply'], `${mongoose.connection.name}\n`);
    expect(res.code).toBe(1);
    expect(res.out).toContain(`${first.id} (${first.ref}): current content doesn't match the expected value of: options`);
    expect(await snapshot()).toBe(before);
  });

  it('refuses everything if a question already has other tags', async () => {
    await insertTagsCurrent();
    const [first] = tagFixes;
    const other = first.expect.options.find((o) => o !== first.expect.answer && o !== first.set.distractors[0].option);
    await questions().updateOne({ _id: oid(first.id) }, { $set: { distractors: [{ option: other, feedback: 'set in the admin panel' }] } });
    const before = await snapshot();
    const res = await run(['--uri', uri(), ...TAGS, '--apply'], `${mongoose.connection.name}\n`);
    expect(res.code).toBe(1);
    expect(res.out).toContain(`${first.id} (${first.ref}): current content doesn't match the expected value of: distractors`);
    expect(await snapshot()).toBe(before);
  });
});

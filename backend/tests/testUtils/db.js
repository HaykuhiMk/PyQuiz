const mongoose = require('mongoose');

const FALLBACK_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/pyquiz_test';

let mongod;

async function connect() {
  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  } catch (error) {
    // mongodb-memory-server's bundled binary doesn't run in every environment
    // (e.g. it can SIGABRT on some local setups). Fall back to a real local
    // MongoDB using a dedicated, isolated test database so tests still run.
    console.warn(`mongodb-memory-server unavailable (${error.message}), using ${FALLBACK_URI}`);
    mongod = null;
    await mongoose.connect(FALLBACK_URI);
  }
}

async function clearDatabase() {
  const { collections } = mongoose.connection;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

async function closeDatabase() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  if (mongod) {
    await mongod.stop();
  }
}

// Like closeDatabase(), but never hangs: the drop gets `dropTimeoutMs` (it
// can block behind an index build left by a killed child process), and the
// connection is closed and the memory server stopped whatever happens, so
// Jest can exit.
async function forceCloseDatabase(dropTimeoutMs = 10000) {
  try {
    let timer;
    await Promise.race([
      mongoose.connection.dropDatabase().finally(() => clearTimeout(timer)),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`dropDatabase did not finish within ${dropTimeoutMs} ms`)), dropTimeoutMs);
      }),
    ]);
  } catch (error) {
    console.warn(`forceCloseDatabase: ${error.message}; closing anyway`);
  } finally {
    try {
      await mongoose.connection.close(true);
    } finally {
      if (mongod) {
        await mongod.stop({ doCleanup: true, force: true });
        mongod = null;
      }
    }
  }
}

module.exports = { connect, clearDatabase, closeDatabase, forceCloseDatabase };

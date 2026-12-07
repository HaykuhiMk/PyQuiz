module.exports = {
  testEnvironment: 'node',
  // All runtime application code. Excluded: scripts/ and database/ (one-off
  // CLI migration/seed tools run by hand, not part of the running server),
  // tests/, and third-party/build output.
  collectCoverageFrom: [
    'app.js',
    '{config,controllers,core,docs,jobs,middleware,models,observability,repositories,routes,services,utils,validators}/**/*.js',
  ],
  coverageReporters: ['text', 'text-summary', 'json-summary', 'lcov'],
  // DIAGNOSTIC, CI only (JEST_OPEN_HANDLE_REPORT=1 in ci.yml): name the test
  // whose server or socket keeps Jest from exiting.
  ...(process.env.JEST_OPEN_HANDLE_REPORT === '1'
    ? {
        setupFiles: ['<rootDir>/tests/testUtils/openHandleTracker.js'],
        reporters: ['default', '<rootDir>/tests/testUtils/openHandleReporter.js'],
      }
    : {}),
};

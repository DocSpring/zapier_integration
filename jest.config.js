'use strict'

// Standalone config so this project doesn't inherit the monorepo's root jest
// config (which scopes tests to client/). Runs only this integration's tests.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.test.js'],
  // Blocks real network requests: every test mocks HTTP with nock.
  setupFilesAfterEnv: ['<rootDir>/test/setup.js'],
  // The floor CI holds (`jest --coverage`). Raise it as coverage rises; never lower it.
  collectCoverageFrom: [
    '*.js',
    'creates/**/*.js',
    'lib/**/*.js',
    'searches/**/*.js',
    'triggers/**/*.js',
    '!jest.config.js',
  ],
  coverageThreshold: { global: { statements: 96, branches: 85, functions: 98, lines: 97 } },
}

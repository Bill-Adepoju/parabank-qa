/** @type {import('jest').Config} */
export default {
  displayName: 'api',
  testMatch: ['<rootDir>/api/specs/**/*.spec.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  // SWC strips types fast; `npm run typecheck` (tsc) does the actual type checking.
  transform: {
    '^.+\\.ts$': [
      '@swc/jest',
      {
        jsc: {
          parser: { syntax: 'typescript', importAttributes: true },
          target: 'es2023',
        },
        module: { type: 'commonjs' },
      },
    ],
  },
  // One file at a time. Each test has its own data, so parallel runs would be safe in a
  // correct app, but ParaBank loses ~half of concurrent sign-ups (DEFECTS.md, PB-11).
  // concurrency.spec.ts pins that defect; the rest of the suite must not trip over it.
  maxWorkers: 1,
  testTimeout: 30_000,
};

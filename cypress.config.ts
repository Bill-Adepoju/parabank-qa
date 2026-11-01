import { plugin as cypressGrepPlugin } from '@cypress/grep/plugin';
import { defineConfig } from 'cypress';

// Self-hosted ParaBank by default (docker compose); BASE_URL points the suite elsewhere.
const baseUrl = (process.env.BASE_URL ?? 'http://localhost:8080/parabank').replace(/\/$/, '');

export default defineConfig({
  e2e: {
    baseUrl,
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    setupNodeEvents(_on, config) {
      cypressGrepPlugin(config);
      return config;
    },
  },
  expose: {
    apiUrl: `${baseUrl}/services/bank`,
  },
  // One retry in CI for infrastructure flake only. A test that needs it is reported as
  // flaky in the run output and gets fixed; it is never a reason to accept a failure.
  retries: { runMode: 1, openMode: 0 },
  defaultCommandTimeout: 10_000,
  viewportWidth: 1280,
  viewportHeight: 900,
  video: false,
  screenshotOnRunFailure: true,
  screenshotsFolder: 'reports/raw/screenshots',
  reporter: 'mochawesome',
  reporterOptions: {
    reportDir: 'reports/raw/ui',
    overwrite: false,
    html: false,
    json: true,
    code: false,
  },
});

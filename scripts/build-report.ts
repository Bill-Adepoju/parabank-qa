/**
 * Builds ONE HTML report for the whole run: Cypress UI tests + Jest/Frisby API tests.
 *
 * Cypress writes Mochawesome JSON natively. Jest writes its own JSON (`jest --json`), so
 * this converts it to Mochawesome's shape, merges everything with mochawesome-merge and
 * renders it with mochawesome-report-generator into reports/ui-and-api/index.html.
 *
 * Run: node scripts/build-report.ts
 */
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import marge from 'mochawesome-report-generator';
import { merge } from 'mochawesome-merge';

const raw = 'reports/raw';
const outDir = 'reports/ui-and-api';

interface JestAssertion {
  ancestorTitles: string[];
  title: string;
  fullName: string;
  status: 'passed' | 'failed' | 'pending' | 'skipped' | 'todo' | 'disabled';
  duration?: number | null;
  failureMessages: string[];
}

interface JestFileResult {
  name: string;
  startTime: number;
  endTime: number;
  assertionResults: JestAssertion[];
}

interface JestReport {
  startTime: number;
  testResults: JestFileResult[];
}

// Jest failure messages carry terminal colour codes; strip them for the HTML report.
// eslint-disable-next-line no-control-regex
const stripAnsi = (text: string): string => text.replace(/\u001b\[[0-9;]*m/g, '');

function toMochawesome(file: JestFileResult) {
  const path = relative(process.cwd(), file.name).replaceAll('\\', '/');
  const bySuite = new Map<string, JestAssertion[]>();
  // Jest marks tests excluded by -t (e.g. a @smoke run) as pending. We never skip tests
  // in code, so leave those out instead of reporting them as pending.
  for (const a of file.assertionResults.filter((x) => x.status !== 'pending')) {
    const suite = a.ancestorTitles.join(' › ') || path;
    bySuite.set(suite, [...(bySuite.get(suite) ?? []), a]);
  }

  const suites = [...bySuite].map(([title, assertions]) => {
    const uuid = randomUUID();
    const tests = assertions.map((a) => {
      const state = a.status === 'passed' ? 'passed' : a.status === 'failed' ? 'failed' : 'pending';
      const message = stripAnsi(a.failureMessages.join('\n'));
      return {
        title: a.title,
        fullTitle: a.fullName,
        timedOut: false,
        duration: a.duration ?? 0,
        state,
        speed: 'fast',
        pass: state === 'passed',
        fail: state === 'failed',
        pending: state === 'pending',
        context: null,
        code: '',
        err: state === 'failed' ? { message: message.split('\n')[0], estack: message } : {},
        uuid: randomUUID(),
        parentUUID: uuid,
        isHook: false,
        skipped: false,
      };
    });
    const ids = (s: string) => tests.filter((t) => t.state === s).map((t) => t.uuid);
    return {
      uuid,
      title: `API · ${title}`,
      fullFile: path,
      file: path,
      beforeHooks: [],
      afterHooks: [],
      tests,
      suites: [],
      passes: ids('passed'),
      failures: ids('failed'),
      pending: ids('pending'),
      skipped: [],
      duration: tests.reduce((sum, t) => sum + t.duration, 0),
      root: false,
      rootEmpty: false,
      _timeout: 0,
    };
  });

  const all = suites.flatMap((s) => s.tests);
  const count = (s: string) => all.filter((t) => t.state === s).length;
  return {
    stats: {
      suites: suites.length,
      tests: all.length,
      passes: count('passed'),
      pending: count('pending'),
      failures: count('failed'),
      start: new Date(file.startTime).toISOString(),
      end: new Date(file.endTime).toISOString(),
      duration: file.endTime - file.startTime,
      testsRegistered: all.length,
      passPercent: all.length ? (count('passed') * 100) / all.length : 0,
      pendingPercent: all.length ? (count('pending') * 100) / all.length : 0,
      other: 0,
      hasOther: false,
      skipped: 0,
      hasSkipped: false,
    },
    results: [
      {
        uuid: randomUUID(),
        title: '',
        fullFile: path,
        file: path,
        beforeHooks: [],
        afterHooks: [],
        tests: [],
        suites,
        passes: [],
        failures: [],
        pending: [],
        skipped: [],
        duration: 0,
        root: true,
        rootEmpty: true,
        _timeout: 0,
      },
    ],
  };
}

const files: string[] = [];

const jestJson = join(raw, 'api.json');
if (existsSync(jestJson)) {
  const jest = JSON.parse(readFileSync(jestJson, 'utf8')) as JestReport;
  mkdirSync(join(raw, 'api'), { recursive: true });
  for (const [i, file] of jest.testResults.entries()) {
    const out = join(raw, 'api', `api-${String(i)}.json`);
    writeFileSync(out, JSON.stringify(toMochawesome(file)));
    files.push(out);
  }
}

const uiDir = join(raw, 'ui');
if (existsSync(uiDir)) {
  files.push(
    ...readdirSync(uiDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => join(uiDir, f)),
  );
}

if (files.length === 0) {
  console.error('No results found in reports/raw. Run the tests first.');
  process.exit(1);
}

const merged = await merge({ files: files.map((f) => f.replaceAll('\\', '/')) });
await marge.create(merged, {
  reportDir: outDir,
  reportFilename: 'index',
  reportTitle: 'parabank-qa · UI + API',
  reportPageTitle: 'parabank-qa test report',
  inline: true,
  charts: true,
  code: false,
});

const { tests, passes, failures, pending } = merged.stats;
console.log(
  `${outDir}/index.html → ${String(tests)} tests: ${String(passes)} passed, ${String(failures)} failed, ${String(pending)} pending`,
);

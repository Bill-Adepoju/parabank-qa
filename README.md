# parabank-qa

[![ci](https://github.com/Bill-Adepoju/parabank-qa/actions/workflows/ci.yml/badge.svg)](https://github.com/Bill-Adepoju/parabank-qa/actions/workflows/ci.yml)
[![nightly](https://github.com/Bill-Adepoju/parabank-qa/actions/workflows/nightly.yml/badge.svg)](https://github.com/Bill-Adepoju/parabank-qa/actions/workflows/nightly.yml)

UI and API tests for [ParaBank](https://github.com/parasoft/parabank), Parasoft's demo
online bank: 33 Cypress tests, 29 Frisby API tests, one merged report, and
**12 real defects found and documented** in [DEFECTS.md](DEFECTS.md).

## What it tests

| Area       | UI (Cypress)                                                    | API (Frisby + Ajv)                                        |
| ---------- | --------------------------------------------------------------- | --------------------------------------------------------- |
| Auth       | register, required fields, duplicate user, login, logout        | login, wrong password, customer lookup                    |
| Accounts   | open checking/savings, overview balances match the API, details | list, create, schema, unknown/invalid ids                 |
| Transfers  | own accounts, confirmation, amount validation (0, −, text, "")  | balances move, unknown account, negative, overdraft       |
| Bill pay   | valid payee, required fields, account mismatch, bad amount      | payment result and debit                                  |
| Loans      | approved vs denied by down payment, unaffordable down payment   | 20% boundary, reasons, loan account created               |
| Hybrid     | API-created data shows in the UI; UI actions show in the API    | —                                                         |
| Robustness | logged-out access                                               | concurrent sign-ups, content types, cross-customer access |

Every response is checked against a JSON Schema in [`api/schemas/`](api/schemas/) with
`additionalProperties: false`, so a renamed or extra field fails the build.

## Run it

Needs Node 24 and Docker.

```sh
npm ci
npm run app:up                 # starts ParaBank in Docker, waits, configures it
npm test && npm run report     # unit + API + UI, then reports/ui-and-api/index.html
```

`npm run test:api:smoke` and `npm run test:ui:smoke` run only `@smoke` tests.
`npm run cy:open` opens the Cypress runner. `npm run app:down` stops ParaBank.

## Architecture

```mermaid
flowchart LR
  subgraph tests
    ui[cypress/e2e<br/>UI specs] --> pages[cypress/pages<br/>page objects]
    ui --> cmds[cypress/support<br/>cy.registerUser · cy.bankApi]
    api[api/specs<br/>Frisby specs] --> helpers[api/helpers<br/>arrange via fetch · Ajv]
    cmds --> shared[shared/<br/>builders · ids · money]
    helpers --> shared
  end
  pages --> pb[(ParaBank<br/>Docker, pinned digest)]
  cmds --> pb
  api --> pb
  helpers --> pb
  ui -. mochawesome JSON .-> report[scripts/build-report.ts]
  api -. jest --json .-> report
  report --> html[reports/ui-and-api]
```

## CI

| Workflow  | Runs                                                              | When                                     |
| --------- | ----------------------------------------------------------------- | ---------------------------------------- |
| `ci`      | commitlint, format, lint, typecheck, unit; then `@smoke` UI + API | every PR and push                        |
| `nightly` | full `@regression` UI + API, merged report                        | 02:00 UTC, every merge to `main`, manual |
| `pages`   | deploys the nightly report to GitHub Pages                        | called by `nightly`                      |

ParaBank runs as a **service container** in each job, from the same pinned image as
`docker-compose.yml`.

**Tags.** `@smoke` is one fast, high-value test per area (14 tests, about 40 seconds).
`@regression` is everything else. `@known-defect` marks the characterisation tests for
[DEFECTS.md](DEFECTS.md).

**Retries** are for infrastructure flake only (`retries: { runMode: 1, openMode: 0 }`). A
test that needs a retry to pass is a bug to fix, not a pass. The API suite has no retries.

## Reports

Live at **https://bill-adepoju.github.io/parabank-qa/** (updated nightly). Each CI run also
uploads the report and failure screenshots as an artifact.

## Design decisions

- **Our own ParaBank, not the public one.** Tests run against Parasoft's official image in
  Docker, pinned by digest. The public demo is shared by everyone, resets its database without
  warning and would collect our test users. Self-hosting makes runs repeatable and lets us set
  admin rules (like the loan rule) that the tests depend on. `BASE_URL` still points the suite
  anywhere, and `configure-parabank.ts` refuses to change settings on any non-local host.
- **Every test creates its own customer.** No shared users, no order dependence. Usernames
  come from `compactUniqueId()` (`qa_<base-36 time>_<random>`, 18 characters) because ParaBank
  rejects anything over 20 (PB-08).
- **Set up through HTTP, test through the UI.** `cy.registerUser` posts the sign-up form and
  `cy.bankApi` calls the REST API, so a transfer test spends its time on transfers and only
  fails if transfers break.
- **Known defects are pinned, not skipped.** A `@known-defect` test asserts today's wrong
  behaviour and names the defect. The suite stays green and honest, and the day ParaBank
  fixes something, the test fails and tells us to update it. A skipped test tells you nothing.
- **API files run one at a time.** ParaBank loses about half of concurrent sign-ups (PB-11),
  which a dedicated test proves. Running files in parallel would make unrelated tests flaky,
  so the limit is documented rather than hidden behind retries.
- **Strict schemas, written from the real API.** Ajv with `additionalProperties: false`
  catches contract drift. Where the real API disagrees with its own OpenAPI document (PB-07),
  the schema follows reality and the difference is a recorded defect.
- **One merged report.** Cypress writes Mochawesome JSON; Jest writes its own JSON, which
  `scripts/build-report.ts` converts so both land in a single HTML report.
- **Money in cents.** Balance assertions compare integer cents (`cents()`), so `415.5 - 0.1`
  floating-point drift can never fail, or pass, a test by accident.

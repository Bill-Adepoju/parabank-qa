# Defects found in ParaBank

Found while building this suite against the pinned image
`parasoft/parabank@sha256:4a122c72…` (October 2026). ParaBank is a demo app and some of
these may be deliberate, but each one would be a real bug in a real bank.

Every defect has a **characterisation test** tagged `@known-defect`. It asserts today's
wrong behaviour, so the suite stays green while the defect exists and **fails the day it
is fixed**, which tells us to update the test and this file.

| ID    | Severity | Layer  | Defect                                                                    | Test                                                                 |
| ----- | -------- | ------ | ------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| PB-12 | Critical | API    | Anyone can move money out of another customer's account                   | `api/specs/transfer.spec.ts`                                         |
| PB-01 | Critical | API+UI | A negative transfer amount is accepted and moves money backwards          | `api/specs/transfer.spec.ts`, `cypress/e2e/transfers/transfer.cy.ts` |
| PB-02 | High     | API+UI | A transfer larger than the balance is accepted (unlimited overdraft)      | `api/specs/transfer.spec.ts`, `cypress/e2e/transfers/transfer.cy.ts` |
| PB-11 | High     | API    | About half of concurrent sign-ups fail as "This username already exists." | `api/specs/concurrency.spec.ts`                                      |
| PB-09 | Medium   | UI     | Account pages after logout return HTTP 500 instead of asking to log in    | `cypress/e2e/auth/login.cy.ts`                                       |
| PB-04 | Medium   | UI     | Transfer form validation messages can never be shown                      | `cypress/e2e/transfers/transfer.cy.ts`                               |
| PB-06 | Medium   | API    | An unknown account type returns HTTP 500 with an HTML error page          | `api/specs/accounts.spec.ts`                                         |
| PB-10 | Medium   | API    | `/transfer` labels a plain-text body as `application/json`                | `api/specs/transfer.spec.ts`                                         |
| PB-08 | Low      | UI     | Usernames over 20 characters are rejected as "already exists"             | `cypress/e2e/auth/register.cy.ts`                                    |
| PB-13 | Low      | API    | A concurrent sign-up can succeed without showing the confirmation         | `api/specs/concurrency.spec.ts` (tolerated, too rare to assert)      |
| PB-05 | Low      | API    | `createAccount` reports a balance of 0 for an account that holds $100     | `api/specs/accounts.spec.ts`                                         |
| PB-03 | Low      | API+UI | A transfer of $0 is accepted and recorded                                 | `api/specs/transfer.spec.ts`, `cypress/e2e/transfers/transfer.cy.ts` |
| PB-07 | Low      | API    | Dates are epoch milliseconds; the OpenAPI spec says ISO date-time strings | `api/specs/transactions.spec.ts`                                     |

---

## PB-12 · Anyone can move money out of another customer's account · Critical

**Steps:** register customers A and B. With no login, call
`POST /services/bank/transfer?fromAccountId=<A's account>&toAccountId=<B's account>&amount=-50`.

**Expected:** 401 (not logged in), or 403 (account not yours), or 400 (negative amount).
**Actual:** 200. B's balance drops by $50 and A's rises by $50.

**Why it matters:** the REST API needs no authentication and never checks account
ownership. Together with PB-01, any caller can drain any account whose number they can guess.
Account numbers are predictable (they go up in steps of 111).

## PB-01 · Negative transfer amounts are accepted · Critical

**Steps:** transfer `-5` from checking to savings (API or the Transfer Funds page).
**Expected:** rejected with a validation error.
**Actual:** "Transfer Complete!". Checking goes **up** by $5 and savings goes **down** by $5.

## PB-02 · Transfers larger than the balance are accepted · High

**Steps:** a new customer has $415.50 in checking; transfer $100,000 to savings.
**Expected:** "insufficient funds".
**Actual:** accepted; checking shows -$99,584.50. There is no overdraft limit.

## PB-11 · Concurrent sign-ups fail as "already exists" · High

**Steps:** submit 20 registrations with 20 different, unused usernames at the same time.
**Expected:** 20 customers created.
**Actual:** 40–75% are rejected with "This username already exists." At the same moment the server
logs `EmptyResultDataAccessException` errors, which suggests the username check fails under
load and falls back to "exists".

**Impact on this suite:** the API spec files run one at a time (`maxWorkers: 1` in
`jest.config.js`). Each test still creates its own data; the limit is ParaBank's, not ours.

## PB-09 · Logged-out account pages return HTTP 500 · Medium

**Steps:** log in, log out, open `/parabank/overview.htm`.
**Expected:** a redirect to the login form.
**Actual:** HTTP 500 and "An internal error has occurred and has been logged." No account
data is shown (good), but a normal situation is treated as a server crash and logged.

## PB-04 · Transfer validation messages can never appear · Medium

**Steps:** on Transfer Funds, leave the amount empty or type `ten`, then submit.
**Expected:** "The amount cannot be empty." / "Please enter a valid amount."
**Actual:** a generic "An internal error has occurred" panel. The messages exist in the page,
but the script hides them with the jQuery selector `#amount.errors`, which means
"id=amount with class errors" and matches nothing. Both `<p>` elements also share the id
`amount.errors`, which is invalid HTML.

## PB-06 · Unknown account type returns HTTP 500 · Medium

**Steps:** `POST /createAccount?customerId=…&newAccountType=9&fromAccountId=…`
**Expected:** 400 with a message listing the valid types (0 = CHECKING, 1 = SAVINGS).
**Actual:** 500 with a full HTML error page, from a JSON API.

## PB-10 · Plain text labelled as JSON · Medium

**Steps:** `POST /transfer?…` with `Accept: application/json`.
**Expected:** a JSON body, or a `text/plain` content type.
**Actual:** `Content-Type: application/json` with the body
`Successfully transferred $1 from account #…`. JSON clients (Frisby included) fail to parse
it. Asking for `text/plain` returns 406. `/deposit` does the same.

## PB-13 · A concurrent sign-up can succeed without confirming it · Low

**Steps:** as PB-11, submit 20 registrations with different, unused usernames at the same time,
in repeated rounds.
**Expected:** each one either shows "Your account was created successfully" or a clear error.
**Actual:** about 1 in 500 (1 of 300 and 1 of 800 in two probes) creates the account and logs the
customer in, but shows the empty sign-up form with no confirmation. The page shows the
customer's own name, so it is not another customer's session. A real user would likely sign up
again and hit "already exists".

**Found by:** a nightly run where one of 20 sign-ups was neither confirmed nor rejected. The
concurrency test now classifies every response and fails only on an outcome nobody has seen
before.

## PB-08 · Long usernames rejected as "already exists" · Low

**Steps:** register with a 21-character username nobody has used.
**Expected:** "Username must be 20 characters or fewer", or the name is accepted.
**Actual:** "This username already exists." The limit is real but never stated. The suite's
`compactUniqueId()` keeps usernames at 18 characters.

## PB-05 · `createAccount` reports the wrong balance · Low

**Steps:** open a savings account funded from checking.
**Expected:** the response shows `balance: 100` (the amount moved in).
**Actual:** the response shows `balance: 0`; `GET /accounts/{id}` shows 100.

## PB-03 · Zero-amount transfers are accepted · Low

**Steps:** transfer `0`.
**Expected:** rejected.
**Actual:** "Transfer Complete!" (UI) and "Successfully transferred $0" (API).

## PB-07 · Dates don't match the API spec · Low

**Steps:** `GET /accounts/{id}/transactions`.
**Expected:** per `openapi.yaml`, `date` is a `date-time` string.
**Actual:** `date` is a number of epoch milliseconds. The JSON schemas in `api/schemas/`
follow the real API and say so.

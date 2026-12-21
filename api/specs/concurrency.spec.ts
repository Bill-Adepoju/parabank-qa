import { describe, expect, it } from '@jest/globals';
import { buildCustomer, REGISTERED_MESSAGE, toRegisterForm } from '../../shared/builders.ts';
import { baseUrl } from '../helpers/bank.ts';

type Outcome = 'confirmed' | 'created-unconfirmed' | 'rejected-as-duplicate' | 'unexpected';

/** Posts the sign-up form for a new customer and classifies the page that comes back. */
async function signUp(): Promise<Outcome> {
  const base = buildCustomer();
  // A unique name, so a logged-in page can be traced to this customer's own session.
  const customer = { ...base, lastName: base.username };
  const page = await fetch(`${baseUrl}/register.htm`);
  const cookie = page.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const res = await fetch(`${baseUrl}/register.htm`, {
    method: 'POST',
    headers: { cookie, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(toRegisterForm(customer)),
  });
  const html = await res.text();

  if (html.includes(REGISTERED_MESSAGE)) return 'confirmed';
  if (html.includes('This username already exists.')) return 'rejected-as-duplicate';
  // PB-13: logged in as this customer, but shown the empty sign-up form, not the confirmation.
  if (html.includes(`${customer.firstName} ${customer.lastName}`) && html.includes('Log Out')) {
    return 'created-unconfirmed';
  }
  return 'unexpected';
}

describe('Concurrency', () => {
  it('@regression @known-defect PB-11 concurrent sign-ups with unique usernames are rejected as "already exists"', async () => {
    // 20 different customers at once. A correct app confirms all 20. ParaBank rejects
    // roughly half (measured 40-75%), blaming a username nobody has used. About 1 in 500
    // succeeds without confirming it (PB-13): too rare to assert, so it is tolerated here.
    const outcomes = await Promise.all(Array.from({ length: 20 }, signUp));
    const count = (outcome: Outcome) => outcomes.filter((o) => o === outcome).length;

    expect(count('unexpected')).toBe(0);
    expect(count('rejected-as-duplicate')).toBeGreaterThan(0);
  });
});

import { beforeEach, describe, expect, it } from '@jest/globals';
import { AccountType, cents } from '../../shared/parabank.ts';
import { apiUrl, getAccount, openAccount, registerCustomer } from '../helpers/bank.ts';
import { query, textEndpoint } from '../helpers/client.ts';

describe('Transfer API', () => {
  let from: number;
  let to: number;

  // Fresh accounts per test: transfers change balances, so tests must not share them.
  beforeEach(async () => {
    const customer = await registerCustomer();
    from = customer.checkingAccountId;
    to = (await openAccount(customer.id, AccountType.SAVINGS, from)).id;
  });

  const balances = async (): Promise<[number, number]> => [
    cents((await getAccount(from)).balance),
    cents((await getAccount(to)).balance),
  ];

  it('@smoke moves the amount from one account to the other', async () => {
    const [fromBefore, toBefore] = await balances();

    await textEndpoint()
      .post(`transfer?${query({ fromAccountId: from, toAccountId: to, amount: 25.75 })}`)
      .expect('status', 200)
      .expect('bodyContains', `Successfully transferred $25.75 from account #${String(from)}`)
      .promise();

    expect(await balances()).toEqual([fromBefore - 2575, toBefore + 2575]);
  });

  it('@regression an unknown destination account is rejected with 400 and no money moves', async () => {
    const before = await balances();

    await textEndpoint()
      .post(`transfer?${query({ fromAccountId: from, toAccountId: 999999999, amount: 10 })}`)
      .expect('status', 400)
      .expect('bodyContains', 'Could not find account number')
      .promise();

    expect(await balances()).toEqual(before);
  });

  it('@regression a non-numeric amount is rejected with 404', async () => {
    await textEndpoint()
      .post(`transfer?fromAccountId=${String(from)}&toAccountId=${String(to)}&amount=abc`)
      .expect('status', 404)
      .promise();
  });

  it('@regression @known-defect PB-01 a negative amount is accepted and reverses the transfer', async () => {
    const [fromBefore, toBefore] = await balances();

    await textEndpoint()
      .post(`transfer?${query({ fromAccountId: from, toAccountId: to, amount: -5 })}`)
      .expect('status', 200)
      .promise();

    // Should be 400. Instead money flows backwards: the "to" account pays the "from" account.
    expect(await balances()).toEqual([fromBefore + 500, toBefore - 500]);
  });

  it('@regression @known-defect PB-02 a transfer larger than the balance is accepted (overdraft)', async () => {
    const [fromBefore] = await balances();

    await textEndpoint()
      .post(`transfer?${query({ fromAccountId: from, toAccountId: to, amount: 100000 })}`)
      .expect('status', 200)
      .promise();

    const [fromAfter] = await balances();
    expect(fromAfter).toBe(fromBefore - 10_000_000);
    expect(fromAfter).toBeLessThan(0);
  });

  it('@regression @known-defect PB-10 the response says JSON but the body is plain text', async () => {
    const res = await fetch(
      `${apiUrl}/transfer?${query({ fromAccountId: from, toAccountId: to, amount: 1 })}`,
      { method: 'POST', headers: { Accept: 'application/json' } },
    );
    const body = await res.text();

    expect(res.headers.get('content-type')).toContain('application/json');
    expect(body).toMatch(/^Successfully transferred/);
    expect(() => JSON.parse(body) as unknown).toThrow(SyntaxError);
  });

  it('@regression @known-defect PB-03 a zero amount is accepted', async () => {
    await textEndpoint()
      .post(`transfer?${query({ fromAccountId: from, toAccountId: to, amount: 0 })}`)
      .expect('status', 200)
      .expect('bodyContains', 'Successfully transferred $0')
      .promise();
  });

  it("@regression @known-defect PB-12 anyone can move money out of another customer's account", async () => {
    // The REST API needs no login and never checks who owns an account. Combined with
    // PB-01, a "transfer" of a negative amount into someone else's account pulls their money.
    const victim = await registerCustomer({ firstName: 'Victim' });
    const victimBefore = cents((await getAccount(victim.checkingAccountId)).balance);

    await textEndpoint()
      .post(
        `transfer?${query({ fromAccountId: from, toAccountId: victim.checkingAccountId, amount: -50 })}`,
      )
      .expect('status', 200)
      .promise();

    expect(cents((await getAccount(victim.checkingAccountId)).balance)).toBe(victimBefore - 5000);
  });
});

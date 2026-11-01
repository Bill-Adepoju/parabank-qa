import { beforeAll, describe, expect, it } from '@jest/globals';
import { AccountType, cents, INITIAL_BALANCE, MINIMUM_BALANCE } from '../../shared/parabank.ts';
import type { Account } from '../../shared/parabank.ts';
import { getAccount, getAccounts, registerCustomer } from '../helpers/bank.ts';
import type { RegisteredCustomer } from '../helpers/bank.ts';
import { frisby, query } from '../helpers/client.ts';
import { expectSchema } from '../helpers/schema.ts';

describe('Accounts API', () => {
  let customer: RegisteredCustomer;

  beforeAll(async () => {
    customer = await registerCustomer();
  });

  it('@smoke a new customer has one checking account with the initial balance', async () => {
    const res = await frisby
      .get(`customers/${String(customer.id)}/accounts`)
      .expect('status', 200)
      .promise();

    expectSchema('accounts', res.json);
    expect(res.json).toEqual([
      {
        id: customer.checkingAccountId,
        customerId: customer.id,
        type: 'CHECKING',
        balance: INITIAL_BALANCE,
      },
    ]);
  });

  it('@regression opening a savings account moves the minimum balance from the source', async () => {
    const fresh = await registerCustomer();
    const res = await frisby
      .post(
        `createAccount?${query({ customerId: fresh.id, newAccountType: AccountType.SAVINGS, fromAccountId: fresh.checkingAccountId })}`,
      )
      .expect('status', 200)
      .promise();

    expectSchema('account', res.json);
    const opened = res.json as Account;
    expect(opened).toMatchObject({ customerId: fresh.id, type: 'SAVINGS' });

    const source = await getAccount(fresh.checkingAccountId);
    const target = await getAccount(opened.id);
    expect(cents(source.balance)).toBe(cents(INITIAL_BALANCE - MINIMUM_BALANCE));
    expect(cents(target.balance)).toBe(cents(MINIMUM_BALANCE));
  });

  it('@regression opening a checking account adds it to the customer', async () => {
    const res = await frisby
      .post(
        `createAccount?${query({ customerId: customer.id, newAccountType: AccountType.CHECKING, fromAccountId: customer.checkingAccountId })}`,
      )
      .expect('status', 200)
      .promise();

    const opened = res.json as Account;
    expect(opened.type).toBe('CHECKING');
    const ids = (await getAccounts(customer.id)).map((a) => a.id);
    expect(ids).toContain(opened.id);
  });

  it('@regression @known-defect PB-05 createAccount response reports balance 0 although 100 was deposited', async () => {
    const fresh = await registerCustomer();
    const res = await frisby
      .post(
        `createAccount?${query({ customerId: fresh.id, newAccountType: AccountType.SAVINGS, fromAccountId: fresh.checkingAccountId })}`,
      )
      .promise();
    const opened = res.json as Account;

    // Characterisation test: pins today's wrong behaviour. If ParaBank fixes it, this
    // fails and we update the test and DEFECTS.md.
    expect(opened.balance).toBe(0);
    expect((await getAccount(opened.id)).balance).toBe(MINIMUM_BALANCE);
  });

  it('@regression @known-defect PB-06 an unknown account type returns HTTP 500 instead of 400', async () => {
    await frisby
      .post(
        `createAccount?${query({ customerId: customer.id, newAccountType: 9, fromAccountId: customer.checkingAccountId })}`,
      )
      .expect('status', 500)
      .promise();
  });

  it('@regression unknown account id returns 400 with a clear message', async () => {
    await frisby
      .get('accounts/999999999')
      .expect('status', 400)
      .expect('bodyContains', 'Could not find account #999999999')
      .promise();
  });

  it('@regression a non-numeric account id is rejected with 404', async () => {
    await frisby.get('accounts/abc').expect('status', 404).promise();
  });
});

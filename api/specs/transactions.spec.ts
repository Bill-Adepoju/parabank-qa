import { beforeAll, describe, expect, it } from '@jest/globals';
import { AccountType } from '../../shared/parabank.ts';
import type { Transaction } from '../../shared/parabank.ts';
import { openAccount, registerCustomer, transfer } from '../helpers/bank.ts';
import { frisby } from '../helpers/client.ts';
import { expectSchema } from '../helpers/schema.ts';

describe('Transactions API', () => {
  let from: number;
  let to: number;

  beforeAll(async () => {
    const customer = await registerCustomer();
    from = customer.checkingAccountId;
    to = (await openAccount(customer.id, AccountType.SAVINGS, from)).id;
    await transfer(from, to, 42.5);
  });

  it('@smoke a transfer records a debit on the source and a credit on the target', async () => {
    const debits = (
      await frisby
        .get(`accounts/${String(from)}/transactions`)
        .expect('status', 200)
        .promise()
    ).json as Transaction[];
    const credits = (
      await frisby
        .get(`accounts/${String(to)}/transactions`)
        .expect('status', 200)
        .promise()
    ).json as Transaction[];

    expectSchema('transactions', debits);
    expectSchema('transactions', credits);
    expect(debits).toContainEqual(
      expect.objectContaining({ type: 'Debit', amount: 42.5, description: 'Funds Transfer Sent' }),
    );
    expect(credits).toContainEqual(
      expect.objectContaining({
        type: 'Credit',
        amount: 42.5,
        description: 'Funds Transfer Received',
      }),
    );
  });

  it('@regression a transaction fetched by id matches the one in the account list', async () => {
    const list = (await frisby.get(`accounts/${String(to)}/transactions`).promise())
      .json as Transaction[];
    const listed = list.find((t) => t.amount === 42.5);
    if (!listed) throw new Error('Transfer transaction not found in list');

    const res = await frisby
      .get(`transactions/${String(listed.id)}`)
      .expect('status', 200)
      .promise();

    expectSchema('transaction', res.json);
    expect(res.json).toEqual(listed);
  });

  it('@regression filtering by amount returns only transactions of that amount', async () => {
    const res = await frisby
      .get(`accounts/${String(to)}/transactions/amount/42.5`)
      .expect('status', 200)
      .promise();

    const found = res.json as Transaction[];
    expectSchema('transactions', found);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((t) => t.amount === 42.5)).toBe(true);
  });

  it('@regression @known-defect PB-07 dates are epoch milliseconds, not the documented date-time string', async () => {
    const [first] = (await frisby.get(`accounts/${String(to)}/transactions`).promise())
      .json as Transaction[];

    expect(typeof first?.date).toBe('number');
  });
});

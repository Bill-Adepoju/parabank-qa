import { beforeAll, describe, expect, it } from '@jest/globals';
import { buildPayee } from '../../shared/builders.ts';
import { cents, INITIAL_BALANCE, LOAN_DOWN_PAYMENT_THRESHOLD } from '../../shared/parabank.ts';
import type { LoanResponse } from '../../shared/parabank.ts';
import { getAccount, getAccounts, registerCustomer } from '../helpers/bank.ts';
import type { RegisteredCustomer } from '../helpers/bank.ts';
import { frisby, query } from '../helpers/client.ts';
import { expectSchema } from '../helpers/schema.ts';

describe('Bill pay API', () => {
  it('@smoke pays a payee and debits the account', async () => {
    const customer = await registerCustomer();
    const payee = buildPayee({ name: 'Ikeja Water Board' });

    const res = await frisby
      .post(`billpay?${query({ accountId: customer.checkingAccountId, amount: 60.25 })}`, payee, {
        json: true,
      })
      .expect('status', 200)
      .promise();

    expectSchema('billPayResult', res.json);
    expect(res.json).toEqual({
      payeeName: 'Ikeja Water Board',
      amount: 60.25,
      accountId: customer.checkingAccountId,
    });
    const after = await getAccount(customer.checkingAccountId);
    expect(cents(after.balance)).toBe(cents(INITIAL_BALANCE - 60.25));
  });
});

/**
 * Loan rule (set by scripts/configure-parabank.ts on our own ParaBank):
 * approved only when the down payment is at least 20% of the loan amount.
 */
describe('Loans API', () => {
  let customer: RegisteredCustomer;
  const amount = 1000;
  const minDown = (amount * LOAN_DOWN_PAYMENT_THRESHOLD) / 100;

  beforeAll(async () => {
    customer = await registerCustomer();
  });

  const apply = (downPayment: number) =>
    frisby.post(
      `requestLoan?${query({ customerId: customer.id, amount, downPayment, fromAccountId: customer.checkingAccountId })}`,
    );

  it('@smoke a loan with exactly the minimum down payment is approved and opens a loan account', async () => {
    const res = await apply(minDown).expect('status', 200).promise();
    const loan = res.json as LoanResponse;

    expectSchema('loanResponse', loan);
    expect(loan.approved).toBe(true);
    const loanAccount = (await getAccounts(customer.id)).find((a) => a.id === loan.accountId);
    expect(loanAccount).toMatchObject({ type: 'LOAN', balance: amount });
  });

  it('@regression a loan with half the minimum down payment is denied with the reason', async () => {
    const res = await apply(minDown / 2)
      .expect('status', 200)
      .promise();

    expectSchema('loanResponse', res.json);
    expect(res.json).toMatchObject({
      approved: false,
      message: 'error.insufficient.down.payment',
      accountId: null,
    });
  });

  it('@regression a down payment larger than the account balance is denied', async () => {
    const big = await frisby
      .post(
        `requestLoan?${query({ customerId: customer.id, amount: 100000, downPayment: 50000, fromAccountId: customer.checkingAccountId })}`,
      )
      .promise();

    expect(big.json).toMatchObject({
      approved: false,
      message: 'error.insufficient.funds.for.down.payment',
    });
  });

  it('@regression one dollar below the minimum down payment is denied (boundary)', async () => {
    const res = await apply(minDown - 1)
      .expect('status', 200)
      .promise();

    expect(res.json).toMatchObject({
      approved: false,
      message: 'error.insufficient.down.payment',
    });
  });
});

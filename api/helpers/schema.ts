/**
 * JSON Schema validation with Ajv. Each schema in api/schemas describes what ParaBank
 * actually returns, with `additionalProperties: false` so a new or renamed field fails
 * the test instead of slipping through.
 */
import { expect } from '@jest/globals';
import { Ajv } from 'ajv';
import type { ValidateFunction } from 'ajv';
import account from '../schemas/account.json' with { type: 'json' };
import accounts from '../schemas/accounts.json' with { type: 'json' };
import billPayResult from '../schemas/bill-pay-result.json' with { type: 'json' };
import customer from '../schemas/customer.json' with { type: 'json' };
import loanResponse from '../schemas/loan-response.json' with { type: 'json' };
import transaction from '../schemas/transaction.json' with { type: 'json' };
import transactions from '../schemas/transactions.json' with { type: 'json' };

const ajv = new Ajv({ allErrors: true, strict: true });
ajv.addSchema([account, customer, transaction]);

const validators = {
  account: ajv.getSchema(account.$id),
  accounts: ajv.compile(accounts),
  billPayResult: ajv.compile(billPayResult),
  customer: ajv.getSchema(customer.$id),
  loanResponse: ajv.compile(loanResponse),
  transaction: ajv.getSchema(transaction.$id),
  transactions: ajv.compile(transactions),
} satisfies Record<string, ValidateFunction | undefined>;

export type SchemaName = keyof typeof validators;

/** Asserts `data` matches the named schema, with Ajv's errors as the failure message. */
export function expectSchema(name: SchemaName, data: unknown): void {
  const validate = validators[name];
  if (!validate) throw new Error(`Unknown schema: ${name}`);
  const valid = validate(data);
  expect(valid ? [] : validate.errors).toEqual([]);
}

/**
 * Where ParaBank lives and what it returns. Shared by the API specs, the Cypress specs
 * and the setup scripts so there is one source of truth.
 */

/** Self-hosted by default (docker compose). Set BASE_URL to point the suite elsewhere. */
export const DEFAULT_BASE_URL = 'http://localhost:8080/parabank';

export const apiPath = '/services/bank';

/** `newAccountType` values the createAccount endpoint expects. */
export const AccountType = { CHECKING: 0, SAVINGS: 1 } as const;

/** Balance ParaBank gives every new customer's first checking account (admin setting). */
export const INITIAL_BALANCE = 515.5;

/** Amount moved from the source account to fund a newly opened account (admin setting). */
export const MINIMUM_BALANCE = 100;

/** Loan rule the suite configures: down payment must be at least this % of the loan. */
export const LOAN_DOWN_PAYMENT_THRESHOLD = 20;

export interface Customer {
  id: number;
  firstName: string;
  lastName: string;
  address: { street: string; city: string; state: string; zipCode: string };
  phoneNumber: string;
  ssn: string;
}

export interface Account {
  id: number;
  customerId: number;
  type: 'CHECKING' | 'SAVINGS' | 'LOAN';
  balance: number;
}

export interface Transaction {
  id: number;
  accountId: number;
  type: 'Credit' | 'Debit';
  date: number;
  amount: number;
  description: string;
}

export interface LoanResponse {
  responseDate: number;
  loanProviderName: string;
  approved: boolean;
  message?: string;
  accountId: number | null;
}

/** Money in cents, so balance arithmetic in assertions has no floating-point drift. */
export const cents = (amount: number): number => Math.round(amount * 100);

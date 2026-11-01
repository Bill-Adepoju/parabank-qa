/**
 * Thin ParaBank client for ARRANGING test data (create a user, open accounts, move money).
 *
 * Specs use Frisby for the request under test and these helpers for everything before it,
 * so a failure always points at the behaviour being tested, not at the setup.
 */
import { buildCustomer, REGISTERED_MESSAGE, toRegisterForm } from '../../shared/builders.ts';
import type { NewCustomer, Payee } from '../../shared/builders.ts';
import { apiPath, DEFAULT_BASE_URL } from '../../shared/parabank.ts';
import type { Account, Customer, LoanResponse, Transaction } from '../../shared/parabank.ts';

export const baseUrl = (process.env.BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, '');
export const apiUrl = `${baseUrl}${apiPath}`;

const json = { Accept: 'application/json' };

async function call(method: 'GET' | 'POST', path: string, body?: unknown): Promise<Response> {
  const res = await fetch(`${apiUrl}${path}`, {
    method,
    headers: body === undefined ? json : { ...json, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(
      `Setup call failed: ${method} ${path} → ${String(res.status)} ${await res.text()}`,
    );
  }
  return res;
}

const getJson = async <T>(path: string): Promise<T> =>
  (await call('GET', path)).json() as Promise<T>;
const postJson = async <T>(path: string, body?: unknown): Promise<T> =>
  (await call('POST', path, body)).json() as Promise<T>;

export interface RegisteredCustomer extends NewCustomer {
  id: number;
  /** The checking account ParaBank opens automatically on registration. */
  checkingAccountId: number;
}

/**
 * Registers a brand-new customer through the real sign-up form.
 * ParaBank has no registration API, so this posts the HTML form like a browser would.
 */
export async function registerCustomer(
  overrides: Partial<NewCustomer> = {},
): Promise<RegisteredCustomer> {
  const customer = buildCustomer(overrides);

  // The form needs a session cookie, so load the page first.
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
  if (!html.includes(REGISTERED_MESSAGE)) {
    throw new Error(`Registration failed for ${customer.username} (HTTP ${String(res.status)})`);
  }

  const { id } = await login(customer.username, customer.password);
  const [checking] = await getAccounts(id);
  if (!checking) throw new Error(`New customer ${String(id)} has no accounts`);
  return { ...customer, id, checkingAccountId: checking.id };
}

export const login = (username: string, password: string): Promise<Customer> =>
  getJson(`/login/${encodeURIComponent(username)}/${encodeURIComponent(password)}`);

export const getAccounts = (customerId: number): Promise<Account[]> =>
  getJson(`/customers/${String(customerId)}/accounts`);

export const getAccount = (accountId: number): Promise<Account> =>
  getJson(`/accounts/${String(accountId)}`);

export const getTransactions = (accountId: number): Promise<Transaction[]> =>
  getJson(`/accounts/${String(accountId)}/transactions`);

export const openAccount = (
  customerId: number,
  type: number,
  fromAccountId: number,
): Promise<Account> =>
  postJson(
    `/createAccount?customerId=${String(customerId)}&newAccountType=${String(type)}&fromAccountId=${String(fromAccountId)}`,
  );

export async function transfer(from: number, to: number, amount: number): Promise<void> {
  await call(
    'POST',
    `/transfer?fromAccountId=${String(from)}&toAccountId=${String(to)}&amount=${String(amount)}`,
  );
}

export const requestLoan = (
  customerId: number,
  amount: number,
  downPayment: number,
  fromAccountId: number,
): Promise<LoanResponse> =>
  postJson(
    `/requestLoan?customerId=${String(customerId)}&amount=${String(amount)}&downPayment=${String(downPayment)}&fromAccountId=${String(fromAccountId)}`,
  );

export const payBill = (accountId: number, amount: number, payee: Payee): Promise<unknown> =>
  postJson(`/billpay?accountId=${String(accountId)}&amount=${String(amount)}`, payee);

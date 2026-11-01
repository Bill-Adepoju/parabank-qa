/**
 * Custom commands for setting up state through HTTP instead of the UI.
 *
 * A test about transfers should not spend 10 seconds clicking through registration, and
 * should not fail because registration broke. So setup goes through cy.request and only
 * the behaviour under test goes through the UI.
 */
import { buildCustomer, REGISTERED_MESSAGE, toRegisterForm } from '../../shared/builders.ts';
import type { NewCustomer } from '../../shared/builders.ts';
import type { Account, Customer } from '../../shared/parabank.ts';

export interface RegisteredCustomer extends NewCustomer {
  id: number;
  checkingAccountId: number;
}

type HttpMethod = 'GET' | 'POST';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Registers a new customer through the sign-up form; the browser is then logged in. */
      registerUser(overrides?: Partial<NewCustomer>): Chainable<RegisteredCustomer>;
      /** Logs in by posting the login form, without touching the UI. */
      apiLogin(username: string, password: string): Chainable<void>;
      /** Calls the ParaBank REST API and yields the parsed body. */
      bankApi<T = unknown>(method: HttpMethod, path: string, body?: object): Chainable<T>;
    }
  }
}

const apiUrl = (): string => Cypress.expose('apiUrl') as string;

// Parameter and return types come from the `bankApi` declaration above.
Cypress.Commands.add('bankApi', (method, path, body) =>
  cy
    .request({ method, url: `${apiUrl()}${path}`, headers: { Accept: 'application/json' }, body })
    .its('body'),
);

Cypress.Commands.add('registerUser', (overrides: Partial<NewCustomer> = {}) => {
  const customer = buildCustomer(overrides);

  // ParaBank answers 500 to a form post without a session, so open the page first.
  cy.request('/register.htm');
  cy.request({ method: 'POST', url: '/register.htm', form: true, body: toRegisterForm(customer) })
    .its('body')
    .should('contain', REGISTERED_MESSAGE);

  return cy
    .bankApi<Customer>(
      'GET',
      `/login/${customer.username}/${encodeURIComponent(customer.password)}`,
    )
    .then(({ id }) =>
      cy.bankApi<Account[]>('GET', `/customers/${String(id)}/accounts`).then(([checking]) => {
        if (!checking) throw new Error(`Customer ${String(id)} has no accounts`);
        return { ...customer, id, checkingAccountId: checking.id };
      }),
    );
});

Cypress.Commands.add('apiLogin', (username: string, password: string) => {
  cy.request('/index.htm');
  cy.request({ method: 'POST', url: '/login.htm', form: true, body: { username, password } })
    .its('body')
    .should('contain', 'Log Out');
});

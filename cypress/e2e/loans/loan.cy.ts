import { LOAN_DOWN_PAYMENT_THRESHOLD } from '../../../shared/parabank.ts';
import type { Account } from '../../../shared/parabank.ts';
import { loanPage } from '../../pages/loan-page.ts';
import type { RegisteredCustomer } from '../../support/commands.ts';

/**
 * Loan rule on our ParaBank (scripts/configure-parabank.ts): approved only when the down
 * payment is at least 20% of the amount, and the customer can afford the down payment.
 */
describe('Request loan', () => {
  const amount = 1000;
  const minDown = (amount * LOAN_DOWN_PAYMENT_THRESHOLD) / 100;
  let customer: RegisteredCustomer;

  beforeEach(() => {
    cy.registerUser().then((registered) => {
      customer = registered;
    });
    loanPage.visit();
  });

  it(
    'approves a loan with the minimum down payment and opens a loan account',
    { tags: '@smoke' },
    () => {
      loanPage.apply(amount, minDown, customer.checkingAccountId);

      loanPage.status().should('have.text', 'Approved');
      loanPage.newAccountId().then((id) => {
        cy.bankApi<Account>('GET', `/accounts/${id}`).its('type').should('equal', 'LOAN');
      });
    },
  );

  it('denies a loan when the down payment is too small', { tags: '@regression' }, () => {
    loanPage.apply(amount, minDown / 2, customer.checkingAccountId);

    loanPage.status().should('have.text', 'Denied');
    loanPage
      .deniedMessage()
      .should('have.text', 'We cannot grant a loan in that amount with the given down payment.');
  });

  it(
    'denies a loan when the customer cannot afford the down payment',
    { tags: '@regression' },
    () => {
      loanPage.apply(100000, 50000, customer.checkingAccountId);

      loanPage.status().should('have.text', 'Denied');
      loanPage
        .deniedMessage()
        .should('have.text', 'You do not have sufficient funds for the given down payment.');
    },
  );
});

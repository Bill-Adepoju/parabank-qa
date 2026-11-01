import { buildPayee } from '../../../shared/builders.ts';
import { cents, INITIAL_BALANCE } from '../../../shared/parabank.ts';
import type { Account } from '../../../shared/parabank.ts';
import { billPayPage } from '../../pages/bill-pay-page.ts';
import type { RegisteredCustomer } from '../../support/commands.ts';

describe('Bill pay', () => {
  let customer: RegisteredCustomer;

  beforeEach(() => {
    cy.registerUser().then((registered) => {
      customer = registered;
    });
    billPayPage.visit();
  });

  it('pays a valid payee and debits the account', { tags: '@smoke' }, () => {
    const payee = buildPayee({ name: 'Eko Electricity' });

    billPayPage.fill(payee, '75.40');
    billPayPage.fromAccount(customer.checkingAccountId);
    billPayPage.send();

    billPayPage
      .result()
      .should('contain', 'Bill Payment Complete')
      .and(
        'contain',
        `Bill Payment to Eko Electricity in the amount of $75.40 from account ${String(customer.checkingAccountId)} was successful.`,
      );
    cy.bankApi<Account>('GET', `/accounts/${String(customer.checkingAccountId)}`)
      .its('balance')
      .then(cents)
      .should('equal', cents(INITIAL_BALANCE - 75.4));
  });

  it('shows an error for every required field left empty', { tags: '@regression' }, () => {
    billPayPage.send();

    cy.fixture<Record<string, string>>('bill-pay-required-fields.json').then((errors) => {
      for (const [suffix, message] of Object.entries(errors)) {
        billPayPage.error(suffix).should('be.visible').and('contain.text', message.trim());
      }
    });
    billPayPage.result().should('not.be.visible');
  });

  it('rejects account numbers that do not match', { tags: '@regression' }, () => {
    billPayPage.fill(buildPayee({ accountNumber: 11111 }), '10', '22222');
    billPayPage.send();

    billPayPage
      .error('verifyAccount-mismatch')
      .should('be.visible')
      .and('have.text', 'The account numbers do not match.');
    billPayPage.result().should('not.be.visible');
  });

  it('rejects a non-numeric amount', { tags: '@regression' }, () => {
    billPayPage.fill(buildPayee(), 'ten');
    billPayPage.send();

    billPayPage
      .error('amount-invalid')
      .should('be.visible')
      .and('have.text', 'Please enter a valid amount.');
  });
});

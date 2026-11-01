import { buildPayee } from '../../../shared/builders.ts';
import { formatUsd } from '../../../shared/money.ts';
import { AccountType } from '../../../shared/parabank.ts';
import type { Account, Transaction } from '../../../shared/parabank.ts';
import { activityPage } from '../../pages/activity-page.ts';
import { billPayPage } from '../../pages/bill-pay-page.ts';
import { overviewPage } from '../../pages/overview-page.ts';

/**
 * Hybrid tests: create state one way, check it the other. They prove the UI and the API
 * agree, which neither suite can prove alone.
 */
describe('API and UI agree', () => {
  it(
    'an account opened through the API shows in the UI with the API balance',
    { tags: '@smoke' },
    () => {
      cy.registerUser().then(({ id, checkingAccountId }) => {
        cy.bankApi<Account>(
          'POST',
          `/createAccount?customerId=${String(id)}&newAccountType=${String(AccountType.SAVINGS)}&fromAccountId=${String(checkingAccountId)}`,
        ).then(({ id: savingsId }) => {
          cy.bankApi<Account>('GET', `/accounts/${String(savingsId)}`).then((savings) => {
            overviewPage.visit();
            overviewPage.balance(savingsId).should('have.text', formatUsd(savings.balance));
          });
        });
      });
    },
  );

  it(
    'a transfer made through the API appears in the UI account activity',
    { tags: '@regression' },
    () => {
      cy.registerUser().then(({ id, checkingAccountId }) => {
        cy.bankApi<Account>(
          'POST',
          `/createAccount?customerId=${String(id)}&newAccountType=${String(AccountType.SAVINGS)}&fromAccountId=${String(checkingAccountId)}`,
        ).then(({ id: savingsId }) => {
          cy.request({
            method: 'POST',
            url: `${Cypress.expose('apiUrl') as string}/transfer?fromAccountId=${String(checkingAccountId)}&toAccountId=${String(savingsId)}&amount=33.33`,
          });

          activityPage.visit(savingsId);
          // Find the row by amount: opening the account added a $100 "Funds Transfer Received" too.
          activityPage
            .transactions()
            .contains('tr', '$33.33')
            .should('contain', 'Funds Transfer Received');
        });
      });
    },
  );

  it('a bill paid in the UI is recorded by the API', { tags: '@regression' }, () => {
    cy.registerUser().then(({ checkingAccountId }) => {
      billPayPage.visit();
      billPayPage.fill(buildPayee({ name: 'Lekki Waste' }), '18.60');
      billPayPage.fromAccount(checkingAccountId);
      billPayPage.send();
      billPayPage.result().should('be.visible');

      cy.bankApi<Transaction[]>(
        'GET',
        `/accounts/${String(checkingAccountId)}/transactions`,
      ).should((transactions) => {
        const payment = transactions.find((t) => t.description === 'Bill Payment to Lekki Waste');
        expect(payment, 'bill payment transaction').to.include({ type: 'Debit', amount: 18.6 });
      });
    });
  });
});

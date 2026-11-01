import { formatUsd } from '../../../shared/money.ts';
import { AccountType, cents } from '../../../shared/parabank.ts';
import type { Account } from '../../../shared/parabank.ts';
import { activityPage } from '../../pages/activity-page.ts';
import { overviewPage } from '../../pages/overview-page.ts';

describe('Accounts overview', () => {
  let accounts: Account[];

  beforeEach(() => {
    cy.registerUser().then(({ id, checkingAccountId }) => {
      cy.bankApi(
        'POST',
        `/createAccount?customerId=${String(id)}&newAccountType=${String(AccountType.SAVINGS)}&fromAccountId=${String(checkingAccountId)}`,
      );
      cy.bankApi<Account[]>('GET', `/customers/${String(id)}/accounts`).then((list) => {
        accounts = list;
      });
    });
    overviewPage.visit();
  });

  it('shows the same balance as the API for every account', { tags: '@smoke' }, () => {
    overviewPage.accountLinks().should('have.length', accounts.length);
    for (const account of accounts) {
      overviewPage.balance(account.id).should('have.text', formatUsd(account.balance));
    }
  });

  it('shows a total equal to the sum of the balances', { tags: '@regression' }, () => {
    const total = accounts.reduce((sum, a) => sum + cents(a.balance), 0) / 100;

    overviewPage.total().should('have.text', formatUsd(total));
  });

  it('opens account details from the account number', { tags: '@regression' }, () => {
    const [first] = accounts;
    if (!first) throw new Error('no accounts');

    overviewPage.row(first.id).find('a').click();

    cy.location('search').should('eq', `?id=${String(first.id)}`);
    activityPage.accountId().should('have.text', String(first.id));
    activityPage.accountType().should('have.text', first.type);
    activityPage.balance().should('have.text', formatUsd(first.balance));
  });
});

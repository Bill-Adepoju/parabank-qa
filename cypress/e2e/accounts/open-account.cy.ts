import { MINIMUM_BALANCE } from '../../../shared/parabank.ts';
import type { Account } from '../../../shared/parabank.ts';
import { nav } from '../../pages/nav.ts';
import { openAccountPage } from '../../pages/open-account-page.ts';
import { overviewPage } from '../../pages/overview-page.ts';
import type { RegisteredCustomer } from '../../support/commands.ts';

describe('Open new account', () => {
  let customer: RegisteredCustomer;

  beforeEach(() => {
    cy.registerUser().then((registered) => {
      customer = registered;
    });
    openAccountPage.visit();
  });

  const opensAccount = (type: 'CHECKING' | 'SAVINGS') => {
    openAccountPage.open(type, customer.checkingAccountId);

    openAccountPage.resultTitle().should('have.text', 'Account Opened!');
    openAccountPage.newAccountId().then((id) => {
      cy.bankApi<Account>('GET', `/accounts/${id}`).should((account) => {
        expect(account.type).to.equal(type);
        expect(account.balance).to.equal(MINIMUM_BALANCE);
      });
    });
  };

  // Tags must be literals: @cypress/grep reads them statically to pre-filter spec files.
  it('opens a checking account funded from checking', { tags: '@smoke' }, () => {
    opensAccount('CHECKING');
  });

  it('opens a savings account funded from checking', { tags: '@regression' }, () => {
    opensAccount('SAVINGS');
  });

  it('shows the new account in the accounts overview', { tags: '@regression' }, () => {
    openAccountPage.open('SAVINGS', customer.checkingAccountId);

    openAccountPage.newAccountId().then((id) => {
      nav.go('Accounts Overview');
      overviewPage.row(Number(id)).should('be.visible');
      overviewPage.accountLinks().should('have.length', 2);
    });
  });
});

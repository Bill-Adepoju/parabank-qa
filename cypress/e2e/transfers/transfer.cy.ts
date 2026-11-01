import { AccountType, cents } from '../../../shared/parabank.ts';
import type { Account } from '../../../shared/parabank.ts';
import { transferPage } from '../../pages/transfer-page.ts';

describe('Transfer funds', () => {
  let from: number;
  let to: number;

  beforeEach(() => {
    cy.registerUser().then(({ id, checkingAccountId }) => {
      from = checkingAccountId;
      cy.bankApi<Account>(
        'POST',
        `/createAccount?customerId=${String(id)}&newAccountType=${String(AccountType.SAVINGS)}&fromAccountId=${String(from)}`,
      ).then((savings) => {
        to = savings.id;
      });
    });
    transferPage.visit();
  });

  const balanceOf = (accountId: number) =>
    cy.bankApi<Account>('GET', `/accounts/${String(accountId)}`).then((a) => cents(a.balance));

  it('moves money between own accounts and updates both balances', { tags: '@smoke' }, () => {
    balanceOf(from).then((fromBefore) => {
      balanceOf(to).then((toBefore) => {
        transferPage.transfer('40.25', from, to);

        transferPage.result().should('contain', 'Transfer Complete!');
        balanceOf(from).should('equal', fromBefore - 4025);
        balanceOf(to).should('equal', toBefore + 4025);
      });
    });
  });

  it('confirms the amount and both account numbers', { tags: '@regression' }, () => {
    transferPage.transfer('12', from, to);

    transferPage.amountResult().should('have.text', '$12.00');
    transferPage.fromResult().should('have.text', String(from));
    transferPage.toResult().should('have.text', String(to));
  });

  it(
    'KNOWN DEFECT PB-02: a transfer larger than the balance goes through',
    { tags: ['@regression', '@known-defect'] },
    () => {
      transferPage.transfer('99999', from, to);

      transferPage.result().should('contain', 'Transfer Complete!');
      balanceOf(from).should('be.lessThan', 0);
    },
  );

  it(
    'KNOWN DEFECT PB-03: a zero amount goes through',
    { tags: ['@regression', '@known-defect'] },
    () => {
      transferPage.transfer('0', from, to);

      transferPage.result().should('contain', 'Transfer Complete!');
    },
  );

  it(
    'KNOWN DEFECT PB-01: a negative amount goes through and reverses the transfer',
    { tags: ['@regression', '@known-defect'] },
    () => {
      balanceOf(to).then((toBefore) => {
        transferPage.transfer('-5', from, to);

        transferPage.result().should('contain', 'Transfer Complete!');
        balanceOf(to).should('equal', toBefore - 500);
      });
    },
  );

  it(
    'KNOWN DEFECT PB-04: a non-numeric amount shows a generic error, never the validation message',
    { tags: ['@regression', '@known-defect'] },
    () => {
      transferPage.transfer('ten', from, to);

      transferPage.errorPanel().should('be.visible');
      // The page has "Please enter a valid amount." but its jQuery selector `#amount.errors`
      // matches id="amount" + class="errors", so the message can never be shown.
      transferPage.validationMessages().should('have.length', 2).and('not.be.visible');
    },
  );

  it(
    'KNOWN DEFECT PB-04: an empty amount shows a generic error, never "The amount cannot be empty."',
    { tags: ['@regression', '@known-defect'] },
    () => {
      transferPage.transfer('', from, to);

      transferPage.errorPanel().should('be.visible');
      transferPage.validationMessages().should('not.be.visible');
    },
  );
});

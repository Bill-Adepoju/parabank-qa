export const transferPage = {
  visit: () => cy.visit('/transfer.htm'),
  amount: () => cy.get('#amount'),
  transfer(amount: string, fromAccountId: number, toAccountId: number) {
    cy.get('#fromAccountId').should('contain', String(toAccountId)).select(String(fromAccountId));
    cy.get('#toAccountId').select(String(toAccountId));
    if (amount) cy.get('#amount').type(amount);
    cy.get('#transferForm input[type="submit"]').click();
  },
  result: () => cy.get('#showResult'),
  amountResult: () => cy.get('#amountResult'),
  fromResult: () => cy.get('#fromAccountIdResult'),
  toResult: () => cy.get('#toAccountIdResult'),
  errorPanel: () => cy.get('#showError'),
  /** ParaBank renders two <p> elements with this same id (DEFECTS.md, PB-04). */
  validationMessages: () => cy.get('[id="amount.errors"]'),
};

export const loanPage = {
  visit: () => cy.visit('/requestloan.htm'),
  apply(amount: number, downPayment: number, fromAccountId: number) {
    cy.get('#amount').type(String(amount));
    cy.get('#downPayment').type(String(downPayment));
    cy.get('#fromAccountId').should('contain', String(fromAccountId)).select(String(fromAccountId));
    cy.get('#requestLoanForm input[type="button"]').click();
  },
  status: () => cy.get('#loanStatus'),
  provider: () => cy.get('#loanProviderName'),
  /** Filled in by AJAX after the status appears, so wait for a real number. */
  newAccountId: () =>
    cy.get('#loanRequestApproved #newAccountId').invoke('text').should('match', /^\d+$/),
  deniedMessage: () => cy.get('#loanRequestDenied p.error'),
};

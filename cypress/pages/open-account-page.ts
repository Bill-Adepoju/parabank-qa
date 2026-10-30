export const openAccountPage = {
  visit: () => cy.visit('/openaccount.htm'),
  /** Options load by AJAX; wait for them before choosing. */
  open(type: 'CHECKING' | 'SAVINGS', fromAccountId: number) {
    cy.get('#type').select(type);
    cy.get('#fromAccountId').should('contain', String(fromAccountId)).select(String(fromAccountId));
    cy.get('#openAccountForm input[type="button"]').click();
  },
  resultTitle: () => cy.get('#openAccountResult h1.title'),
  /** Filled in by AJAX after the title appears, so wait for a real number. */
  newAccountId: () => cy.get('#newAccountId').invoke('text').should('match', /^\d+$/),
};

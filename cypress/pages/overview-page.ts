export const overviewPage = {
  visit: () => cy.visit('/overview.htm'),
  table: () => cy.get('#accountTable'),
  /** The row for one account, found by its account-number link. */
  row: (accountId: number) =>
    cy.get('#accountTable').contains('a', String(accountId)).parents('tr'),
  balance: (accountId: number) => overviewPage.row(accountId).find('td').eq(1),
  total: () => cy.get('#accountTable').contains('td', 'Total').next('td'),
  accountLinks: () => cy.get('#accountTable tbody a'),
};

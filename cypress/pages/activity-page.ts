export const activityPage = {
  visit: (accountId: number) => cy.visit(`/activity.htm?id=${String(accountId)}`),
  accountId: () => cy.get('#accountId'),
  accountType: () => cy.get('#accountType'),
  balance: () => cy.get('#balance'),
  transactions: () => cy.get('#transactionTable tbody tr'),
};

/** The left-hand "Account Services" menu shown to logged-in customers. */
type MenuItem =
  | 'Open New Account'
  | 'Accounts Overview'
  | 'Transfer Funds'
  | 'Bill Pay'
  | 'Find Transactions'
  | 'Request Loan'
  | 'Log Out';

export const nav = {
  menu: () => cy.get('#leftPanel'),
  go: (item: MenuItem) => cy.get('#leftPanel').contains('a', item).click(),
};

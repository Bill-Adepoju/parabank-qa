import { loginPage } from '../../pages/login-page.ts';
import { nav } from '../../pages/nav.ts';
import type { RegisteredCustomer } from '../../support/commands.ts';

describe('Login and logout', () => {
  let customer: RegisteredCustomer;

  beforeEach(() => {
    cy.registerUser().then((registered) => {
      customer = registered;
    });
    // registerUser leaves the browser logged in; these tests start logged out.
    cy.clearCookies();
    loginPage.visit();
  });

  it('logs in with valid credentials', { tags: '@smoke' }, () => {
    loginPage.logIn(customer.username, customer.password);

    cy.location('pathname').should('include', '/overview.htm');
    cy.get('#leftPanel').should('contain', `Welcome ${customer.firstName} ${customer.lastName}`);
  });

  it('rejects a wrong password', { tags: '@regression' }, () => {
    loginPage.logIn(customer.username, 'wrong-password');

    loginPage.error().should('have.text', 'The username and password could not be verified.');
  });

  it('asks for both fields when they are empty', { tags: '@regression' }, () => {
    loginPage.logIn('', '');

    loginPage.error().should('have.text', 'Please enter a username and password.');
  });

  it('logs out and returns to the login form', { tags: '@regression' }, () => {
    loginPage.logIn(customer.username, customer.password);
    nav.go('Log Out');

    loginPage.username().should('be.visible');
    cy.get('#leftPanel').should('not.contain', 'Log Out');
  });

  it(
    'KNOWN DEFECT PB-09: account pages after logout answer HTTP 500, not a login prompt',
    { tags: ['@regression', '@known-defect'] },
    () => {
      loginPage.logIn(customer.username, customer.password);
      nav.go('Log Out');

      // No data leaks (good), but a missing session is a server error instead of a redirect.
      cy.request({ url: '/overview.htm', failOnStatusCode: false }).its('status').should('eq', 500);
      cy.visit('/overview.htm', { failOnStatusCode: false });
      cy.get('#rightPanel').should(
        'contain',
        'An internal error has occurred and has been logged.',
      );
      loginPage.username().should('be.visible');
    },
  );
});

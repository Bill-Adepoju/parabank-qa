import { buildCustomer } from '../../../shared/builders.ts';
import { registerPage } from '../../pages/register-page.ts';

describe('Registration', () => {
  beforeEach(() => {
    registerPage.visit();
  });

  it('registers a new customer and logs them in', { tags: '@smoke' }, () => {
    const customer = buildCustomer({ firstName: 'Tolu' });

    registerPage.fill(customer);
    registerPage.submit();

    registerPage.title().should('have.text', `Welcome ${customer.username}`);
    registerPage.message().should('contain', 'Your account was created successfully');
    cy.get('#leftPanel').should('contain', 'Welcome Tolu').and('contain', 'Log Out');
  });

  it('shows an error for every required field left empty', { tags: '@regression' }, () => {
    registerPage.submit();

    cy.fixture<Record<string, string>>('register-required-fields.json').then((errors) => {
      for (const [field, message] of Object.entries(errors)) {
        registerPage.fieldError(field).should('have.text', message);
      }
    });
  });

  it('rejects a password confirmation that does not match', { tags: '@regression' }, () => {
    registerPage.fill(buildCustomer(), 'something-else');
    registerPage.submit();

    registerPage.fieldError('repeatedPassword').should('have.text', 'Passwords did not match.');
  });

  it('rejects a username that is already taken', { tags: '@regression' }, () => {
    cy.registerUser().then(({ username }) => {
      cy.clearCookies();
      registerPage.visit();
      registerPage.fill(buildCustomer({ username }));
      registerPage.submit();

      registerPage
        .fieldError('customer.username')
        .should('have.text', 'This username already exists.');
    });
  });

  it(
    'KNOWN DEFECT PB-08: a 21-character username is reported as "already exists"',
    { tags: ['@regression', '@known-defect'] },
    () => {
      const longName = `qa${Date.now().toString(36)}`.padEnd(21, 'x');

      registerPage.fill(buildCustomer({ username: longName }));
      registerPage.submit();

      // Nobody has this username; the real problem is its length, which is never mentioned.
      registerPage
        .fieldError('customer.username')
        .should('have.text', 'This username already exists.');
    },
  );
});

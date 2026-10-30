import type { NewCustomer } from '../../shared/builders.ts';
import { toRegisterForm } from '../../shared/builders.ts';

export const registerPage = {
  visit: () => cy.visit('/register.htm'),
  title: () => cy.get('#rightPanel h1.title'),
  message: () => cy.get('#rightPanel p'),
  /** Error next to a field, e.g. fieldError('customer.firstName'). */
  fieldError: (field: string) => cy.get(`[id="${field}.errors"]`),
  submit: () => cy.get('#customerForm input[type="submit"]').click(),

  fill(customer: NewCustomer, confirmPassword = customer.password) {
    const form = { ...toRegisterForm(customer), repeatedPassword: confirmPassword };
    for (const [name, value] of Object.entries(form)) {
      if (value)
        cy.get(`#customerForm [name="${name}"]`).type(value, { log: !name.includes('assword') });
    }
  },
};

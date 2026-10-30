import type { Payee } from '../../shared/builders.ts';

const field = (name: string) => cy.get(`#billpayForm [name="${name}"]`);

export const billPayPage = {
  visit: () => cy.visit('/billpay.htm'),
  fill(payee: Payee, amount: string, verifyAccount = String(payee.accountNumber)) {
    const values: Record<string, string> = {
      'payee.name': payee.name,
      'payee.address.street': payee.address.street,
      'payee.address.city': payee.address.city,
      'payee.address.state': payee.address.state,
      'payee.address.zipCode': payee.address.zipCode,
      'payee.phoneNumber': payee.phoneNumber,
      'payee.accountNumber': String(payee.accountNumber),
      verifyAccount,
      amount,
    };
    for (const [name, value] of Object.entries(values)) {
      if (value) field(name).type(value);
    }
  },
  fromAccount: (accountId: number) =>
    field('fromAccountId').should('contain', String(accountId)).select(String(accountId)),
  send: () => cy.get('#billpayForm input[type="button"]').click(),
  /** Validation message by its id suffix, e.g. error('name') → #validationModel-name. */
  error: (suffix: string) => cy.get(`#validationModel-${suffix}`),
  result: () => cy.get('#billpayResult'),
};

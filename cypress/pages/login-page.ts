export const loginPage = {
  visit: () => cy.visit('/index.htm'),
  username: () => cy.get('#loginPanel input[name="username"]'),
  password: () => cy.get('#loginPanel input[name="password"]'),
  submit: () => cy.get('#loginPanel input[type="submit"]').click(),
  error: () => cy.get('#rightPanel p.error'),

  logIn(username: string, password: string) {
    if (username) this.username().type(username);
    if (password) this.password().type(password, { log: false });
    this.submit();
  },
};

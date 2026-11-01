import { compactUniqueId } from './unique-id.ts';

/** Data a new ParaBank customer registers with. */
export interface NewCustomer {
  firstName: string;
  lastName: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  phoneNumber: string;
  ssn: string;
  username: string;
  password: string;
}

/** A payee for bill pay. Matches the API's `Payee` shape. */
export interface Payee {
  name: string;
  address: { street: string; city: string; state: string; zipCode: string };
  phoneNumber: string;
  accountNumber: number;
}

/**
 * Builds a unique customer. Override only what a test cares about, so each test says
 * what matters to it and nothing else: `buildCustomer({ password: 'x' })`.
 */
export function buildCustomer(overrides: Partial<NewCustomer> = {}): NewCustomer {
  return {
    firstName: 'Ada',
    lastName: 'Okafor',
    street: '12 Marina Road',
    city: 'Lagos',
    state: 'LA',
    zipCode: '100001',
    phoneNumber: '08030000000',
    ssn: '123-45-6789',
    // ParaBank caps usernames at 20 characters (DEFECTS.md, PB-08).
    username: compactUniqueId(),
    password: 'Passw0rd!',
    ...overrides,
  };
}

export function buildPayee(overrides: Partial<Payee> = {}): Payee {
  return {
    name: 'Lagos Power Co',
    address: { street: '1 Grid Road', city: 'Lagos', state: 'LA', zipCode: '100001' },
    phoneNumber: '08031111111',
    accountNumber: 54321,
    ...overrides,
  };
}

/** The register.htm form fields, as the browser would post them. */
export function toRegisterForm(customer: NewCustomer): Record<string, string> {
  return {
    'customer.firstName': customer.firstName,
    'customer.lastName': customer.lastName,
    'customer.address.street': customer.street,
    'customer.address.city': customer.city,
    'customer.address.state': customer.state,
    'customer.address.zipCode': customer.zipCode,
    'customer.phoneNumber': customer.phoneNumber,
    'customer.ssn': customer.ssn,
    'customer.username': customer.username,
    'customer.password': customer.password,
    repeatedPassword: customer.password,
  };
}

/** Text ParaBank shows after a successful registration. */
export const REGISTERED_MESSAGE = 'Your account was created successfully. You are now logged in.';

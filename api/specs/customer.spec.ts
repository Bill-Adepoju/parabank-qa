import { beforeAll, describe, expect, it } from '@jest/globals';
import { registerCustomer } from '../helpers/bank.ts';
import type { RegisteredCustomer } from '../helpers/bank.ts';
import { frisby } from '../helpers/client.ts';
import { expectSchema } from '../helpers/schema.ts';

describe('Customer API', () => {
  let customer: RegisteredCustomer;

  beforeAll(async () => {
    customer = await registerCustomer({ firstName: 'Chidi', lastName: 'Eze' });
  });

  it('@smoke login returns the registered customer', async () => {
    const res = await frisby
      .get(`login/${customer.username}/${encodeURIComponent(customer.password)}`)
      .expect('status', 200)
      .expect('header', 'Content-Type', /application\/json/)
      .promise();

    expectSchema('customer', res.json);
    expect(res.json).toMatchObject({ id: customer.id, firstName: 'Chidi', lastName: 'Eze' });
  });

  it('@regression login with a wrong password is rejected with 400', async () => {
    await frisby
      .get(`login/${customer.username}/not-the-password`)
      .expect('status', 400)
      .expect('bodyContains', 'Invalid username and/or password')
      .promise();
  });

  it('@regression get customer by id matches the schema and registration data', async () => {
    const res = await frisby
      .get(`customers/${String(customer.id)}`)
      .expect('status', 200)
      .promise();

    expectSchema('customer', res.json);
    expect(res.json).toMatchObject({
      address: { street: customer.street, city: customer.city, zipCode: customer.zipCode },
      phoneNumber: customer.phoneNumber,
    });
  });

  it('@regression unknown customer id returns 400 with a clear message', async () => {
    await frisby
      .get('customers/999999999')
      .expect('status', 400)
      .expect('bodyContains', 'Could not find customer #999999999')
      .promise();
  });
});

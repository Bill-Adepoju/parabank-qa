import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatUsd } from './money.ts';

describe('formatUsd', () => {
  it('matches ParaBank: two decimals, no thousands separator', () => {
    assert.equal(formatUsd(1234.5), '$1234.50');
  });

  it('puts the minus sign before the dollar sign', () => {
    assert.equal(formatUsd(-12), '-$12.00');
  });

  it('formats zero as $0.00', () => {
    assert.equal(formatUsd(0), '$0.00');
  });
});

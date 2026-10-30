import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { compactUniqueId, uniqueId } from './unique-id.ts';

describe('compactUniqueId', () => {
  it('fits in ParaBank’s 20-character username limit', () => {
    assert.match(compactUniqueId(), /^qa_[0-9a-z]{8}_[0-9a-f]{6}$/);
    assert.ok(compactUniqueId().length <= 20);
  });

  it('does not repeat across 1,000 calls', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => compactUniqueId()));
    assert.equal(ids.size, 1000);
  });
});

describe('uniqueId', () => {
  it('uses the prefix, a timestamp and a 6-char hex suffix', () => {
    assert.match(uniqueId('user'), /^user_\d{13}_[0-9a-f]{6}$/);
  });

  it('defaults the prefix to qa', () => {
    assert.ok(uniqueId().startsWith('qa_'));
  });

  it('does not repeat across 1,000 calls', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => uniqueId()));
    assert.equal(ids.size, 1000);
  });
});

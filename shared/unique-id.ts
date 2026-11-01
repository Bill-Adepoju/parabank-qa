/**
 * Readable, collision-safe id for test data, e.g. `qa_1730290000000_3fa9c1`.
 *
 * Every test creates its own data, so ids must stay unique across parallel CI jobs.
 * The timestamp keeps them sortable and easy to find in logs; the random suffix covers
 * two runs starting in the same millisecond. Uses Web Crypto so the same helper runs in
 * Node (API specs) and in the browser (Cypress specs).
 */
export function uniqueId(prefix = 'qa'): string {
  return `${prefix}_${String(Date.now())}_${randomHex()}`;
}

/**
 * Same idea in 18 characters (`qa_mhd3k2x1_3fa9c1`), with the timestamp in base 36.
 * For fields with a length limit: ParaBank rejects usernames over 20 characters
 * (DEFECTS.md, PB-08).
 */
export function compactUniqueId(prefix = 'qa'): string {
  return `${prefix}_${Date.now().toString(36)}_${randomHex()}`;
}

function randomHex(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(3));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

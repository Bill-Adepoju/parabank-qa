/**
 * Formats an amount the way ParaBank's pages do (`$1234.50`, `-$12.00`), so a test can
 * compare a balance from the API with the text on screen.
 */
export function formatUsd(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${Math.abs(amount).toFixed(2)}`;
}

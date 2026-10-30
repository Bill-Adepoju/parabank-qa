/**
 * Puts OUR self-hosted ParaBank into a known state before a run:
 * - loans are decided locally by down payment, approved at >= 20% of the amount
 * - new customers start with $515.50; new accounts are funded with $100
 *
 * These are admin settings, so this only ever runs against a local instance. It refuses
 * to touch any other host, including Parasoft's public demo shared by other people.
 *
 * Run: node scripts/configure-parabank.ts
 */
import {
  apiPath,
  DEFAULT_BASE_URL,
  INITIAL_BALANCE,
  LOAN_DOWN_PAYMENT_THRESHOLD,
  MINIMUM_BALANCE,
} from '../shared/parabank.ts';

const baseUrl = (process.env.BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, '');
const { hostname } = new URL(baseUrl);

if (!['localhost', '127.0.0.1', 'parabank'].includes(hostname)) {
  console.error(`Refusing to change admin settings on ${hostname}: only local instances.`);
  process.exit(1);
}

const settings: Record<string, string> = {
  loanProvider: 'local',
  loanProcessor: 'down',
  loanProcessorThreshold: String(LOAN_DOWN_PAYMENT_THRESHOLD),
  initialBalance: INITIAL_BALANCE.toFixed(2),
  minimumBalance: MINIMUM_BALANCE.toFixed(2),
};

for (const [name, value] of Object.entries(settings)) {
  const res = await fetch(`${baseUrl}${apiPath}/setParameter/${name}/${value}`, {
    method: 'POST',
  });
  if (!res.ok) {
    console.error(`Failed to set ${name}=${value}: HTTP ${String(res.status)}`);
    process.exit(1);
  }
  console.log(`set ${name}=${value}`);
}

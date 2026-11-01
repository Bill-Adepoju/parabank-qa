/**
 * Waits until ParaBank is ready for tests.
 *
 * A fresh container needs two things: Tomcat must be listening, and the database must be
 * seeded. ParaBank only seeds it when the first web page is requested (index.htm redirects
 * to initializeDB.htm), and until then the API answers 400. So this loads the home page,
 * then checks the API with the demo login.
 *
 * Run: node scripts/wait-for-parabank.ts
 */
import { apiPath, DEFAULT_BASE_URL } from '../shared/parabank.ts';

const baseUrl = (process.env.BASE_URL ?? DEFAULT_BASE_URL).replace(/\/$/, '');
const deadline = Date.now() + 180_000;

async function ready(): Promise<boolean> {
  try {
    await fetch(`${baseUrl}/index.htm`); // follows the redirect that seeds the database
    const res = await fetch(`${baseUrl}${apiPath}/login/john/demo`, {
      headers: { Accept: 'application/json' },
    });
    return res.ok;
  } catch {
    return false; // not listening yet
  }
}

while (!(await ready())) {
  if (Date.now() > deadline) {
    console.error(`ParaBank did not become ready at ${baseUrl} within 3 minutes`);
    process.exit(1);
  }
  await new Promise((resolve) => setTimeout(resolve, 3000));
}
console.log(`ParaBank is ready at ${baseUrl}`);

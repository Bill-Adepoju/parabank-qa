import { register as registerCypressGrep } from '@cypress/grep';
import './commands.ts';

// Enables tag filtering: `cypress run --expose grepTags=@smoke`.
registerCypressGrep();

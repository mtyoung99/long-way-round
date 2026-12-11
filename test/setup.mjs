import { createRequire } from 'module';
const require = createRequire(import.meta.url);
globalThis.planck = require('../js/vendor/planck.min.js');

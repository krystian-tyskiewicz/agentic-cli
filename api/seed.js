import { seed } from './db.js';

const file = process.env.DATA_FILE || 'data.json';
seed(file);
console.log(`Seeded ${file}`);

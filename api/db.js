import fs from 'node:fs';
import bcrypt from 'bcryptjs';

const SEED = new URL('./seed.json', import.meta.url);

// Overwrites the data file with fixtures (passwords from seed.json get hashed).
export function seed(file) {
  const data = JSON.parse(fs.readFileSync(SEED, 'utf8'));
  data.members = data.members.map(({ password, ...m }) => ({ ...m, passwordHash: bcrypt.hashSync(password, 8) }));
  save(file, data);
}

// Loads the data file; seeds it first if it does not exist yet.
export function load(file) {
  if (!fs.existsSync(file)) seed(file);
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export const save = (file, db) => fs.writeFileSync(file, JSON.stringify(db, null, 2));

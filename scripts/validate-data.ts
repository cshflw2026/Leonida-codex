import fs from 'fs';
import path from 'path';
import type {Secret} from '../src/types/secret.ts';

const dataDir = path.resolve(import.meta.dirname, '..', 'data');
const secretsPath = path.join(dataDir, 'secrets.json');

const secrets = JSON.parse(fs.readFileSync(secretsPath, 'utf8')) as Secret[];
let errors = 0;

const ids = new Set<string>();
for (const s of secrets) {
  if (!s.id || ids.has(s.id)) {
    console.error(`Duplicate or missing id: ${s.id}`);
    errors++;
  }
  ids.add(s.id);

  if (!s.sources || s.sources.length === 0) {
    console.error(`Missing sources on secret: ${s.id}`);
    errors++;
  }
  if (!['high', 'medium', 'low', 'unverified'].includes(s.confidence)) {
    console.error(`Invalid confidence on secret: ${s.id}`);
    errors++;
  }
  if (s.coords) {
    if (
      typeof s.coords.x !== 'number' ||
      typeof s.coords.y !== 'number' ||
      typeof s.coords.approximate !== 'boolean'
    ) {
      console.error(`Malformed coords on secret: ${s.id}`);
      errors++;
    }
  }
}

if (errors > 0) {
  console.error(`Validation failed with ${errors} error(s).`);
  process.exit(1);
}

console.log(`Validated ${secrets.length} secrets in data/secrets.json with 0 errors.`);

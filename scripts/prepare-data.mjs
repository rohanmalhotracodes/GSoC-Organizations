import fs from 'node:fs';
import { DIRECTORY_AVAILABLE } from '../src/lib/site-status.js';

if (DIRECTORY_AVAILABLE) {
  throw new Error(
    'Review and integrate the official-source candidate before enabling the directory. The importer alone does not publish it.',
  );
}

const rawFiles = fs.existsSync('data/raw')
  ? fs.readdirSync('data/raw').filter((file) => file.endsWith('.json'))
  : [];
if (rawFiles.length) {
  throw new Error('The withdrawn snapshots must not be used as a data source.');
}

fs.writeFileSync('src/data/organizations.json', '[]\n');
fs.writeFileSync('api/repository-links.json', '{}\n');
fs.writeFileSync('data/logo-assets.json', '{}\n');
console.log(
  'Directory withdrawn: no organization archive or generated repository directory is published.',
);

import fs from 'node:fs/promises';
import path from 'node:path';

const repoRoot = process.cwd();
const manifestPath = path.join(repoRoot, 'manifest.json');
const versionsPath = path.join(repoRoot, 'versions.json');

const manifestRaw = await fs.readFile(manifestPath, 'utf8');
const manifest = JSON.parse(manifestRaw);

const versions = {
  [manifest.version]: manifest.minAppVersion,
};

await fs.writeFile(versionsPath, `${JSON.stringify(versions, null, 2)}\n`);
console.log(`Wrote ${path.relative(repoRoot, versionsPath)}`);

import fs from 'node:fs/promises';
import path from 'node:path';

const repoRoot = process.cwd();
const manifestPath = path.join(repoRoot, 'manifest.json');
const versionsPath = path.join(repoRoot, 'versions.json');
const submissionPath = path.join(repoRoot, 'OBSIDIAN_SUBMISSION.json');
const mainJsPath = path.join(repoRoot, 'main.js');

const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));

const versionsRaw = await fs.readFile(versionsPath, 'utf8');
const versions = JSON.parse(versionsRaw);
const expectedVersions = {
  [manifest.version]: manifest.minAppVersion,
};

const expectedVersionsJson = JSON.stringify(expectedVersions, null, 2);
const actualVersionsJson = JSON.stringify(versions, null, 2);
if (actualVersionsJson !== expectedVersionsJson) {
  throw new Error(
    `versions.json must map ${manifest.version} -> ${manifest.minAppVersion}`
  );
}

const submission = JSON.parse(await fs.readFile(submissionPath, 'utf8'));
const manifestKeys = [
  'id',
  'name',
  'version',
  'minAppVersion',
  'description',
  'author',
  'authorUrl',
  'isDesktopOnly',
];

for (const key of manifestKeys) {
  if (submission[key] !== manifest[key]) {
    throw new Error(
      `OBSIDIAN_SUBMISSION.json ${key} must match manifest.json (${manifest[key]})`
    );
  }
}

try {
  await fs.access(mainJsPath);
} catch (error) {
  throw new Error('main.js build output is missing; run npm run build');
}

const args = process.argv.slice(2);
const tagIndex = args.indexOf('--tag');
const tag =
  (tagIndex !== -1 && args[tagIndex + 1]) ||
  process.env.RELEASE_TAG ||
  process.env.GITHUB_REF_NAME;

if (tag && tag !== manifest.version) {
  throw new Error(`Release tag must match manifest version (${manifest.version}).`);
}

console.log('Publish checks passed.');

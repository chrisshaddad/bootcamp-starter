// One-command project setup: `npm run setup`. Safe to re-run at any time.
// Uses only Node built-ins because it runs before dependencies are installed.
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

function step(title) {
  console.log(`\n▶ ${title}`);
}

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function run(command, hint) {
  try {
    execSync(command, { cwd: root, stdio: 'inherit' });
  } catch {
    fail(
      `\`${command}\` failed.${hint ? ` ${hint}` : ' See the output above.'}`,
    );
  }
}

step('Checking Node.js');
const required = Number(
  readFileSync(resolve(root, '.nvmrc'), 'utf8').trim().split('.')[0],
);
const current = Number(process.versions.node.split('.')[0]);
if (current < required) {
  fail(
    `Node.js ${required} or newer is required, you have ${process.versions.node}. Install it from https://nodejs.org/ and run this again.`,
  );
}
console.log(`Node.js ${process.versions.node}`);

step('Checking Docker');
try {
  execSync('docker info', { stdio: 'ignore' });
  console.log('Docker is running');
} catch {
  fail(
    'Docker is not running. Install Docker Desktop from https://www.docker.com/, start it, wait until it is ready, and run this again.',
  );
}

step('Creating .env files');
for (const dir of ['apps/api', 'apps/web', 'packages/database']) {
  const target = resolve(root, dir, '.env');
  if (existsSync(target)) {
    console.log(`${dir}/.env already exists, keeping it`);
  } else {
    copyFileSync(resolve(root, dir, '.env.example'), target);
    console.log(`${dir}/.env created`);
  }
}

step('Installing dependencies (the first time takes a few minutes)');
run('npm install --no-audit --no-fund');

step('Starting Postgres, Redis and Mailpit');
run(
  'npm run services:init',
  'If a port is already allocated, stop whatever is using it (5433, 6380, 8025 or 1025) and run this again.',
);

step('Preparing the database');
run('npm run db:deploy');
run('npm run db:seed');

console.log(`
✔ Setup complete. Start the project with:

    npm run dev

Then open http://localhost:3000 and sign in as admin@bootcamp-starter.local.
The sign-in link arrives in Mailpit: http://localhost:8025
`);

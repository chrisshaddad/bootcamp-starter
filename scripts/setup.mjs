// One-command project setup: `npm run setup`. Safe to re-run at any time.
// Uses only Node built-ins because it runs before dependencies are installed.
import { execSync } from 'node:child_process';
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  readFileSync,
} from 'node:fs';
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

// The names of the variables a .env file sets. Matches the assignments dotenv
// reads, `export KEY=value` and `KEY: value` included: a key missed here would
// be appended again, and dotenv lets the last assignment win.
function envKeys(text) {
  return new Set(
    text
      .split(/\r?\n/)
      .map((line) => line.match(/^\s*(?:export\s+)?([\w.-]+)\s*[=:]/)?.[1])
      .filter(Boolean),
  );
}

step('Creating .env files');
for (const dir of ['apps/api', 'apps/web', 'packages/database']) {
  const example = resolve(root, dir, '.env.example');
  const target = resolve(root, dir, '.env');
  if (!existsSync(target)) {
    copyFileSync(example, target);
    console.log(`${dir}/.env created`);
    continue;
  }

  // Add variables that .env.example gained since this .env was created,
  // without touching the values already there
  const present = envKeys(readFileSync(target, 'utf8'));
  const missing = readFileSync(example, 'utf8')
    .split(/\r?\n/)
    .filter((line) => {
      const [key] = envKeys(line);
      return key && !present.has(key);
    });
  if (missing.length === 0) {
    console.log(`${dir}/.env already exists, keeping it`);
  } else {
    appendFileSync(
      target,
      `\n# Added by npm run setup\n${missing.join('\n')}\n`,
    );
    console.log(
      `${dir}/.env already exists, added ${missing.map((line) => line.split('=')[0]).join(', ')}`,
    );
  }
}

step('Installing dependencies (the first time takes a few minutes)');
run('npm install --no-audit --no-fund');

step('Starting Postgres, Redis, Mailpit and RustFS');
run(
  'npm run services:init',
  'If a port is already allocated, stop whatever is using it (5433, 6380, 8025, 1025, 9000 or 9001) and run this again.',
);

step('Preparing the database');
run('npm run db:deploy');
run('npm run db:seed');

console.log(`
✔ Setup complete. Start the project with:

    npm run dev

Then open http://localhost:3000 and sign in as admin@bootcamp-starter.local.
The sign-in link arrives in Mailpit: http://localhost:8025
Uploaded files are stored in RustFS: http://localhost:9001 (rustfsadmin / rustfsadmin)
`);

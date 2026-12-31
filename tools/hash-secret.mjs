#!/usr/bin/env node
// Generate a PBKDF2 hash for ADMIN_PASSWORD_HASH / FATHER_PIN_HASH.
//
// Preferred (secret never appears on screen or in shell history):
//   node tools/hash-secret.mjs           # prompts, input hidden, asks twice
//   node tools/hash-secret.mjs --pin     # same, but must be exactly 4 digits
//   printf '%s' 'my secret' | node tools/hash-secret.mjs
//
// Avoid passing the secret as an argument: it lands in shell history and
// process lists. The tool warns if you do. NEVER paste the secret itself
// into chat — only the printed hash goes into Cloudflare secrets, and even
// that is best typed/pasted directly into the Cloudflare dashboard.
//
// Output format: pbkdf2$<iterations>$<saltB64>$<hashB64>  (stdout only)

import { _test } from '../functions/api/[[path]].js';

const args = process.argv.slice(2);
const pinMode = args.includes('--pin');
const iterIdx = args.indexOf('--iterations');
const iterations = iterIdx >= 0 ? Number(args[iterIdx + 1]) : _test.PBKDF2_ITERATIONS;
const positional = args.filter((a, i) =>
  !a.startsWith('--') && !(iterIdx >= 0 && i === iterIdx + 1));

if (!Number.isInteger(iterations) || iterations < 1000 || iterations > 100000) {
  console.error('--iterations must be an integer between 1000 and 100000 (Cloudflare Workers limit)');
  process.exit(1);
}

function promptHidden(label) {
  return new Promise((resolve) => {
    process.stderr.write(label);
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (ch) => {
      if (ch === '\n' || ch === '\r' || ch === '\u0004') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        process.stderr.write('\n');
        resolve(value);
      } else if (ch === '\u0003') { // Ctrl-C
        stdin.setRawMode(false);
        process.stderr.write('\nCancelled.\n');
        process.exit(130);
      } else if (ch === '\u007f' || ch === '\b') {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function readStdin() {
  let data = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) data += chunk;
  return data.replace(/\r?\n$/, '');
}

let secret;
if (positional.length > 0) {
  console.error('WARNING: secret given as an argument — it may be saved in');
  console.error('shell history. Prefer the hidden prompt (no argument).');
  secret = positional[0];
} else if (process.stdin.isTTY) {
  secret = await promptHidden(pinMode ? 'Enter 4-digit PIN (hidden): ' : 'Enter password (hidden): ');
  const again = await promptHidden('Enter again to confirm (hidden): ');
  if (secret !== again) {
    console.error('Entries do not match. Nothing generated.');
    process.exit(1);
  }
} else {
  secret = await readStdin();
}

if (pinMode && !/^\d{4}$/.test(secret)) {
  console.error('PIN must be exactly 4 digits.');
  process.exit(1);
}
if (!pinMode && secret.length < 10) {
  console.error('WARNING: password is shorter than 10 characters; consider a longer one.');
}
if (!secret) {
  console.error('Empty secret. Nothing generated.');
  process.exit(1);
}

console.log(await _test.hashSecret(secret, iterations));

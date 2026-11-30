#!/usr/bin/env node
/**
 * Хэш нового ключа для src/lib/auth.ts.
 *   node scripts/make-hash.mjs
 * Ключ вводится на запрос и не попадает в историю команд и в аргументы процесса.
 * Параметры должны совпадать с GATE_SALT и GATE_ITERATIONS в src/lib/auth.ts.
 */
import { pbkdf2Sync } from 'node:crypto';
import readline from 'node:readline';

const SALT = 'legka-gate-v1';
const ITER = 150_000;

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl._writeToOutput = (s) => { if (s.includes('Новый ключ')) process.stdout.write(s); };
rl.question('Новый ключ: ', (pw) => {
  rl.close();
  if (!pw) { console.error('\nПусто.'); process.exit(1); }
  console.log('\nВставьте в src/lib/auth.ts как GATE_HASH:\n' + pbkdf2Sync(pw, SALT, ITER, 32, 'sha256').toString('hex'));
});

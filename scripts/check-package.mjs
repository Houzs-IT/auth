import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const USE = `
import { PassRefusal, checkPass, sessionIdFor, signSessionToken } from '@houzs-it/auth';
const pass = await signSessionToken({ exp: 3, v: 6, uid: 1, sid: await sessionIdFor('login') }, 'key', 1);
const input = { pass, loginToken: 'login', signingKey: 'key', revocations: null, nowMs: 2, minVersion: 6 };
const accepted = await checkPass(input);
const refused = await checkPass({ ...input, signingKey: 'other' });
if (!accepted.ok || refused.reason !== PassRefusal.BAD_SIGNATURE) throw new Error('the installed package gave a wrong answer');
`;

const TYPED = `
import { isSalesCohort, passIsRevoked, revokeUser, type RevocationReader } from '@houzs-it/auth';
export const sales: boolean = isSalesCohort({ department_name: 'Sales' });
// @ts-expect-error a number is not a user
isSalesCohort(5);
const reader: RevocationReader = { get: async () => null };
export const revoked: Promise<boolean> = passIsRevoked(reader, 1, null, 1);
// @ts-expect-error a get-only store cannot record a sign-out
void revokeUser(reader, 1, 1);
`;

const folder = mkdtempSync(join(tmpdir(), 'houzs-auth-'));
const run = (command, cwd) => execSync(command, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
try {
  run('npm run build', process.cwd());
  const [{ filename, files }] = JSON.parse(run(`npm pack --json --pack-destination "${folder}"`, process.cwd()));
  writeFileSync(join(folder, 'package.json'), '{"private":true,"type":"module"}');
  run(`npm install --no-audit --no-fund ./${filename}`, folder);
  writeFileSync(join(folder, 'use.mjs'), USE);
  run('node use.mjs', folder);
  writeFileSync(join(folder, 'typed.ts'), TYPED);
  const compiler = join(process.cwd(), 'node_modules/typescript/bin/tsc');
  run(`node "${compiler}" --noEmit --strict --module nodenext --target es2022 typed.ts`, folder);
  console.log(`${filename}: ${files.length} files, installs, runs and type-checks.`);
} finally {
  rmSync(folder, { recursive: true });
}

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, realpathSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');

function git(repository, args, env = process.env) {
  return execFileSync('git', args, { cwd: repository, env, encoding: 'utf8' }).trimEnd();
}

function isolatedEnvironment(repository) {
  const env = { ...process.env };
  // Git hooks can export paths that override a nested worktree's own .git entry.
  for (const name of git(repository, ['rev-parse', '--local-env-vars']).split(/\r?\n/))
    delete env[name];
  return env;
}

function status(repository, env) {
  return git(repository, ['status', '--porcelain', '--untracked-files=normal'], env);
}

export function withSnapshot(repository, revision, check) {
  const env = isolatedEnvironment(repository);
  const parent = mkdtempSync(join(realpathSync(tmpdir()), 'DisketaaPush-'));
  const checkout = join(parent, 'Checkout');
  let added = false;
  try {
    git(repository, ['worktree', 'add', '--detach', '--quiet', checkout, revision], env);
    added = true;
    if (git(checkout, ['rev-parse', 'HEAD'], env) !== revision || status(checkout, env))
      throw new Error('Verification checkout does not match the outgoing commit.');
    const code = check(checkout, env);
    if (status(checkout, env)) throw new Error('Verification changed tracked source files.');
    return code;
  } finally {
    try {
      if (added) {
        // Only remove the detached checkout created by this invocation, without force.
        if (realpathSync(checkout) === join(realpathSync(parent), 'Checkout'))
          git(repository, ['worktree', 'remove', checkout], env);
        else console.warn('Unexpected verification checkout path; retaining it.');
      }
      rmdirSync(parent);
    } catch (error) {
      console.warn('Verification workspace retained at ' + parent + ': ' + error.message);
    }
  }
}

function run(command, args, cwd, env) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

function npmCommand(args, cwd, env) {
  if (process.platform !== 'win32') return run('npm', args, cwd, env);
  // A .cmd shim cannot be spawned directly on Windows without a shell.
  const cli = [
    env.npm_execpath,
    join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js'),
  ].find((candidate) => candidate && existsSync(candidate));
  if (!cli) throw new Error('Cannot locate npm-cli.js beside Node.js. Install standard Node/npm.');
  return run(process.execPath, [cli, ...args], cwd, env);
}

function checkSnapshot(revision) {
  console.log('Checking committed snapshot ' + revision.slice(0, 7) + ' in an isolated worktree.');
  return withSnapshot(root, revision, (checkout, env) => {
    const installed = npmCommand(
      ['ci', '--prefer-offline', '--no-audit', '--no-fund'],
      checkout,
      env,
    );
    return installed || npmCommand(['run', 'check:push'], checkout, env);
  });
}

function main() {
  const revision = process.argv[2];
  const env = isolatedEnvironment(root);
  if (!revision || git(root, ['rev-parse', 'HEAD'], env) !== revision)
    throw new Error('Check out the outgoing commit before pushing.');
  if (status(root, env)) return checkSnapshot(revision);

  const code = npmCommand(['run', 'check:push'], root, env);
  if (git(root, ['rev-parse', 'HEAD'], env) !== revision || status(root, env)) {
    console.log('Checkout changed during checks; rechecking the immutable outgoing snapshot.');
    return checkSnapshot(revision);
  }
  return code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error('Push verification failed: ' + error.message);
    process.exitCode = 1;
  }
}

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
export function validate(raw) {
  const lines = raw.split(/\r?\n/).filter((line) => !line.startsWith('#'));
  while (lines.length && lines.at(-1)?.trim() === '') lines.pop();
  if (lines.length !== 1 || !lines[0].trim()) return 'Use a single-line nonempty subject.';
  const subject = lines[0].trim();
  if (
    /^(feat|fix|chore|docs|style|refactor|perf|test|build|ci|revert)(\([^)]*\))?!?:\s*/i.test(
      subject,
    )
  )
    return 'No Conventional Commits prefixes.';
  if (!/^\p{Lu}/u.test(subject)) return 'Start the subject with an uppercase letter.';
  return null;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const file = process.argv[2];
  const error = file ? validate(readFileSync(file, 'utf8')) : 'Commit message file required.';
  if (error) {
    console.error('Commit rejected: ' + error);
    process.exitCode = 1;
  }
}

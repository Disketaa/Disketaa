import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Exact tool conventions, not a blanket exception for lowercase names.
const rootExceptions = new Set([
  '.editorconfig',
  '.jscpd-baseline.json',
  '.jscpd.json',
  '.gitattributes',
  '.gitignore',
  '.prettierignore',
  '.prettierrc.json',
  '.size-limit.json',
  '.githooks',
  '.vscode',
  '.github',
  'components.json',
  'eslint.config.mjs',
  'knip.json',
  'package.json',
  'package-lock.json',
  'stylelint.config.mjs',
  'tsconfig.json',
  'vite.config.ts',
]);
const ignored = new Set([
  '.git',
  'node_modules',
  'dist',
  '.vite',
  '.venv-fonts',
  '.reports',
  '.cache',
  'PerfResults',
  '.DS_Store',
]);

export function checkNames(root) {
  const invalid = [];
  const rootEntries = readdirSync(root, { withFileTypes: true });
  if (!rootEntries.some((entry) => entry.isFile() && entry.name === 'Index.html')) {
    invalid.push('Missing exact entry point Index.html (case-sensitive)');
  }

  function walk(folder, entries, atRoot) {
    for (const entry of entries) {
      if (
        atRoot &&
        (ignored.has(entry.name) ||
          rootExceptions.has(entry.name) ||
          /\.(?:local|log)$/.test(entry.name))
      )
        continue;
      const path = join(folder, entry.name);
      const isDirectory = entry.isDirectory();
      const valid = isDirectory
        ? /^[A-Z][A-Za-z0-9]*$/.test(entry.name)
        : /^[A-Z][A-Za-z0-9]*(?:\.[A-Z][A-Za-z0-9]*)*(?:\.test)?(?:\.[a-z0-9]+)?$/.test(entry.name);
      if (!valid) invalid.push(path);
      if (isDirectory) walk(path, readdirSync(path, { withFileTypes: true }), false);
    }
  }
  walk(root, rootEntries, true);
  return invalid;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const invalid = checkNames('.');
  if (invalid.length) {
    console.error(
      'PascalCheck: use PascalCase owned file and folder names.\n' + invalid.join('\n'),
    );
    process.exitCode = 1;
  }
}

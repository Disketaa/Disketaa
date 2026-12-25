import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const textExtensions = new Set(['.css', '.html', '.json', '.svg', '.ts', '.tsx']);
const fontExtensions = new Set(['.otf', '.ttf']);
export const requiredUnicodeRanges = [
  'U+0020-007E',
  'U+00A0-00FF',
  'U+0400-04FF',
  'U+0500-052F',
  'U+2000-206F',
  'U+20A0-20CF',
  'U+2190-21FF',
  'U+2200-22FF',
];

export function usedCharacters(texts) {
  const characters = new Set();
  for (const text of texts) for (const character of text) characters.add(character);
  return [...characters].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
}

export function sourceFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return textExtensions.has(entry.name.slice(entry.name.lastIndexOf('.'))) ? [path] : [];
  });
}

export function fontOutputName(path) {
  const extension = path.slice(path.lastIndexOf('.'));
  if (!fontExtensions.has(extension.toLowerCase()))
    throw new Error(`Unsupported font original: ${path}. Use TTF or OTF.`);
  return path.slice(0, path.lastIndexOf('.')) + '.woff2';
}

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${command} exited with code ${result.status ?? 'unknown'}.`);
}

function ensureFontEnvironment(root) {
  const venv = join(root, '.venv-fonts');
  const python = join(venv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  const windowsLauncher =
    process.platform === 'win32' && spawnSync('py', ['-3', '--version']).status === 0;
  const systemPython =
    process.env.PYTHON ||
    (windowsLauncher ? 'py' : process.platform === 'win32' ? 'python' : 'python3');
  const systemArgs = systemPython === 'py' ? ['-3'] : [];
  if (!existsSync(python)) run(systemPython, [...systemArgs, '-m', 'venv', venv]);
  const dependencies = spawnSync(python, ['-c', 'import brotli, fontTools'], {
    stdio: 'ignore',
  });
  if (dependencies.status !== 0)
    run(python, [
      '-m',
      'pip',
      'install',
      '--disable-pip-version-check',
      '-r',
      join(root, 'Tools/FontsRequirements.txt'),
    ]);
  return python;
}

export async function main() {
  const root = resolve(import.meta.dirname, '..');
  const source = join(root, 'Source');
  const files = [
    ...sourceFiles(source).filter((path) => !path.startsWith(join(source, 'Debug') + sep)),
    join(root, 'Index.html'),
  ];
  const characters = usedCharacters(files.map((path) => readFileSync(path, 'utf8')));
  const report = join(root, '.reports/fonts');
  mkdirSync(report, { recursive: true });
  const characterFile = join(report, 'characters.txt');
  writeFileSync(characterFile, characters.join(''), 'utf8');
  console.log(`Analyzed ${characters.length} unique characters from ${files.length} text files.`);

  const fonts = join(source, 'Assets/Fonts');
  const originals = join(fonts, 'Originals');
  if (!existsSync(originals)) {
    console.log('No font originals found. Add TTF/OTF files to Source/Assets/Fonts/Originals.');
    return;
  }
  // Prepare only the explicitly approved active faces.
  const inputs = ['Onest.ttf', 'Tinylorder.ttf', 'GreatVibes.ttf'].map((name) =>
    join(originals, name),
  );
  for (const input of inputs) {
    if (!existsSync(input)) throw new Error('Missing active font original: ' + input);
  }
  const licenses = join(fonts, 'LICENSES.md');
  if (!existsSync(licenses))
    throw new Error(
      'Font license review is required. Add Source/Assets/Fonts/LICENSES.md with the license and explicit permission to modify and redistribute each font.',
    );

  const python = ensureFontEnvironment(root);
  const prepared = join(fonts, 'Prepared');
  mkdirSync(prepared, { recursive: true });
  for (const input of inputs) {
    const output = join(prepared, fontOutputName(basename(input)));
    console.log(`Subset ${input} -> ${output}`);
    run(python, [join(root, 'Tools/Fonts.py'), input, output, characterFile]);
  }
  console.log('Originals were not modified. Review generated WOFF2 files before committing.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

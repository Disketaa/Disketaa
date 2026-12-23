import { readdirSync } from 'node:fs';
import { join } from 'node:path';
const roots = ['Source', 'Docs', 'Tools'];
const invalid = [];
function walk(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (!/^[A-Z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)*$/.test(entry.name)) invalid.push(path);
    if (entry.isDirectory()) walk(path);
  }
}
for (const root of roots) walk(root);
if (invalid.length) {
  console.error(invalid.join('\n'));
  process.exitCode = 1;
}

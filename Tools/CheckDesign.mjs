import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';

export function violations(css, source) {
  if (source.replaceAll('\\', '/').endsWith('/Tokens.css') || source === 'Tokens.css') return [];
  const problems = [];
  postcss.parse(css, { from: source }).walkDecls((decl) => {
    const raw = decl.value.replace(/var\(\s*--[\w-]+\s*\)/g, '');
    if (decl.prop.startsWith('--')) problems.push('Define custom properties in Tokens.css');
    if (/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i.test(raw))
      problems.push('Use a color token');
    if (
      /^(?:color|background(?:-color)?|border(?:-color)?|outline-color|text-decoration-color|fill|stroke)$/.test(
        decl.prop,
      ) &&
      /^\s*[a-z]+\s*$/i.test(raw) &&
      !/^(?:inherit|initial|unset|transparent|currentColor|none|auto|revert)$/i.test(raw.trim())
    )
      problems.push('Use a color token');
    if (
      /(?:^|[^\w-])-?(?:\d*\.\d+|\d+)(?:px|rem|em|vw|vh|dvw|dvh|svw|svh|ch|ex|pt|cm|mm|ms|s)\b/i.test(
        raw,
      )
    )
      problems.push('Use a dimension or motion token');
    if (
      /^(?:font(?:-family|-size|-weight)?|line-height|letter-spacing)$/.test(decl.prop) &&
      raw.trim() &&
      !/^(?:inherit|initial|unset|normal|0|auto)$/.test(raw.trim())
    )
      problems.push('Use a typography token');
  });
  return problems;
}
export function records(css, source) {
  const found = new Set();
  const context = (node) => {
    const parts = [];
    for (let p = node.parent; p && p.type !== 'root'; p = p.parent) {
      if (p.type === 'atrule')
        parts.unshift('@' + p.name + ' ' + p.params.trim().replace(/\s+/g, ' '));
      if (p.type === 'rule') parts.unshift(p.selector.trim().replace(/\s+/g, ' '));
    }
    return parts.join(' / ');
  };
  const ast = postcss.parse(css, { from: source });
  ast.walkRules((rule) => {
    const base = [context(rule), rule.selector.trim().replace(/\s+/g, ' ')]
      .filter(Boolean)
      .join(' / ');
    found.add(base + ' | SELECTOR');
  });
  ast.walkDecls((decl) => found.add(context(decl) + ' | ' + decl.prop));
  return [...found].sort();
}
export function registryViolations(css, source, allowed = []) {
  const approved = new Set(allowed);
  return records(css, source)
    .filter((entry) => !approved.has(entry))
    .map((entry) => 'Reuse existing styles or ask the user: ' + entry);
}
function cssFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const p = join(folder, entry.name);
    return entry.isDirectory() ? cssFiles(p) : entry.name.endsWith('.css') ? [p] : [];
  });
}
export function createRegistry() {
  return Object.fromEntries(
    cssFiles('Source/Styles').map((path) => [
      relative('.', path).replaceAll('\\', '/'),
      records(readFileSync(path, 'utf8'), path),
    ]),
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const allowed = JSON.parse(readFileSync('Docs/DesignRegistry.json', 'utf8'));
  let count = 0;
  for (const path of cssFiles('Source/Styles')) {
    const css = readFileSync(path, 'utf8'),
      key = relative('.', path).replaceAll('\\', '/');
    const problems = [
      ...violations(css, path),
      ...registryViolations(css, path, allowed[key] ?? []),
    ];
    for (const problem of problems) {
      console.error(path + ': ' + problem);
      count++;
    }
  }
  if (count) process.exitCode = 1;
  else console.log('Design tokens and approved registry verified');
}

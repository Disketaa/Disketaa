import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';
import ts from 'typescript';

const tokenSheet = (source) =>
  ['Source/Styles/Tokens.css', 'Tokens.css'].includes(source.replaceAll('\\', '/'));
const primitive = (name) => name.startsWith('--primitive-');
const uncomment = (value) => value.replace(/\/\*[\s\S]*?\*\//g, '');
const tokenNames = (value) =>
  [...uncomment(value).matchAll(/var\(\s*(--[\w-]+)\s*(?=[,)])/g)].map((match) => match[1]);
const withoutVars = (value) => uncomment(value).replace(/var\(\s*--[\w-]+\s*\)/g, '');

function context(node) {
  const parts = [];
  for (let p = node.parent; p && p.type !== 'root'; p = p.parent) {
    if (p.type === 'atrule')
      parts.unshift('@' + p.name + ' ' + p.params.trim().replace(/\s+/g, ' '));
    if (p.type === 'rule') parts.unshift(p.selector.trim().replace(/\s+/g, ' '));
  }
  return parts.join(' / ');
}
const propertyKey = (decl) => context(decl) + ' | ' + decl.prop;

// @font-face is a resource descriptor, not a component style. Only the exact
// approved local assets and their descriptors may bypass typography literal rules.
const fontSheet = 'Source/Styles/Fonts.css';
const approvedFaces = [
  ['Tinylorder', '400', 'Tinylorder.woff2', 'block'],
  ['Onest', '100 900', 'Onest.woff2', 'block'],
  ['Great Vibes', '400', 'GreatVibes.woff2', 'swap'],
];

function faceIdentity(rule, source) {
  if (
    source.replaceAll('\\', '/') !== fontSheet ||
    rule.parent?.type !== 'root' ||
    rule.params.trim()
  )
    return undefined;
  const declarations = rule.nodes.filter((node) => node.type !== 'comment');
  if (
    declarations.length !== 5 ||
    declarations.some((node) => node.type !== 'decl' || node.important)
  )
    return undefined;
  const properties = new Map(declarations.map((node) => [node.prop, node.value.trim()]));
  if (properties.size !== 5 || properties.get('font-style') !== 'normal') return undefined;
  const family = properties.get('font-family')?.replace(/^(["'])(.*)\1$/, '$2');
  const weight = properties.get('font-weight')?.replace(/\s+/g, ' ');
  const src = properties
    .get('src')
    ?.match(
      /^url\(\s*(["'])(\.\.\/Assets\/Fonts\/Prepared\/[A-Za-z]+\.woff2)\1\s*\)\s+format\(\s*(["'])woff2\3\s*\)$/,
    );
  return approvedFaces.find(
    ([name, range, file, display]) =>
      family === name &&
      weight === range &&
      properties.get('font-display') === display &&
      src?.[2] === '../Assets/Fonts/Prepared/' + file,
  )?.[2];
}

export function violations(css, source) {
  const problems = [];
  const ast = postcss.parse(css, { from: source });
  const accepted = new Set();
  const identities = new Set();
  ast.walkAtRules('font-face', (rule) => {
    const identity = faceIdentity(rule, source);
    if (!identity || identities.has(identity)) problems.push('Unapproved or duplicate @font-face');
    else {
      accepted.add(rule);
      identities.add(identity);
    }
  });
  if (source.replaceAll('\\', '/') === fontSheet && identities.size !== approvedFaces.length)
    problems.push('Missing approved local font-face');
  if (tokenSheet(source)) return problems;
  ast.walkDecls((decl) => {
    if (accepted.has(decl.parent)) return;
    const raw = withoutVars(decl.value);
    if (decl.prop.startsWith('--')) problems.push('Define custom properties in Tokens.css');
    if (
      /^transition(?:-property)?$/.test(decl.prop) &&
      /\b(?:color|background|fill|stroke|all)\b/.test(raw) &&
      !(
        source.replaceAll('\\', '/') === 'Source/Styles/Base.css' &&
        decl.parent?.type === 'rule' &&
        decl.parent.selector.trim() === '.motion-color'
      )
    )
      problems.push('Reuse the shared .motion-color utility for color-state transitions');

    if (/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\(/i.test(raw))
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
  const ast = postcss.parse(css, { from: source });
  ast.walkRules((rule) => {
    const base = [context(rule), rule.selector.trim().replace(/\s+/g, ' ')]
      .filter(Boolean)
      .join(' / ');
    found.add(base + ' | SELECTOR');
  });
  ast.walkDecls((decl) => found.add(propertyKey(decl)));
  return [...found].sort();
}

export function registryViolations(css, source, allowed = []) {
  const approved = new Set(allowed);
  return records(css, source)
    .filter((entry) => !approved.has(entry))
    .map((entry) => 'Reuse existing styles or ask the user: ' + entry);
}

// Nonzero structural CSS literals (ratios, percentages, angles, grid lines) must be
// individually justified by the existing property context. Zero is structural.
export function rawValueRecords(css, source) {
  if (tokenSheet(source)) return [];
  const found = new Set();
  postcss.parse(css, { from: source }).walkDecls((decl) => {
    const raw = withoutVars(decl.value)
      .replace(/var\(\s*--[\w-]+\s*,/g, '(')
      .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '');
    const numbers = [...raw.matchAll(/(?<![\w-])[-+]?(?:\d*\.\d+|\d+)(?:[a-z%]+)?(?![\w-])/gi)]
      .map((match) => match[0])
      .filter((value) => Number(value) !== 0);
    if (numbers.length) found.add(propertyKey(decl) + ' | ' + numbers.join(' '));
  });
  return [...found].sort();
}

function normalizedPrimitive(value) {
  const normalized = uncomment(value)
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\s*,\s*/g, ',');
  if (/^#[0-9a-f]{3,4}$/i.test(normalized))
    return '#' + [...normalized.slice(1).toLowerCase()].map((c) => c + c).join('');
  if (/^#[0-9a-f]{6,8}$/i.test(normalized)) return normalized.toLowerCase();
  const time = normalized.match(/^(-?(?:\d*\.\d+|\d+))(ms|s)$/);
  if (time) return Number(time[1]) * (time[2] === 's' ? 1000 : 1) + 'ms';
  const scalar = normalized.match(/^(-?(?:\d*\.\d+|\d+))([a-z%]*)$/i);
  return scalar ? Number(scalar[1]) + scalar[2].toLowerCase() : normalized;
}

function sourceUsage(code, path) {
  const found = new Set();
  let dynamic = false;
  const collect = (value) => {
    tokenNames(value).forEach((name) => found.add(name));
    if (/^--[\w-]+$/.test(value)) found.add(value);
  };
  if (path.endsWith('.html')) {
    tokenNames(code.replace(/<!--[\s\S]*?-->/g, '')).forEach((name) => found.add(name));
    return { found, dynamic };
  }
  const ast = ts.createSourceFile(path, code, ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isStringLiteralLike(node)) collect(node.text);
    if (ts.isTemplateExpression(node)) {
      const parts = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
      parts.forEach((part) => tokenNames(part).forEach((name) => found.add(name)));
      if (/var\([^)]*\$\{|--[\w-]*\$\{/.test(parts.join('${}'))) dynamic = true;
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      if (['getPropertyValue', 'setProperty', 'removeProperty'].includes(method)) {
        const name = node.arguments[0];
        if (name && !ts.isStringLiteralLike(name)) dynamic = true;
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  return { found, dynamic };
}

// The owner approved the production design. The existing registry protects
// structure; this fingerprint additionally protects values and cascade order.
// Ignore comments, source positions and outer formatting, not declaration values.
export function styleFingerprint(styles) {
  const records = Object.keys(styles)
    .filter((path) => !path.startsWith('Source/Debug/'))
    .sort()
    .map((path) => {
      const ast = postcss.parse(styles[path], { from: path });
      function serialize(node) {
        const children = node.nodes?.filter((child) => child.type !== 'comment').map(serialize);
        if (node.type === 'decl') return [node.type, node.prop, node.value, !!node.important];
        if (node.type === 'rule') return [node.type, node.selector, children];
        if (node.type === 'atrule') return [node.type, node.name, node.params, children ?? null];
        return [node.type, children];
      }
      return [path, serialize(ast)];
    });
  return createHash('sha256').update(JSON.stringify(records)).digest('hex');
}
export function designViolations(styles, sources, registry) {
  const problems = [];
  if (
    registry.$frozenStyleFingerprint !== undefined &&
    styleFingerprint(styles) !== registry.$frozenStyleFingerprint
  )
    problems.push(
      'Production design is frozen: obtain the owner’s approval before changing styles or design tokens.',
    );
  const definitions = new Map();
  const roots = new Set();
  const primitiveValues = new Map();
  const addRoots = (names, path) => {
    for (const name of names) {
      roots.add(name);
      if (primitive(name)) problems.push(path + ': Use a semantic token instead of ' + name);
    }
  };

  for (const [path, css] of Object.entries(styles)) {
    problems.push(...violations(css, path).map((problem) => path + ': ' + problem));
    problems.push(
      ...registryViolations(css, path, registry[path] ?? []).map((p) => path + ': ' + p),
    );
    const permittedRaw = new Set(registry.$rawValues?.[path] ?? []);
    for (const record of rawValueRecords(css, path))
      if (!permittedRaw.has(record)) problems.push(path + ': Unapproved raw value: ' + record);

    postcss.parse(css, { from: path }).walkDecls((decl) => {
      const names = tokenNames(decl.value);
      if (!tokenSheet(path) || !decl.prop.startsWith('--')) {
        addRoots(names, path);
        return;
      }
      const name = decl.prop;
      if (!definitions.has(name)) definitions.set(name, new Set());
      names.forEach((reference) => definitions.get(name).add(reference));

      if (primitive(name)) {
        if (names.some((reference) => !primitive(reference)))
          problems.push(name + ': Primitive cannot depend on a semantic token');
        const value = normalizedPrimitive(decl.value);
        const duplicate = primitiveValues.get(value);
        if (duplicate && duplicate !== name)
          problems.push(name + ': Duplicate primitive value shared with ' + duplicate);
        primitiveValues.set(value, name);
      } else {
        const residue = withoutVars(decl.value)
          .replace(/var\(\s*--[\w-]+\s*,/g, '(')
          .replace(/\bround\(\s*(?:up|down|nearest)\s*,/g, '(')
          .replace(/\b(?:calc|min|max|clamp|round)\(/g, '(')
          .replace(/[\s(),+*/-]|(?<![\d.])0(?![\d.])/g, '');
        if (!names.length || residue)
          problems.push(
            name +
              ': Semantic token must reference primitives or semantic tokens without raw literals',
          );
      }
    });
  }

  for (const role of registry.$typographyRoles ?? []) {
    for (const parameter of ['family', 'size', 'weight', 'line-height', 'letter-spacing']) {
      const token = '--text-' + role + '-' + parameter;
      if (!definitions.has(token)) problems.push('Missing typography role parameter ' + token);
    }
    if (!definitions.has('--font-' + role)) problems.push('Missing typography role --font-' + role);
  }

  for (const [path, code] of Object.entries(sources)) {
    const { found, dynamic } = sourceUsage(code, path);
    addRoots(found, path);
    const entries = registry.$dynamicReferences?.[path] ?? [];
    if (dynamic && !entries.length)
      problems.push(path + ': Register computed token references with a reason');
    if (entries.length && !dynamic)
      problems.push(path + ': Stale dynamic token reference registration');
    for (const entry of entries) {
      if (!entry?.reason?.trim() || !Array.isArray(entry.tokens) || !entry.tokens.length) {
        problems.push(path + ': Dynamic reference needs a reason and exact token names');
        continue;
      }
      addRoots(entry.tokens, path);
    }
  }
  for (const path of Object.keys(registry.$dynamicReferences ?? {}))
    if (!(path in sources)) problems.push(path + ': Dynamic token reference source is missing');

  for (const [name, references] of definitions)
    for (const reference of references)
      if (!definitions.has(reference)) problems.push(name + ': Undefined token ' + reference);
  for (const name of roots) if (!definitions.has(name)) problems.push('Undefined token ' + name);

  const visited = new Set();
  const visiting = new Set();
  function visit(name) {
    if (visiting.has(name)) {
      problems.push('Cyclic token dependency: ' + [...visiting, name].join(' -> '));
      return;
    }
    if (!definitions.has(name) || visited.has(name)) return;
    visiting.add(name);
    definitions.get(name).forEach(visit);
    visiting.delete(name);
    visited.add(name);
  }
  // Start with actual consumers, then inspect even unreachable subgraphs for cycles.
  roots.forEach(visit);
  const used = new Set(visited);
  for (const name of definitions.keys()) {
    if (!used.has(name)) problems.push('Unused token ' + name);
    visit(name);
  }
  return problems;
}

function files(folder, extensions) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const p = join(folder, entry.name);
    return entry.isDirectory() ? files(p, extensions) : extensions.test(entry.name) ? [p] : [];
  });
}
function readSources(paths) {
  return Object.fromEntries(
    paths.map((path) => [relative('.', path).replaceAll('\\', '/'), readFileSync(path, 'utf8')]),
  );
}
export function createRegistry() {
  return Object.fromEntries(
    Object.entries(readSources(files('Source', /\.css$/))).map(([path, css]) => [
      path,
      records(css, path),
    ]),
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const allowed = JSON.parse(readFileSync('Docs/DesignRegistry.json', 'utf8'));
  const styles = readSources(files('Source', /\.css$/));
  const sources = readSources(['Index.html', ...files('Source', /\.[jt]sx?$/)]);
  const problems = designViolations(styles, sources, allowed);
  if (!/^[a-f0-9]{64}$/.test(allowed.$frozenStyleFingerprint ?? ''))
    problems.push('Missing approved production design fingerprint. Ask the owner.');
  for (const problem of problems) console.error(problem);
  if (problems.length) process.exitCode = 1;
  else console.log('Design token graph, usage and approved registry verified');
}

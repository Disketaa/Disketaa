export const colorTokens = [
  { name: '--color-accent', label: 'Accent' },
  { name: '--color-background', label: 'Background' },
  { name: '--color-foreground', label: 'Foreground' },
  { name: '--color-muted', label: 'Muted' },
  { name: '--color-text-secondary', label: 'Secondary text' },
  { name: '--color-divider', label: 'Divider' },
  { name: '--color-mask-opaque', label: 'Mask' },
  { name: '--color-media-placeholder', label: 'Media placeholder' },
] as const;

export type ColorToken = (typeof colorTokens)[number]['name'];
export type ColorSelection = Partial<Record<ColorToken, string>>;
export type ColorValues = Record<ColorToken, string>;

function normalizedHex(value: string): string | null {
  const digits = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value.trim())?.[1];
  if (!digits) return null;
  const expanded = digits.length === 3 ? digits.replace(/([\da-f])/gi, '$1$1') : digits;
  return `#${expanded.toLowerCase()}`;
}

export function normalizeColor(value: string): string {
  const normalized = normalizedHex(value);
  if (!normalized) throw new Error(`Unsupported color value: ${value}`);
  return normalized;
}

export function resolveColor(
  computed: Pick<CSSStyleDeclaration, 'getPropertyValue'>,
  name: string,
): string {
  const visited = new Set<string>();
  let current = name;
  for (let depth = 0; depth < 10; depth += 1) {
    if (visited.has(current)) break;
    visited.add(current);
    const value = computed.getPropertyValue(current).trim();
    const reference = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value)?.[1];
    if (!reference) return normalizeColor(value);
    current = reference;
  }
  throw new Error(`Could not resolve color token: ${name}`);
}

export function createColorTokenScope<Token extends string>(
  root: HTMLElement,
  names: readonly Token[],
) {
  const style = root.style;
  const computed = getComputedStyle(root);
  const baseline = new Map<string, string>();
  const current = new Map<string, string>();
  const original = new Map<string, { value: string; priority: string }>();

  for (const name of names) {
    const value = resolveColor(computed, name);
    baseline.set(name, value);
    current.set(name, value);
    original.set(name, {
      value: style.getPropertyValue(name),
      priority: style.getPropertyPriority(name),
    });
  }

  function restore(name: string) {
    const previous = original.get(name);
    if (!previous) return;
    if (previous.value) style.setProperty(name, previous.value, previous.priority);
    else style.removeProperty(name);
  }

  function values(): Record<Token, string> {
    return Object.fromEntries(
      names.map((name) => [name, current.get(name) ?? baseline.get(name) ?? '']),
    ) as Record<Token, string>;
  }

  function apply(selection: Partial<Record<Token, string>>) {
    for (const name of names) {
      const value = selection[name];
      if (value) {
        const normalized = normalizeColor(value);
        style.setProperty(name, normalized);
        current.set(name, normalized);
      } else {
        restore(name);
        current.set(name, baseline.get(name) ?? '');
      }
    }
  }

  function reset() {
    for (const name of names) {
      restore(name);
      current.set(name, baseline.get(name) ?? '');
    }
  }

  return {
    values,
    apply,
    reset,
    css(selection: Partial<Record<Token, string>>) {
      const properties = names.flatMap((name) => {
        const value = selection[name];
        return value ? [`  ${name}: ${normalizeColor(value)};`] : [];
      });
      return [':root {', ...properties, '}'].join('\n');
    },
  };
}

export function createColorTokens() {
  return createColorTokenScope(
    document.documentElement,
    colorTokens.map(({ name }) => name),
  );
}

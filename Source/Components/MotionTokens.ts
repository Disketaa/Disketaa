/** Resolve CSS duration values shared by native animation controllers. */
export function milliseconds(value: string): number {
  const normalized = value.trim();
  if (normalized.endsWith('ms')) return Number.parseFloat(normalized);
  if (normalized.endsWith('s')) return Number.parseFloat(normalized) * 1000;
  return 0;
}

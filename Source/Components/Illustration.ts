import { readFileSync } from 'node:fs';
import type { Illustration } from '../Content/Portfolio.ts';
export function renderIllustration(illustration: Illustration): string {
  return readFileSync(new URL('../Assets/' + illustration.file + '.svg', import.meta.url), 'utf8');
}

import { sectionByPath } from '../src/lib/sections';
import type { Section } from '../src/lib/types';

export function section(path: string): Section {
  const s = sectionByPath(path);
  if (!s) throw new Error(path);
  return s;
}

import type { Part } from './shapes';

export const pathOf = (p: Part): string => (typeof p === 'string' ? p : p[0]);
export const ruleOf = (p: Part): 'evenodd' | 'nonzero' =>
  typeof p === 'string' ? 'nonzero' : 'evenodd';

/** Safe SVG id from React's `useId` (it has colons, which break `url(#...)` on native). */
export const cleanId = (raw: string): string => raw.replace(/[^a-zA-Z0-9]/g, '');

/** ViewBox shared by both families: the 48 grid plus room for strokes and outer dots. */
export const VIEWBOX = '-3 -3 54 54';

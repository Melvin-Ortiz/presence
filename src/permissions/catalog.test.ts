/// <reference types="node" />
// Node types only in this test: it reads docs/03 from disk.
import { readFileSync } from 'fs';
import { join } from 'path';

import { PERMISSION_ORDER, PERMISSIONS, permissionsFor } from './catalog';
import { MANUFACTURER_GUIDES } from './manufacturers';

// docs/03-permisos.md is the source of truth; ignore markdown bold markers when comparing.
const doc = readFileSync(join(__dirname, '../../docs/03-permisos.md'), 'utf8').replace(/\*\*/g, '');

describe('permission catalog', () => {
  it.each(Object.values(PERMISSIONS))('$id copies its texts from docs/03', (entry) => {
    expect(doc).toContain(`Título: ${entry.title}`);
    expect(doc).toContain(`Qué es: ${entry.what}`);
    expect(doc).toContain(`Para qué: ${entry.why}`);
    expect(doc).toContain(`Si no lo das: ${entry.ifDenied}`);
    if (entry.how?.android) expect(doc).toContain(`Cómo (Android): ${entry.how.android}`);
    if (entry.how?.ios) expect(doc).toContain(`Cómo (iPhone): ${entry.how.ios}`);
  });

  it('lists every permission once, in the docs/03 order', () => {
    expect(new Set(PERMISSION_ORDER).size).toBe(PERMISSION_ORDER.length);
    expect([...PERMISSION_ORDER].sort()).toEqual(Object.keys(PERMISSIONS).sort());
    const positions = PERMISSION_ORDER.map((id) => doc.indexOf(`Título: ${PERMISSIONS[id].title}`));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('filters by platform', () => {
    const android = permissionsFor('android').map((p) => p.id);
    const ios = permissionsFor('ios').map((p) => p.id);
    expect(android).toContain('battery');
    expect(android).not.toContain('background_refresh');
    expect(ios).toContain('background_refresh');
    expect(ios).not.toContain('battery');
    expect(android[0]).toBe('location_foreground');
  });

  it('only location is required', () => {
    const required = Object.values(PERMISSIONS)
      .filter((p) => p.requirement === 'required')
      .map((p) => p.id);
    expect(required).toEqual(['location_foreground', 'location_background']);
  });

  it.each(Object.values(MANUFACTURER_GUIDES))('$id battery steps match docs/03', (guide) => {
    guide.steps.forEach((step, i) => expect(doc).toContain(`${i + 1}. ${step}`));
  });
});

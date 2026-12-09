import {
  buildProblemReport,
  buildReport,
  diagnosticHealth,
  type DiagnosticInfo,
} from './diagnostics';
import { formatCheckTime, lastCheck, saveLastCheck, updateView } from './update-state';

function memory() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}

describe('updateView', () => {
  it('never offers an action while busy and retries after failures', () => {
    expect(updateView('checking').busy).toBe(true);
    expect(updateView('offline').action?.kind).toBe('retry');
    expect(updateView('error').message).toBe('No pudimos comprobar si hay actualizaciones.');
    expect(updateView('available', '2.2.1').message).toContain('2.2.1');
    expect(updateView('ready').action?.kind).toBe('install');
    expect(updateView('disabled').action).toBeNull();
    expect(updateView('upToDate').badge).toBe('Estás al día');
  });
});

describe('last check', () => {
  it('keeps the latest of the saved and the service time', () => {
    const s = memory();
    expect(lastCheck(null, s)).toBeNull();
    saveLastCheck(new Date(2026, 11, 8, 10), s);
    expect(lastCheck(new Date(2026, 11, 8, 9), s)?.getHours()).toBe(10);
    expect(lastCheck(new Date(2026, 11, 8, 11), s)?.getHours()).toBe(11);
  });
  it('formats it', () => {
    const now = new Date(2026, 11, 8, 16, 30);
    expect(formatCheckTime(new Date(2026, 11, 8, 16, 20), now)).toBe('hoy, 16:20');
    expect(formatCheckTime(new Date(2026, 11, 7, 9, 5), now)).toBe('ayer, 09:05');
    expect(formatCheckTime(new Date(2026, 11, 3, 18, 40), now)).toBe('3 dic, 18:40');
  });
});

describe('diagnostic report', () => {
  const info: DiagnosticInfo = {
    appVersion: '2.2.0',
    releaseId: '2.2.1',
    build: '42',
    runtime: '2.2.0',
    channel: 'production',
    updateId: 'abcd1234',
    platform: 'android',
    osVersion: '14',
    device: 'Xiaomi 2201117TY',
    online: true,
    permissions: [{ id: 'notifications', label: 'Avisos de mensajes', state: 'denied' }],
    lastUpload: new Date(Date.UTC(2026, 11, 8, 12, 0, 0)),
    queued: 3,
    paused: false,
    sharingMode: 'normal',
    generatedAt: new Date(Date.UTC(2026, 11, 8, 12, 5, 0)),
  };
  it('contains the technical summary and nothing else', () => {
    const r = buildReport(info);
    expect(r).toContain('Versión: 2.2.0 (novedades 2.2.1)');
    expect(r).toContain('- Avisos de mensajes: desactivado');
    expect(r).toContain('Última subida: 2026-12-08T12:00:00Z');
    expect(r).not.toMatch(/lat|lng|longitude|token|@/i);
  });
  it('attaches diagnostics only when asked', () => {
    expect(buildProblemReport('chat', '  No llegan mensajes ', null)).toBe(
      'Problema en Presence · Chats\n\nNo llegan mensajes',
    );
    expect(buildProblemReport('map', 'x', 'DIAG')).toContain('———\nDIAG');
  });
  it('adds how often it happens, but not to suggestions', () => {
    expect(buildProblemReport('map', 'x', null, 'sometimes')).toBe(
      'Problema en Presence · Mapa y ubicación\n\nx\n\nFrecuencia: A veces',
    );
    expect(buildProblemReport('idea', 'Modo noche', null, 'always')).toBe(
      'Sugerencia para Presence\n\nModo noche',
    );
  });
  it('sums up health per area', () => {
    const now = new Date(Date.UTC(2026, 11, 8, 12, 30, 0));
    const by = (list: ReturnType<typeof diagnosticHealth>) =>
      Object.fromEntries(list.map((a) => [a.id, a]));
    const base = by(diagnosticHealth(info, ['notifications'], now));
    expect(base.connection).toMatchObject({ value: 'En línea', status: 'ok' });
    expect(base.permissions).toMatchObject({ value: '0 de 1', status: 'warn' });
    expect(base.location).toMatchObject({ value: '3 en espera', status: 'warn' });
    expect(base.app.value).toBe('v2.2.1');
    const late = by(diagnosticHealth({ ...info, queued: 0 }, [], now));
    expect(late.location).toMatchObject({ value: 'Atrasada', status: 'warn' });
    expect(late.permissions.status).toBe('ok');
    const fresh = by(diagnosticHealth({ ...info, queued: 0 }, [], info.generatedAt));
    expect(fresh.location).toMatchObject({ value: 'Al día', status: 'ok' });
    const paused = by(diagnosticHealth({ ...info, paused: true }, [], now));
    expect(paused.location).toMatchObject({ value: 'En pausa', status: 'neutral' });
  });
});

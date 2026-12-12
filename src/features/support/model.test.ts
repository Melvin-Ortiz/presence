import type { DiagnosticInfo } from '@/features/about/diagnostics';

import {
  PROGRESS_STEPS,
  progressIndex,
  deviceFromDiagnostics,
  hoursText,
  needsMyAttention,
  responsePromise,
  supportErrorMessage,
  ticketNumber,
} from './model';

const info: DiagnosticInfo = {
  appVersion: '2.4.0',
  releaseId: '2.4.0-3',
  build: '42',
  runtime: '2.4.0',
  channel: 'production',
  updateId: 'abcd1234',
  platform: 'Android',
  osVersion: '14',
  device: 'Google Pixel 8',
  online: true,
  permissions: [
    { id: 'location' as never, label: 'Ubicación', state: 'granted' },
    { id: 'background' as never, label: 'Siempre', state: undefined },
  ],
  lastUpload: new Date('2026-12-11T10:00:00Z'),
  queued: 2,
  paused: false,
  sharingMode: 'normal',
  generatedAt: new Date('2026-12-11T10:05:00Z'),
};

describe('support model', () => {
  it('promises the SLA of the category', () => {
    expect(responsePromise('map')).toBe('Respuesta en menos de 24 horas');
    expect(responsePromise('chat')).toBe('Respuesta en menos de 2 días');
    expect(responsePromise('idea')).toBe('Respuesta en menos de 7 días');
    expect(hoursText(4)).toBe('4 horas');
  });

  it('attaches only device details, as a flat object', () => {
    const d = deviceFromDiagnostics(info, 'es-CO');
    expect(d).toMatchObject({
      app_version: '2.4.0',
      platform: 'Android',
      device: 'Google Pixel 8',
      permissions: { location: 'granted', background: 'unknown' },
      last_upload: '2026-12-11T10:00:00.000Z',
      locale: 'es-CO',
    });
    expect(Object.keys(d)).not.toEqual(expect.arrayContaining(['lat']));
    expect(JSON.stringify(d)).not.toMatch(/"(lat|lng|email|display_name)"/);
  });

  it('labels and messages', () => {
    expect(ticketNumber(1042)).toBe('#1042');
    expect(needsMyAttention({ status: 'waiting' })).toBe(true);
    expect(needsMyAttention({ status: 'open' })).toBe(false);
    expect(supportErrorMessage({ message: 'rate_limited' })).toBe(
      'Ya enviaste varias hoy. Prueba mañana.',
    );
    expect(supportErrorMessage(new Error('boom'))).toBeNull();
  });
});

describe('ticket progress', () => {
  it('maps each status to its step', () => {
    expect(progressIndex('open')).toBe(0);
    expect(progressIndex('waiting')).toBe(1);
    expect(progressIndex('resolved')).toBe(2);
    expect(progressIndex('closed')).toBe(2);
    expect(PROGRESS_STEPS).toHaveLength(3);
  });
});

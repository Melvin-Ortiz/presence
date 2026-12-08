import type { MapMember } from './model';
import {
  batteryChip,
  mapLink,
  shareMessage,
  shortAgo,
  membersLabel,
  levelForHeight,
  nearestSnap,
  pendingLabel,
  presenceOf,
  sharingLabel,
  sheetSnaps,
  updatedLabel,
} from './presentation';

const now = new Date('2026-12-08T12:00:00Z');
const member = (over: Partial<MapMember> = {}): MapMember =>
  ({
    user_id: 'u1',
    display_name: 'Ana',
    avatar_url: null,
    avatar_emoji: null,
    status_text: null,
    color: '#4F46E5',
    sharing_paused_until: null,
    permission_status: null,
    location: {
      user_id: 'u1',
      lat: 18.48,
      lng: -69.95,
      accuracy_m: 5,
      speed_mps: 0,
      heading: null,
      battery_level: 0.83,
      is_charging: false,
      activity: null,
      recorded_at: '2026-12-08T11:59:40Z',
      updated_at: '2026-12-08T11:59:40Z',
    },
    ...over,
  }) as MapMember;

describe('map presentation', () => {
  it('counts members and who shares', () => {
    expect(membersLabel(1)).toBe('1 miembro');
    expect(membersLabel(4)).toBe('4 miembros');
    expect(sharingLabel([member()], now)).toBe('Comparte su ubicación');
    expect(sharingLabel([member(), member({ location: null })], now)).toBe(
      '1 de 2 comparten su ubicación',
    );
    expect(sharingLabel([member({ location: null })], now)).toBe(
      'Nadie comparte su ubicación ahora',
    );
    expect(pendingLabel(1)).toBe('1 ubicación pendiente');
    expect(pendingLabel(3)).toBe('3 ubicaciones pendientes');
  });

  it('describes presence with words, not only color', () => {
    expect(presenceOf(member(), now)).toEqual({ label: 'En línea', tone: 'ok' });
    expect(presenceOf(member({ sharing_paused_until: 'infinity' }), now).label).toBe('En pausa');
    expect(presenceOf(member({ location: null }), now).label).toBe('Sin ubicación');
    const old = member();
    old.location!.recorded_at = '2026-12-08T11:40:00Z';
    expect(presenceOf(old, now)).toEqual({ label: 'Hace 20 min', tone: 'warn' });
    expect(updatedLabel(member(), now)).toBe('Actualizado ahora');
    expect(updatedLabel(old, now)).toBe('Actualizado hace 20 min');
  });

  it('shows battery with an icon that matches the level', () => {
    expect(batteryChip(0.83, false)).toEqual({ label: '83 %', icon: 'battery-full-outline' });
    expect(batteryChip(0.4, false).icon).toBe('battery-half-outline');
    expect(batteryChip(0.1, false).icon).toBe('battery-dead-outline');
    expect(batteryChip(0.5, true).icon).toBe('battery-charging-outline');
    expect(batteryChip(null, null).label).toBe('Sin datos');
  });

  it('never grows the sheet past its content', () => {
    // One member: the list is short, so there is no empty full-screen level.
    const small = sheetSnaps({ screen: 640, topInset: 24, bottomInset: 24, peek: 200, list: 90 });
    expect(small.snaps).toEqual([224, 314]);
    // Many members: three levels, capped below the header.
    const big = sheetSnaps({ screen: 932, topInset: 59, bottomInset: 34, peek: 220, list: 900 });
    expect(big.snaps).toEqual([254, 541, big.max]);
    expect(big.max).toBe(932 - 59 - 72);
  });

  it('snaps to the nearest level, following a fling', () => {
    const snaps = [220, 500, 800];
    expect(nearestSnap(300, 0, snaps)).toBe(220);
    expect(nearestSnap(300, -2000, snaps)).toBe(500);
    expect(nearestSnap(700, 0, snaps)).toBe(800);
    expect(nearestSnap(700, 3000, snaps)).toBe(220);
  });
});

describe('shortAgo / share', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  it('says Ahora for fresh points and capitalizes older ones', () => {
    expect(shortAgo('2026-12-07T11:59:50Z', now)).toBe('Ahora');
    expect(shortAgo('2026-12-07T11:58:00Z', now)).toMatch(/^Hace 2 min/);
    expect(shortAgo(null, now)).toBeNull();
  });
  it('builds a map link and a share message', () => {
    expect(mapLink(4.6, -74.08)).toBe(
      'https://www.openstreetmap.org/?mlat=4.60000&mlon=-74.08000#map=17/4.60000/-74.08000',
    );
    expect(shareMessage(4.6, -74.08, 'Calle 85')).toMatch(/^Estoy cerca de Calle 85\. https/);
    expect(shareMessage(4.6, -74.08, null)).toMatch(/^Esta es mi ubicación\. https/);
  });
});

describe('levelForHeight', () => {
  const snaps = [220, 500, 800];
  it('maps a settled height to its snap', () => {
    expect(levelForHeight(220, snaps)).toBe(0);
    expect(levelForHeight(500, snaps)).toBe(1);
    expect(levelForHeight(800, snaps)).toBe(2);
  });
  it('uses the closest snap when the sheet was re-measured mid-drag', () => {
    expect(levelForHeight(480, snaps)).toBe(1);
    expect(levelForHeight(900, snaps)).toBe(2);
    expect(levelForHeight(100, snaps)).toBe(0);
  });
});

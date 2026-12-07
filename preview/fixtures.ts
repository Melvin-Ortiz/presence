// Realistic sample data for the design preview only (never bundled in the app).
import type { QueryClient } from '@tanstack/react-query';

import { chatKeys } from '@/features/chat/api';
import { mapKeys } from '@/features/map/api';
import type { MapMember } from '@/features/map/model';
import { queryKeys } from '@/lib/query';
import type { CircleMember, Profile } from '@/lib/types';
import { PERMISSION_ORDER } from '@/permissions/catalog';

export const ME = '00000000-0000-4000-8000-000000000001';
export const CIRCLE = 'c0000000-0000-4000-8000-000000000001';

const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

const people = [
  {
    id: ME,
    name: 'Cysero Ortiz',
    color: '#4F46E5',
    status: 'En la oficina',
    lat: 4.657,
    lng: -74.066,
    bat: 0.82,
    min: 0,
  },
  {
    id: 'u2',
    name: 'Valentina Ríos',
    color: '#DB2777',
    status: null,
    lat: 4.668,
    lng: -74.075,
    bat: 0.41,
    min: 1,
  },
  {
    id: 'u3',
    name: 'Mateo Gómez',
    color: '#059669',
    status: 'Entrenando 🏃',
    lat: 4.649,
    lng: -74.058,
    bat: 0.17,
    min: 3,
  },
  {
    id: 'u4',
    name: 'Lucía Fernández',
    color: '#D97706',
    status: null,
    lat: 4.673,
    lng: -74.061,
    bat: 0.93,
    min: 42,
  },
];

export const profile: Profile = {
  id: ME,
  display_name: 'Cysero Ortiz',
  avatar_url: null,
  avatar_emoji: null,
  status_text: 'En la oficina',
  color: '#4F46E5',
  sharing_paused_until: null,
  permission_status: {},
};

export function seed(client: QueryClient) {
  client.setQueryData(queryKeys.circles, [
    { id: CIRCLE, name: 'Familia 🏡' },
    { id: 'c2', name: 'Trabajo' },
  ]);
  const members = people.map((p) => ({
    user_id: p.id,
    display_name: p.name,
    avatar_url: null,
    avatar_emoji: p.id === 'u3' ? '🦊' : null,
    status_text: p.status,
    color: p.color,
    sharing_paused_until: null,
    permission_status: null,
  })) satisfies Omit<MapMember, 'location'>[];
  client.setQueryData(mapKeys.members(CIRCLE), members);
  client.setQueryData(
    [...mapKeys.locations(CIRCLE), people.map((p) => p.id).join(',')],
    people.map((p) => ({
      user_id: p.id,
      lat: p.lat,
      lng: p.lng,
      accuracy_m: 8,
      speed_mps: p.id === 'u3' ? 3.2 : 0,
      battery_level: p.bat,
      is_charging: p.id === 'u4',
      recorded_at: ago(p.min),
    })),
  );
  client.setQueryData(chatKeys.list, []);
  client.setQueryData(['pending-locations'], 0);
  client.setQueryData(queryKeys.profile(ME), profile);
  client.setQueryData(['my-email', ME], 'cysero.ortiz@gmail.com');
  // `?perm=mixed` leaves permissions to the stub so first-run states can be previewed.
  if (!(typeof window !== 'undefined' && window.location.search.includes('perm=mixed'))) {
    client.setQueryData(
      queryKeys.permissions,
      Object.fromEntries(PERMISSION_ORDER.map((id) => [id, 'granted'])),
    );
  }
  client.setQueryData(queryKeys.circle(CIRCLE), { id: CIRCLE, name: 'Familia 🏡' });
  client.setQueryData(
    queryKeys.members(CIRCLE),
    people.map((p, i) => ({
      user_id: p.id,
      role: i === 0 ? 'admin' : 'member',
      joined_at: ago(60 * 24 * (30 - i * 5)),
      profile: {
        id: p.id,
        display_name: p.name,
        avatar_url: null,
        avatar_emoji: p.id === 'u3' ? '🦊' : null,
        color: p.color,
      },
    })) satisfies CircleMember[],
  );
  client.setQueryData(['circle-invite', CIRCLE], {
    code: 'K7QP2X',
    expires_at: new Date(Date.now() + 47 * 3600_000).toISOString(),
  });
}

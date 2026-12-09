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
export const CHAT = 'd0000000-0000-4000-8000-000000000001';
export const DM = 'd0000000-0000-4000-8000-000000000002';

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
  // `?empty=1` previews the empty states: no circles, chats or people to pick.
  const empty = typeof window !== 'undefined' && window.location.search.includes('empty=1');
  seedAll(client);
  if (empty) {
    client.setQueryData(queryKeys.circles, []);
    client.setQueryData(chatKeys.list, []);
    client.setQueryData(['circle-mates', ME], []);
  }
  // `?fail=offline` (or server, permission) previews the load-error states.
  const fail = typeof window !== 'undefined' && /fail=(\w+)/.exec(window.location.search)?.[1];
  if (fail) {
    const error =
      {
        offline: new TypeError('Network request failed'),
        server: Object.assign(new Error('upstream'), { status: 503 }),
        permission: new Error('permission denied for table circles'),
      }[fail] ?? new Error('boom');
    for (const key of [queryKeys.circles, chatKeys.list, ['circle-mates', ME]]) {
      client.removeQueries({ queryKey: key, exact: true });
      client
        .getQueryCache()
        .build(client, { queryKey: key })
        .setState({ status: 'error', error, fetchStatus: 'idle', data: undefined });
    }
  }
}

function seedAll(client: QueryClient) {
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
  client.setQueryData(chatKeys.list, conversations);
  client.setQueryData(chatKeys.messages(CHAT), messages);
  client.setQueryData(chatKeys.reactions(CHAT), [
    { message_id: 'm3', user_id: 'u2', emoji: '❤️' },
    { message_id: 'm3', user_id: 'u3', emoji: '❤️' },
    { message_id: 'm5', user_id: ME, emoji: '👍' },
  ]);
  client.setQueryData(
    chatKeys.members(CHAT),
    people.map((p) => ({
      user_id: p.id,
      last_read_at: ago(p.id === 'u4' ? 30 : 0),
      muted: false,
      profile: {
        display_name: p.name,
        avatar_url: null,
        avatar_emoji: p.id === 'u3' ? '🦊' : null,
        color: p.color,
      },
    })),
  );
  // Chat photos: gradient placeholders standing in for signed URLs.
  const hues = ['#F59E0B', '#6366F1', '#10B981', '#EC4899', '#0EA5E9', '#8B5CF6', '#F43F5E'];
  const shots = Array.from({ length: 14 }, (_, i) => {
    const sender = ['u2', ME, 'u3', 'u2', 'u4'][i % 5];
    const path = `${CHAT}/${sender}-${i}.jpg`;
    const a = hues[i % hues.length];
    const b = hues[(i + 3) % hues.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/><circle cx="${80 + ((i * 37) % 140)}" cy="${90 + ((i * 53) % 120)}" r="46" fill="#fff" opacity=".35"/></svg>`;
    client.setQueryData(chatKeys.media(path), `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
    return {
      id: `p${i}`,
      conversation_id: CHAT,
      sender_id: sender,
      kind: 'image' as const,
      body: null,
      payload: { path, width: 1200, height: 1200 },
      created_at: ago(i < 6 ? i * 600 + 30 : 60 * 24 * (20 + i * 3)),
      deleted_at: null,
      reply_to: null,
    };
  });
  client.setQueryData(chatKeys.photos(CHAT), { pages: [shots], pageParams: [undefined] });
  client.setQueryData(['ntfy-topic'], 'presence-7f3k9q2m8x');
  const fam = { id: CIRCLE, name: 'Familia 🏡' };
  const work = { id: 'c2', name: 'Trabajo' };
  client.setQueryData(
    ['circle-mates', ME],
    [
      ...people.slice(1).map((p) => ({
        user_id: p.id,
        display_name: p.name,
        avatar_url: null,
        avatar_emoji: p.id === 'u3' ? '🦊' : null,
        color: p.color,
        status_text: p.status,
        circles: p.id === 'u3' ? [fam, work] : [fam],
      })),
      {
        user_id: 'u5',
        display_name: 'Andrés Castro',
        avatar_url: null,
        avatar_emoji: null,
        color: '#0891B2',
        status_text: null,
        circles: [work],
      },
      {
        user_id: 'u6',
        display_name: 'Sofía Herrera',
        avatar_url: null,
        avatar_emoji: '🐼',
        color: '#7C3AED',
        status_text: 'En reunión',
        circles: [work],
      },
    ].sort((a, b) => a.display_name.localeCompare(b.display_name, 'es')),
  );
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
  client.setQueryData(queryKeys.circle(CIRCLE), {
    id: CIRCLE,
    name: 'Familia 🏡',
    created_at: ago(60 * 24 * 40),
  });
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
  client.setQueryData(
    queryKeys.members('c2'),
    [people[0], people[2]].map((p, i) => ({
      user_id: p.id,
      role: i === 0 ? 'member' : 'admin',
      joined_at: ago(60 * 24 * 10),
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

const conversations = [
  {
    id: CHAT,
    kind: 'circle' as const,
    title: null,
    circle_id: CIRCLE,
    circle_name: 'Familia 🏡',
    last_message_at: ago(2),
    last_body: '¡Ya casi llego! Pidan sin mí 🍕',
    last_kind: 'text',
    last_sender: 'u3',
    unread_count: 3,
    member_ids: ['u2', 'u3', 'u4'],
    member_names: ['Valentina Ríos', 'Mateo Gómez', 'Lucía Fernández'],
  },
  {
    id: DM,
    kind: 'direct' as const,
    title: null,
    circle_id: null,
    circle_name: null,
    last_message_at: ago(48),
    last_body: null,
    last_kind: 'location',
    last_sender: ME,
    unread_count: 0,
    member_ids: ['u2'],
    member_names: ['Valentina Ríos'],
  },
  {
    id: 'd3',
    kind: 'group' as const,
    title: 'Fútbol del jueves ⚽',
    circle_id: null,
    circle_name: null,
    last_message_at: ago(60 * 26),
    last_body: 'Cancha 3 a las 7',
    last_kind: 'text',
    last_sender: 'u4',
    unread_count: 0,
    member_ids: ['u3', 'u4'],
    member_names: ['Mateo Gómez', 'Lucía Fernández'],
  },
];

const msg = (id: string, sender: string, min: number, body: string | null, extra = {}) => ({
  id,
  conversation_id: CHAT,
  sender_id: sender,
  kind: 'text' as 'text' | 'location' | 'image',
  body,
  payload: null as null | { lat: number; lng: number; accuracy_m: number },
  created_at: ago(min),
  deleted_at: null,
  reply_to: null as string | null,
  ...extra,
});

// Newest first, as fetchMessages returns them.
const messages = [
  msg('m8', ME, 1, null, {
    kind: 'audio',
    payload: { path: `${CHAT}/${ME}-8.m4a`, duration_ms: 7400, waveform: [] },
  }),
  msg('m7', 'u2', 1, null, {
    kind: 'audio',
    payload: { path: `${CHAT}/u2-7.m4a`, duration_ms: 23_000, waveform: [] },
  }),
  msg('m6', 'u3', 2, '¡Ya casi llego! Pidan sin mí 🍕'),
  msg('m5', 'u2', 12, 'Perfecto, te veo en el mapa', { reply_to: 'm4' }),
  msg('m4', ME, 30, null, {
    kind: 'location',
    payload: { lat: 4.657, lng: -74.066, accuracy_m: 8 },
  }),
  msg('m3', 'u4', 62, '¡Hice arepas para todos! 🫓'),
  msg('m2', ME, 90, 'Yo salgo de la oficina a las 6'),
  msg('m1', 'u2', 95, '¿Quién llega primero a casa hoy?'),
];

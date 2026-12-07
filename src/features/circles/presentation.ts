// Pure texts for the circle detail screen (docs/10, "Rediseño del detalle de círculo"). Tested.
import type { CircleMember } from '@/lib/types';

export function peopleLabel(n: number): string {
  return n === 1 ? '1 persona' : `${n} personas`;
}

/** Time left on an invite, or null once it has expired (never shown as active then). */
export function inviteExpiry(expiresAt: string, now = new Date()): string | null {
  const ms = new Date(expiresAt).getTime() - now.getTime();
  if (ms <= 0) return null;
  const minutes = Math.ceil(ms / 60_000);
  if (minutes < 60) return `Caduca en ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `Caduca en ${hours} h`;
}

export function joinedLabel(joinedAt: string, now = new Date()): string {
  const d = new Date(joinedAt);
  const sameYear = d.getFullYear() === now.getFullYear();
  const date = d.toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  return `Se unió el ${date}`;
}

/**
 * What leaving really does, mirroring private.after_circle_member_deleted: the last member
 * deletes the circle; the last admin hands it to the longest-standing member.
 */
export function leaveConsequence(members: readonly CircleMember[], me: string): string {
  const base =
    'Dejarás de ver la ubicación de sus miembros y ellos dejarán de ver la tuya. También saldrás de su chat.';
  const others = members.filter((m) => m.user_id !== me);
  if (others.length === 0) {
    return `${base} Como eres la única persona, el círculo y su chat se eliminarán.`;
  }
  const iAmAdmin = members.some((m) => m.user_id === me && m.role === 'admin');
  const otherAdmin = others.some((m) => m.role === 'admin');
  if (iAmAdmin && !otherAdmin) {
    const heir = [...others].sort(
      (a, b) => a.joined_at.localeCompare(b.joined_at) || a.user_id.localeCompare(b.user_id),
    )[0];
    const name = heir.profile?.display_name ?? 'el miembro más antiguo';
    return `${base} ${name} pasará a administrar el círculo.`;
  }
  return base;
}

/** Same alphabet as public.create_invite: no 0/O or 1/I. */
export const INVITE_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

/** Uppercases and strips spaces and dashes, so "abc-def" and "ABC DEF" both work. */
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, '');
}

export function isValidInviteCode(input: string): boolean {
  return INVITE_CODE_PATTERN.test(normalizeInviteCode(input));
}

/** "ABCDEF" -> "ABC DEF", easier to read aloud or type. */
export function formatInviteCode(code: string): string {
  const normalized = normalizeInviteCode(code);
  return normalized.length === 6 ? `${normalized.slice(0, 3)} ${normalized.slice(3)}` : normalized;
}

/** Web page that shows an invite code to someone who does not have the app yet (site/unirme). */
export const INVITE_PAGE_URL = 'https://getpresenceapp.com/unirme/';

/** Link to the invite page with the code, e.g. https://getpresenceapp.com/unirme/?c=ABCDEF. */
export function inviteLink(code: string): string {
  return `${INVITE_PAGE_URL}?c=${normalizeInviteCode(code)}`;
}

/** Text shared from a circle: the code to type and the link for whoever still needs the app. */
export function inviteMessage(circleName: string, code: string, expiry: string | null): string {
  const when = expiry ? `${expiry}, sirve una vez.` : 'Sirve una vez.';
  return `Únete a «${circleName}» en Presence con el código ${formatInviteCode(code)}. ${when} Si aún no tienes la app, entra aquí: ${inviteLink(code)}`;
}

/**
 * The invite code inside pasted text, such as a whole shared message. The link's ?c= wins, then
 * the code written after «código»; only then any standalone group of 6 (words like «Presence» are
 * longer and never match).
 */
export function codeFromText(text: string): string | null {
  const upper = text.toUpperCase();
  const candidates = [
    upper.match(/[?&]C=([A-Z0-9]{6})\b/)?.[1],
    upper.match(/C[OÓ]DIGO:?\s+([A-Z0-9]{3}[\s-]?[A-Z0-9]{3})(?![A-Z0-9])/)?.[1],
    ...(upper.match(/(?<![A-Z0-9])[A-Z0-9]{3}[\s-]?[A-Z0-9]{3}(?![A-Z0-9])/g) ?? []),
  ];
  const hit = candidates.find((c): c is string => !!c && isValidInviteCode(c));
  return hit ? formatInviteCode(hit) : null;
}

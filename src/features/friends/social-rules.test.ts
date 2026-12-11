import {
  isRecent,
  isSocialEvent,
  MAX_EVENT_AGE_MS,
  socialNotificationFor,
} from '../../../supabase/functions/_shared/social-rules';

const now = new Date('2026-12-10T12:00:00Z');

describe('social notification rules', () => {
  it('accepts only known events', () => {
    expect(isSocialEvent('friend_request')).toBe(true);
    expect(isSocialEvent('circle_request')).toBe(true);
    expect(isSocialEvent('message')).toBe(false);
    expect(isSocialEvent(undefined)).toBe(false);
  });

  it('notifies only recent events', () => {
    expect(isRecent(null, now)).toBe(false);
    expect(isRecent('2026-12-10T11:58:00Z', now)).toBe(true);
    expect(isRecent(new Date(now.getTime() - MAX_EVENT_AGE_MS - 1).toISOString(), now)).toBe(false);
    // Small clock skew is fine, a date far in the future is not.
    expect(isRecent('2026-12-10T12:00:30Z', now)).toBe(true);
    expect(isRecent('2026-12-10T12:05:00Z', now)).toBe(false);
  });

  it('writes short texts that open the friends screen', () => {
    expect(socialNotificationFor({ event: 'friend_request', actorName: 'Ana' })).toMatchObject({
      message: 'Ana quiere ser tu amigo',
      click: 'presence://friends',
    });
    expect(socialNotificationFor({ event: 'friend_accepted', actorName: ' Beto ' }).message).toBe(
      'Beto aceptó tu solicitud',
    );
    expect(
      socialNotificationFor({ event: 'circle_request', actorName: 'Ana', circleName: 'Casa' })
        .message,
    ).toBe('Ana te invitó a «Casa»');
    expect(socialNotificationFor({ event: 'circle_request', actorName: '' }).message).toBe(
      'Alguien te invitó a un círculo',
    );
  });
});

describe('moderation notices', () => {
  it('never reveal the moderator or the reason', () => {
    expect(isSocialEvent('moderation')).toBe(true);
    const n = socialNotificationFor({ event: 'moderation', actorName: 'Moe' });
    expect(n.message).toBe('Hay un aviso sobre tu cuenta');
    expect(n.message).not.toContain('Moe');
    expect(n.click).toBe('presence://settings/notices');
  });
});

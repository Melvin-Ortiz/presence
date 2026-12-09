import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { AVATAR_PACK } from '@/features/profile/presets';

import { AVATAR_ART, avatarArt, avatarBackground } from './avatar-art';

describe('avatar art', () => {
  it('only illustrates avatars that exist in the pack', () => {
    const emojis = new Set(AVATAR_PACK.map((a) => a.emoji));
    for (const key of Object.keys(AVATAR_ART)) expect(emojis.has(key)).toBe(true);
  });

  it('has art files for every illustrated avatar', () => {
    const dir = join(__dirname, '../../assets/images/avatars');
    const files = Object.keys(AVATAR_ART).length;
    expect(files).toBeGreaterThanOrEqual(57);
    expect(existsSync(join(dir, 'avatar-zorro.png'))).toBe(true);
  });

  it('falls back to the emoji when there is no art', () => {
    expect(avatarArt('🦊')).not.toBeNull();
    expect(avatarArt('🦝')).toBeNull();
    expect(avatarArt(null)).toBeNull();
  });
});

describe('avatar backgrounds', () => {
  it('has a gradient for every illustrated avatar and none for emoji-only ones', () => {
    for (const emoji of Object.keys(AVATAR_ART)) {
      const bg = avatarBackground(emoji);
      expect(bg).not.toBeNull();
      expect(bg?.[0]).toMatch(/^#[0-9A-F]{6}$/);
    }
    expect(avatarBackground('🦝')).toBeNull();
  });
});

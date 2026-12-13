import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { STICKER_SOURCE } from './stickers-art';
import { isSticker, stickerName, STICKERS } from './stickers';

describe('stickers', () => {
  it('has ids the sticker payload constraint accepts, without repeats', () => {
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length);
    for (const s of STICKERS) expect(s.id).toMatch(/^[a-z0-9-]{1,32}$/);
  });

  it('has an image and a source for every sticker', () => {
    const dir = join(__dirname, '../../../assets/images/stickers');
    for (const s of STICKERS) {
      expect(existsSync(join(dir, `sticker-${s.id}.webp`))).toBe(true);
      expect(STICKER_SOURCE[s.id]).toBeDefined();
    }
  });

  it('only knows its own ids', () => {
    expect(isSticker('hola')).toBe(true);
    expect(isSticker('nope')).toBe(false);
    expect(isSticker(7)).toBe(false);
    expect(stickerName('perdon')).toBe('Perdón');
    expect(stickerName('nope')).toBe('Sticker');
  });
});

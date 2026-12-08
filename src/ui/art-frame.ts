import type { Art } from './illustrations';

export type ArtFrame = {
  /** Size of the whole PNG on screen, in dp. */
  width: number;
  height: number;
  /** Offset of the PNG inside the slot, so its visible content is centered in the slot. */
  left: number;
  top: number;
  /** Size of the visible content on screen, in dp. */
  contentWidth: number;
  contentHeight: number;
};

/**
 * Fits the visible content of an illustration into a slot without ever enlarging it past its
 * native resolution: at most one image pixel per screen pixel, so nothing is upscaled or blurred.
 * The whole file is drawn (no pixel is cropped off); only the faint transparent margin may spill
 * outside the slot.
 */
export function frameArt(
  art: Art,
  slotWidth: number,
  slotHeight: number,
  pixelRatio: number,
): ArtFrame {
  const [w, h] = art.size;
  const [x0, y0, x1, y1] = art.box;
  const cw = x1 - x0;
  const ch = y1 - y0;
  const scale = Math.max(0, Math.min(slotWidth / cw, slotHeight / ch, 1 / pixelRatio));
  const contentWidth = cw * scale;
  const contentHeight = ch * scale;
  return {
    width: w * scale,
    height: h * scale,
    left: (slotWidth - contentWidth) / 2 - x0 * scale,
    top: (slotHeight - contentHeight) / 2 - y0 * scale,
    contentWidth,
    contentHeight,
  };
}

import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { stickerName } from './stickers';
import { STICKER_SOURCE } from './stickers-art';

const SIZE = 148;

/** A sticker: the image alone (no bubble), with the time and ticks under it. */
export function StickerBubble({ id, meta }: { id: string; meta?: ReactNode }) {
  return (
    <View style={styles.wrap}>
      <Image
        source={STICKER_SOURCE[id]}
        contentFit="contain"
        accessibilityLabel={`Sticker: ${stickerName(id)}`}
        accessibilityIgnoresInvertColors
        style={styles.image}
      />
      {meta ? <View style={styles.meta}>{meta}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'flex-end', gap: 2 },
  image: { width: SIZE, height: SIZE },
  meta: { paddingHorizontal: 4 },
});

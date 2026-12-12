import { Image } from 'expo-image';
import { type ReactNode, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, IconButton, Text } from '@/ui/components';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

import { useChatMedia } from './hooks';
import { fitImage } from './model';

const MAX_SIDE = 256;

/** A chat photo: loads through a short-lived signed URL; tap to see it full screen. */
export function ImageBubble({
  path,
  width,
  height,
  label,
  meta,
  square,
  onLongPress,
}: {
  path: string;
  width?: number;
  height?: number;
  label: string;
  /** Time and ticks drawn over the photo, as messaging apps do. */
  meta?: ReactNode;
  /** Fixed square tile (photo grids) instead of the photo's own aspect ratio. */
  square?: number;
  /** The bubble's menu (react, reply): this Pressable takes the touch, so it forwards it. */
  onLongPress?: () => void;
}) {
  const styles = useStyles();
  const t = useTheme();
  const url = useChatMedia(path);
  const [open, setOpen] = useState(false);
  const size = square ? { width: square, height: square } : fitImage(width, height, MAX_SIDE);
  return (
    <>
      <Pressable
        onPress={() => url.data && setOpen(true)}
        onLongPress={onLongPress}
        delayLongPress={300}
        accessibilityRole="imagebutton"
        accessibilityLabel={`Foto de ${label}. Toca para verla en grande`}
        style={[styles.frame, size, square ? styles.tile : null]}
      >
        {url.data ? (
          <Image
            source={{ uri: url.data }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
            recyclingKey={path}
          />
        ) : url.isError ? (
          <View style={styles.center}>
            <Icon name="image-outline" size={28} color={t.colors.subtle} />
            <Text variant="caption" tone="muted">
              No se pudo cargar
            </Text>
          </View>
        ) : (
          <View style={styles.center}>
            <ActivityIndicator color={t.colors.primary} />
          </View>
        )}
        {meta ? <View style={styles.meta}>{meta}</View> : null}
      </Pressable>
      <Modal visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.viewer}>
          {url.data ? (
            <Image
              source={{ uri: url.data }}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              cachePolicy="memory-disk"
              accessibilityLabel={`Foto de ${label}`}
            />
          ) : null}
          <SafeAreaView style={styles.close} edges={['top', 'right']}>
            <IconButton icon="close" label="Cerrar foto" floating onPress={() => setOpen(false)} />
          </SafeAreaView>
        </View>
      </Modal>
    </>
  );
}

const useStyles = makeStyles(({ colors, radius }) => ({
  frame: { borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.surfaceAlt },
  tile: { borderRadius: 0 },
  meta: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  viewer: { flex: 1, backgroundColor: '#000' },
  close: { position: 'absolute', top: 0, right: 0, padding: 8 },
}));

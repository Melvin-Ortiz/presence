import { useVideoPlayer, VideoView } from 'expo-video';
import { type ReactNode, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, IconButton, Text } from '@/ui/components';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

import { documentLabel, formatBytes, formatDuration } from './attachments';
import { useChatMedia } from './hooks';
import { fitImage } from './model';

const MAX_SIDE = 240;

/**
 * A chat video: a dark tile with its length; tap to play it full screen with sound
 * (expo-video, native controls). The file loads only when it is opened.
 */
export function VideoBubble({
  path,
  width,
  height,
  durationMs,
  label,
  meta,
  onLongPress,
}: {
  path: string;
  width?: number;
  height?: number;
  durationMs?: number;
  label: string;
  meta?: ReactNode;
  onLongPress?: () => void;
}) {
  const styles = useStyles();
  const url = useChatMedia(path);
  const [open, setOpen] = useState(false);
  const size = fitImage(width, height, MAX_SIDE);
  return (
    <>
      <Pressable
        onPress={() => url.data && setOpen(true)}
        onLongPress={onLongPress}
        delayLongPress={300}
        accessibilityRole="button"
        accessibilityLabel={`Video de ${label}${durationMs ? `, ${formatDuration(durationMs)}` : ''}. Toca para verlo`}
        style={[
          styles.video,
          { width: Math.max(size.width, 180), height: Math.max(size.height, 140) },
        ]}
      >
        <View style={styles.play}>
          {url.isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Icon name={url.isError ? 'alert-circle' : 'play'} size={30} color="#FFFFFF" />
          )}
        </View>
        {durationMs ? (
          <View style={styles.length}>
            <Icon name="videocam" size={13} color="#FFFFFF" />
            <Text style={styles.lengthText}>{formatDuration(durationMs)}</Text>
          </View>
        ) : null}
        {meta ? <View style={styles.meta}>{meta}</View> : null}
      </Pressable>
      <Modal
        visible={open}
        animationType="fade"
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={() => setOpen(false)}
      >
        {open && url.data ? (
          <VideoViewer uri={url.data} label={label} onClose={() => setOpen(false)} />
        ) : null}
      </Modal>
    </>
  );
}

function VideoViewer({ uri, label, onClose }: { uri: string; label: string; onClose: () => void }) {
  const styles = useStyles();
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.play();
  });
  return (
    <View style={styles.viewer}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        nativeControls
        fullscreenOptions={{ enable: true }}
        accessibilityLabel={`Video de ${label}`}
      />
      <SafeAreaView style={styles.close} edges={['top', 'right']}>
        <IconButton icon="close" label="Cerrar video" floating onPress={onClose} />
      </SafeAreaView>
    </View>
  );
}

/** A document: icon, name, kind and size; tap to open it with the phone's viewer. */
export function FileBubble({
  path,
  name,
  size,
  mime,
  mine,
  meta,
  onLongPress,
}: {
  path: string;
  name?: string;
  size?: number;
  mime?: string;
  mine: boolean;
  meta?: ReactNode;
  onLongPress?: () => void;
}) {
  const styles = useStyles();
  const t = useTheme();
  const url = useChatMedia(path);
  const [failed, setFailed] = useState(false);
  const title = name || 'Documento';
  const kind = documentLabel(mime ?? '', title);
  const details = [kind, formatBytes(size ?? 0)].filter(Boolean).join(' · ');
  const open = async () => {
    if (!url.data) return;
    setFailed(false);
    // The signed URL opens in the browser, which shows or downloads the file.
    await Linking.openURL(url.data).catch(() => setFailed(true));
  };
  return (
    <Pressable
      onPress={() => void open()}
      onLongPress={onLongPress}
      delayLongPress={300}
      accessibilityRole="button"
      accessibilityLabel={`${kind} ${title}${size ? `, ${formatBytes(size)}` : ''}. Toca para abrirlo`}
      style={({ pressed }) => [styles.file, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.fileIcon,
          { backgroundColor: mine ? t.colors.surface : t.colors.primarySoft },
        ]}
      >
        {url.isPending ? (
          <ActivityIndicator color={t.colors.primary} />
        ) : (
          <Icon name="document-text" size={22} color={t.colors.primary} />
        )}
      </View>
      <View style={styles.fileText}>
        <Text
          numberOfLines={1}
          style={[styles.fileName, { color: mine ? t.colors.onBubbleMine : t.colors.text }]}
        >
          {title}
        </Text>
        <View style={styles.fileMeta}>
          <Text
            variant="caption"
            numberOfLines={1}
            style={[styles.shrink, { color: mine ? t.colors.bubbleMineMeta : t.colors.muted }]}
          >
            {failed || url.isError ? 'No se pudo abrir' : details}
          </Text>
          {meta}
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles(({ radius }) => ({
  video: {
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  play: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  length: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  lengthText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  meta: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  viewer: { flex: 1, backgroundColor: '#000' },
  close: { position: 'absolute', top: 0, right: 0, padding: 8 },
  file: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 220, maxWidth: 280 },
  pressed: { opacity: 0.7 },
  fileIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileText: { flex: 1, gap: 2 },
  fileName: { fontSize: 15, fontWeight: '600' },
  fileMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shrink: { flexShrink: 1 },
}));

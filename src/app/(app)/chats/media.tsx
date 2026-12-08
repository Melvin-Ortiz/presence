import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';

import { chatKeys } from '@/features/chat/api';
import { ImageBubble } from '@/features/chat/ImageBubble';
import { dayLabel, type Message } from '@/features/chat/model';
import { EmptyState, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const COLUMNS = 3;
const GAP = 3;

/** Photos already loaded in the chat, newest first, in a tap-to-open grid. */
export default function ChatMedia() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const messages = useQueryClient().getQueryData<Message[]>(chatKeys.messages(id ?? '')) ?? [];
  const photos = messages.filter((m) => m.kind === 'image' && !m.deleted_at && m.payload?.path);
  const side = Math.floor((width - GAP * (COLUMNS - 1)) / COLUMNS);

  if (photos.length === 0)
    return (
      <View style={[styles.flex, { backgroundColor: t.colors.background }]}>
        <EmptyState
          icon="images-outline"
          title="Aún no hay fotos"
          body="Las fotos que se envíen en este chat aparecerán aquí."
        />
      </View>
    );

  return (
    <FlatList
      style={{ backgroundColor: t.colors.background }}
      data={photos}
      keyExtractor={(m) => m.id}
      numColumns={COLUMNS}
      columnWrapperStyle={{ gap: GAP }}
      contentContainerStyle={{ gap: GAP }}
      ListHeaderComponent={
        <Text variant="caption" tone="subtle" style={styles.head}>
          {`${photos.length} ${photos.length === 1 ? 'foto' : 'fotos'} · desde ${dayLabel(
            photos[photos.length - 1].created_at,
          ).toLowerCase()}`}
        </Text>
      }
      renderItem={({ item }) => (
        <View style={{ width: side, height: side }}>
          <ImageBubble
            path={item.payload?.path as string}
            width={side}
            height={side}
            square={side}
            label="el chat"
          />
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { padding: spacing.md },
});

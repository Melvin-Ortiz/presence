import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { PHOTOS_PAGE, chatKeys, fetchChatMembers, fetchChatPhotos } from '@/features/chat/api';
import { buildGallery, senderOptions, type GalleryItem } from '@/features/chat/gallery';
import { useChatMedia, useConversations } from '@/features/chat/hooks';
import { conversationTitle, dayLabel, type Message } from '@/features/chat/model';
import { clockTime } from '@/features/map/model';
import { EmptyState, ErrorState, Icon, IconButton, Skeleton, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { FilterChips } from '@/ui/SearchField';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const COLUMNS = 3;
const GAP = 4;
const PAD = spacing.md;

/** Every photo of a chat (paged from the server), by month, with a swipeable viewer. */
export default function ChatMedia() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const myId = useUserId();
  const { width } = useWindowDimensions();
  const side = Math.floor((width - PAD * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  const photosQuery = useInfiniteQuery({
    queryKey: chatKeys.photos(id),
    queryFn: ({ pageParam }) => fetchChatPhotos(id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) =>
      last.length < PHOTOS_PAGE ? undefined : last[last.length - 1].created_at,
    enabled: !!id,
  });
  const members = useQuery({
    queryKey: chatKeys.members(id),
    queryFn: () => fetchChatMembers(id),
    enabled: !!id,
  });
  const chat = useConversations().data?.find((c) => c.id === id);

  const photos = useMemo(
    () => (photosQuery.data?.pages.flat() ?? []).filter((m) => m.payload?.path),
    [photosQuery.data],
  );
  const names = useMemo(
    () =>
      new Map((members.data ?? []).map((m) => [m.user_id, m.profile?.display_name ?? 'Alguien'])),
    [members.data],
  );
  const options = useMemo(() => senderOptions(photos, myId, names), [photos, myId, names]);
  const [sender, setSender] = useState('all');
  const shown = useMemo(
    () => (sender === 'all' ? photos : photos.filter((p) => p.sender_id === sender)),
    [photos, sender],
  );
  const items = useMemo(() => buildGallery(shown, COLUMNS), [shown]);
  const [viewing, setViewing] = useState<number | null>(null);
  const indexOf = useMemo(() => new Map(shown.map((p, i) => [p.id, i])), [shown]);
  const nameOf = (p: Message) =>
    p.sender_id === myId ? 'Tú' : (names.get(p.sender_id) ?? 'Alguien');

  const more = photosQuery.hasNextPage ? '+' : '';
  const header = (
    <View style={styles.headerWrap}>
      <IdentityHeader art={<HeaderArt name="headerPhotos" />} bleed={PAD} style={styles.header}>
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Fotos
          </Text>
          <Text tone="muted" numberOfLines={1}>
            {chat ? conversationTitle(chat) : 'Del chat'}
          </Text>
          {photos.length > 0 ? (
            <View style={[styles.countPill, { backgroundColor: t.colors.primarySoft }]}>
              <Icon name="images" size={12} color={t.colors.primary} />
              <Text variant="caption" tone="primary">
                {`${photos.length}${more} ${photos.length === 1 ? 'foto' : 'fotos'}`}
              </Text>
            </View>
          ) : null}
        </View>
      </IdentityHeader>
      {options.length > 0 ? (
        <View style={styles.chips}>
          <FilterChips
            options={options}
            value={sender}
            onChange={setSender}
            label="Filtrar por quién la envió"
          />
        </View>
      ) : null}
    </View>
  );

  let body: React.ReactElement | null = null;
  if (photosQuery.isPending) {
    body = (
      <View style={styles.grid}>
        <Skeleton width={120} height={14} />
        <View style={styles.skeletonRow}>
          {Array.from({ length: 9 }, (_, i) => (
            <Skeleton key={i} width={side} height={side} rounded={radius.md} />
          ))}
        </View>
      </View>
    );
  } else if (photosQuery.isError && photos.length === 0) {
    body = <ErrorState error={photosQuery.error} onRetry={() => photosQuery.refetch()} />;
  } else if (photos.length === 0) {
    body = (
      <EmptyState
        illustration="headerPhotos"
        title="Aún no hay fotos"
        body="Las fotos que se envíen en este chat aparecerán aquí."
      />
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: t.colors.background }]}>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      {body ? (
        <ScrollView contentContainerStyle={styles.content}>
          {header}
          {body}
        </ScrollView>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.key}
          ListHeaderComponent={header}
          contentContainerStyle={styles.content}
          onEndReachedThreshold={0.6}
          onEndReached={() => {
            if (photosQuery.hasNextPage && !photosQuery.isFetchingNextPage)
              void photosQuery.fetchNextPage();
          }}
          ListFooterComponent={
            photosQuery.isFetchingNextPage ? (
              <ActivityIndicator color={t.colors.primary} style={styles.footer} />
            ) : photosQuery.isError ? (
              <Text variant="caption" tone="danger" align="center" style={styles.footer}>
                No se pudieron cargar más fotos.
              </Text>
            ) : undefined
          }
          renderItem={({ item }) => (
            <GalleryRow
              item={item}
              side={side}
              nameOf={nameOf}
              onOpen={(p) => setViewing(indexOf.get(p.id) ?? 0)}
            />
          )}
        />
      )}
      <Viewer
        key={viewing ?? 'closed'}
        photos={shown}
        index={viewing}
        nameOf={nameOf}
        onClose={() => setViewing(null)}
        onEndReached={() => {
          if (photosQuery.hasNextPage && !photosQuery.isFetchingNextPage)
            void photosQuery.fetchNextPage();
        }}
      />
    </View>
  );
}

function GalleryRow({
  item,
  side,
  nameOf,
  onOpen,
}: {
  item: GalleryItem;
  side: number;
  nameOf: (p: Message) => string;
  onOpen: (p: Message) => void;
}) {
  if (item.type === 'month')
    return (
      <View style={styles.month} accessibilityRole="header">
        <Text variant="overline" tone="subtle">
          {item.label}
        </Text>
        <Text variant="caption" tone="subtle">
          {item.count}
        </Text>
      </View>
    );
  return (
    <View style={[styles.row, { paddingHorizontal: PAD }]}>
      {item.photos.map((p) => (
        <Tile key={p.id} photo={p} side={side} name={nameOf(p)} onPress={() => onOpen(p)} />
      ))}
    </View>
  );
}

function Tile({
  photo,
  side,
  name,
  onPress,
}: {
  photo: Message;
  side: number;
  name: string;
  onPress: () => void;
}) {
  const t = useTheme();
  const url = useChatMedia(photo.payload?.path);
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={`Foto de ${name}, ${dayLabel(photo.created_at)}. Toca para verla en grande`}
      disabled={!url.data}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.tile,
        { width: side, height: side, backgroundColor: t.colors.surfaceAlt },
        pressed && styles.pressed,
      ]}
    >
      {url.data ? (
        <Image
          source={{ uri: url.data }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={180}
          cachePolicy="memory-disk"
          recyclingKey={photo.id}
        />
      ) : url.isError ? (
        <View style={styles.center}>
          <Icon name="image-outline" size={22} color={t.colors.subtle} />
        </View>
      ) : null}
    </Pressable>
  );
}

function Viewer({
  photos,
  index,
  nameOf,
  onClose,
  onEndReached,
}: {
  photos: readonly Message[];
  index: number | null;
  nameOf: (p: Message) => string;
  onClose: () => void;
  onEndReached: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const [current, setCurrent] = useState(index ?? 0);
  const open = index != null;
  const at = open ? current : 0;
  const photo = photos[at];
  return (
    <Modal visible={open} animationType="fade" onRequestClose={onClose}>
      <View style={styles.viewer}>
        {open ? (
          <FlatList
            data={photos}
            keyExtractor={(p) => p.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={index}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            onMomentumScrollEnd={(e) =>
              setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))
            }
            onEndReached={onEndReached}
            renderItem={({ item }) => (
              <View style={{ width, height }}>
                <FullPhoto photo={item} label={nameOf(item)} />
              </View>
            )}
          />
        ) : null}
        <SafeAreaView style={styles.viewerTop} edges={['top']}>
          <View style={styles.viewerBar}>
            <View style={styles.flex}>
              {photo ? (
                <>
                  <Text variant="bodyStrong" color="#FFFFFF" numberOfLines={1}>
                    {nameOf(photo)}
                  </Text>
                  <Text variant="caption" color="rgba(255,255,255,0.75)" numberOfLines={1}>
                    {`${dayLabel(photo.created_at)} · ${clockTime(photo.created_at)}`}
                  </Text>
                </>
              ) : null}
            </View>
            <IconButton icon="close" label="Cerrar foto" floating onPress={onClose} />
          </View>
        </SafeAreaView>
        {photos.length > 1 ? (
          <SafeAreaView style={styles.viewerBottom} edges={['bottom']}>
            <View style={styles.counter}>
              <Text variant="caption" color="#FFFFFF">{`${at + 1} de ${photos.length}`}</Text>
            </View>
          </SafeAreaView>
        ) : null}
      </View>
    </Modal>
  );
}

function FullPhoto({ photo, label }: { photo: Message; label: string }) {
  const url = useChatMedia(photo.payload?.path);
  if (!url.data)
    return (
      <View style={styles.center}>
        {url.isError ? (
          <Text variant="caption" color="#FFFFFF">
            No se pudo cargar
          </Text>
        ) : (
          <ActivityIndicator color="#FFFFFF" />
        )}
      </View>
    );
  return (
    <Image
      source={{ uri: url.data }}
      style={StyleSheet.absoluteFill}
      contentFit="contain"
      cachePolicy="memory-disk"
      accessibilityLabel={`Foto de ${label}`}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: spacing.xxl },
  headerWrap: { paddingHorizontal: PAD, paddingTop: spacing.md },
  header: {},
  heroText: { gap: spacing.xs, maxWidth: '58%', alignItems: 'flex-start' },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.xs,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  chips: { marginTop: -spacing.md, marginBottom: spacing.xs },
  grid: { paddingHorizontal: PAD, gap: spacing.sm },
  skeletonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  month: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: PAD + spacing.xs,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  row: { flexDirection: 'row', gap: GAP, marginBottom: GAP },
  tile: { borderRadius: radius.md, overflow: 'hidden' },
  pressed: { opacity: 0.8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingVertical: spacing.lg },
  viewer: { flex: 1, backgroundColor: '#000' },
  viewerTop: { position: 'absolute', top: 0, left: 0, right: 0 },
  viewerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  viewerBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center' },
  counter: {
    marginBottom: spacing.md,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
});

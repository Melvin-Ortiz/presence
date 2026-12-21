import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  View,
} from 'react-native';

import { createLiveLink, endLiveLinks } from '@/features/alerts/links';
import { sendAlert } from '@/features/alerts/outbox';
import { currentPoint } from '@/features/alerts/send';
import { useUserId } from '@/features/auth/session';
import { useFamilyCircle } from '@/features/family/api';
import { inVehicle } from '@/features/safety/rules';
import {
  clearMeetingPoint,
  endTrip,
  setMeetingPoint,
  activeTrip,
  type MeetingPoint,
  type Trip,
} from '@/features/trips/api';
import { etaText } from '@/features/trips/rules';
import { openDirectChat } from '@/features/chat/api';
import { toUserMessage } from '@/lib/errors';
import { isPaused, pauseLabel } from '@/location/pause';
import {
  Avatar,
  Badge,
  Button,
  ErrorText,
  Icon,
  IconButton,
  Text,
  type IconName,
} from '@/ui/components';
import { ActionSheet } from '@/ui/ActionSheet';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { distanceMeters, formatDistance } from './geo';
import { memberStatus } from './MemberList';
import {
  accuracyText,
  approximateText,
  directionsFallbackUrl,
  directionsUrl,
  formatAddress,
  limitedReason,
  speedText,
  type MapMember,
} from './model';
import { batteryChip, presenceOf, shareMessage, updatedLabel } from './presentation';

async function openDirections(member: MapMember) {
  const l = member.location;
  if (!l) return;
  const url = directionsUrl(Platform.OS === 'ios' ? 'ios' : 'android', l.lat, l.lng);
  try {
    await Linking.openURL(url);
  } catch {
    await Linking.openURL(directionsFallbackUrl(l.lat, l.lng, member.display_name));
  }
}

/** Reverse-geocoded street for a member, rounded so GPS jitter does not re-query. */
function useAddress(member: MapMember) {
  const l = member.location;
  const lat3 = l ? Math.round(l.lat * 1000) / 1000 : null;
  const lng3 = l ? Math.round(l.lng * 1000) / 1000 : null;
  return useQuery({
    queryKey: ['address', lat3, lng3],
    queryFn: async () =>
      formatAddress((await Location.reverseGeocodeAsync({ latitude: lat3!, longitude: lng3! }))[0]),
    enabled: lat3 != null && lng3 != null && !isPaused(member.sharing_paused_until),
    staleTime: Infinity,
    retry: false,
  });
}

/**
 * The member in focus at the top of the sheet: photo with status, name, what they are doing
 * or where they are, and two chips (presence, battery) that never rely on color alone.
 */
export function FocusRow({
  member,
  isMe,
  onPress,
  onClose,
}: {
  member: MapMember;
  isMe: boolean;
  onPress?: () => void;
  onClose?: () => void;
}) {
  const address = useAddress(member);
  const presence = presenceOf(member);
  const l = member.location;
  const battery = l ? batteryChip(l.battery_level, l.is_charging) : null;
  const name = isMe ? `${member.display_name} (tú)` : member.display_name;
  // A rough position (Wi-Fi, cell towers) is said as such, not given a street it may not be on.
  const where =
    pauseLabel(member.sharing_paused_until) ??
    member.status_text ??
    (l ? approximateText(l.accuracy_m) : null) ??
    address.data ??
    null;
  const body = (
    <>
      <Avatar
        name={member.display_name}
        url={member.avatar_url}
        emoji={member.avatar_emoji}
        color={member.color}
        size={48}
        ring
        status={memberStatus(member)}
      />
      <View style={styles.focusText}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {name}
        </Text>
        {where ? (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {where}
          </Text>
        ) : null}
        <Text variant="caption" tone="subtle" numberOfLines={1}>
          {updatedLabel(member)}
        </Text>
      </View>
      <View style={styles.chips}>
        <Badge
          label={presence.label}
          tone={presence.tone}
          icon={presence.tone === 'ok' ? 'radio-button-on' : 'time-outline'}
        />
        {battery ? <Badge label={battery.label} icon={battery.icon} plainIcon /> : null}
      </View>
      {onClose ? (
        <IconButton icon="close" label="Cerrar detalles" size={36} onPress={onClose} />
      ) : null}
    </>
  );
  const a11y = [
    name,
    presence.label,
    where,
    updatedLabel(member),
    battery && `Batería ${battery.label}`,
  ]
    .filter(Boolean)
    .join('. ');
  if (!onPress) {
    return (
      <View style={styles.focus} accessible accessibilityLabel={a11y}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityHint="Ver detalles"
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.focus, pressed && { opacity: 0.8 }]}
    >
      {body}
    </Pressable>
  );
}

/** Top of the detail view: big photo, full name (two lines allowed), presence and freshness. */
export function DetailHeader({
  member,
  isMe,
  onClose,
}: {
  member: MapMember;
  isMe: boolean;
  onClose: () => void;
}) {
  const presence = presenceOf(member);
  const name = isMe ? `${member.display_name} (tú)` : member.display_name;
  return (
    <View style={styles.detailHead}>
      <Avatar
        name={member.display_name}
        url={member.avatar_url}
        emoji={member.avatar_emoji}
        color={member.color}
        size={60}
        ring
        status={memberStatus(member)}
      />
      <View style={styles.focusText}>
        <Text variant="subheading" numberOfLines={2} accessibilityRole="header">
          {name}
        </Text>
        <View style={styles.headMeta}>
          <Badge
            label={presence.label}
            tone={presence.tone}
            icon={presence.tone === 'ok' ? 'radio-button-on' : 'time-outline'}
          />
          {presence.tone === 'ok' ? (
            <Text variant="caption" tone="subtle" numberOfLines={1} style={styles.shrink}>
              {updatedLabel(member)}
            </Text>
          ) : null}
        </View>
      </View>
      <IconButton icon="close" label="Cerrar detalles" size={40} onPress={onClose} />
    </View>
  );
}

/**
 * Body of the detail view (docs: "MemberDetail"), shown in place of the list inside the same
 * sheet: where they are (long-press copies the address), precision and speed, distance from
 * me, battery, and the actions. For me: center, share my location (system share sheet) and
 * pause; for others: center, follow, chat and directions.
 */
export function MemberDetail({
  member,
  isMe,
  from,
  following,
  canFollow = true,
  onCenter,
  onFollow,
  circleId = null,
  trail = null,
  onTrail,
  trip = null,
  meeting = null,
}: {
  member: MapMember;
  isMe: boolean;
  from: { lat: number; lng: number } | null;
  following: boolean;
  /** False when they turned off "Permitir que me sigan". */
  canFollow?: boolean;
  onCenter: () => void;
  onFollow: () => void;
  /** Circle on screen: "Ya llegué" goes to its chat. */
  circleId?: string | null;
  /** "3,2 km hoy" while my trail of today is drawn, null when hidden. */
  trail?: string | null;
  onTrail?: () => void;
  /** Their "Voy en camino" in this circle (D36). */
  trip?: Trip | null;
  /** The circle's meeting point, if any (D36). */
  meeting?: MeetingPoint | null;
}) {
  const t = useTheme();
  const userId = useUserId();
  const [sheet, setSheet] = useState<'share' | 'sos' | 'arrival' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sending, setSending] = useState<'arrived' | 'sos' | 'link' | 'trip' | null>(null);
  const l = member.location;
  const address = useAddress(member);
  const [chatError, setChatError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [copied, setCopied] = useState(false);
  const limited = limitedReason(member.permission_status);
  const paused = pauseLabel(member.sharing_paused_until);
  const battery = l ? batteryChip(l.battery_level, l.is_charging) : null;
  const low = !!l && l.battery_level != null && l.battery_level < 0.2 && !l.is_charging;
  const vehicle = inVehicle(l);
  // Family mode (D37): a guardian opens the minor's last 30 days.
  const familyCircle = useFamilyCircle(isMe ? null : circleId);
  const roles = familyCircle.data?.roles;
  const guardianOf = !isMe && roles?.[userId] === 'guardian' && roles?.[member.user_id] === 'child';
  const precision = l
    ? [approximateText(l.accuracy_m) ?? accuracyText(l.accuracy_m), speedText(l.speed_mps)]
        .filter(Boolean)
        .join(' · ')
    : '';
  const tripLine = trip
    ? [
        `${isMe ? 'Vas' : 'Va'} a ${trip.dest_name}`,
        etaText(trip.eta)?.replace('llega', isMe ? 'llegas' : 'llega'),
      ]
        .filter(Boolean)
        .join(' · ')
    : null;
  const meetingLine =
    meeting && l
      ? `${meeting.name} · a ${formatDistance(distanceMeters(l, meeting))}`
      : meeting
        ? meeting.name
        : null;
  const distance = !isMe && from && l ? formatDistance(distanceMeters(from, l)) : null;
  const capitalize = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const where = paused
    ? paused
    : address.data
      ? `Cerca de ${address.data}`
      : address.isPending && l
        ? 'Buscando la dirección…'
        : l
          ? 'Dirección no disponible'
          : 'Todavía no ha compartido su ubicación';

  async function onWrite() {
    setOpening(true);
    setChatError(null);
    try {
      const id = await openDirectChat(member.user_id);
      router.push({ pathname: '/chats/[id]', params: { id } });
    } catch (e) {
      setChatError(toUserMessage(e));
    } finally {
      setOpening(false);
    }
  }

  async function onCopy() {
    if (!address.data) return;
    await Clipboard.setStringAsync(address.data);
    haptics.success();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function onShare() {
    if (!l) return;
    await Share.share({ message: shareMessage(l.lat, l.lng, address.data ?? null) });
  }

  function say(text: string) {
    setNotice(text);
    setTimeout(() => setNotice(null), 4000);
  }

  async function run(kind: 'arrived' | 'sos' | 'link' | 'trip', task: () => Promise<void>) {
    setSending(kind);
    setChatError(null);
    try {
      await task();
    } catch (e) {
      haptics.warning();
      setChatError(toUserMessage(e));
    } finally {
      setSending(null);
    }
  }

  /** A fresh fix; if the GPS cannot give one, the last point the map shows (up to 30 min old). */
  async function bestPoint() {
    const fresh = await currentPoint().catch(() => null);
    if (fresh) return fresh;
    if (l && Date.now() - new Date(l.recorded_at).getTime() < 30 * 60_000)
      return { lat: l.lat, lng: l.lng, accuracy_m: l.accuracy_m };
    return null;
  }

  /** "Ya llegué": my location, to the chat of the circle on screen. Without GPS, the words alone. */
  function onArrived() {
    void run('arrived', async () => {
      if (!circleId) throw new Error('location_unavailable');
      const point = await bestPoint();
      const r = await sendAlert({
        event: 'arrived',
        target: { kind: 'circle', circleId, onlyIfLive: false },
        point,
        text: point ? null : '✅ Llegué bien.',
      });
      haptics.success();
      say(
        r.queued
          ? 'Sin conexión. Tu aviso saldrá solo en cuanto haya señal.'
          : 'Avisaste que llegaste bien.',
      );
    });
  }

  /** SOS: an urgent notice to every circle, even while paused, with my location if there is one. */
  function onSos() {
    void run('sos', async () => {
      const point = await bestPoint();
      const r = await sendAlert({
        event: 'sos',
        target: { kind: 'all' },
        point,
        text: point ? null : '🚨 SOS: necesito ayuda. No pude obtener mi ubicación.',
      });
      haptics.success();
      say(
        r.queued
          ? 'Sin conexión. El SOS se enviará solo en cuanto haya señal.'
          : r.sent === 0
            ? 'No estás en ningún círculo: nadie recibió el SOS.'
            : r.sent === 1
              ? 'SOS enviado a tu círculo.'
              : `SOS enviado a tus ${r.sent} círculos.`,
      );
    });
  }

  const myTrip = isMe ? activeTrip() : null;

  function onEndTrip() {
    void run('trip', async () => {
      await endTrip(userId);
      say('Terminaste el viaje.');
    });
  }

  /** Meeting point where I stand, for everyone in this circle (D36). */
  function onSetMeeting() {
    if (!circleId) return;
    void run('trip', async () => {
      const point = await bestPoint();
      if (!point) throw new Error('location_unavailable');
      await setMeetingPoint(userId, circleId, { name: 'Punto de encuentro', ...point });
      haptics.success();
      say('Tu círculo ya ve el punto de encuentro.');
    });
  }

  function onClearMeeting() {
    if (!circleId) return;
    void run('trip', async () => {
      await clearMeetingPoint(circleId);
      say('Quitaste el punto de encuentro.');
    });
  }

  /** A live link for someone without the app. */
  function onLink(minutes: number) {
    void run('link', async () => {
      const link = await createLiveLink(minutes);
      const hhmm = `${String(link.expires.getHours()).padStart(2, '0')}:${String(link.expires.getMinutes()).padStart(2, '0')}`;
      await Share.share({
        message: `Mira dónde estoy en tiempo real hasta las ${hhmm}: ${link.url}`,
      });
    });
  }

  function onEndLinks() {
    if (!userId) return;
    void run('link', async () => {
      await endLiveLinks(userId);
      say('Tus enlaces en vivo dejaron de funcionar.');
    });
  }

  return (
    <View style={styles.detail}>
      {member.status_text && !paused ? (
        <View style={[styles.statusNote, { backgroundColor: t.colors.primarySoft }]}>
          <Icon name="chatbubble-ellipses-outline" size={16} color={t.colors.primary} />
          <Text variant="body" style={styles.shrink}>
            {member.status_text}
          </Text>
        </View>
      ) : null}
      <View style={[styles.card, { backgroundColor: t.colors.surfaceAlt }]}>
        <InfoRow
          icon={paused ? 'pause-circle-outline' : 'location-outline'}
          title={paused ? 'Ubicación en pausa' : 'Ubicación aproximada'}
          text={copied ? 'Dirección copiada' : where}
          onLongPress={address.data ? () => void onCopy() : undefined}
        />
        {vehicle && !paused ? (
          <>
            <View style={[styles.cardSep, { backgroundColor: t.colors.border }]} />
            <InfoRow
              icon="car-outline"
              title="En vehículo"
              text={
                isMe
                  ? `${speedText(l!.speed_mps)} · tu círculo lo ve`
                  : `${speedText(l!.speed_mps)} · puede que no responda ahora`
              }
            />
          </>
        ) : null}
        {tripLine && !paused ? (
          <>
            <View style={[styles.cardSep, { backgroundColor: t.colors.border }]} />
            <InfoRow icon="time-outline" title="En camino" text={tripLine} />
          </>
        ) : null}
        {meetingLine ? (
          <>
            <View style={[styles.cardSep, { backgroundColor: t.colors.border }]} />
            <InfoRow icon="flag-outline" title="Punto de encuentro" text={meetingLine} />
          </>
        ) : null}
        {precision || distance ? (
          <>
            <View style={[styles.cardSep, { backgroundColor: t.colors.border }]} />
            <InfoRow
              icon="navigate-outline"
              title={distance ? 'Distancia' : 'Precisión'}
              text={[
                distance && `${capitalize(distance)} de ti`,
                precision && `Precisión: ${precision}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            />
          </>
        ) : null}
        {battery ? (
          <>
            <View style={[styles.cardSep, { backgroundColor: t.colors.border }]} />
            <InfoRow
              icon={battery.icon}
              tint={low ? t.colors.danger : l?.is_charging ? t.colors.ok : undefined}
              title="Batería"
              text={
                l?.is_charging
                  ? `${battery.label} · Cargando`
                  : low
                    ? `${battery.label} · Baja, puede dejar de compartir pronto`
                    : battery.label
              }
            />
          </>
        ) : null}
      </View>
      {limited ? <Badge tone="warn" icon="warning-outline" label={limited} /> : null}
      <ErrorText>{chatError}</ErrorText>
      <View style={styles.actions}>
        {l ? <Action icon="locate" label="Centrar" onPress={onCenter} /> : null}
        {isMe ? (
          <>
            {onTrail ? (
              <Action
                icon="footsteps-outline"
                label="Recorrido"
                a11yLabel={trail ? 'Ocultar tu recorrido de hoy' : 'Ver tu recorrido de hoy'}
                active={!!trail}
                onPress={onTrail}
              />
            ) : null}
            <Action
              icon="share-outline"
              label="Compartir"
              a11yLabel="Compartir mi ubicación"
              onPress={() => setSheet('share')}
              busy={sending === 'link'}
            />
            <Action
              icon="pause-circle-outline"
              label="Pausar"
              onPress={() => router.push('/pause')}
            />
          </>
        ) : (
          <>
            {l && (canFollow || following) ? (
              <Action
                icon={following ? 'stop-circle-outline' : 'navigate-circle-outline'}
                label={following ? 'Dejar' : 'Seguir'}
                a11yLabel={following ? 'Dejar de seguir' : `Seguir a ${member.display_name}`}
                active={following}
                onPress={onFollow}
              />
            ) : null}
            <Action icon="chatbubble-ellipses" label="Chat" onPress={onWrite} busy={opening} />
            {l ? (
              <Action
                icon="navigate"
                label="Ruta"
                a11yLabel="Cómo llegar"
                primary
                onPress={() => void openDirections(member)}
              />
            ) : null}
          </>
        )}
      </View>
      {isMe ? (
        <View style={styles.actions}>
          {circleId ? (
            <Action
              icon="checkmark-done-outline"
              label="Llegada"
              a11yLabel="Avisar tu llegada: ya llegué, voy en camino o punto de encuentro"
              onPress={() => setSheet('arrival')}
              busy={sending === 'arrived' || sending === 'trip'}
            />
          ) : null}
          <Action
            icon="home-outline"
            label="Lugares"
            a11yLabel="Tus lugares con aviso de llegada"
            onPress={() => router.push('/places')}
          />
          <Action
            icon="person-circle-outline"
            label="Perfil"
            onPress={() => router.push('/settings/profile')}
          />
          <Action
            icon="alert-circle"
            label="SOS"
            a11yLabel="Pedir ayuda a tus círculos"
            danger
            onPress={() => setSheet('sos')}
            busy={sending === 'sos'}
          />
        </View>
      ) : null}
      {trail ? (
        <View style={styles.trailRow}>
          <Text variant="caption" tone="muted">
            {trail}
          </Text>
          <Button
            label="Ver tus paradas"
            size="sm"
            variant="ghost"
            fullWidth={false}
            onPress={() => router.push('/day')}
          />
        </View>
      ) : null}
      {guardianOf ? (
        <Button
          label="Ver su día"
          icon="calendar-outline"
          size="sm"
          variant="ghost"
          onPress={() =>
            router.push({
              pathname: '/day',
              params: { user: member.user_id, name: member.display_name, days: '30' },
            })
          }
        />
      ) : null}
      {notice ? (
        <Text variant="caption" tone="primary" align="center">
          {notice}
        </Text>
      ) : null}
      <ActionSheet
        visible={sheet === 'share'}
        onClose={() => setSheet(null)}
        header={
          <View style={styles.sheetHead}>
            <Text variant="subheading">Compartir tu ubicación</Text>
            <Text tone="muted">
              El enlace en vivo funciona sin la app y deja de verse al terminar el tiempo.
            </Text>
          </View>
        }
        actions={[
          {
            id: '1h',
            label: 'Enlace en vivo por 1 hora',
            icon: 'link-outline',
            onPress: () => onLink(60),
          },
          {
            id: '8h',
            label: 'Enlace en vivo por 8 horas',
            icon: 'time-outline',
            onPress: () => onLink(480),
          },
          ...(l
            ? [
                {
                  id: 'now',
                  label: 'Solo dónde estoy ahora',
                  icon: 'paper-plane-outline' as const,
                  onPress: () => void onShare(),
                },
              ]
            : []),
          {
            id: 'end',
            label: 'Cortar mis enlaces en vivo',
            icon: 'trash-outline',
            onPress: onEndLinks,
          },
          { id: 'cancel', label: 'Cancelar', icon: 'close', onPress: () => undefined },
        ]}
      />
      <ActionSheet
        visible={sheet === 'arrival'}
        onClose={() => setSheet(null)}
        header={
          <View style={styles.sheetHead}>
            <Text variant="subheading">Avisar tu llegada</Text>
            <Text tone="muted">Lo verá este círculo, en el mapa y en su chat.</Text>
          </View>
        }
        actions={[
          {
            id: 'arrived',
            label: 'Ya llegué',
            icon: 'checkmark-circle-outline',
            onPress: onArrived,
          },
          myTrip
            ? {
                id: 'end-trip',
                label: `Terminar viaje a ${myTrip.dest.name}`,
                icon: 'stop-circle-outline' as const,
                onPress: onEndTrip,
              }
            : {
                id: 'trip',
                label: 'Voy en camino a…',
                icon: 'car-outline' as const,
                onPress: () =>
                  router.push({ pathname: '/trip', params: { circle: circleId ?? '' } }),
              },
          meeting
            ? {
                id: 'meeting-off',
                label: 'Quitar el punto de encuentro',
                icon: 'trash-outline' as const,
                onPress: onClearMeeting,
              }
            : {
                id: 'meeting',
                label: 'Punto de encuentro donde estoy',
                icon: 'people-outline' as const,
                onPress: onSetMeeting,
              },
          { id: 'cancel', label: 'Cancelar', icon: 'close', onPress: () => undefined },
        ]}
      />
      <ActionSheet
        visible={sheet === 'sos'}
        onClose={() => setSheet(null)}
        header={
          <View style={styles.sheetHead}>
            <Text variant="subheading">¿Enviar SOS?</Text>
            <Text tone="muted">
              Todos tus círculos recibirán una alerta urgente con tu ubicación de ahora, aunque
              estés en pausa.
            </Text>
          </View>
        }
        actions={[
          { id: 'go', label: 'Enviar SOS', icon: 'alert-circle', onPress: onSos },
          { id: 'cancel', label: 'Cancelar', icon: 'close', onPress: () => undefined },
        ]}
      />
    </View>
  );
}

function InfoRow({
  icon,
  title,
  text,
  tint,
  onLongPress,
}: {
  icon: IconName;
  title: string;
  text: string;
  tint?: string;
  onLongPress?: () => void;
}) {
  const t = useTheme();
  const body = (
    <>
      <View style={[styles.infoIcon, { backgroundColor: t.colors.surface }]}>
        <Icon name={icon} size={18} color={tint ?? t.colors.primary} />
      </View>
      <View style={styles.flex}>
        <Text variant="caption" tone="subtle">
          {title}
        </Text>
        <Text variant="body" color={tint}>
          {text}
        </Text>
      </View>
    </>
  );
  if (!onLongPress) {
    return (
      <View style={styles.infoRow} accessible accessibilityLabel={`${title}. ${text}`}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityLabel={`${title}. ${text}`}
      accessibilityHint="Mantén pulsado para copiar la dirección"
      accessibilityActions={[{ name: 'longpress', label: 'Copiar dirección' }]}
      onAccessibilityAction={onLongPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.infoRow, pressed && { opacity: 0.7 }]}
    >
      {body}
    </Pressable>
  );
}

function Action({
  icon,
  label,
  a11yLabel,
  onPress,
  busy,
  active,
  primary,
  danger,
}: {
  icon: IconName;
  label: string;
  a11yLabel?: string;
  onPress: () => void;
  busy?: boolean;
  active?: boolean;
  primary?: boolean;
  danger?: boolean;
}) {
  const t = useTheme();
  const filled = active || primary || danger;
  const fg = filled ? t.colors.onPrimary : t.colors.primary;
  const fill = danger ? t.colors.danger : t.colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityState={{ busy: !!busy, selected: !!active }}
      disabled={busy}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: filled ? fill : t.colors.primarySoft },
        pressed && styles.pressed,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Icon name={icon} size={22} color={fg} />}
      <Text
        variant="caption"
        color={fg}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
        style={styles.actionLabel}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  focus: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4, minHeight: 64 },
  focusText: { flex: 1, gap: 1 },
  chips: { alignItems: 'flex-end', gap: 4 },
  shrink: { flexShrink: 1 },
  detailHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingBottom: spacing.sm,
  },
  headMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4 },
  detail: { gap: spacing.sm + 4, paddingTop: spacing.xs, paddingBottom: spacing.sm },
  statusNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
  },
  card: { borderRadius: radius.lg, paddingHorizontal: spacing.sm + 4, paddingVertical: spacing.xs },
  cardSep: { height: StyleSheet.hairlineWidth, marginLeft: 48 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingVertical: spacing.sm + 2,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  trailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  sheetHead: { gap: 4, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 60,
    borderRadius: radius.md,
    paddingHorizontal: 2,
  },
  actionLabel: { fontFamily: fontFamily.semibold },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});

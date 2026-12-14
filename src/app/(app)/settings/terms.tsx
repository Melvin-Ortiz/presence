import { Stack, router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { GlyphIcon, Icon, type IconName, Screen, Text } from '@/ui/components';
import { Tile } from '@/ui/depth';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const SUMMARY: { icon: IconName; value: string; label: string }[] = [
  { icon: 'pricetag-outline', value: 'Gratis', label: 'Sin anuncios' },
  { icon: 'hand-left-outline', value: 'Permiso', label: 'De todos' },
  { icon: 'heart-outline', value: 'Respeto', label: 'En los chats' },
];

const RULES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'gift-outline',
    title: 'Un servicio gratuito',
    text: 'Presence es gratis y sin anuncios. Se ofrece tal cual, sin garantía de que esté siempre disponible ni libre de errores.',
  },
  {
    icon: 'person-add-outline',
    title: 'Comparte con consentimiento',
    text: 'Únete solo a círculos de gente que conoces y que quiere compartir contigo. No uses Presence para vigilar a nadie sin su permiso.',
  },
  {
    icon: 'chatbubbles-outline',
    title: 'Respeto en los chats',
    text: 'Nada de contenido ilegal, acoso ni spam. Quien gestiona Presence puede eliminar las cuentas que lo hagan.',
  },
  {
    icon: 'key-outline',
    title: 'Tu cuenta es tuya',
    text: 'Protege tu contraseña y no compartas tu cuenta. Puedes eliminarla cuando quieras desde Ajustes.',
  },
  {
    icon: 'sparkles-outline',
    title: 'Si algo cambia',
    text: 'Te lo contamos en el historial de versiones.',
  },
];

export default function Terms() {
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerTerms" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Términos
          </Text>
          <Text tone="muted">Las reglas, en claro.</Text>
        </View>
      </IdentityHeader>

      <Tile style={[styles.card, styles.summary]}>
        {SUMMARY.map((s, i) => (
          <View
            key={s.value}
            accessible
            accessibilityLabel={`${s.value}, ${s.label}`}
            style={[
              styles.pillar,
              i > 0 && {
                borderLeftWidth: StyleSheet.hairlineWidth,
                borderLeftColor: t.colors.border,
              },
            ]}
          >
            <GlyphIcon
              name={s.icon}
              size={18}
              color={t.colors.primary}
              bg={t.colors.primarySoft}
              style={styles.pillarIcon}
            />
            <Text variant="bodyStrong" numberOfLines={1}>
              {s.value}
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {s.label}
            </Text>
          </View>
        ))}
      </Tile>

      <View
        accessible
        accessibilityRole="alert"
        style={[
          styles.card,
          styles.warning,
          { backgroundColor: t.colors.warnSoft, borderColor: t.colors.warn },
        ]}
      >
        <Icon name="medkit-outline" size={22} color={t.colors.warn} />
        <View style={styles.flex}>
          <Text variant="bodyStrong">No es para emergencias</Text>
          <Text variant="caption" tone="muted">
            La ubicación puede retrasarse o fallar por la señal, la batería o el teléfono. En una
            emergencia, llama a los servicios de tu país.
          </Text>
        </View>
      </View>

      <View style={styles.group}>
        <Text variant="overline" tone="subtle" accessibilityRole="header" style={styles.groupTitle}>
          Las reglas
        </Text>
        <Tile flat style={[styles.card, styles.rules]}>
          {RULES.map((r, i) => (
            <View key={r.title} accessible style={styles.rule}>
              <View style={styles.rail}>
                <GlyphIcon
                  name={r.icon}
                  size={16}
                  color={t.colors.primary}
                  bg={t.colors.primarySoft}
                  style={styles.ruleIcon}
                />
                {i < RULES.length - 1 ? (
                  <View style={[styles.line, { backgroundColor: t.colors.border }]} />
                ) : null}
              </View>
              <View style={[styles.flex, styles.ruleText]}>
                <Text variant="caption" tone="primary">
                  {`Regla ${i + 1}`}
                </Text>
                <Text variant="bodyStrong">{r.title}</Text>
                <Text tone="muted">{r.text}</Text>
              </View>
            </View>
          ))}
        </Tile>
      </View>

      <View style={styles.links}>
        <LinkCard
          icon="document-text-outline"
          label="Términos de Uso completos"
          href={{ pathname: '/legal/[doc]', params: { doc: 'terminos' } }}
        />
        <LinkCard icon="library-outline" label="Todos los documentos" href="/legal" />
        <LinkCard
          icon="shield-checkmark-outline"
          label="Privacidad y datos"
          href="/settings/privacy"
        />
        <LinkCard
          icon="calendar-outline"
          label="Historial de versiones"
          href="/settings/releases"
        />
      </View>
    </Screen>
  );
}

function LinkCard({ icon, label, href }: { icon: IconName; label: string; href: Href }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => {
        haptics.tap();
        router.push(href);
      }}
      style={({ pressed }) => [
        styles.card,
        styles.link,
        { backgroundColor: t.colors.surface, borderColor: t.colors.border },
        pressed && { backgroundColor: t.colors.surfaceAlt },
      ]}
    >
      <Icon name={icon} size={18} color={t.colors.primary} />
      <Text variant="bodyStrong" numberOfLines={1} style={styles.flex}>
        {label}
      </Text>
      <Icon name="chevron-forward" size={16} color={t.colors.subtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  summary: { flexDirection: 'row', marginTop: -spacing.md },
  pillar: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  pillarIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  warning: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderWidth: 1,
  },
  group: { gap: spacing.sm },
  groupTitle: { paddingHorizontal: spacing.xs },
  rules: { padding: spacing.md, paddingBottom: spacing.xs },
  rule: { flexDirection: 'row', gap: spacing.sm + 4 },
  rail: { alignItems: 'center' },
  ruleIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: { width: 2, flex: 1, minHeight: 12, marginVertical: 4 },
  ruleText: { paddingBottom: spacing.md, paddingTop: 1 },
  links: { gap: spacing.sm },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 6,
  },
});

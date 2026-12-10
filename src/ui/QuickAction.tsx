import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { CARD_ICONS, type CardIconName } from './card-icons';
import { Icon, Text, type IconName } from './components';
import { haptics } from './haptics';
import { radius, spacing } from './theme';
import { colorBase, Gloss, Raised, surfaceBase } from './depth';
import { useTheme } from './ThemeProvider';

/**
 * Half-width action card: the gradient one is the screen's main action, the plain one the
 * alternative. Shows the 3D card icon when there is one, else an Ionicon on a soft disc.
 */
export function QuickAction({
  art,
  icon,
  title,
  body,
  primary,
  onPress,
}: {
  art?: CardIconName;
  icon?: IconName;
  title: string;
  body: string;
  primary?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const fg = primary ? '#FFFFFF' : t.colors.primary;
  const content = (
    <>
      <View style={styles.top}>
        <View
          style={[
            styles.iconDisc,
            { backgroundColor: primary ? 'rgba(255,255,255,0.92)' : t.colors.primarySoft },
          ]}
        >
          {art ? (
            <Image source={CARD_ICONS[art]} style={styles.art} contentFit="contain" />
          ) : icon ? (
            <Icon name={icon} size={24} color={t.colors.primary} />
          ) : null}
        </View>
        <Icon name="chevron-forward" size={18} color={fg} />
      </View>
      <View>
        <Text variant="bodyStrong" color={primary ? '#FFFFFF' : undefined} numberOfLines={1}>
          {title}
        </Text>
        <Text
          variant="caption"
          color={primary ? 'rgba(255,255,255,0.85)' : t.colors.muted}
          numberOfLines={1}
        >
          {body}
        </Text>
      </View>
    </>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={body}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={styles.flex}
    >
      {({ pressed }) => (
        <Raised
          radius={radius.xl}
          base={primary ? colorBase(t.colors.gradient[1]) : surfaceBase(t)}
          pressed={pressed}
          style={styles.flex}
        >
          {primary ? (
            <LinearGradient
              colors={t.colors.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.card}
            >
              <Gloss radius={radius.xl} />
              {content}
            </LinearGradient>
          ) : (
            <View
              style={[
                styles.card,
                styles.border,
                { backgroundColor: t.colors.surface, borderColor: t.colors.border },
              ]}
            >
              {content}
            </View>
          )}
        </Raised>
      )}
    </Pressable>
  );
}

/** Row that lays out two QuickActions side by side. */
export function QuickActions({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  card: {
    flexGrow: 1,
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.xl,
    minHeight: 116,
    justifyContent: 'space-between',
  },
  border: { borderWidth: StyleSheet.hairlineWidth },
  art: { width: 40, height: 40 },
  iconDisc: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

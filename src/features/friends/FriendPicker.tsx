import { StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import type { Friend } from './model';
import { ListCard, PersonRow } from './ui';

/** Tick friends to invite. Friends who can't be picked (already in) show why instead. */
export function FriendPicker({
  friends,
  picked,
  onToggle,
  title = 'Invita a tus amigos',
  unavailable,
}: {
  friends: readonly Friend[];
  picked: readonly string[];
  onToggle: (userId: string) => void;
  title?: string;
  /** user id → reason ("Ya es miembro", "Invitado"). */
  unavailable?: ReadonlyMap<string, string>;
}) {
  const t = useTheme();
  return (
    <ListCard title={picked.length > 0 ? `${title} · ${picked.length}` : title}>
      {friends.map((f, i) => {
        const reason = unavailable?.get(f.user_id);
        const on = picked.includes(f.user_id);
        return (
          <PersonRow
            key={f.user_id}
            first={i === 0}
            person={f}
            subtitle={reason ?? f.status_text}
            onPress={reason ? undefined : () => onToggle(f.user_id)}
            hint={on ? 'Quitar de la invitación' : 'Invitar'}
            right={
              reason ? null : (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={[
                    styles.check,
                    on
                      ? { backgroundColor: t.colors.primary, borderColor: t.colors.primary }
                      : { borderColor: t.colors.border },
                  ]}
                >
                  {on ? <Icon name="checkmark" size={16} color={t.colors.onPrimary} /> : null}
                </View>
              )
            }
          />
        );
      })}
      {friends.length === 0 ? (
        <View style={styles.empty}>
          <Text tone="muted" align="center">
            Aún no tienes amigos para invitar.
          </Text>
        </View>
      ) : null}
    </ListCard>
  );
}

const styles = StyleSheet.create({
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { padding: spacing.lg },
});

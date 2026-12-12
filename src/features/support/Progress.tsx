import { StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { PROGRESS_STEPS, progressIndex, type TicketStatus } from './model';

const NODE = 24;

/** Received → answered → resolved, as a row of dots joined by a line. */
export function TicketProgress({ status }: { status: TicketStatus }) {
  const t = useTheme();
  const current = progressIndex(status);
  return (
    <View accessible accessibilityLabel={`Estado: ${PROGRESS_STEPS[current]}`} style={styles.row}>
      {PROGRESS_STEPS.map((label, i) => {
        const reached = i <= current;
        const here = i === current && current < PROGRESS_STEPS.length - 1;
        return (
          <View key={label} style={styles.step}>
            <View style={styles.track}>
              <View
                style={[
                  styles.line,
                  {
                    backgroundColor:
                      i > 0 && reached ? t.colors.primary : i > 0 ? t.colors.border : 'transparent',
                  },
                ]}
              />
              <View
                style={[
                  styles.node,
                  {
                    backgroundColor: reached
                      ? here
                        ? t.colors.primarySoft
                        : t.colors.primary
                      : t.colors.surfaceAlt,
                    borderColor: reached ? t.colors.primary : t.colors.border,
                  },
                ]}
              >
                {reached && !here ? (
                  <Icon name="checkmark" size={14} color={t.colors.onPrimary} />
                ) : here ? (
                  <View style={[styles.dot, { backgroundColor: t.colors.primary }]} />
                ) : null}
              </View>
              <View
                style={[
                  styles.line,
                  {
                    backgroundColor:
                      i < PROGRESS_STEPS.length - 1 && i < current
                        ? t.colors.primary
                        : i < PROGRESS_STEPS.length - 1
                          ? t.colors.border
                          : 'transparent',
                  },
                ]}
              />
            </View>
            <Text
              variant="caption"
              tone={reached ? undefined : 'subtle'}
              align="center"
              numberOfLines={1}
            >
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignSelf: 'stretch' },
  step: { flex: 1, alignItems: 'center', gap: spacing.xs },
  track: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  line: { flex: 1, height: 2 },
  node: {
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});

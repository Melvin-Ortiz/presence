import { StyleSheet, View } from 'react-native';

import { Text } from '@/ui/components';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** A short numbered "what happens next" list, with a line joining the steps. */
export function StepsCard({ title, steps }: { title: string; steps: string[] }) {
  const t = useTheme();
  return (
    <View
      style={[styles.steps, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
    >
      <Text variant="overline" tone="primary">
        {title}
      </Text>
      {steps.map((step, i) => (
        <View key={step} style={styles.step}>
          <View style={styles.stepRail}>
            <View style={[styles.stepNum, { backgroundColor: t.colors.primarySoft }]}>
              <Text variant="label" tone="primary">
                {i + 1}
              </Text>
            </View>
            {i < steps.length - 1 ? (
              <View style={[styles.stepLine, { backgroundColor: t.colors.border }]} />
            ) : null}
          </View>
          <Text style={[styles.flex, styles.stepText]}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  steps: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  step: { flexDirection: 'row', gap: spacing.sm + 4 },
  stepRail: { alignItems: 'center' },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: { width: 2, flex: 1, minHeight: 10, marginTop: 4 },
  stepText: { paddingTop: 3, paddingBottom: spacing.sm },
});

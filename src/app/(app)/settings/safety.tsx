// Safety (D36): automatic notices the phone sends by itself, with the app closed too.
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { safetySettings, saveSafetySettings } from '@/features/safety/api';
import {
  RowDivider,
  SettingsCard,
  SettingsSection,
  SettingsSwitchRow,
} from '@/features/settings/components';
import { Text } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function SafetyScreen() {
  const t = useTheme();
  const [s, setS] = useState(safetySettings);
  const change = (next: typeof s) => {
    saveSafetySettings(next);
    setS(next);
  };
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text tone="muted">
          Avisos que tu teléfono envía solo, aunque la app esté cerrada, mientras compartes tu
          ubicación.
        </Text>
        <SettingsSection title="Avisos automáticos" icon="shield-checkmark-outline">
          <SettingsCard>
            <SettingsSwitchRow
              icon="car-outline"
              title="Detectar choques"
              subtitle="Si vas en un vehículo y se detiene de golpe, te preguntamos si estás bien. Si no respondes en 1 minuto, tus círculos reciben un SOS."
              value={s.crash}
              onValueChange={(crash) => change({ ...s, crash })}
            />
            <RowDivider />
            <SettingsSwitchRow
              icon="hourglass-outline"
              title="Avisar si me quedo quieto"
              subtitle="Si pasas 2 horas sin moverte fuera de tus lugares, tus círculos reciben un aviso con tu ubicación."
              value={s.still}
              onValueChange={(still) => change({ ...s, still })}
            />
          </SettingsCard>
        </SettingsSection>
        <Text variant="caption" tone="subtle">
          La detección de choques usa la velocidad del GPS: no detecta caídas y puede fallar sin
          buena señal. No reemplaza a los servicios de emergencia.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.lg, paddingBottom: spacing.xl },
});

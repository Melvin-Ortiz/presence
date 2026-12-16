// Family mode (D37): the pieces the minor sees, so every screen says the same thing.
import { StyleSheet, View } from 'react-native';

import { RowDivider, SettingsCard, SettingsRow } from '@/features/settings/components';
import { Text, type IconName } from '@/ui/components';
import { spacing } from '@/ui/theme';

import { GUARDIANS_SEE } from './rules';

const SEE_ICONS: IconName[] = [
  'location-outline',
  'calendar-outline',
  'battery-half-outline',
  'flag-outline',
  'alert-circle-outline',
];

/** "Tus tutores podrán ver": the full list, never shortened. */
export function GuardiansSeeList({ title = 'Tus tutores podrán ver' }: { title?: string }) {
  return (
    <View style={styles.block}>
      <Text variant="subheading">{title}</Text>
      <SettingsCard>
        {GUARDIANS_SEE.map((item, i) => (
          <View key={item}>
            {i > 0 ? <RowDivider /> : null}
            <SettingsRow icon={SEE_ICONS[i]} title={item} />
          </View>
        ))}
      </SettingsCard>
    </View>
  );
}

export const CHILD_RULES =
  'Mientras seas menor de edad no podrás pausar tu ubicación ni salir de este círculo. Si necesitas privacidad un rato, puedes pedirles una pausa.';

export const GUARDIAN_RULES =
  'Verás la ubicación en tiempo real de los menores de este círculo y su historial de 30 días, y recibirás avisos si apagan la ubicación, quitan un permiso o piden una pausa. Ellos saben exactamente qué ves.';

const styles = StyleSheet.create({
  block: { gap: spacing.sm },
});

// Family mode (D37): "Ver qué pueden ver", opened from the minor's banner on the map.
import { Stack, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CHILD_RULES, GuardiansSeeList } from '@/features/family/components';
import { Button, Screen, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';

export default function FamilyInfo() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Círculo familiar' }} />
      <View style={styles.head}>
        <Text variant="title" accessibilityRole="header">
          Qué ven tus tutores
        </Text>
        <Text tone="muted">{CHILD_RULES}</Text>
      </View>
      <GuardiansSeeList title="Tus tutores ven" />
      <Text variant="caption" tone="muted">
        Cuando cumplas 18 años tu cuenta pasa a ser normal y decides tú.
      </Text>
      <Button label="Pedir una pausa" icon="pause-outline" onPress={() => router.push('/pause')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xs },
});

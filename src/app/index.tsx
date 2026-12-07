import { StyleSheet, Text, View } from 'react-native';

import { readPublicEnv } from '@/config/env';

export default function Home() {
  const env = readPublicEnv();
  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        Hola Presence
      </Text>
      <Text style={styles.subtitle}>
        {env.ok
          ? 'Configuración de Supabase lista.'
          : `Falta configurar: ${env.missing.join(', ')}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 32, fontWeight: '700' },
  subtitle: { fontSize: 16, textAlign: 'center' },
});

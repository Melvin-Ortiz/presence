// "¿Estás bien?" after a possible crash (D36). No answer in a minute sends the SOS by itself
// (also from the background task); here the person can stop it or ask for help at once.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cancelCrash, pendingCrash, sendCrashSos } from '@/features/safety/api';
import { CRASH_ANSWER_MS } from '@/features/safety/rules';
import { Button, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function CrashCheckScreen() {
  const t = useTheme();
  const [crash] = useState(pendingCrash);
  const [now, setNow] = useState(() => Date.now());
  const [sent, setSent] = useState(false);
  const left = crash ? Math.max(0, Math.ceil((crash.at + CRASH_ANSWER_MS - now) / 1000)) : 0;

  // Counts down; at zero the SOS goes out (the background task would send it too).
  useEffect(() => {
    if (!crash || sent) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= crash.at + CRASH_ANSWER_MS && pendingCrash()) {
        clearInterval(id);
        setSent(true);
        haptics.warning();
        void sendCrashSos();
      }
    }, 500);
    return () => clearInterval(id);
  }, [crash, sent]);

  const help = () => {
    setSent(true);
    haptics.warning();
    void sendCrashSos();
  };

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: t.colors.background }]}>
      <View style={styles.body}>
        {sent || !crash ? (
          <>
            <Text variant="title" align="center" accessibilityRole="header">
              {sent ? 'Enviamos un SOS' : 'Todo en orden'}
            </Text>
            <Text tone="muted" align="center">
              {sent
                ? 'Tus círculos recibieron tu ubicación. Si puedes, llama a emergencias.'
                : 'No hay ningún aviso pendiente.'}
            </Text>
            <Button label="Volver" variant="secondary" onPress={leave} />
          </>
        ) : (
          <>
            <Text variant="title" align="center" accessibilityRole="header">
              ¿Estás bien?
            </Text>
            <Text tone="muted" align="center">
              Parece que tu vehículo se detuvo de golpe.
            </Text>
            <Text style={[styles.count, { color: t.colors.danger }]} align="center">
              {left}
            </Text>
            <Text tone="muted" align="center">
              Si no respondes, enviaremos un SOS con tu ubicación a tus círculos.
            </Text>
            <Button
              label="Estoy bien"
              onPress={() => {
                haptics.success();
                void cancelCrash().then(leave);
              }}
            />
            <Button label="Pedir ayuda ahora" variant="danger" onPress={help} />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  count: { fontSize: 72, lineHeight: 84, fontWeight: '800' },
});

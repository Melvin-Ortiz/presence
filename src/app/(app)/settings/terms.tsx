import { StyleSheet, View } from 'react-native';

import { Screen, Text } from '@/ui/components';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const TERMS: { title: string; text: string }[] = [
  {
    title: 'Un servicio gratuito',
    text: 'Presence es gratis y no tiene anuncios. Se ofrece tal cual, sin garantía de que esté siempre disponible ni libre de errores.',
  },
  {
    title: 'Comparte con consentimiento',
    text: 'Únete solo a círculos de personas que conoces y que quieren compartir contigo. No uses Presence para vigilar a nadie sin su permiso.',
  },
  {
    title: 'Respeto en los chats',
    text: 'No envíes contenido ilegal, acoso ni spam. Quien gestiona Presence puede eliminar cuentas que lo hagan.',
  },
  {
    title: 'Tu cuenta, tu responsabilidad',
    text: 'Protege tu contraseña y no compartas tu cuenta. Puedes eliminarla cuando quieras desde Ajustes.',
  },
  {
    title: 'No es un servicio de emergencias',
    text: 'La ubicación puede retrasarse o fallar por la señal, la batería o el sistema del teléfono. No dependas de Presence en una emergencia.',
  },
  {
    title: 'Cambios',
    text: 'Si estos términos cambian, lo verás en las novedades de la app.',
  },
];

export default function Terms() {
  const t = useTheme();
  return (
    <Screen>
      <Text tone="muted">Las reglas básicas para usar Presence, en lenguaje claro.</Text>
      {TERMS.map((s, i) => (
        <View
          key={s.title}
          style={[styles.item, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
        >
          <Text variant="label" color={t.colors.primary}>{`${i + 1}`}</Text>
          <View style={styles.flex}>
            <Text variant="bodyStrong">{s.title}</Text>
            <Text tone="muted">{s.text}</Text>
          </View>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 4 },
  item: {
    flexDirection: 'row',
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});

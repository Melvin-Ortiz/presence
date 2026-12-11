import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { fetchAdsConsent, monetizationKeys, saveAdsConsent } from '@/features/monetization/api';
import { CONSENT_OPTIONS, type AdsConsent } from '@/features/monetization/model';
import { toUserMessage } from '@/lib/errors';
import { useFlag } from '@/lib/flags';
import { ErrorText, Loading, Screen, Segmented, Text } from '@/ui/components';
import { Tile } from '@/ui/depth';
import { haptics } from '@/ui/haptics';
import { Illustration } from '@/ui/Illustration';
import { spacing } from '@/ui/theme';

/** Ad consent. Only reachable while the ads_enabled flag is on (docs/MONETIZACION.md). */
export default function AdsConsentScreen() {
  const userId = useUserId();
  const ads = useFlag('ads_enabled');
  const queryClient = useQueryClient();
  const key = [...monetizationKeys.consent, userId];
  const consent = useQuery({ queryKey: key, queryFn: () => fetchAdsConsent(userId) });
  const [error, setError] = useState<string | null>(null);

  if (!ads.enabled) return <Redirect href="/settings/privacy" />;
  if (consent.isPending) return <Loading />;

  async function choose(value: Exclude<AdsConsent, 'unknown'>) {
    setError(null);
    try {
      await saveAdsConsent(userId, value);
      haptics.tap();
      await queryClient.invalidateQueries({ queryKey: key });
    } catch (e) {
      setError(toUserMessage(e));
    }
  }

  const value = consent.data === 'unknown' ? null : (consent.data ?? null);
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Anuncios' }} />
      <Illustration name="adsConsent" height={160} maxWidth={320} style={styles.art} />
      <Tile flat style={styles.card}>
        <Text variant="bodyStrong">Tú eliges</Text>
        <Text tone="muted">
          Nunca hay anuncios en el mapa ni en los chats. Tu ubicación y tus mensajes no se usan para
          anuncios.
        </Text>
      </Tile>
      <Segmented
        label="Anuncios"
        value={value as Exclude<AdsConsent, 'unknown'>}
        onChange={(v) => void choose(v)}
        options={CONSENT_OPTIONS}
      />
      <Text variant="caption" tone="muted">
        «Según mis intereses» usa datos de uso de la app, nunca tu ubicación. Puedes cambiarlo
        cuando quieras.
      </Text>
      {error ? <ErrorText>{error}</ErrorText> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.md, gap: spacing.xs },
  art: { alignSelf: 'center' },
});

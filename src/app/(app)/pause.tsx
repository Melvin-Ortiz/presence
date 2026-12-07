import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { useUserId } from '@/features/auth/session';
import { fetchProfile } from '@/features/profile/api';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { pauseSharing, resumeSharing } from '@/location/lifecycle';
import { PAUSE_OPTIONS, pauseLabel, type PauseOption } from '@/location/pause';
import { Body, Button, ErrorText, Loading, Screen, Title } from '@/ui/components';

export default function PauseScreen() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId),
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (profile.isPending) return <Loading />;
  const label = pauseLabel(profile.data?.sharing_paused_until);

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    setError(null);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile(userId) });
      await queryClient.invalidateQueries({ queryKey: ['map-members'] });
      router.back();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen>
      <Title>{label ?? 'Estás compartiendo tu ubicación'}</Title>
      <Body>
        Mientras está en pausa, tu círculo ve “En pausa” en lugar de tu ubicación, y Presence no
        guarda ni envía dónde estás.
      </Body>
      <ErrorText>{error}</ErrorText>
      {label ? (
        <Button
          label="Reanudar ahora"
          onPress={() => run('resume', () => resumeSharing(userId))}
          loading={busy === 'resume'}
        />
      ) : null}
      {PAUSE_OPTIONS.map((o) => (
        <Button
          key={o.id}
          label={`Pausar: ${o.label}`}
          variant="secondary"
          onPress={() => run(o.id, () => pauseSharing(userId, o.id as PauseOption))}
          loading={busy === o.id}
          disabled={busy !== null && busy !== o.id}
        />
      ))}
    </Screen>
  );
}

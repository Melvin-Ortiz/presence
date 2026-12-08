import { useLocalSearchParams } from 'expo-router';

import { RELEASES } from '@/lib/changelog';
import { ReleaseList } from '@/features/settings/ReleaseList';
import { Screen, Section } from '@/ui/components';

export default function Releases() {
  const { open } = useLocalSearchParams<{ open?: string }>();
  const known = open && RELEASES.some((r) => r.id === open) ? open : undefined;
  if (RELEASES.length === 0) {
    return (
      <Screen>
        <Section footer="Todavía no hay novedades publicadas.">{null}</Section>
      </Screen>
    );
  }
  return (
    <Screen>
      <Section
        title={`${RELEASES.length} versiones`}
        footer="Toca una versión para ver sus cambios."
      >
        <ReleaseList releases={RELEASES} initialOpen={known} />
      </Section>
    </Screen>
  );
}

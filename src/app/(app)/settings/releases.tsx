import { RELEASES } from '@/lib/changelog';
import { ReleaseList } from '@/features/settings/ReleaseList';
import { Screen, Section } from '@/ui/components';

export default function Releases() {
  return (
    <Screen>
      <Section
        title={`${RELEASES.length} versiones`}
        footer="Toca una versión para ver sus cambios."
      >
        <ReleaseList releases={RELEASES} />
      </Section>
    </Screen>
  );
}

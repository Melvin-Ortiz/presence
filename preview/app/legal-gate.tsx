// The "accept the new versions" gate over the settings screen (?old=1: an earlier version
// was accepted, so it reads as an update instead of a first acceptance).
import { useQueryClient } from '@tanstack/react-query';

import Settings from '@/app/(app)/settings/index';
import { LegalUpdateGate, legalKeys } from '@/features/legal/LegalUpdateGate';

import { ME } from '../fixtures';

const old = new URLSearchParams(globalThis.location?.search ?? '').get('old') === '1';

export default function LegalGatePreview() {
  const client = useQueryClient();
  if (!client.getQueryData(legalKeys.acceptances(ME))) {
    client.setQueryData(
      legalKeys.acceptances(ME),
      old ? [{ document: 'terminos', version: '0.9', accepted_at: '2026-01-01T00:00:00Z' }] : [],
    );
  }
  return (
    <>
      <Settings />
      <LegalUpdateGate userId={ME} />
    </>
  );
}

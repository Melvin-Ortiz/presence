// Keeps telemetry in step with the session and the person's privacy choices.
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useSession } from '@/features/auth/session';
import { fetchPrivacySettings, friendKeys } from '@/features/friends/api';

import { flushTelemetry, setTelemetryConsent, setTelemetryUser, startTelemetry } from './index';

export function TelemetryBridge() {
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const settings = useQuery({
    queryKey: friendKeys.privacy,
    queryFn: fetchPrivacySettings,
    enabled: userId !== null,
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    startTelemetry();
  }, []);

  useEffect(() => {
    setTelemetryUser(userId);
  }, [userId]);

  const analytics = settings.data?.analytics_enabled;
  const crashReports = settings.data?.crash_reports_enabled;
  useEffect(() => {
    if (analytics === undefined || crashReports === undefined) return;
    setTelemetryConsent({ analytics, crashReports });
    void flushTelemetry();
  }, [analytics, crashReports]);

  return null;
}

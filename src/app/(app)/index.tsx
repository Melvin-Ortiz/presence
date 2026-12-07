import { Redirect } from 'expo-router';

import { MapScreen } from '@/features/map/MapScreen';
import { isOnboardingDone } from '@/permissions/onboarding';

export default function Home() {
  if (!isOnboardingDone()) return <Redirect href="/onboarding" />;
  return <MapScreen />;
}

import { NativeModule, requireOptionalNativeModule } from 'expo';

import type { BackgroundRefreshStatus } from './PresenceDevice.types';

declare class PresenceDeviceModule extends NativeModule<Record<string, never>> {
  isIgnoringBatteryOptimizations(): boolean;
  getBackgroundRefreshStatus(): Promise<BackgroundRefreshStatus>;
}

// Optional so unit tests and Expo Go do not crash; callers handle `null`.
export default requireOptionalNativeModule<PresenceDeviceModule>('PresenceDevice');

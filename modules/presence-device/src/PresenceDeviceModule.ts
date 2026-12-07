import { NativeModule, requireOptionalNativeModule } from 'expo';

import type { BackgroundRefreshStatus } from './PresenceDevice.types';

declare class PresenceDeviceModule extends NativeModule<Record<string, never>> {
  isIgnoringBatteryOptimizations(): boolean;
  getBackgroundRefreshStatus(): Promise<BackgroundRefreshStatus>;
  /** Android: restart the location foreground service after reboot/update. No-op on iOS. */
  setRestartOnBoot(enabled: boolean, taskName: string, title: string, body: string): boolean;
}

// Optional so unit tests and Expo Go do not crash; callers handle `null`.
export default requireOptionalNativeModule<PresenceDeviceModule>('PresenceDevice');

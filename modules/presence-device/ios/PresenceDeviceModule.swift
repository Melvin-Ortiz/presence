import ExpoModulesCore
import UIKit

// Device status that Expo SDK does not expose (docs/02-arquitectura.md).
public class PresenceDeviceModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PresenceDevice")

    // Android-only concept; iOS has no battery optimization exclusion.
    Function("isIgnoringBatteryOptimizations") {
      return true
    }

    // Settings > General > Background App Refresh.
    AsyncFunction("getBackgroundRefreshStatus") { () -> String in
      switch UIApplication.shared.backgroundRefreshStatus {
      case .available:
        return "available"
      case .denied:
        return "denied"
      case .restricted:
        return "restricted"
      @unknown default:
        return "available"
      }
    }.runOnQueue(.main)
  }
}

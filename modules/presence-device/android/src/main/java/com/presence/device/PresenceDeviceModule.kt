package com.presence.device

import android.content.Context
import android.os.PowerManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Device status that Expo SDK does not expose (docs/02-arquitectura.md).
class PresenceDeviceModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("PresenceDevice")

    // True when Android battery optimization will not stop Presence in the background.
    Function("isIgnoringBatteryOptimizations") {
      val context = appContext.reactContext ?: return@Function false
      val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      power.isIgnoringBatteryOptimizations(context.packageName)
    }

    // Remembers whether sharing is on, so BootReceiver can restart it after a reboot.
    Function("setRestartOnBoot") { enabled: Boolean, taskName: String, title: String, body: String ->
      val context = appContext.reactContext ?: return@Function false
      BootRestart.configure(context.applicationContext, enabled, taskName, title, body)
      true
    }

    // iOS-only setting; Android has no equivalent.
    AsyncFunction("getBackgroundRefreshStatus") {
      "available"
    }
  }
}

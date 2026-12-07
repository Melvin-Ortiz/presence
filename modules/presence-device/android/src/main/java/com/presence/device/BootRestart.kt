package com.presence.device

import android.Manifest
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.util.Log

// What the boot receiver needs to restart sharing; written from JS when sharing starts/stops.
object BootRestart {
  private const val TAG = "PresenceBootRestart"
  private const val PREFS = "presence.boot_restart"
  // expo-location's foreground service (declared in its own manifest). Referenced by name so this
  // module does not compile against expo-location internals.
  private const val LOCATION_SERVICE = "expo.modules.location.services.LocationTaskService"

  fun configure(context: Context, enabled: Boolean, taskName: String, title: String, body: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putBoolean("enabled", enabled)
      .putString("taskName", taskName)
      .putString("title", title)
      .putString("body", body)
      .apply()
  }

  fun isEnabled(context: Context): Boolean =
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean("enabled", false)

  fun restart(context: Context) {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    if (!prefs.getBoolean("enabled", false)) return
    // Android 14+ refuses a location foreground service without the permission; never crash on boot.
    val granted = context.checkSelfPermission(Manifest.permission.ACCESS_BACKGROUND_LOCATION) ==
      PackageManager.PERMISSION_GRANTED
    if (!granted) {
      Log.w(TAG, "Background location not granted: not restarting")
      return
    }
    val taskName = prefs.getString("taskName", null) ?: return
    val options = Bundle().apply {
      putString("notificationTitle", prefs.getString("title", null))
      putString("notificationBody", prefs.getString("body", null))
    }
    val intent = Intent().apply {
      component = ComponentName(context.packageName, LOCATION_SERVICE)
      putExtra("appId", context.packageName)
      putExtra("taskName", taskName)
      putExtra("killService", false)
      putExtra("serviceOptions", options)
    }
    try {
      context.startForegroundService(intent)
    } catch (e: RuntimeException) {
      Log.w(TAG, "Could not restart the location service", e)
    }
  }
}

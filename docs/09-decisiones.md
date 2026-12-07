# 9. Registro de decisiones y verificaciones

Cada entrada dice qué se decidió, por qué y con qué fuente. Las fuentes se consultaron el 6 de diciembre de 2026.

## D1. Expo SDK 58 y React Native 0.88 (verificado)
SDK 58 salió el 15 de octubre de 2026 con React Native 0.88 (npm: `expo@58.1.1`, `react-native@0.88.1`). La nueva arquitectura es obligatoria desde SDK 55. La guía de actualización menciona cambios en builds *release* de Android y que la API estricta de TypeScript es la predeterminada: revisarlos en la fase 0.
- https://expo.dev/changelog/sdk-58
- https://expo.dev/blog/how-to-upgrade-to-sdk-58
- https://docs.expo.dev/guides/new-architecture

## D2. MapLibre es compatible (verificado)
`@maplibre/maplibre-react-native` 11.5.2 (1 de diciembre de 2026) pide `expo >= 54` y `react-native >= 0.80`; desde la v11 solo admite la nueva arquitectura, que es la que usa SDK 58. Trae config plugin para Expo. No funciona en Expo Go.
- https://maplibre.org/maplibre-react-native/docs/setup/expo
- https://github.com/maplibre/maplibre-react-native/releases

## D3. iOS: no hace falta un módulo de "cambios significativos" (cambio de decisión)
Antes: crear `modules/significant-location` si la API estándar no alcanzaba. Ahora: no se planea. El código de `expo-location@58.0.24` (`ios/TaskConsumers/EXLocationTaskConsumer.m`) llama a `startUpdatingLocation` **y** `startMonitoringSignificantLocationChanges` al iniciar la tarea, con `allowsBackgroundLocationUpdates = YES`. La documentación oficial no lo menciona, así que se confirma en el iPhone en la fase 3.
- https://docs.expo.dev/versions/v58.0.0/sdk/location/
- https://github.com/expo/expo/tree/main/packages/expo-location/ios

## D4. Android: reinicio del teléfono necesita un módulo local (decisión nueva)
La documentación de `expo-location` 58: "Background location will stop if the user terminates the app" y "A terminated app will not automatically restart when a location or geofencing event occurs". El plugin declara `RECEIVE_BOOT_COMPLETED` pero la API estable no registra receptor de arranque. Para el criterio de la fase 3 se amplía el módulo local `modules/presence-device` (Expo Modules API; ver D13). Android 15 restringe `BOOT_COMPLETED` para otros tipos de servicio, no para `location`; se confirma en el Android real.
- https://docs.expo.dev/versions/v58.0.0/sdk/location/
- https://developer.android.com/about/versions/15/changes/foreground-service-types

## D5. `expo-notifications` sin APNs (decisión nueva)
Su config plugin añade `aps-environment` por defecto (`enableRemoteNotifications = true`). Ese permiso exige cuenta de pago, así que se configura `enableRemoteNotifications: false`. Las notificaciones locales siguen funcionando.

## D6. Claves de Supabase: publishable/secret (cambio de nombre)
Supabase retira `anon` y `service_role` a principios de 2027. Se usa `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) en la app y la secret key solo en Edge Functions.
- https://supabase.com/docs/guides/api/api-keys

## D7. Límites de Supabase Free (verificado)
500 MB de base, 1 GB de archivos, 5 GB de egreso, 200 conexiones Realtime simultáneas, 2 M de mensajes Realtime/mes, 500.000 invocaciones de Edge Functions, 2 proyectos activos, pausa tras 1 semana sin actividad, sin copias de seguridad automáticas. Sobra para 2-20 personas. La página no aclara si `pg_cron`/`pg_net` están en Free: se comprueba en la fase 0, con plan B documentado en [04-modelo-de-datos.md](04-modelo-de-datos.md).
- https://supabase.com/pricing
- https://supabase.com/docs/guides/cron

## D8. GitHub Actions ahora se mide en dinero (verificado)
GitHub Free incluye 12 USD/mes de cómputo para repos privados; macOS cuesta 0,062 USD/min (≈190 min al mes). Sin forma de pago, al agotarse "usage is blocked": no hay cobro. En repos públicos los runners estándar son gratis e ilimitados. `macos-latest` = macOS 26, Xcode 26.6 por defecto. **El repo es privado hoy.**
- https://docs.github.com/en/billing/concepts/product-billing/github-actions
- https://docs.github.com/en/actions/reference/runners/github-hosted-runners
- https://github.com/actions/runner-images/blob/main/images/macos/macos-26-arm64-Readme.md

## D9. SideStore en iOS 26 (verificado con fuentes de la comunidad)
Funciona en iOS 26 con la versión más reciente o *nightly* y la VPN local LocalDevVPN para renovar desde el iPhone. Hubo fallos al renovar en iOS 26.4 con versiones viejas. No hay anuncio oficial: volver a comprobar antes de la fase 5.
- https://github.com/SideStore/SideStore
- https://github.com/SideStore/SideStore/issues/1237
- https://iphonesoft.fr/2026/03/11/guide-ios-26-installer-sidestore-livecontainer-sideloader-apps-jailbreak

## D10. ntfy: privacidad y límites (riesgo aceptado, con plan B)
ntfy.sh sin cuenta: el tema funciona como contraseña, los mensajes quedan en caché unas 12 h, el servidor ve el texto en claro y lo reenvía por Firebase para iOS. Límite aproximado: 250 mensajes al día y ráfagas de 60 **por IP**. Las Edge Functions comparten IPs con otros proyectos. Decisión propuesta: la notificación no incluye el texto del mensaje, solo "Nuevo mensaje de Nombre". Se mide el límite en la fase 4.
- https://docs.ntfy.sh/publish/
- https://docs.ntfy.sh/config/#ios-instant-notifications
- https://docs.ntfy.sh/faq/

## D11. Privacidad del modelo de datos (endurecido)
- `location_history`: solo la lee su dueño (la v1 no muestra rutas).
- `push_tokens` (Expo Push, que no se usa) se reemplaza por `notification_settings` con el tema ntfy, legible solo por su dueño. Si estuviera en `profiles`, el resto del círculo podría leer tus notificaciones.
- Trigger en `live_locations` que impide reemplazar una ubicación más nueva por una más vieja.

## D12. APK con keystore estable (decisión nueva)
Si cada build firmara con una clave distinta, Android rechazaría instalar la actualización encima. El keystore lo genera el dueño y se guarda como secreto de GitHub.

## D13. Un solo módulo local: `modules/presence-device` (fase 2)
Ni Expo ni `expo-location` exponen dos datos que la pantalla "Estado de permisos" necesita: si Android excluye a Presence de la optimización de batería (`PowerManager.isIgnoringBatteryOptimizations`) y el estado de "Actualización en segundo plano" de iOS (`UIApplication.backgroundRefreshStatus`). Se crea un módulo local con `create-expo-module --local` (Expo Modules API, sin tocar `android/` ni `ios/`). En la fase 3 el mismo módulo recibe el receptor de arranque de D4, en vez de crear un segundo módulo. Se carga con `requireOptionalNativeModule`, así Jest y Expo Go no fallan si falta.
- Para pedir la exclusión se usa `expo-intent-launcher` con `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`; ese permiso y `ACTIVITY_RECOGNITION` se declaran en `android.permissions` porque ningún plugin los añade (comprobado con `npx expo config --type introspect`).
- `expo-location` 58 trae `requestMotionActivityPermissionsAsync`, así que la actividad física no necesita otra librería.
- https://docs.expo.dev/modules/get-started/
- https://docs.expo.dev/versions/v58.0.0/sdk/intent-launcher/
- https://docs.expo.dev/versions/v58.0.0/sdk/location/
- https://developer.android.com/training/monitoring-device-state/doze-standby

## Preguntas abiertas para el dueño
1. **Pausa:** ¿al pausar, los demás ven la **última ubicación en gris** (lo que dice 01-producto) o **ninguna ubicación**, solo "En pausa" (lo que hace la política RLS de 04)? Los documentos se contradicen.
2. **Texto en notificaciones:** ¿"Nuevo mensaje de Ana" (recomendado) o "Ana: texto del mensaje" pasando por ntfy.sh?
3. **Repo público o privado:** público = builds de iOS ilimitados y gratis; privado ≈ 5-8 builds de iOS al mes.

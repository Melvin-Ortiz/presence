# 6. Distribución para dos personas

## Android (APK directo)
- `eas build --platform android --profile preview` genera un `.apk` (configurar `"buildType": "apk"` en el perfil).
- EAS da un enlace y QR; se abre en el Android, se permite "Instalar apps desconocidas" para el navegador y se instala.
- Actualizaciones de código JS: `eas update --branch preview` (sin reinstalar). Cambios nativos (permisos, librerías) requieren un APK nuevo.
- No se publica en Google Play, así que no aplica la revisión de ubicación en segundo plano de Play.

## iPhone (TestFlight)
- Requiere **Apple Developer Program**: 99 USD al año, a nombre de quien vaya a publicar. Sin esta cuenta no hay forma de mantener la app instalada con segundo plano (Expo Go no soporta tareas en segundo plano; una instalación con Apple ID gratuito caduca a los 7 días y necesita una Mac).
- `eas build --platform ios --profile preview` y `eas submit --platform ios` suben el build a App Store Connect.
- En App Store Connect > TestFlight, agregar a la pareja como **probadora interna** (se le da acceso al equipo con rol mínimo) para evitar la revisión de Apple; o como probadora externa (requiere una revisión ligera de beta).
- Ella instala la app **TestFlight** desde la App Store y acepta la invitación. Los builds de TestFlight caducan a los 90 días; subir uno nuevo antes.
- Actualizaciones de JS con `eas update` igual que en Android.

## Lo que tiene que preparar el dueño del proyecto
1. Cuenta de Expo (gratis) en expo.dev.
2. Proyecto en Supabase (plan gratuito alcanza para dos personas; ojo: los proyectos gratuitos se pausan tras 7 días sin actividad, lo cual no ocurrirá con uso diario).
3. API key de Google Maps con "Maps SDK for Android" habilitado (tiene cuota gratuita mensual suficiente).
4. Cuenta Apple Developer (para el iPhone).
5. Variables en `.env` / secretos de EAS: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `GOOGLE_MAPS_ANDROID_API_KEY`.

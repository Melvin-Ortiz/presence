# 6. Distribución para dos personas (sin cuenta de Apple Developer)

**Restricción del proyecto:** no se usa ninguna cuenta de pago de Apple. Todo el diseño parte de ahí.

## Qué cambia en iPhone sin cuenta de pago

| Tema | Con Apple Developer (99 USD) | Sin ella (este proyecto) |
|---|---|---|
| Instalación | TestFlight | Instalación lateral (*sideloading*) con un Apple ID gratuito |
| Caducidad | 90 días | **7 días**: hay que volver a firmar la app cada semana |
| Ubicación en segundo plano | Sí | **Sí**: `UIBackgroundModes: location` no necesita cuenta de pago |
| Notificaciones push (APNs) | Sí | **No**: Apple las reserva a cuentas de pago. Se reemplazan por ntfy (ver abajo) |
| Compilar | EAS Build en la nube | **GitHub Actions con un runner macOS**, sin firmar, y se firma al instalar |
| Límites | Ninguno relevante | Máximo 3 apps instaladas lateralmente por Apple ID |

## Android (APK directo)
- `eas build --platform android --profile preview` (cuenta de Expo gratuita) o el mismo workflow de GitHub Actions. Genera un `.apk`.
- Se abre el enlace en el Android, se permite "Instalar apps desconocidas" para el navegador y se instala. Sin cuenta de pago y sin caducidad.
- Notificaciones: ntfy (igual que iPhone) para tener un solo canal; FCM es la alternativa si ntfy no resulta fiable en Android.

## iPhone (instalación lateral con Apple ID gratuito)

### Compilar sin Mac propia
1. Workflow `.github/workflows/ios-unsigned.yml` en un runner `macos-latest`: `npx expo prebuild --platform ios`, `pod install`, `xcodebuild archive` con `CODE_SIGNING_ALLOWED=NO`, y empaquetar `Presence.ipa` sin firmar.
2. El IPA se descarga como artefacto del workflow.
3. Costo: los minutos de macOS gastan la cuota gratuita de GitHub 10 veces más rápido; compilar solo cuando cambie código nativo y usar `eas update` para el resto.

### Instalar y renovar (con un computador, una vez)
Opciones, de más a menos recomendada:
- **SideStore**: se instala una vez con ayuda de un computador y después **renueva solo cada semana desde el propio iPhone**, sin computador. Es la que mejor encaja con "activo todo el tiempo".
- **AltStore**: requiere que **AltServer** corra en un PC o Mac en la misma red Wi-Fi para renovar cada semana.
- **Sideloadly**: se conecta el iPhone por cable y se firma el IPA con el Apple ID; hay que repetirlo cada 7 días a mano.

Pasos genéricos: usar un Apple ID gratuito de ella, activar **Modo desarrollador** (Ajustes > Privacidad y seguridad), instalar la herramienta, cargar `Presence.ipa`, confiar en el perfil (Ajustes > General > VPN y administración de dispositivos).

> Estas herramientas son de terceros y cambian con cada versión de iOS. Antes de la fase 5, comprobar su estado actual y qué iOS soportan. Plan B: una Mac prestada con Xcode.

### Riesgo principal a aceptar
Si la renovación semanal falla, la app **deja de abrirse** hasta renovarla y su ubicación no se comparte. Por eso la app muestra a los demás "sin actualizar desde…" y recuerda a la persona renovar 2 días antes de caducar (se guarda la fecha de instalación en el perfil).

## Notificaciones de chat sin APNs

Apple reserva las notificaciones push a cuentas de pago. Diseño:

- **ntfy** (app gratuita en App Store y Android). Cada persona se suscribe a un tema privado e impredecible (`presence-<uuid>`). La Edge Function `notify-message` publica en ese tema con la API HTTP de ntfy; se usa `ntfy.sh` al inicio y un servidor propio más adelante si se quiere.
- Mientras la app esté viva por la ubicación en segundo plano, además se muestran **notificaciones locales** al recibir mensajes por Realtime, aunque iOS no garantiza que esa conexión siga abierta.
- El contenido de la notificación es solo "Nombre: mensaje"; el tema es secreto y no se comparte.

## Actualizaciones de la app
- JS sin reinstalar: `eas update` (cuenta de Expo gratuita), con `expo-updates` incluido en el IPA y el APK.
- Cambios nativos (permisos, módulos): nuevo IPA/APK y reinstalar.

## Lo que tiene que preparar el dueño del proyecto
1. Cuenta de Expo (gratis).
2. Proyecto en Supabase (plan gratuito; se pausa tras 7 días sin actividad, lo que no ocurre con uso diario).
3. API key de Google Maps con "Maps SDK for Android" (cuota gratuita suficiente). El iPhone usa Apple Maps, sin clave.
4. Un Apple ID gratuito de ella y acceso a un computador (Windows o Mac) para la instalación inicial.
5. Variables en `.env` y secretos de GitHub: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `GOOGLE_MAPS_ANDROID_API_KEY`, `NTFY_BASE_URL`.

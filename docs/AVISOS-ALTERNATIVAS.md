# Avisos de mensajes: por qué ntfy y qué alternativas hay

Hoy los avisos con la app cerrada llegan por **ntfy**, una app gratuita aparte (ver
`02-arquitectura.md`). Este documento explica por qué y qué opciones reales existen, para decidir
cuándo cambiar. Se revisó el 2026-12-11.

## Por qué hace falta una app aparte

- **iPhone sin cuenta de pago:** los avisos remotos de iOS pasan por APNs, y una cuenta gratuita
  (Personal Team) no puede usar la capacidad de notificaciones push; el binario firmado no recibe
  el permiso `aps-environment`. Es lo que cuentan los foros de desarrolladores de Apple (no es una
  política oficial publicada, así que conviene volver a comprobarlo antes de decidir).
- Por eso ntfy hace de intermediario: su propia app sí tiene APNs y recibe los avisos que Presence
  le publica en un tema privado de cada persona.

## Opciones y veredicto

| Opción | iPhone | Android | Costo | Veredicto |
| --- | --- | --- | --- | --- |
| **ntfy** (actual) | Sí | Sí | Gratis | Funciona hoy. Fricción: instalar una segunda app una sola vez |
| **Expo Push + FCM** | No | Sí, sin app extra | Gratis (FCM y Expo Push no cobran) | **Mejor alternativa para Android.** Requiere un proyecto de Firebase, `google-services.json` y subir una clave de cuenta de servicio a EAS. Además hay que cambiar la Edge Function y guardar los tokens de cada teléfono |
| **Sondeo en segundo plano** (`expo-background-task`) | A veces | A veces | Gratis | **No sirve para mensajes:** en Android el mínimo es 15 min y en iOS el sistema decide cuándo. Solo como refuerzo |
| **APNs propio** | Sí | — | 99 USD/año | Fuera de las reglas actuales; queda para si la app genera ingresos |

## Recomendación

1. Mantener ntfy para iPhone (no hay alternativa gratis real) y como opción en Android.
2. Para quitar la fricción en Android: FCM por Expo Push como canal principal y ntfy como respaldo.
   **El código ya está** y apagado; se enciende con los pasos del dueño en `PUSH-ANDROID.md`
   (proyecto de Firebase, `google-services.json` y la clave de cuenta de servicio, que va a EAS y
   nunca al repositorio).
3. Mientras tanto, la app ofrece configurar ntfy justo después del onboarding y lo recuerda con
   calma (`src/features/notifications/setup-prompt.ts`): máximo una vez al día, cada vez más
   espaciado, y se detiene si la persona responde «No me interesa» o confirma que ya lo configuró.
   ntfy no avisa cuándo alguien se suscribe, así que «configurado» es lo que la persona declara o
   una prueba enviada desde su propio teléfono.

## Fuentes

- Apple Developer Forums, cuentas gratuitas y push: https://developer.apple.com/forums/thread/786946
- Apple, entitlement `aps-environment`: https://developer.apple.com/documentation/bundleresources/entitlements/aps-environment
- Expo, credenciales FCM: https://docs.expo.dev/push-notifications/fcm-credentials/
- Expo, configuración de notificaciones push: https://docs.expo.dev/push-notifications/push-notifications-setup/
- Expo, servicio de envío (gratis, 600 por segundo por proyecto, sin SLA): https://docs.expo.dev/push-notifications/sending-notifications/
- Expo, BackgroundTask: https://docs.expo.dev/versions/latest/sdk/background-task/
- Firebase, FCM sin costo: https://firebase.google.com/pricing

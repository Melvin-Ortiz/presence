# Avisos directos en Android (Expo Push + FCM)

Con esto, en Android los avisos de mensajes llegan **sin instalar ntfy**. Es gratis: Firebase Cloud
Messaging no cobra y el servicio de Expo tampoco. En iPhone no cambia nada (sin cuenta de Apple de
pago no hay APNs, ver `AVISOS-ALTERNATIVAS.md`): sigue ntfy.

**Estado: activado desde la versión 2.5.0.** `google-services.json` está en la raíz del repositorio
(es público) y la clave de cuenta de servicio está solo en Expo. Sin ese archivo, la app se
construye con el push apagado y sigue usando ntfy.

## Cómo funciona

1. La app (Android, compilada con Firebase) pide a Expo un token de este teléfono y lo guarda con
   `register_push_token`. La tabla `push_tokens` está cerrada a los clientes.
2. Al enviar un mensaje, `notify-message` busca los tokens de cada destinatario. Si tiene, manda el
   aviso por el servicio de Expo, que lo entrega por FCM. Si no tiene, o Expo no pudo entregarlo,
   usa ntfy. **Un solo canal por persona**: nadie recibe el mismo aviso dos veces.
3. El texto es el mismo que en ntfy: solo el nombre, nunca el mensaje.
4. Un token que Expo marca como muerto (`DeviceNotRegistered`) se borra.
5. En Android con avisos directos **ya no se ofrece instalar ntfy**: ni en la bienvenida ni en el
   aviso sobre el mapa. La guía sigue en Ajustes › Avisos de mensajes, plegada bajo «Usar también
   ntfy (opcional)». En iPhone todo sigue igual. Las alertas internas del equipo por el tópico de
   ntfy no cambian.
5. Al cerrar sesión el teléfono olvida su token. En Ajustes › Avisos de mensajes hay un interruptor
   «Avisos directos» para apagarlo.

Límites conocidos, por honestidad:

- Solo se revisan los **tickets** de Expo, no los recibos posteriores (que Expo recomienda mirar a
  los 15 minutos). Un token muerto que solo se descubra en el recibo se borra cuando falle un
  ticket. No hay un trabajo programado para los recibos.
- Los tokens no caducan solos. Se actualizan cada vez que se abre la app; un teléfono que no se
  vuelve a usar conserva el suyo hasta que Expo lo marque como muerto.
- El servicio de Expo es gratis pero **sin SLA** (600 avisos por segundo por proyecto).

## Pasos que solo puedes hacer tú

No me pases ningún archivo ni clave por el chat. Son dos archivos distintos y se tratan distinto:

| Archivo | Qué es | Dónde va |
| --- | --- | --- |
| `google-services.json` | Identificadores públicos de tu proyecto Firebase. **No es secreto** (Expo lo dice así) | Al repositorio, en la raíz |
| Clave de cuenta de servicio (`...firebase-adminsdk-....json`) | **Secreta**. Permite enviar avisos en nombre de tu proyecto | Solo a Expo (EAS). **Nunca al repositorio** |

1. **Crea el proyecto de Firebase.** https://console.firebase.google.com › Agregar proyecto.
   Plan Spark (gratis), sin tarjeta. Desactiva Google Analytics cuando lo pregunte.
2. **Registra la app de Android.** En el proyecto, ícono de Android. Nombre del paquete:
   `com.presence.app` (exacto). El resto puede quedar vacío. Descarga `google-services.json`.
3. **Sube `google-services.json` al repositorio.** En
   https://github.com/Melvin-Ortiz/presence › Add file › Upload files, arrastra el archivo a la raíz
   (junto a `package.json`) y confirma el commit en una rama nueva con un pull request. Yo lo reviso
   y lo fusiono.
4. **Descarga la clave de cuenta de servicio.** Firebase › engranaje › Configuración del proyecto ›
   Cuentas de servicio › Generar nueva clave privada. Se descarga un `.json`. Guárdalo fuera del
   repositorio.
5. **Súbela a Expo.** https://expo.dev › proyecto `presence` › Credentials › Android › identificador
   `com.presence.app` (si no existe, «Add application identifier») › Service credentials › FCM V1
   service account key › Add a service account key › sube el `.json` y guarda.
6. **Avísame.** Yo subo la versión de la app a 2.5.0, porque esto cambia la parte nativa y requiere
   un APK nuevo (las actualizaciones por internet no bastan), y actualizo la política de privacidad
   para nombrar a Expo y Google como encargados de entregar los avisos. Luego lanzas el workflow
   **Android APK**, instalas el APK nuevo y pruebas.

Si la clave de API del `google-services.json` está restringida en Google Cloud, hay que permitir la
«FCM Registration API» y la «Firebase Installations API», y usar el SHA-1 de la firma de la app.
Sin eso, el teléfono nunca recibe token. Detalle en la fuente de Expo (abajo).

## Probar

1. Instala el APK nuevo en tu Android y abre la app: en Ajustes › Avisos de mensajes debe aparecer
   «Avisos directos» activado.
2. Desde otra cuenta, mándate un mensaje con la app cerrada. Debe llegar «Nuevo mensaje de …».
3. Apaga el interruptor y repite: ahora debe llegar por ntfy (si lo tienes configurado).

## Privacidad

El token es un dato personal ligado a tu cuenta. Se borra al eliminar la cuenta o al cerrar sesión,
y la exportación de datos lista los dispositivos (sin el token). Los avisos pasan por Expo y por
Google (FCM); llevan el nombre de quien escribe, nunca el mensaje.

## Fuentes

- Expo, configuración de notificaciones push: https://docs.expo.dev/push-notifications/push-notifications-setup/
- Expo, credenciales FCM V1 y `google-services.json`: https://docs.expo.dev/push-notifications/fcm-credentials/
- Expo, envío, tickets, recibos y límites: https://docs.expo.dev/push-notifications/sending-notifications/
- Expo, API de `expo-notifications` (SDK 58): https://docs.expo.dev/versions/v58.0.0/sdk/notifications/
- Firebase, precios (FCM sin costo): https://firebase.google.com/pricing

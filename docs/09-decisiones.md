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

## D14. Reinicio en Android: qué hace Expo y qué añade el módulo (fase 3)
Revisando el código de `expo-task-manager@58.0.15`: su `TaskBroadcastReceiver` ya escucha `BOOT_COMPLETED` y `MY_PACKAGE_REPLACED` y vuelve a registrar la tarea, así que las peticiones de ubicación se reanudan. Pero `LocationTaskConsumer` (`expo-location@58.0.24`) **no** arranca el servicio en primer plano si la app no está abierta ("Foreground location task cannot be started while the app is in the background"). Sin ese servicio, Android entrega ubicación solo unas pocas veces por hora. Por eso `modules/presence-device` añade un `BootReceiver` que, si compartir estaba activo y hay permiso de ubicación en segundo plano, arranca el mismo servicio de `expo-location` (`LocationTaskService`, por nombre de clase) con la notificación "Presence está activo". La app guarda si compartir está activo con `setRestartOnBoot` al iniciar y al detener la tarea. Riesgo: depende de una clase interna de `expo-location`; si cambia de nombre, el arranque falla en silencio (con un log) y la ubicación vuelve al abrir la app. Se confirma en el Android real.
- https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start#background-start-restriction-exemptions

## D15. Pausa: ninguna ubicación (decisión provisional, pregunta abierta 1)
Mientras el dueño responde la pregunta 1, se mantiene lo más privado, que es lo que ya hacía la RLS: con la pausa activa, el círculo ve "En pausa hasta…" y **ninguna** ubicación, y el teléfono no guarda ni envía puntos. Si el dueño prefiere "última ubicación en gris", basta con cambiar la política `live_locations_select` y dejar de filtrar en la tarea.

## D16. Realtime solo con INSERT y UPDATE (fase 3)
Supabase Realtime aplica RLS a INSERT y UPDATE, pero los DELETE llegan a todos los suscriptores con la clave primaria. Escuchar solo INSERT y UPDATE evita filtrar ids de personas ajenas. Las bajas de miembros se ven al recargar (al volver a la app o cada 30 s).
- https://supabase.com/docs/guides/realtime/postgres-changes#delete-events-are-not-filterable

## D17. "Cómo llegar" sin API
El botón abre la app de mapas del teléfono: `maps://?daddr=lat,lng` (Apple Maps) en iOS y `google.navigation:q=lat,lng` en Android, con `geo:` de respaldo. No usa ninguna API ni clave.

## D18. `notify-message` la llama la app del autor, no un trigger (fase 4)
Antes: trigger en `messages` → `pg_net`/Database Webhook → Edge Function. Problemas: no está confirmado que `pg_net` exista en el plan Free de este proyecto, y el trigger necesitaría guardar en la base una clave para llamar a la función. Ahora: tras insertar, la app invoca `notify-message` con su JWT y el id del mensaje. La función solo avisa si quien llama es el autor, si el mensaje tiene menos de 5 min y si no se avisó antes (`notified_at`, que el cliente no puede escribir). Así nadie puede repetir un id para enviar avisos sin parar. Contrapartida: si la app del autor muere justo después de enviar, ese mensaje no genera aviso; el mensaje sí llega y aparece como no leído.

## D19. Sin pestañas por ahora (fase 4)
02-arquitectura proponía pestañas Mapa/Chats/Ajustes. El mapa ocupa toda la pantalla, con botones flotantes a Chats (con el número de no leídos), Círculos y Ajustes. Así se ahorra una barra que tapa el mapa y una reestructuración de rutas. Se puede revisar en la fase 5 si en la prueba real resulta incómodo.

## D20. Los chats 1:1 se cierran al dejar de compartir círculo (fase 4)
01-producto define el chat 1:1 "entre dos personas que comparten al menos un círculo". Si alguien sale o es expulsado del último círculo en común, ambas personas salen de su chat 1:1 (trigger). Si vuelven a coincidir en un círculo, "Escribir" las añade de nuevo con el historial intacto. Los grupos manuales no se tocan: cada quien puede salir con "Salir del grupo".

## D21. Modo ahorro de batería (fase 5)
- Normal: con el mapa abierto, precisión alta y una ubicación cada ~5 s, entregada al instante. En segundo plano, Balanced cada ~15 s, subida en lotes de 30 s.
- Ahorro: Low cada ~2 min (lotes de 5 min). Detalle en D24 y D26.
- El ahorro se activa a mano en Ajustes, y solo cuando la batería baja del 15 % y el teléfono no está cargando. La propia tarea revisa la batería en cada lote y cambia sus opciones.

## D22. Aviso "1 h sin subir" con notificación local programada (fase 5)
Cada subida correcta cancela y vuelve a programar una notificación local para dentro de 1 h, con `expo-notifications` y `TIME_INTERVAL`, sin servidor. Si la app muere o no hay señal, la notificación salta sola. Se cancela al pausar, al cerrar sesión y al eliminar la cuenta. Sin permiso de notificaciones no se programa. El refuerzo con `pg_cron` + ntfy de 02 no se implementa en la v1: el aviso local cubre el caso y evita que el servidor tenga que vigilar a cada persona.

## D23. Versiones y número de build (fase 5)
`version` sale de `package.json` (1.0.0 para la primera entrega). `versionCode` (Android) y `buildNumber` (iOS) son los minutos desde 2026-01-01 UTC, calculados en el workflow. Así siempre crecen, también entre builds de PR y de release; el `run_number` de GitHub no sirve porque cada workflow lleva su propio contador.

## D24. Ubicación por tiempo y no por distancia (v1.0.1)
Prueba real en Android: la persona no aparecía en el mapa y no se subió ninguna ubicación. Causa, leyendo `LocationTaskConsumer.kt` de `expo-location@58`: en segundo plano guarda las ubicaciones y solo las entrega cuando se cumplen **a la vez** `deferredUpdatesInterval` y `deferredUpdatesDistance` (60 s **y** 50 m recorridos); quieto en casa nunca se cumple. Además `distanceInterval: 50` pedía al sistema una ubicación cada 50 m, así que quieto tampoco llegaban nuevas con la app abierta. Ahora:
- `deferredUpdatesDistance: 0` en todos los modos.
- Android va por tiempo (`distanceInterval: 0`, cada ~1 min, entregado en lotes de 2 min). iOS ignora `timeInterval`, así que conserva un filtro de 20 m (100 m en ahorro).
- Al abrir la app se envía una ubicación al momento.
- Si el interruptor de ubicación del teléfono está apagado, se pide encenderlo (Android con el diálogo del sistema, iPhone abriendo Ajustes) y hay banner mientras siga apagado.

## D25. Sistema de diseño propio en vez de una librería de UI (v2)
Componentes propios en `src/ui/` sobre React Native, con tokens claro/oscuro, Inter e Ionicons, en lugar de una librería como Tamagui, NativeBase o Paper. Motivos: menos dependencias nativas que vigilar en cada SDK, control total de accesibilidad y textos, y el tamaño del APK. Inter va empaquetada con `@expo-google-fonts/inter` y se carga con `useFonts`; la pantalla de inicio espera a la fuente y, si falla, se usa la del sistema. El contraste AA de cada par de colores lo comprueban pruebas (`src/ui/theme.test.ts`). Detalle en docs/10-plan-v2.md.

## D26. Lo más cerca posible del tiempo real (v1.0.1)
Petición del dueño: reducir tiempos y distancias. Ritmo nuevo (`src/location/modes.ts`):

| Situación | Android | iPhone | Subida |
|-----------|---------|--------|--------|
| Mapa abierto | cada ~5 s, precisión alta | cada 5 m recorridos | al instante |
| Segundo plano | cada ~15 s | cada 10 m recorridos | lotes de 30 s |
| Ahorro de batería | cada ~2 min | cada 50 m | lotes de 5 min |

- El mapa vuelve a pedir las ubicaciones cada 30 s por si se pierde un evento de Realtime (antes, 2 min).
- La ubicación inicial al abrir la app acepta una lectura de hasta 30 s de antigüedad (antes, 2 min).

Límites del sistema que la app no controla: Android puede espaciar las ubicaciones en modo Doze (pantalla apagada y teléfono quieto), y iOS en segundo plano solo avisa al moverse.

Costo cero: la ubicación en vivo (`live_locations`) se actualiza en cada subida, pero el historial de 7 días guarda como mucho un punto cada 30 s (`thinHistory`). Para 3 personas son unas 60 000 filas por semana, muy por debajo del límite de 500 MB del plan Free. Con muchos usuarios habrá que revisar este ritmo y el cupo de mensajes de Realtime (2 millones al mes en Free).

## D27. Modo oscuro siguiendo al sistema (v2, bloque 3)
`userInterfaceStyle: 'automatic'` con `expo-system-ui`. Los colores salen siempre del tema activo (`useTheme`/`makeStyles`), y el mapa cambia a la variante `dark` de OpenFreeMap, también gratuita y sin clave. Las pruebas de contraste de D25 cubren las dos paletas.

## D28. Fotos de chat privadas y reacciones sin eventos DELETE (v2, bloque 7)
Las fotos van a un bucket **privado** (`chat-media`), no público como los avatares: solo quien está en el chat las puede leer, mediante URL firmadas de 1 hora. Se reducen en el teléfono (calidad 0,7) y tienen un límite de 5 MB. Al eliminar el mensaje se borra también el archivo. Así no se llena el 1 GB gratuito de Storage. Las reacciones nuevas llegan por Realtime (INSERT, filtrado por RLS). Las que se quitan se avisan por Broadcast en el canal del chat, porque Supabase no filtra con RLS los eventos DELETE (ver docs/04, Realtime).

## D29. Reintentar solo lo pasajero y poner un tiempo máximo a cada petición (v2, bloque 8)
Antes, React Query reintentaba dos veces cualquier error, incluidos los de permisos, que nunca van a funcionar. Ahora solo reintenta los fallos pasajeros, y `fetch` aborta a los 20 s (90 s para fotos). NetInfo es la librería que recomienda Expo para el estado de la red. Es gratuita, viene incluida en Expo Go y no necesita permisos nuevos.

## D30. EAS Update para no reinstalar en cada cambio (v2)
El dueño creó la cuenta gratuita de Expo (`quisoft-one`). Solo se usa EAS Update; los builds siguen en GitHub Actions, gratis. Se eligió `runtimeVersion: { policy: 'appVersion' }` en lugar de `fingerprint`: el número de build cambia en cada compilación, y es más simple de explicar ("versión nueva = instalar APK nuevo"). La contrapartida es una regla: **todo cambio nativo debe subir `version` en `package.json`** (CONTRIBUTING.md). El paquete se genera en GitHub con los mismos secretos que los builds (`--skip-bundler`), sin copiar variables a Expo.

## Preguntas abiertas para el dueño
1. *Provisional (D15): ninguna ubicación.* **Pausa:** ¿al pausar, los demás ven la **última ubicación en gris** (lo que dice 01-producto) o **ninguna ubicación**, solo "En pausa" (lo que hace la política RLS de 04)? Los documentos se contradicen.
2. **Texto en notificaciones:** ¿"Nuevo mensaje de Ana" (recomendado) o "Ana: texto del mensaje" pasando por ntfy.sh? *Implementado provisionalmente: "Nuevo mensaje de Ana" (fase 4).*
3. **Repo público o privado:** público = builds de iOS ilimitados y gratis; privado ≈ 5-8 builds de iOS al mes.

## D31. Tiempo real constante en movimiento (v2.7, mejora)
Prueba real de la dueña, en guagua de Santo Domingo a San Cristóbal: el marcador avanzaba cada tantos segundos y no servía para seguir a alguien. Causas: con la app cerrada, Android tomaba una ubicación cada 15 s y la entregaba en lotes de 30 s (hasta ~45 s de retraso); con el mapa abierto, cada 5 s; y el marcador frenaba al final de cada salto (animación de 0,9 s con frenado). Ahora:

| Situación | Android | iPhone | Subida |
|-----------|---------|--------|--------|
| App abierta (cualquier pantalla) | cada ~1 s, la mejor precisión | cada ~1 s, la mejor precisión | al instante |
| En movimiento, app cerrada | cada ~1 s, precisión alta | cada ~1 s, precisión alta | al instante |
| Quieto en segundo plano | cada ~10 s | cada 10 m recorridos | fila en vivo cada 30 s |
| Ahorro de batería, app cerrada | cada ~2 min | cada 50 m | lotes de 5 min |

- Pedido de la dueña: con la app abierta todo instantáneo, sin importar la batería; con la app cerrada sí se ahorra. Por eso el ahorro de batería ya no frena la app abierta.
- "En movimiento": la velocidad del GPS es de 1,5 m/s o más, o dos ubicaciones precisas están a más de 40 m a ese ritmo. Vuelve a "quieto" tras 2 min sin movimiento (semáforos, paradas). El estado vive en `localStorage` porque la tarea puede arrancar sin UI.
- La tarea cambia su propio ritmo. Android no deja reiniciar el servicio en primer plano con la app en segundo plano, así que en ese caso solo se actualiza la petición de ubicación (sin la opción `foregroundService`); `expo-location@58.0.24` actualiza la petición y no toca el servicio que ya corre mientras la app no está al frente (leído en `LocationTaskConsumer.kt`). Al volver la app al frente se aplican las opciones completas otra vez.
- Una subida a la vez: si la red tarda, las ubicaciones nuevas esperan en la cola y salen con la siguiente.
- El marcador se desliza a velocidad constante durante el tiempo que pasó desde la ubicación anterior (entre 0,3 y 3 s), y la cámara de seguimiento igual. Mi propio marcador toma cada ubicación del teléfono al momento.
- La pausa no cambia: mientras está activa no se guarda ni se envía nada y la tarea vuelve al ritmo de quieto.
- Batería: el GPS de alta precisión solo corre con la app abierta o en movimiento. Quieto, la precisión es `Balanced` como antes.
- Costo cero: el historial sigue con un punto cada 30 s como mucho. Realtime cuenta un mensaje por cada ubicación y por cada teléfono con el mapa abierto que la recibe: una persona en movimiento 2 h al día, vista por otra con el mapa abierto todo ese tiempo, son unos 216 000 mensajes al mes; el plan Free trae 2 millones. Con más personas habrá que vigilarlo en el panel de Supabase.
- Fallas previstas y su remedio:
  - Android entrega las ubicaciones de la tarea por el programador de trabajos, que puede retrasarlas: con la app abierta, `watchPositionAsync` las entrega directo (`src/location/foreground.ts`); si se queda 20 s sin datos se reinicia solo. Las dos fuentes van a la misma cola, que descarta duplicados y lo más viejo que lo ya enviado.
  - Red lenta o túnel: la subida de la fila en vivo se corta a los 8 s (en vez de 20) y la siguiente ubicación lo intenta otra vez; lo que llega durante una subida lenta sale justo después. La fila en vivo va antes que el historial.
  - Saltos del GPS (una ubicación a varios kilómetros por un segundo): se descartan si exigen más de 80 m/s desde la última buena en menos de un minuto. Solo una seguida: si la siguiente confirma el salto, se acepta.
  - Canal de Realtime caído o muerto en silencio: el mapa consulta cada 2 s mientras no está conectado, cada 15 s conectado, y al instante al volver a primer plano.
  - Eventos repetidos o fuera de orden: el mapa y el servidor se quedan con la ubicación más nueva.
- No verificado en teléfono: el cambio de ritmo con la app en segundo plano en Android, y que Android no retrase los trabajos de la tarea con una ubicación por segundo.

## D32. Ubicación suavizada antes de mostrarla y enviarla (v2.7, corrección)

- Problema reportado por la dueña (15-dic-2026): quieta, su marcador se movía solo; en la Autopista 30 de Mayo aparecía fuera de la calle, sobre edificios. Una ubicación falsa hace perder la confianza en la app.
- Causas encontradas en el código: cada ubicación de hasta ±150 m se mostraba tal cual, una por segundo, así que el vaivén del GPS y las ubicaciones por Wi-Fi o antenas movían el marcador; y la consulta de respaldo del mapa (cada 15 s) podía reemplazar mi posición local por la fila del servidor, más vieja, y hacerla saltar hacia atrás.
- Remedio: un filtro de Kalman sencillo en metros (`src/location/smooth.ts`) antes de mostrar, enviar y guardar en el historial. Pesa cada ubicación por su precisión frente a la posición prevista; en movimiento proyecta con la velocidad y el rumbo del GPS para no quedarse atrás. Ignora ubicaciones de más de ±150 m si hay una reciente y descarta las más viejas que la última procesada. Se reinicia tras 1 min sin datos, con la pausa y al cerrar sesión. La consulta de respaldo conserva la fila más nueva que ya muestra el mapa (`keepNewer`).
- Lo que no arregla: si el propio GPS del teléfono da una posición desviada con buena precisión declarada (edificios altos, centros comerciales), el filtro la sigue. Ajustar a la calle necesitaría un servicio de rutas, que no es gratis a esta escala.
- No verificado en teléfono: solo pruebas unitarias con recorridos simulados (quieto con ±12 m de vaivén, Wi-Fi a 70 m, auto a 90 km/h, caminata sin velocidad).
## D33. Pausar la ubicación en un solo círculo (v2.7, mejora)

- Pedido de la dueña (15-dic-2026): dejar de transmitir a un círculo y seguir en otro.
- Datos: `circle_members.sharing_paused_until` (nulo = compartiendo, `infinity` = sin límite). Se cambia solo con la RPC `set_circle_pause(circle, until)`, que acepta tu propia membresía y un fin futuro (nulo reanuda). La pausa para todos (`profiles.sharing_paused_until`) sigue igual y gana sobre la del círculo.
- Visibilidad: `live_locations` se ve a través de algún círculo compartido donde la persona no está en pausa (`private.my_live_circle_mates()`). Quien está en dos círculos con ella la sigue viendo por el que está en vivo; la confirmación lo dice.
- La ubicación se sigue enviando mientras haya algún círculo en vivo; la regla de no guardar ni enviar nada aplica solo a la pausa para todos.
- Los mapas abiertos se enteran porque la RPC toca la fila del perfil (evento UPDATE de `profiles`). No se agregó `circle_members` a Realtime: sus eventos DELETE no pasan por RLS y revelarían quién está en qué círculo.
- Pantalla Pausa: sección "Pausar en" (todos o un círculo) cuando hay más de un círculo. Desde el mapa, si ese círculo es el que está en pausa, viene elegido. El recordatorio antes de reanudar es solo para la pausa para todos. Sin conexión no se puede pausar un solo círculo.
- No verificado en teléfono. Pruebas SQL en `supabase/tests/9p_circle_pause_test.sql` y capturas de la vista previa web.

## D34. Ocultar mi ubicación a una persona (v2.7, mejora)

- Pedido de la dueña (15-dic-2026): que alguien concreto no te vea en el mapa aunque sea tu amigo y comparta uno o varios círculos contigo.
- Tabla `location_hides (owner_id, viewer_id, until)`; `until` = `infinity` sin límite. Solo la dueña de la fila la lee; se escribe solo con la RPC `set_location_hide(viewer, until)` (nulo = mostrarme otra vez). `live_locations` excluye a quien se oculta de ti (`private.hidden_from_me()`).
- La persona oculta te ve "En pausa" (con la hora de fin, como una pausa) gracias a la RPC `public.hidden_from_me()`; no recibe aviso. Chats, amistad y círculos no cambian: esa es la diferencia con bloquear.
- Límite dicho en la pantalla: si alguien del círculo le comenta dónde estás, podría notarlo.
- Se elige desde el perfil de la persona ("Tu ubicación"), solo si comparten un círculo (los amigos sin círculo en común ya no ven la ubicación). Duraciones: 1 h, 8 h, hasta mañana, sin límite.
- La exportación de datos incluye la lista y la pausa por círculo.
- No verificado en teléfono. Pruebas SQL en `supabase/tests/9q_location_hides_test.sql` y capturas de la vista previa web.

## D35. Lugares, SOS, "Llegué", enlace en vivo, batería baja y recorrido (v2.7, mejora)

- Pedido de la dueña (16-dic-2026): implementar las seis ideas propuestas. Todo gratis: geocercas del sistema, Supabase y GitHub Pages.
- Avisos en el chat: cada evento es un mensaje normal del chat del círculo (ubicación o texto) con `payload.event` (`sos`, `arrived`, `battery_low`, `place_arrived`, `place_left`). Así queda en el historial, respeta las reglas de chat que ya existen y no hace falta otra tabla. La notificación tiene texto fijo por evento y nunca el nombre del lugar (D10).
- SOS: confirma antes de enviar; va a todos los chats de círculo, incluso en pausa, con la ubicación de ahora (o la última conocida si el GPS tarda más de 8 s). Es el único aviso urgente: salta silencios y la ventana de chat abierto, con prioridad máxima en ntfy.
- "Llegué": manda tu ubicación al chat del círculo que ves en el mapa.
- Batería baja: al bajar de 10 % se avisa una vez a los círculos donde no estás en pausa; se rearma al pasar de 20 %. Lo decide el envío de ubicación, así que funciona con la app cerrada mientras se comparte.
- Lugares (`places`, máximo 20, radio 100/200/500 m, uno por círculo elegido): se guardan donde estás. El teléfono los vigila con geocercas del sistema (`expo-location`), sin GPS constante. Al entrar o salir se escribe en el chat de ese círculo, salvo en pausa (para todos o en ese círculo). Entre dos avisos del mismo lugar pasan al menos 3 min para que el borde no genere ráfagas.
- Enlace en vivo (`location_links`): token aleatorio de 64 caracteres, de 15 min a 24 h, máximo 5 activos. La página `site/ver/` lo lee después de `#` (no llega al servidor web), consulta `shared_location()` (nombre de pila, iniciales, foto o avatar, color, la ubicación y la velocidad mientras compartes, nunca la batería) y recibe cada posición nueva por Realtime en el tema privado `link:` + SHA-256 del token, que solo puede abrir quien tiene el enlace mientras está activo (21-dic-2026: mapa a pantalla completa con el pin de la app, deslizamiento entre puntos, «Seguir», «Yo» con la distancia, compartir y pantalla completa); en pausa dice "pausó su ubicación". Se puede cortar antes desde Compartir. La clave publicable llega a la página por `config.js`, generado en el flujo de Pages.
- Recorrido de hoy: línea en el mapa desde la medianoche con `location_history` (que ya existe y se borra solo) y los kilómetros, solo para ti.
- Robustez (pedido de la dueña: que funcione en cualquier escenario):
  - Sin señal: toda alerta se guarda primero en el teléfono (`src/features/alerts/outbox.ts`) y sale sola al volver la conexión (al abrir la app, al reconectar, con cada envío de ubicación aunque la app esté cerrada, y con reintentos de 5 s a 2 min). El id del mensaje se elige antes del primer intento: un reintento no duplica (`on conflict do nothing`) y `notify-message` avisa una sola vez. Si sale más de 2 min tarde, el texto dice a qué hora pasó y la burbuja de ubicación dice "Sin señal · era de las…". Se descartan las que ya no sirven (SOS 24 h, lugares 6 h, Llegué y batería 2 h).
  - SOS y Llegué sin GPS: usan el último punto del mapa (hasta 30 min) y, si no hay, se envían igual como texto ("No pude obtener mi ubicación").
  - Lugares: se vuelven a registrar en cada arranque de la app y desde el envío de ubicación en segundo plano (Android las borra al reiniciar o actualizar). Un lugar recién guardado cuenta como "dentro", así la primera salida ya avisa. No se guarda con una ubicación de más de ±100 m ni con un punto viejo. La pantalla avisa si falta el permiso «Siempre». Con más de 3 círculos se elige en una lista.
  - Página del enlace: funciona sin el mapa (sin WebGL o sin la librería) con la tarjeta y "Cómo llegar"; sin conexión conserva el último punto y lo dice; si el punto tiene más de 10 min avisa que el teléfono puede no tener señal; acepta el enlace aunque una app le pegue un punto al final; pide al volver a la pestaña o a la red.
- No verificado en teléfono: geocercas con la app cerrada (Android puede tardar minutos en avisar), batería con la app cerrada y la página del enlace con datos reales. Pruebas SQL en `supabase/tests/9r_places_links_test.sql`, pruebas unitarias de reglas y capturas de la vista previa web y de la página.

## D36. Voy en camino, punto de encuentro, paradas del día, quieto, choque y "En vehículo" (v2.7, mejora)

- Pedido de la dueña (16-dic-2026): las seis ideas propuestas después de D35. Todo gratis: Supabase, OSRM público (routing.openstreetmap.de) y avisos del propio teléfono.
- Voy en camino (`trips`, una fila por persona): eliges destino (tus lugares o el punto de encuentro). El círculo ve "En camino a…" con la hora estimada; se recalcula cada minuto con OSRM o, sin red, con una estimación por distancia. A 100 m del destino se envía "🏁 Llegué a…" sola y el viaje termina. Un viaje caduca a las 6 h. En pausa no se ve.
- Punto de encuentro (`meeting_points`, uno por círculo): se fija donde estás, dura 12 h (máximo 25 h), cualquiera del círculo lo quita. Aparece como 🚩 en el mapa y como destino de "Voy en camino".
- Paradas del día (`/day`): se calculan en el teléfono desde `location_history` (paradas de 5 min o más en 120 m; dos paradas del mismo sitio separadas por menos de 15 min se unen). Solo las tuyas, salvo Modo familia (D37).
- Quieto mucho tiempo: opcional (Ajustes > Seguridad). Si llevas 2 h en 150 m fuera de tus lugares, tu círculo recibe un aviso una vez. En Modo familia es obligatorio para el menor.
- Choque: activado por defecto. Con GPS, si vas a más de 45 km/h y en menos de 2 s quedas casi quieto (precisión ≤ 25 m), el teléfono pregunta "¿Estás bien?" durante 60 s; sin respuesta envía el SOS con la ubicación. No hay detección de caídas: necesitaría sensores en segundo plano que no son fiables sin coste.
- "En vehículo": se muestra si la velocidad del último punto (de menos de 2 min) pasa de 20 km/h. No usa el sensor de actividad.
- Avisos por la misma cola sin señal de D35 (`trip`, `arrived`, `meeting_point`, `still`, `sos` con `crash`).
- No verificado en teléfono: hora estimada en la calle, detección de choque real y quieto con la app cerrada. Pruebas SQL en `supabase/tests/9s_trips_meeting_test.sql` y pruebas unitarias de reglas.

## D37. Modo familia: tutores y menores, transparente (v2.7, mejora)

- Pedido de la dueña (16-dic-2026): un modo para padres. Acordado TRANSPARENTE: el menor sabe en todo momento qué ven sus tutores. Se descartó la versión oculta (espiar sin que lo sepa): es software de acoso, viola las reglas de las tiendas y se presta a abuso.
- Círculo familiar (`circles.kind = 'family'`): lo crea un adulto con año de nacimiento conocido, que queda como tutor. Se invita con código de tutor (adulto, entra como admin) o de menor (menor de 18 por año de nacimiento, entra como miembro). No hay códigos normales ni invitaciones de amigos en un círculo familiar, y los roles no se cambian a mano.
- Antes de unirse, el menor ve la pantalla "Te estás uniendo a un círculo familiar" con lo que verán sus tutores; el servidor rechaza la unión sin esa aceptación (`family_consent_needed`) y guarda la fecha (`family_consent_at`).
- Mientras el menor tenga menos de 18 años y haya un tutor, el servidor impide: pausar para todos, pausar el círculo familiar, ocultarse o bloquear a un tutor, salir y borrar su historial. Puede pedir una pausa de 30 min, 1 h o 2 h (`request_family_pause`); el primer tutor que responde decide (`decide_family_pause`). En sus otros círculos sigue decidiendo él.
- Los tutores leen 30 días del historial del menor (en vez de 7) y ven "Ver su día". Avisos a tutores desde la base de datos (push de Expo, o ntfy): quitó un permiso, sin ubicación más de 30 min (o sin batería si el último punto marcaba ≤ 5 %), cada 5 min por `pg_cron`, una vez por corte; y las solicitudes de pausa.
- En el teléfono del menor: aviso fijo en el mapa ("Círculo familiar: tus tutores ven tu ubicación"), pantalla de permisos obligatoria (ubicación, siempre, precisa, notificaciones y batería sin límites en Android) y aviso de quieto obligatorio.
- A los 18 años todo termina solo (`private.is_minor` pasa a falso): puede pausar, ocultarse y salir, y la app lo dice una vez. Si el último tutor sale, el círculo familiar se cierra.
- Un bloqueo previo entre el menor y un tutor impide unirse (`family_blocked`); una ocultación previa deja de aplicar a los tutores.
- Límite conocido: el año de nacimiento lo declara la persona al registrarse; no hay verificación de edad.
- No verificado en teléfono. Pruebas SQL en `supabase/tests/9t_family_test.sql`, pruebas unitarias y capturas de la vista previa web (`?family=guardian` y `?family=child`).
- Correcciones tras probar a fondo (migración `20270103000000_family_fixes.sql`, pruebas `9u_family_gaps_test.sql`): una invitación sin rol ya no abre un círculo familiar; unirse como menor termina una pausa para todos puesta antes (si no, los tutores no lo verían); el aviso de quieto forzado va solo a los círculos familiares; el menor no ve «Ocultarme» ni «Bloquear» en el perfil de un tutor y, si pide pausa, solo puede pausar sus otros círculos uno a uno.
- Ajustes de D36 al probar: si tras la pregunta de choque el teléfono sigue a más de 20 km/h, la pregunta se retira (frenazo o salto de GPS, no choque); «Voy en camino» y «Llegué» no se envían a un círculo donde estás en pausa; las paradas no cuentan huecos de más de 45 min sin datos (teléfono apagado).
- Límite conocido del choque: el SOS por falta de respuesta sale con la siguiente lectura de ubicación después de 60 s; si el teléfono queda sin enviar lecturas (apagado o sin batería tras el golpe) no sale. Hay que probarlo en la calle.
- Textos legales (16-dic-2026, a pedido de la dueña): Términos 1.2, Privacidad 1.4, Almacenamiento 1.2, Uso Aceptable 1.2, Permisos 1.1, Eliminación 1.1 y Aviso de Menores 1.2 describen Modo familia, lugares, viajes, enlace en vivo, avisos de seguridad, el servidor de rutas de OpenStreetMap y los nuevos plazos. Términos y Privacidad son obligatorios: al abrir la app, todos deben aceptar las versiones nuevas. Redactados por Claude, sin revisión de abogado: conviene que los revise una persona con ese perfil. `store/seguridad-de-datos.md` marca la ubicación precisa como compartida con el servidor de rutas.

## D38. Tiempo real que aguanta miles de personas (v2.7, capacidad)

- Motivo (21-dic-2026): con Postgres Changes, Realtime comprobaba cada ubicación nueva contra cada persona conectada (sin filtro por círculo), así que el trabajo crecía con el cuadrado de la gente en línea y el plan gratis no pasaba de unos cientos. Y cada teléfono subía su ubicación cada segundo aunque nadie lo mirara (D31).
- Ahora la base de datos decide una vez quién puede ver cada ubicación (`private.location_viewers`, la misma regla que la política `live_locations_select`; una prueba SQL compara las dos para cada par de personas, también con pausas, bloqueos, ocultaciones y Modo familia) y la envía por Realtime **Broadcast** al tema privado `loc:<id>` de cada una. Solo su dueño puede unirse a ese tema (política en `realtime.messages`). Pausa, nombre, foto y pausa por círculo envían un aviso `refresh` y el mapa vuelve a consultar con RLS.
- D31 cambia: cada segundo solo cuando alguien mira. Un mapa abierto en un círculo marca a sus miembros como observados dos minutos (`watch_circle`, renovado cada minuto); un enlace en vivo activo también cuenta. La subida (`push_location`) responde hasta cuándo te miran. Sin nadie mirando: cada 15 s en movimiento o con la app abierta, y cada minuto quieto. Quien abre el mapa ve el ritmo de un segundo en menos de 15 s.
- El historial guarda, quieto, un punto cada 4 minutos (antes cada 30 s); en movimiento sigue cada 30 s. Las paradas de 5 minutos siguen apareciendo.
- Si Realtime se cae, el mapa consulta cada 5 s (antes 2 s), para no saturar la base cuando falla para todos a la vez.
- `live_locations` sigue en la publicación de Realtime para las instalaciones que aún no recibieron esta versión; se puede quitar cuando todas la tengan. El chat todavía usa Postgres Changes sin filtro en la lista de conversaciones: es el siguiente paso si crece el uso.
- No verificado en teléfono. Pruebas SQL en `supabase/tests/9p_realtime_capacity_test.sql` y pruebas unitarias del ritmo y del historial.

## D39. Avisar e instalar el APK nuevo desde la app (v2.8, Android)

- Motivo (21-dic-2026): Presence no está en Play Store y una versión con cambios nativos no llega por aire, así que quien instaló el APK no se enteraba de que había uno nuevo.
- La app lee `getpresenceapp.com/downloads.json` (se regenera tras cada Release) al abrirse y al volver, como mucho cada 6 horas. Si su versión es mayor que `Updates.runtimeVersion`, muestra «Versión X disponible · Instalar» (se puede cerrar para esa versión) y una fila en Acerca de. Solo acepta un `.apk` por https en getpresenceapp.com.
- Desde la 2.8.0 la app descarga el APK a su caché con progreso, comprueba que pesa lo que anuncia la lista y abre el instalador de Android. La persona confirma; la primera vez Android pide permitir instalar desde Presence (`REQUEST_INSTALL_PACKAGES`). Si algo falla, abre la descarga en el navegador. Las 2.7.0 abren el navegador siempre.
- El APK nuevo debe ir firmado con el mismo keystore (docs/06); si no, Android no lo instala encima.
- Si Presence sale en Google Play, se quita `REQUEST_INSTALL_PACKAGES` en esa versión: la tienda actualiza la app y no permite ese permiso a apps como esta.

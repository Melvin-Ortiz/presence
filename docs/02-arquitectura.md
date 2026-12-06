# 2. Arquitectura

## Stack

| Capa | Elección | Por qué |
|---|---|---|
| App móvil | **Expo SDK 58** (React Native 0.88, TypeScript), **Expo Router** | Un solo código para Android y iPhone |
| Ubicación | `expo-location` (API estable) + `expo-task-manager` | Tarea en segundo plano con servicio en primer plano en Android y modo `location` en iOS |
| Mapa | **MapLibre** (`@maplibre/maplibre-react-native`) con teselas gratuitas de **OpenFreeMap** | Sin clave, sin tarjeta y sin cuenta; mismo mapa en Android e iPhone. Google Maps exige activar facturación, por eso se descarta |
| Backend | **Supabase** (Postgres + Auth + Realtime + Storage + Edge Functions) | Login, base de datos con seguridad por filas, tiempo real y archivos sin administrar servidores |
| Notificaciones | **ntfy** publicado desde una Edge Function (+ notificaciones locales con `expo-notifications`) | Apple no da APNs sin cuenta de pago; ntfy funciona en iPhone y Android |
| Estado / datos | TanStack Query para datos remotos, Zustand para estado local | Caché y reintentos simples |
| Builds | Android: Gradle local o GitHub Actions (Linux). iPhone: GitHub Actions macOS sin firmar. Sin EAS de pago | APK y IPA sin firmar, ambos gratis; ver [06-distribucion.md](06-distribucion.md) |

> `expo-location/next` existe pero está en beta en SDK 58; no usarlo hasta que sea estable.

> Expo Go **no sirve** para probar segundo plano: se necesita un *development build* (`expo-dev-client`).

## Componentes

```
┌──────────── App (Expo) ─────────────┐
│ UI (Expo Router)                    │
│  ├─ (auth) login / registro         │
│  ├─ (onboarding) permisos explicados│
│  └─ (app) mapa · chats · ajustes    │
│                                     │
│ Servicio de ubicación               │──► upsert live_locations
│  (TaskManager, se ejecuta sin UI)   │──► insert location_history
│                                     │
│ Cliente Supabase                    │◄── Realtime: live_locations, messages
└─────────────────────────────────────┘
                 │
┌──────────── Supabase ───────────────┐
│ Auth · Postgres (RLS) · Realtime    │
│ Storage (avatars)                   │
│ Edge Function `notify-message`      │──► ntfy ──► apps ntfy
│ pg_cron: purgar historial > 7 días  │
└─────────────────────────────────────┘
```

## Flujo de ubicación

1. La tarea `PRESENCE_LOCATION_TASK` se define en el nivel superior de un módulo (`src/location/task.ts`) que se importa desde el layout raíz, para que exista en cada arranque, incluso cuando el sistema despierta la app sin UI.
2. Se inicia con `Location.startLocationUpdatesAsync` tras conceder permisos:
   - `accuracy: Balanced` (cambia a `High` si la app está abierta en el mapa).
   - `distanceInterval: 50`, `timeInterval: 60000` (Android).
   - `deferredUpdatesInterval: 60000`, `deferredUpdatesDistance: 50`.
   - iOS: `activityType: Other`, `pausesUpdatesAutomatically: false`, `showsBackgroundLocationIndicator: true`.
   - Android: `foregroundService: { notificationTitle: "Presence está activo", notificationBody: "Compartiendo tu ubicación con tu círculo", killServiceOnDestroy: false }`.
3. En iOS, `expo-location` no expone directamente el monitoreo de **cambios significativos de ubicación** (`startMonitoringSignificantLocationChanges`), que es lo que permite a iOS relanzar la app tras suspenderla o cerrarla. En la fase 3, medir primero el comportamiento con la API estándar; si la ubicación se pierde por horas, crear un pequeño módulo local con Expo Modules API (`modules/significant-location`) que active ese monitoreo y entregue los puntos a la misma lógica de subida.
4. Cada lote de ubicaciones recibido: se toma la más reciente y se hace **upsert** en `live_locations` (una fila por usuario) con lat, lng, precisión, velocidad, rumbo, batería y `recorded_at`. Se insertan todas en `location_history`.
5. Si no hay red, se guardan en una cola local (AsyncStorage) y se envían al recuperar conexión. No reenviar ubicaciones más viejas que la última ya subida a `live_locations`.
6. Los demás miembros reciben el cambio por Supabase Realtime (`postgres_changes` sobre `live_locations`, filtrado por RLS) y mueven el marcador.

La sesión de Supabase en la tarea de fondo se restaura desde AsyncStorage; la tarea no depende de que haya UI montada.

## Límites reales de segundo plano

### Android
- Requiere servicio en primer plano de tipo `location`, con **notificación fija** que no se puede ocultar. Sin él, Android entrega ubicación solo unas pocas veces por hora.
- Android 10+: el permiso "Permitir todo el tiempo" se concede en una pantalla de ajustes aparte; Android 11+ abre los ajustes directamente.
- Android 13+: permiso de notificaciones necesario para ver la notificación del servicio y los mensajes.
- Optimización de batería: pedir exclusión (`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` o abrir ajustes). En Samsung, Xiaomi, Huawei, OnePlus hay ajustes extra ("Sin restricciones", "Inicio automático"); la pantalla de permisos debe dar instrucciones por fabricante (ver dontkillmyapp.com).
- Google Play exige justificar la ubicación en segundo plano con video; **no aplica** mientras se distribuya por APK.

### iOS
- La persona debe elegir **"Permitir siempre"**. iOS a veces primero concede "Mientras se usa" y más tarde pregunta si se mantiene "Siempre"; la app debe detectarlo y guiar a Ajustes.
- Debe estar activa la **Actualización en segundo plano** y no estar en **Modo de bajo consumo** (este reduce la frecuencia).
- iOS puede suspender la app; los cambios significativos de ubicación (~500 m) la despiertan (requiere el módulo descrito arriba si la API estándar no alcanza).
- Si la persona **cierra la app deslizándola** en el selector, iOS detiene las actualizaciones normales hasta que la vuelva a abrir; los cambios significativos pueden relanzarla, pero no está garantizado. Es una limitación del sistema que ninguna app evita. La app debe mostrar a los demás "Sin actualizar desde…" y enviar una notificación local a la persona pidiéndole que la abra si su ubicación lleva más de 1 h sin subir (la Edge Function avisa por ntfy).
- La flecha de ubicación y el indicador azul en la barra de estado son normales y deben explicarse.

## Chat

- Tabla `messages` con inserción directa desde el cliente (RLS valida que el autor es miembro de la conversación).
- Recepción en vivo con Realtime `postgres_changes` (INSERT en `messages` filtrado por `conversation_id`).
- "Escribiendo…" con Realtime **Broadcast** (sin escribir en base de datos) y presencia en línea con Realtime **Presence**.
- Leído: `conversation_members.last_read_at`.
- Push: trigger de base de datos → Edge Function `notify-message` → ntfy a los otros miembros (no al autor, ni a quien tenga la conversación abierta).

## Seguridad y privacidad

- RLS activo en **todas** las tablas. Ninguna tabla sin políticas.
- Una persona ve la ubicación de otra solo si comparten al menos un círculo y la otra no está en pausa.
- Claves: solo la *anon/publishable key* en la app. La *service role key* solo en Edge Functions.
- `location_history` se purga a los 7 días con `pg_cron`.
- Eliminar cuenta: Edge Function `delete-account` que borra datos y el usuario de Auth.

## Estructura de carpetas propuesta

```
app.config.ts             # config Expo, plugins, permisos, lee .env
eas.json                  # perfiles development / preview / production
src/
  app/                    # rutas Expo Router
    _layout.tsx           # importa src/location/task.ts, provee sesión
    (auth)/login.tsx, register.tsx
    (onboarding)/index.tsx, permission/[id].tsx, done.tsx
    (app)/_layout.tsx     # tabs: Mapa, Chats, Ajustes
    (app)/map.tsx
    (app)/chats/index.tsx, chats/[id].tsx
    (app)/settings/index.tsx, settings/permissions.tsx, settings/circles.tsx
  location/task.ts, service.ts, queue.ts
  permissions/catalog.ts  # catálogo de permisos con textos (ver 03-permisos.md)
  lib/supabase.ts
  features/…              # hooks y componentes por dominio
supabase/
  migrations/             # SQL del modelo de datos
  functions/notify-message, delete-account
```

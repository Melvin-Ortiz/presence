# CONTRIBUTING.md: instrucciones para desarrollar Presence

Presence es una app Expo (React Native) + Supabase para compartir ubicación en tiempo real y chatear entre 2+ personas. Antes de escribir código, lee en orden: `docs/01-producto.md`, `docs/02-arquitectura.md`, `docs/03-permisos.md`, `docs/04-modelo-de-datos.md`, `docs/05-plan-por-fases.md`.

## Restricción clave: sin cuenta de Apple Developer

No hay cuenta de pago de Apple. Por eso: no usar APNs ni `eas submit`/TestFlight ni Sign in with Apple; el iPhone se instala por instalación lateral con Apple ID gratuito (caduca cada 7 días); las notificaciones van por ntfy; el IPA se compila sin firmar en GitHub Actions (runner macOS). Detalle en `docs/06-distribucion.md`. No añadas capacidades de iOS que exijan cuenta de pago (Push Notifications, Associated Domains, iCloud, etc.); los *universal links* se sustituyen por el esquema `presence://`.

## Restricción clave: todo gratis

Nada de pagos ni tarjeta, ni para desarrollar ni para operar. Lee `docs/07-costo-cero.md`. Mapa: MapLibre + OpenFreeMap (no Google Maps ni `react-native-maps`). Supabase plan Free. Android se compila con Gradle en GitHub Actions o en local. Antes de añadir cualquier servicio, SDK o API, confirma que su plan gratuito no pide tarjeta; si la pide, busca otra opción.

## Cómo trabajar

- **Una fase por PR**, en el orden de `docs/05-plan-por-fases.md`. No adelantes funciones de fases posteriores.
- Al terminar cada fase, comprueba sus criterios de "Listo cuando" y descríbelos en el PR (qué probaste y en qué plataforma; si algo solo se puede probar en un teléfono real, dilo).
- Si una decisión de los documentos resulta imposible o mala, no la cambies en silencio: actualiza el documento en el mismo PR y explica por qué.
- Idioma: interfaz, textos y documentos en **español**. Código, nombres de variables y commits en inglés.

## Expo cambia en cada versión: no confíes en tu memoria

- El proyecto usa **Expo SDK 58**. Antes de usar cualquier API de Expo, EAS o React Native, consulta la documentación de esa versión: `https://docs.expo.dev/versions/v58.0.0/` y el índice `https://docs.expo.dev/llms.txt`.
- Instala dependencias **siempre** con `npx expo install <paquete>` (resuelve versiones compatibles), nunca con `npm install <paquete>` directo.
- En el plugin de `expo-notifications`, pon `enableRemoteNotifications: false` (si no, añade `aps-environment`, que exige cuenta de pago).
- Usa la API estable de `expo-location` con `expo-task-manager`. `expo-location/next` está en beta: no usarla salvo que se decida explícitamente.
- No crees ni edites `android/` ni `ios/` a mano (Continuous Native Generation). Todo cambio nativo va en `app.config.ts` y config plugins.
- **Todo cambio nativo** (librería con código nativo, permiso, plugin, icono o splash) **sube `version` en `package.json`**. Las actualizaciones de EAS Update solo llegan a instalaciones de la misma versión (`runtimeVersion: appVersion`). Sin ese cambio, un JavaScript nuevo podría llegar a un APK que no tiene el código nativo que necesita y cerrar la app (docs/06, "Actualizaciones de la app").
- Expo Go no sirve para probar segundo plano ni MapLibre (código nativo): usa un development build (`expo-dev-client`; Android con Gradle local o el workflow de GitHub Actions, iOS con el workflow sin firmar).

## Comandos

```bash
npx expo start                 # servidor de desarrollo (dev client)
npx tsc --noEmit               # tipos
npx expo lint                  # lint
npx expo-doctor                # diagnóstico de dependencias y config
npx jest                       # pruebas unitarias
npm run test:sql               # pruebas de RLS (necesita Postgres local; variables PG*)
npx supabase db diff / db push # migraciones (CLI de Supabase)
# APK: workflow android-apk.yml · iOS: workflow ios-unsigned.yml (GitHub Actions)
```

Ejecuta `tsc --noEmit` y `expo lint` antes de dar por terminada cualquier tarea.

## Reglas de la app

- Rutas en `src/app/` (Expo Router). Lógica fuera de `src/app/`.
- La tarea de ubicación (`src/location/task.ts`) se define con `TaskManager.defineTask` en el **nivel superior** del módulo y se importa desde `src/app/_layout.tsx`. No debe depender de componentes montados ni de estado de React.
- Los textos de permisos salen **solo** de `src/permissions/catalog.ts`, que copia `docs/03-permisos.md`. Nunca mostrar un diálogo del sistema sin la pantalla explicativa previa.
- Toda ubicación se sube con `upsert` a `live_locations` y `insert` a `location_history`; nunca reemplazar una ubicación más nueva por una más vieja (comparar `recorded_at`).
- Chat: Realtime `postgres_changes` para mensajes; Broadcast para "escribiendo…"; Presence para "en línea".

## Reglas de Supabase y seguridad

- Cada tabla nueva lleva RLS activado y políticas en la **misma** migración. Corre el asesor de seguridad de Supabase después de cada migración.
- Las migraciones viven en `supabase/migrations/` y son la única forma de cambiar el esquema.
- En la app solo va la clave pública (`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). La *secret key* (`sb_secret_…`, antes `service_role`) solo en Edge Functions, nunca en el cliente ni en el repo.
- No subir `.env` ni claves. Mantener `.env.example` actualizado.
- Privacidad: nadie ve la ubicación de alguien con quien no comparte círculo; respetar `sharing_paused_until`; historial máximo 7 días.

## Variables de entorno

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NTFY_BASE_URL=https://ntfy.sh
```

## Pruebas

- Unitarias con Jest (`jest-expo`) para lógica pura: cola sin conexión, formateo de "hace X min", catálogo de permisos, selección de la ubicación más reciente de un lote.
- Políticas RLS: pruebas SQL (pgTAP o scripts con dos usuarios de prueba) que demuestren que un usuario ajeno al círculo **no** puede leer ubicaciones ni mensajes.
- Segundo plano y permisos solo se validan en teléfonos reales (un Android y un iPhone): documenta el resultado en el PR.

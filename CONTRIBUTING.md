# Contribuir a Presence

Presence es un producto de Quisoft One con código propietario (ver [LICENSE](LICENSE)). Este documento explica cómo se trabaja en el repositorio. Lee antes [docs/01-producto.md](docs/01-producto.md) y [docs/02-arquitectura.md](docs/02-arquitectura.md); el índice completo está en [docs/README.md](docs/README.md).

Al participar aceptas el [código de conducta](CODE_OF_CONDUCT.md). Las vulnerabilidades se reportan según [SECURITY.md](SECURITY.md), nunca en un issue público.

## Reglas que no se negocian

**Costo cero.** Nada de pagos ni tarjeta, ni para desarrollar ni para operar ([docs/07-costo-cero.md](docs/07-costo-cero.md)). Antes de añadir un servicio, SDK o API, confirma que su plan gratuito no pide tarjeta; si la pide, busca otra opción. Mapa: MapLibre + OpenFreeMap (no Google Maps ni `react-native-maps`). Supabase plan Free.

**Sin cuenta de Apple Developer.** No usar APNs, `eas submit`, TestFlight ni Sign in with Apple. El iPhone se instala por instalación lateral con Apple ID gratuito; las notificaciones van por ntfy; el IPA se compila sin firmar en GitHub Actions ([docs/06-distribucion.md](docs/06-distribucion.md)). No añadas capacidades de iOS que exijan cuenta de pago (Push Notifications, Associated Domains, iCloud...). Los *universal links* se sustituyen por el esquema `presence://`.

**Privacidad.** Nadie ve la ubicación de alguien con quien no comparte círculo; se respeta `sharing_paused_until`; el historial dura 7 días como máximo. Nunca se muestra un diálogo de permisos sin la pantalla explicativa previa.

**Secretos.** En la app solo va la clave pública (`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). La *secret key* (`sb_secret_…`) solo en Edge Functions. No subas `.env`, claves, tokens ni keystores. Mantén `.env.example` al día.

## Flujo de trabajo

1. Rama desde `main` con prefijo `feat/`, `fix/` o `docs/`.
2. Cambios pequeños y enfocados, con las comprobaciones locales al día (ver abajo).
3. PR en borrador con la plantilla del repositorio. Describe qué probaste y en qué plataforma; si algo solo se valida en un teléfono real, dilo.
4. Espera a que pase el CI. Si hay migración, se aplica en producción **antes** de fusionar.
5. Fusión con un título claro que termine en el número del PR, por ejemplo `Glass icon families (#122)`.

Idioma: interfaz, textos y documentos en **español** (neutro, corto, sin saltos de línea de más). Código, nombres de variables y mensajes de commit en **inglés**, en imperativo y sin punto final.

Si una decisión de los documentos resulta imposible o mala, no la cambies en silencio: actualiza el documento en el mismo PR y explica por qué ([docs/09-decisiones.md](docs/09-decisiones.md)).

## Comprobaciones

```bash
npm run typecheck     # tsc --noEmit
npm run lint          # expo lint
npm run format:check  # prettier
npm test              # jest
npm run test:sql      # pruebas de RLS (necesita Postgres local; variables PG*)
npx expo-doctor       # dependencias y configuración
```

El CI repite las cuatro primeras y las pruebas de RLS. Ejecútalas antes de abrir el PR.

## Expo cambia en cada versión

- El proyecto usa **Expo SDK 58**. Antes de usar cualquier API de Expo, EAS o React Native, consulta la documentación de esa versión: <https://docs.expo.dev/versions/v58.0.0/> y el índice <https://docs.expo.dev/llms.txt>. No confíes en la memoria.
- Instala dependencias **siempre** con `npx expo install <paquete>`, nunca con `npm install <paquete>`.
- En el plugin de `expo-notifications`, `enableRemoteNotifications: false` (si no, añade `aps-environment`, que exige cuenta de pago).
- Usa la API estable de `expo-location` con `expo-task-manager`; `expo-location/next` no.
- No crees ni edites `android/` ni `ios/` a mano (Continuous Native Generation). Todo cambio nativo va en `app.config.ts` y en config plugins.
- Expo Go no sirve para segundo plano ni MapLibre: usa un development build (`expo-dev-client`).

## Versiones

`runtimeVersion` es `appVersion`, así que las actualizaciones de EAS Update solo llegan a instalaciones de la misma versión.

- **Cambio solo de JavaScript:** no subas `version`. Llega solo al fusionar en `main` y se aplica sola cuando la persona entra en la app, sin aviso ni botón; queda en el Historial de versiones. Solo una entrada de `releases.json` con `"ask": true` muestra la hoja «Actualización lista» y «Novedades»: úsala para cambios de políticas o un cambio grande que el dueño confirme. Lo que pide reinstalar va por el aviso de APK nuevo.
- **Cambio nativo** (librería con código nativo, permiso, plugin, ícono o splash): sube `version` en `package.json` (y `package-lock.json`), añade la entrada en `src/lib/releases.json` y deja las notas de tienda (`store/android/es-419/changelogs/default.txt` y `store/ios/es-MX/release_notes.txt`) igual a esa entrada; una prueba lo comprueba. Al fusionar, el flujo Release compila y publica el APK y el IPA.

Tras cambiar dependencias, regenera los avisos de terceros: `node scripts/third-party-notices.mjs`.

## Reglas del código

- Rutas en `src/app/` (Expo Router); la lógica va fuera de esa carpeta, en `src/features/`.
- La tarea de ubicación (`src/location/task.ts`) se define con `TaskManager.defineTask` en el nivel superior del módulo y se importa desde `src/app/_layout.tsx`. No depende de componentes montados ni de estado de React.
- Los textos de permisos salen solo de `src/permissions/catalog.ts`, que copia `docs/03-permisos.md`.
- Toda ubicación se sube con `upsert` a `live_locations` y `insert` a `location_history`; nunca se reemplaza una ubicación más nueva por una más vieja (compara `recorded_at`).
- Chat: Realtime `postgres_changes` para mensajes, Broadcast para «escribiendo…», Presence para «en línea».
- Íconos: usa `<Icon>` (familias de cristal, [docs/16-iconografia.md](docs/16-iconografia.md)). **Un ícono no se repite en una misma pantalla**; lo que se repite por datos usa `plain`.
- React Compiler está activo: no hagas efectos secundarios durante el render.

## Supabase

- Las migraciones viven en `supabase/migrations/` y son la única forma de cambiar el esquema.
- Cada tabla nueva lleva RLS y sus políticas en la **misma** migración, más una prueba en `supabase/tests/` que demuestre que alguien ajeno al círculo no puede leer ubicaciones ni mensajes.
- Corre el asesor de seguridad de Supabase después de cada migración.

## Pruebas

- Jest (`jest-expo`) para la lógica pura: cola sin conexión, formateo de tiempos, catálogo de permisos, selección de la ubicación más reciente de un lote, mapa de íconos.
- Pruebas SQL para RLS y funciones.
- Segundo plano, batería y permisos solo se validan en teléfonos reales (un Android y un iPhone): documenta el resultado en el PR y no afirmes lo que no probaste.

## Variables de entorno

```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NTFY_BASE_URL=https://ntfy.sh
```

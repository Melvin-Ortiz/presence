<div align="center">

# Presence

**Ubicación en tiempo real y chats entre personas de confianza.**

Android e iPhone · Expo SDK 58 · Supabase · MapLibre

[![CI](https://github.com/Melvin-Ortiz/presence/actions/workflows/ci.yml/badge.svg)](https://github.com/Melvin-Ortiz/presence/actions/workflows/ci.yml)
[![Última versión](https://img.shields.io/github/v/release/Melvin-Ortiz/presence?label=versi%C3%B3n)](https://github.com/Melvin-Ortiz/presence/releases/latest)
![Licencia](https://img.shields.io/badge/licencia-propietaria-lightgrey)

</div>

Presence es una aplicación móvil para que dos o más personas vean en tiempo real dónde está cada una y conversen en chats individuales y grupales. Cada persona decide con quién comparte, puede pausar cuando quiera y concede cada permiso sabiendo para qué sirve.

© 2026 Quisoft One. Todos los derechos reservados.

## Qué incluye

| Área | Funciones |
|---|---|
| Mapa | Ubicación en segundo plano, mapa en vivo (MapLibre + OpenFreeMap), seguimiento con ruta en tiempo real, estado y batería de cada miembro |
| Círculos | Creación con imagen, color o degradado; código de invitación revocable; roles y varios administradores |
| Chats | Individuales, de círculo y grupos; escribiendo…, leído, notas de voz, imágenes, video, documentos, stickers, emojis, reacciones, respuestas y fondos por chat |
| Personas | Amigos, solicitudes, búsqueda y perfiles |
| Privacidad | Pausa (1 h, 8 h, hasta mañana o indefinida), modo ahorro de batería, opción de no ser seguido, historial máximo de 7 días, exportar y eliminar los datos propios |
| Avisos | Por ntfy en iPhone y Android; push directo con FCM en Android |
| Seguridad y soporte | Reportes, moderación, centro de ayuda, soporte, diagnóstico y estado del servicio |
| Interfaz | Tema claro y oscuro, dos familias de íconos propias, copy en español neutro |

La app no muestra anuncios ni cobra. La monetización existe en el código pero está apagada por una bandera (ver [docs/MONETIZACION.md](docs/MONETIZACION.md)).

## Instalar

Presence no está en ninguna tienda. Las compilaciones salen de GitHub Actions y se publican en [Releases](https://github.com/Melvin-Ortiz/presence/releases/latest).

| Plataforma | Archivo | Cómo |
|---|---|---|
| Android | `Presence-vX.Y.Z.apk` | Descargar, permitir «Instalar apps desconocidas» para el navegador e instalar encima de la versión anterior |
| iPhone | `Presence-vX.Y.Z-unsigned.ipa` | Instalación lateral desde un computador con Sideloadly y un Apple ID gratuito. Caduca cada 7 días: se renueva volviendo a pasar el IPA, que conserva los datos. (SideStore ya no sirve para instalaciones nuevas: Apple retiró LocalDevVPN en diciembre de 2026.) |

Detalle, límites y renovación en [docs/06-distribucion.md](docs/06-distribucion.md). El JavaScript se actualiza solo (EAS Update) dentro de la misma versión; una versión con cambios nativos exige instalar el APK o el IPA nuevo.

## Tecnología

| Capa | Elección |
|---|---|
| App | Expo SDK 58, React Native, TypeScript, Expo Router |
| Ubicación | `expo-location` + `expo-task-manager` |
| Mapa | MapLibre con estilos de OpenFreeMap |
| Gráficos | `react-native-svg` (íconos de cristal) |
| Datos | TanStack Query |
| Backend | Supabase (Postgres con RLS, Auth, Realtime, Storage, Edge Functions), plan Free |
| Avisos | ntfy y Expo Push con FCM |
| CI/CD | GitHub Actions, EAS Update, Hostinger (FTP) |

Todo el proyecto cumple dos reglas: **costo cero** (sin tarjeta ni planes de pago, ni para desarrollar ni para operar) y **sin cuenta de Apple Developer** (sin TestFlight, APNs ni Sign in with Apple). Ver [docs/07-costo-cero.md](docs/07-costo-cero.md).

## Estructura

```
src/app/            Rutas (Expo Router)
src/features/       Funciones por dominio: map, circles, chat, friends, settings...
src/location/       Tarea de ubicación en segundo plano y cola sin conexión
src/permissions/    Catálogo de permisos y sus textos
src/legal/          Documentos legales que muestra la app
src/ui/             Componentes, tema e íconos (src/ui/icons)
src/lib/            Cliente de Supabase, versiones y utilidades
supabase/           Migraciones, Edge Functions y pruebas SQL de RLS
docs/               Producto, arquitectura, operación y decisiones
site/               Sitio público (getpresenceapp.com, Hostinger)
store/              Fichas de tienda preparadas (hoy sin uso)
preview/            Arnés para ver pantallas en el navegador
```

## Desarrollo

Requisitos: Node 22 y un development build en el teléfono (Expo Go no sirve: usa código nativo).

```bash
npm ci
cp .env.example .env     # URL y publishable key de tu proyecto de Supabase
npx expo start
```

| Comando | Para qué |
|---|---|
| `npm run typecheck` | Tipos |
| `npm run lint` | Lint |
| `npm run format:check` | Formato (Prettier) |
| `npm test` | Pruebas unitarias (Jest) |
| `npm run test:sql` | Pruebas de RLS (necesita Postgres local) |
| `npm run preview:web` | Exporta las pantallas a `dist-preview/` para revisarlas en el navegador |

Reglas de trabajo, flujo de ramas y de PR en [CONTRIBUTING.md](CONTRIBUTING.md).

## Integración y entrega continuas

| Flujo | Cuándo corre | Qué hace |
|---|---|---|
| CI | Cada PR y cada push a `main` | Tipos, lint, formato, Jest y pruebas de RLS |
| Android APK / iOS unsigned IPA | PR con cambios nativos y a mano | Compila el APK y el IPA sin firmar |
| EAS Update | Push a `main` | Publica el JavaScript nuevo |
| Release | Cambia `version` en `package.json` en `main` | Compila y publica APK e IPA en Releases |
| Supabase functions | Cambios en `supabase/functions` | Despliega las Edge Functions |
| Public site | Cambios en `site/` | Publica el sitio en getpresenceapp.com (Hostinger) |
| Backup, Restore drill, Rollback | Programados o a mano | Copias, simulacro de restauración y vuelta atrás |

## Documentación

Índice completo en [docs/README.md](docs/README.md). Para empezar:

- [Producto](docs/01-producto.md) y [arquitectura](docs/02-arquitectura.md)
- [Permisos](docs/03-permisos.md) y [modelo de datos](docs/04-modelo-de-datos.md)
- [Distribución](docs/06-distribucion.md) y [costo cero](docs/07-costo-cero.md)
- [Iconografía](docs/16-iconografia.md)

## Seguridad

Para reportar una vulnerabilidad lee [SECURITY.md](SECURITY.md). No abras un issue público con datos sensibles.

## Propiedad y licencia

Presence, su código, su marca y su contenido son propiedad exclusiva de Quisoft One. No es software de código abierto: que el repositorio sea visible o que la app sea gratuita no concede ningún derecho de uso, copia ni distribución (ver [LICENSE](LICENSE)). Los componentes de terceros y sus licencias están en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); para regenerarlo tras cambiar dependencias: `node scripts/third-party-notices.mjs`.

Los documentos legales de la app (términos, privacidad y demás) viven en `src/legal/` y se muestran en la app en `/legal`.

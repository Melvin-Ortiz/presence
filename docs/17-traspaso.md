# 17. Traspaso del proyecto

Este documento reúne todo lo que hace falta para continuar Presence sin haber estado en el trabajo anterior. Todo el desarrollo hasta la versión 2.7.0 se hizo en una sola conversación con un agente de desarrollo; lo que no está en el repositorio, está aquí. Complementa a `docs/01` a `docs/16` y a los documentos sin número.

Estado al 14 de diciembre de 2026: **la app está cerrada en la versión 2.7.0** (todo lo demás son mejoras). El siguiente frente es la **web pública** (`site/`, GitHub Pages).

## 1. Qué es Presence

App móvil (Android e iPhone) para ver en tiempo real dónde está tu gente y chatear con ella. Se comparte solo con quienes están en el mismo círculo, se puede pausar y el historial dura 7 días. Es un producto de **Quisoft One** (correo legal y de soporte: `soporte@getpresenceapp.com`, buzón de Hostinger, constante `LEGAL_EMAIL` en `src/legal/documents.ts`). Idioma de la interfaz y de los documentos: **español neutro latinoamericano**. País de la dueña del proyecto: República Dominicana.

- Repositorio: `Melvin-Ortiz/presence` (público). Rama principal: `main`.
- Proyecto de Supabase: `wrmvyvbfglkzdfegicir`. **No tocar ningún otro proyecto de esa cuenta** (hay uno ajeno, "IsShopy E-Commerce").
- Versión actual: 2.7.0. Lanzamiento: https://github.com/Melvin-Ortiz/presence/releases/tag/v2.7.0 (APK y IPA sin firmar).

## 2. Reglas de la persona dueña (no negociables)

Escritas por ella, textuales:

1. "Todo debe ser gratis, tanto desarrollar como operar. Nada de tarjeta de crédito ni planes de pago."
2. "Sin cuenta de Apple Developer: nada de TestFlight, APNs ni Sign in with Apple. El iPhone se instala por instalación lateral con Apple ID gratuito (SideStore/AltStore). Las notificaciones van por ntfy."
3. "Stack decidido: Expo SDK 58 (TypeScript, Expo Router), expo-location + expo-task-manager, MapLibre con OpenFreeMap, Supabase plan Free. Antes de usar cualquier API de Expo, consulta la documentación de la versión 58; no confíes en tu memoria. Instala dependencias con `npx expo install`."
4. "Nunca pidas ni guardes contraseñas, claves ni tokens míos en el repositorio. Si necesitas que yo cree algo (proyecto de Supabase, secretos de GitHub), dime exactamente qué y dónde, y espera."
5. "No vuelvas a mentir nunca": afirmar solo lo verificado y decir qué no se verificó.
6. No detenerse a preguntar cuando ya dio el permiso. Aplicar migraciones a producción sin preguntar.
7. "En una misma pantalla no pueden haber un mismo icono repetido."
8. Etiquetas de titularidad relajadas: solo la línea "© 2026 Quisoft One. Todos los derechos reservados." Sin "Presence es un producto de…".

Reglas de estilo que ella fue marcando:

- Textos cortos, sin saltos de línea feos, español neutro. Hablarle siempre en español.
- Sin puntos verdes de "en línea" como decoración.
- No subir capturas ni imágenes de vista previa al repositorio (los recursos de la app sí).
- Anuncios y pagos quedan **apagados** por banderas. Google Play cuesta 25 USD y choca con la regla 1: no se publica allí.

## 3. Forma de trabajar

- Ramas `feat/…`, `fix/…` o `docs/…`. Un PR por bloque, primero en borrador.
- Antes de cada PR, en local: `npx tsc --noEmit`, `npm run lint`, `npx prettier --check .` y `npx jest` (592 pruebas en 70 suites). `.md` y `docs/` los ignora prettier.
- Mensajes de commit en **inglés**, en imperativo y sin rastro de herramientas de IA (sin `Co-Authored-By` de IA ni enlaces de sesión). PR: título y cuerpo en español, plantilla de `.github/PULL_REQUEST_TEMPLATE.md`, sin comentarios en el PR (los bots Sourcery y Kilo comentan solos y no requieren acción).
- Fusionar con "merge" y título propio: `Título (#N)`, sin el nombre de la rama.
- **Migraciones de Supabase:** la RLS va en la misma migración que su tabla. Se aplican a **producción antes de fusionar** el PR (con el MCP de Supabase, `execute_sql`, o pidiéndole a la persona que las pegue en el editor SQL). El archivo queda en `supabase/migrations/`. Las pruebas SQL son `npm run test:sql`.
- Solo la clave *publishable* de Supabase va en la app. La clave secreta, el token de acceso y demás viven solo en secretos de GitHub o de las Edge Functions.
- No editar a mano `android/` ni `ios/` (se generan con prebuild).
- **Versión:** un cambio solo de JavaScript **no sube** la versión (llega por EAS Update). Un cambio nativo (módulo nativo, permiso, plugin) **sí** sube `package.json` (`runtimeVersion` = versión de la app) y dispara un lanzamiento nuevo.
- Marcar tareas largas con la lista de tareas y cerrar cada bloque con: PR en verde, fusión y aviso corto a la persona.

## 4. Pila técnica y mapa del código

Expo SDK 58 · React Native 0.88 (arquitectura nueva) · TypeScript estricto · Expo Router · TanStack Query · Supabase (Postgres, RLS, Realtime, Storage, Edge Functions en Deno) · MapLibre con teselas de OpenFreeMap · ntfy para avisos en iPhone, FCM + Expo Push en Android · `react-native-svg` para los iconos · React Compiler activo (no hacer efectos secundarios al renderizar).

```
src/app/           rutas (Expo Router): (app)/ privadas, legal/ públicas, sign-in, register
src/features/      una carpeta por dominio: map, chat, circles, friends, profile, settings,
                   onboarding, pause, permissions, legal, help, support, moderation,
                   notifications, monetization, metrics, admin, about, account, auth
src/ui/            sistema de diseño: theme.ts, ThemeProvider, components.tsx, depth.tsx,
                   icons/ (shapes.ts = dibujos, map.ts = nombres, GlassIcon, LineIcon)
src/location/      ubicación en segundo plano, pausa, recordatorio de pausa
src/legal/         documentos legales (8) y su contenido
src/lib/           supabase, flags, red, errores, telemetría, releases.json (novedades)
src/config/        variables de entorno
modules/           módulos nativos locales (presence-device)
supabase/          migrations/ (33), functions/ (delete-account, export-data,
                   notify-message, notify-social, _shared), tests/ (SQL), config.jsonc
site/              web pública (GitHub Pages): index.html, landing.css, site.css,
                   estado/, brand/, img/; ayuda/ se genera y está en .gitignore
scripts/           build-help.mjs (genera site/ayuda), monitor.test.php, símbolos, avisos de terceros
preview/           vista previa web de las pantallas reales (ver sección 8)
store/             textos de ficha de tienda (no se usa por la regla de costo cero)
```

Banderas de funciones: tabla `public.feature_flags` evaluada por la función `my_flags()`; en la app `useFlag(clave)` de `src/lib/flags.ts`. Anuncios y pagos están apagados ahí.

## 5. Backend (Supabase)

- 33 migraciones, la última `20261228000000_chat_stickers.sql`. Modelo de datos y políticas: `docs/04-modelo-de-datos.md`, `docs/SOCIAL.md`.
- Edge Functions: `delete-account`, `export-data` (copia de los datos en JSON, enlace de 1 hora), `notify-message`, `notify-social`. Las despliega `supabase-functions.yml` al fusionar cambios en `supabase/functions/**`.
- Copias de seguridad y recuperación: `backup.yml`, `restore-drill.yml`, `docs/RECUPERACION.md`. Estado y caídas: `site/_monitor/uptime.php` (cron de Hostinger) y `site/estado/`.
- Plan Free: límites y plan de migración en `docs/CAPACIDAD-Y-COSTOS.md`.

## 6. Automatización (GitHub Actions)

| Workflow | Qué hace |
|---|---|
| `ci.yml` | tipos, lint, formato, pruebas unitarias, pruebas SQL de RLS, build de Android |
| `eas-update.yml` | publica el JavaScript por EAS Update al fusionar en `main` (cambios solo JS) |
| `release.yml` | cuando cambia la versión de `package.json` en `main`: compila APK + IPA sin firmar y los publica en GitHub Releases |
| `android-apk.yml`, `ios-unsigned.yml` | compilaciones sueltas (iOS con runner macOS; `cancel-in-progress` solo fuera de `main`) |
| `pages.yml` | publica `site/` en GitHub Pages; antes ejecuta `scripts/build-help.mjs` que genera `site/ayuda/` desde `src/features/help/articles.ts` |
| `supabase-functions.yml` | despliega Edge Functions |
| `backup.yml`, `restore-drill.yml`, `rollback.yml` | operación |

Secretos de GitHub usados (solo nombres; los valores los tiene la dueña): `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `BACKUP_PASSPHRASE`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EXPO_TOKEN`, `NTFY_OPS_TOPIC`, `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_URL`. El APK se firma siempre con el mismo keystore.

Particularidades conocidas:

- Si dos fusiones seguidas disparan `release.yml`, el trabajo de iOS de la primera puede quedar "Cancelado" para siempre; el lanzamiento se completa con la segunda ejecución. Para añadir un IPA faltante: volver a ejecutar Release con la misma etiqueta.
- El flujo de PR vía API no puede re-ejecutar jobs (`rerun-failed-jobs` devuelve 403). Las rutas de la API de GitHub Pages pueden estar bloqueadas desde el entorno de trabajo.
- Documentos relevantes: `docs/06-distribucion.md`, `docs/07-costo-cero.md`, `docs/PUSH-ANDROID.md`.

## 7. Distribución

- **Android:** APK directo desde GitHub Releases, instalación encima de la anterior. Probado por la dueña con la 2.6.0.
- **iPhone:** IPA sin firmar, instalado por SideStore con Apple ID gratuito (firma de 7 días que SideStore renueva). Su teléfono es un iPhone 14. **La instalación del IPA en iPhone no está verificada.**
- Actualizaciones de JavaScript: EAS Update; la app las descarga sola y hay que abrirla dos veces para aplicarlas.
- No hay tiendas (Google Play 25 USD, Apple 99 USD). Ver `docs/CHECKLIST-TIENDAS.md`.

## 8. Diseño, iconos y vista previa

- Tokens y colores: `src/ui/theme.ts` (primario `#4f46e5` claro, `#8b93ff` oscuro; superficies, bordes y sombras). Tipografía Inter. Claro y oscuro con `useTheme()`.
- Ilustraciones: `assets/images/illustrations` y `assets/images/brand`; prompts para generarlas en `docs/11`–`15`.
- **Iconografía** (`docs/16-iconografia.md`): dos familias dibujadas con `react-native-svg`: cristal (`GlassIcon`, 36 px o más) y cristal lineal (`LineIcon`, menos de 36 px). `Icon` elige por tamaño; `shapeFor` traduce nombres de Ionicons a dibujos. Sin dibujo, queda el glifo de Ionicons (flechas, chevrones, cerrar, añadir, marca de verificación, menú de tres puntos y botones). `GlyphIcon` sustituye el patrón "disco de color + icono". `<Icon plain />` fuerza el glifo simple para glifos que se repiten por datos. **Regla: ningún dibujo se repite en una pantalla.**
- **Vista previa web:** `npm run preview:web` exporta a `dist-preview/` (ignorado por git); se sirve con cualquier servidor estático con fallback a `index.html` (SPA). Cada icono lleva `data-testid="icon-<dibujo>:<nombre Ionicons>"`. Técnica de auditoría usada: con Playwright, por cada ruta, agrupar los `data-testid^="icon-"` y avisar si un dibujo aparece más de una vez; para encontrar iconos sin dibujo se añade temporalmente un `testID` al `Ionicons` de reserva en `Icon` y se listan los de la ruta. Las capturas se guardan fuera del repositorio.
- No se pueden simular en la vista previa: toques sobre marcadores del mapa nativo, ubicación real, permisos, notificaciones.

## 9. Lo que se hizo (resumen por frentes)

Fases 0–5 del plan original (cimientos, cuenta y círculos, permisos explicados, ubicación en segundo plano y mapa en vivo, chats, pulido y distribución) y la v2 (`docs/10-plan-v2.md`): sistema de diseño, onboarding, mapa interactivo, perfil y ajustes, chats avanzados (reacciones, responder, fotos, video, documentos, stickers, notas de voz, fondos), círculos con emblema, varios administradores y códigos de invitación de 48 h, amigos y mensajes privados, búsqueda y perfiles, moderación y reportes, soporte y centro de ayuda, documentos legales con aceptación versionada, exportar y borrar datos, telemetría y errores opcionales, avisos (ntfy, FCM), pausa de ubicación (1 h, 8 h, hasta mañana, sin límite), seguimiento con ruta en tiempo real y opción de no ser seguido, mapa a pantalla completa, iconografía de cristal en toda la app, repositorio profesional (README, SECURITY, CONTRIBUTING, plantillas, CODEOWNERS, Dependabot solo con seguridad) y la **landing** (`site/index.html`, fusionada el 14 de diciembre).

Último trabajo (PR #127 a #129): landing, avisos del mapa que ya no empujan los botones laterales, botones del mapa más suaves, botón "i" de atribución de MapLibre oculto (el crédito a OpenStreetMap, OpenMapTiles y OpenFreeMap está en Ajustes > Licencias de terceros) y dibujos de cristal para las filas que seguían planas.

## 10. Web pública (`site/`): punto de partida del siguiente frente

Estado: web rediseñada (PR #131, pendiente de aprobar textos): `presence.css` (tokens, encabezado y pie comunes, tipografía Inter propia en `site/fonts/`), `landing.css` + `landing.js` (landing de 5 secciones: hero, historia con scroll, pausa e historial jugables, instalación con preguntas, cierre), `instalar/` (pasos de Android y SideStore), `estado/` y `ayuda/` con el mismo diseño. Las ilustraciones son SVG propios; los huecos `data-art` aceptan arte generado listado en `site/art.json` (ver `docs/19-prompts-arte-web.md`). Imagen para compartir: `site/img/og.png`. Diseño a todo el ancho. Encabezado, pie y script de tema son comunes y salen de `scripts/site-chrome.mjs` (tras cambiarlos: `node scripts/site-chrome.mjs && npx prettier --write site`; un test en CI avisa si una página quedó desactualizada). `site/presence.js` hace el cambio de tema (sistema, claro u oscuro, guardado en el navegador; el tema va en `html[data-theme]`), el menú móvil, el botón de volver arriba y el punto de estado del pie. Sin JavaScript la web se ve en claro. botones de descarga que consultan `https://api.github.com/repos/Melvin-Ortiz/presence/releases/latest` (sin JavaScript abren la página de versiones). `site/site.css` es de estado y ayuda: no mezclarlo con `landing.css`.

Afirmaciones permitidas en la web (solo las que son verdad): gratis, sin anuncios, sin venta de datos, ubicación solo para quienes comparten círculo, pausa (1 h, 8 h, hasta mañana, sin límite), historial de 7 días, exportar o borrar datos desde la app, **no está en tiendas**, en iPhone se instala con SideStore y la firma dura 7 días. No prometer lo que no existe (tiendas, push en iPhone, soporte con plazos).

Pendiente en la web:

- Comprobar en el sitio publicado que los botones de descarga apuntan al APK y al IPA (no verificado).
- Verificar que `pages.yml` publicó la versión nueva (al cerrar este traspaso seguía en curso).
- Mejoras posibles: capturas reales de la app, página de instalación con pasos ilustrados de SideStore, FAQ, enlaces a documentos legales públicos (`/legal` existe en la app), metaetiquetas para compartir, accesibilidad y rendimiento. Todo gratis y sin rastreadores.

Preguntar antes de fusionar cualquier texto público nuevo: es la cara de la empresa.

## 10a. Mudanza a getpresenceapp.com y repositorio privado (16 de diciembre de 2026)

Decisión de la persona dueña: el repositorio pasa a **privado el 1 de enero de 2027** para proteger el código, los documentos y el historial. GitHub Pages gratis no sirve repositorios privados, así que la web y los instaladores se mudan a su hosting de **Hostinger** con el dominio **https://getpresenceapp.com** (comprado por ella; es la única excepción a la regla de costo cero).

- La dirección de la web está en una sola constante, `SITE_URL` en `src/lib/site.ts` (enlaces en vivo `ver/`, ayuda `ayuda/` y estado `estado/`). Llega a las apps instaladas por OTA.
- `pages.yml` sube la web por FTP a Hostinger (secretos `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD`, los pone ella) con los instaladores de la última versión en `descargas/` y `downloads.json` apuntando ahí. Mientras el repositorio sea público, también deja la copia vieja en GitHub Pages para que los enlaces ya compartidos sigan abriendo; con el repositorio privado ese paso se salta solo. Se vuelve a ejecutar al terminar `release.yml`.
- La migración `20270104000000_site_getpresenceapp.sql` cambia la dirección del logo de los correos.
- El monitor de disponibilidad corre en Hostinger (cron cada 5 min en hPanel con `site/_monitor/uptime.php`) y guarda sus datos en `estado-data/` del mismo sitio, que el despliegue por FTP no toca. Ya no usa la rama `status-data` ni minutos de Actions; en su primera ejecución copió de esa rama los 90 días de historia. Pendiente para el 1 de enero: compilación de iPhone solo en versiones y no en cada PR, y revisar `backup.yml` (pensado para repositorio público).

## 11. Pendientes y lo no verificado

De la persona dueña:

- Instalar el APK 2.7.0 y confirmar que los iconos de cristal se ven bien en claro y oscuro.
- Probar el mapa a pantalla completa con el seguimiento y el aviso de "ubicación apagada" en el teléfono.
- Confirmar la instalación del IPA en el iPhone con SideStore.
- Decidir si habilita el reporte privado de vulnerabilidades en GitHub. `SECURITY.md` no promete plazos de respuesta.
- Google Play queda descartado mientras rija la regla de costo cero.

No verificado en dispositivo (solo en la vista previa web o leyendo código): dibujos de cristal en Android e iPhone; comportamiento de toque en marcadores del mapa; el arreglo de los botones laterales con el aviso de ubicación apagada.

No hacer: borrar el proyecto de Supabase, activar anuncios o pagos, tocar el proyecto ajeno, guardar claves en el repositorio.

## 12. Mantener este documento

Al terminar un frente, actualizar las secciones 1, 9 y 11 y el índice de `docs/README.md`.

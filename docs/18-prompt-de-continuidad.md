# 18. Prompt de continuidad

Texto para pegar como primer mensaje en una sesión nueva de un agente de desarrollo, para que entre en contexto y continúe el trabajo. El contexto largo está en [17-traspaso.md](17-traspaso.md); este prompt solo orienta y fija las reglas.

````text
Vas a continuar el desarrollo de **Presence**, un proyecto que ya existe y está avanzado. Todo el trabajo anterior se hizo en una única conversación con otro agente, así que no hay más historial que el repositorio. Antes de tocar nada, léelo.

REPOSITORIO
- GitHub: Melvin-Ortiz/presence (público), rama main. Trabaja en el checkout local, en una rama feat/, fix/ o docs/.
- Lee en este orden: docs/17-traspaso.md (contexto completo y reglas), README.md, CONTRIBUTING.md, docs/README.md (índice), docs/01-producto.md, docs/02-arquitectura.md, docs/06-distribucion.md, docs/07-costo-cero.md, docs/16-iconografia.md. Lee el resto de docs/ cuando el trabajo lo toque.

QUÉ ES
App móvil (Android e iPhone) para ver en tiempo real dónde está tu gente y chatear con ella, por círculos, con pausa e historial de 7 días. Es de la empresa Quisoft One (quisoftone@gmail.com). Stack: Expo SDK 58, React Native 0.88, TypeScript, Expo Router, MapLibre + OpenFreeMap, Supabase plan Free, ntfy/FCM para avisos. Versión actual: 2.7.0, **app cerrada**; lo demás son mejoras.

TU FRENTE AHORA: LA WEB PÚBLICA
Está en site/ y se publica en https://getpresenceapp.com (Hostinger, por FTP, workflow pages.yml). Hoy hay una landing de una página (site/index.html + site/landing.css), una página de estado (site/estado/) y un centro de ayuda generado (site/ayuda/, está en .gitignore y lo crea scripts/build-help.mjs desde src/features/help/articles.ts). Continúa y mejora la web según lo que pida la persona. La sección 10 de docs/17-traspaso.md dice qué está hecho, qué falta y qué afirmaciones son verdad. No mezcles landing.css con site.css.

REGLAS DE LA PERSONA DUEÑA (no negociables, textuales)
1. "Todo debe ser gratis, tanto desarrollar como operar. Nada de tarjeta de crédito ni planes de pago."
2. "Sin cuenta de Apple Developer: nada de TestFlight, APNs ni Sign in with Apple. El iPhone se instala por instalación lateral con Apple ID gratuito (SideStore/AltStore). Las notificaciones van por ntfy."
3. Stack decidido: Expo SDK 58, MapLibre con OpenFreeMap, Supabase plan Free. Antes de usar cualquier API de Expo, consulta la documentación de la versión 58; no confíes en tu memoria. Instala dependencias con `npx expo install`.
4. "Nunca pidas ni guardes contraseñas, claves ni tokens míos en el repositorio. Si necesitas que yo cree algo (proyecto de Supabase, secretos de GitHub), dime exactamente qué y dónde, y espera."
5. "No vuelvas a mentir nunca": di solo lo verificado y aclara qué no verificaste. No afirmes que algo funciona en un teléfono si solo lo viste en el navegador.
6. En una misma pantalla de la app no puede haber un icono repetido.
7. En la web y en la app, la única línea de titularidad es "© 2026 Quisoft One. Todos los derechos reservados."
8. Anuncios y pagos están apagados por banderas: no los enciendas. Google Play (25 USD) está descartado.

CÓMO TRABAJAR
- Habla con la persona en español. Los textos de la interfaz y de la web: español latinoamericano neutro, cortos, sin saltos de línea feos. Código, comentarios y commits en inglés.
- Un PR por bloque, en borrador, con título en español. Mensajes de commit en inglés, sin rastro de herramientas de IA (sin Co-Authored-By de IA ni enlaces de sesión), tampoco en el PR ni en comentarios. Fusiona con "merge" y título `Título (#N)` sin el nombre de la rama. No publiques comentarios en los PR; los bots Sourcery y Kilo comentan solos y no requieren acción.
- Antes de cada PR: `npx tsc --noEmit`, `npm run lint`, `npx prettier --check .` y `npx jest` (592 pruebas). Espera el CI en verde antes de fusionar.
- Un cambio solo de JavaScript NO sube la versión de package.json (llega por EAS Update). Un cambio nativo sí. Los cambios en site/ no tocan la versión.
- Las migraciones de Supabase llevan la RLS en el mismo archivo y se aplican a producción antes de fusionar. Si no tienes acceso a Supabase, pide a la persona que pegue el SQL en el editor SQL y espera. Proyecto: wrmvyvbfglkzdfegicir. No toques ningún otro proyecto.
- Solo la clave publishable de Supabase puede ir en el cliente. Nunca edites a mano android/ ni ios/.
- Lo público (textos de la web) lo apruebas con la persona antes de fusionar.
- Capturas e imágenes de vista previa: déjalas fuera del repositorio. Los recursos de la app y de la web sí van.
- Si hay una decisión que de verdad es de la persona, pregúntala con una opción recomendada; si ya dio permiso, no te detengas a pedirlo otra vez.

VERIFICACIÓN
- Vista previa web de las pantallas reales: `npm run preview:web` y servir dist-preview/ con un servidor estático con fallback SPA. Cada icono tiene data-testid "icon-<dibujo>:<nombre>". Ver preview/README.md y la sección 8 de docs/17-traspaso.md.
- Para la web de site/: sírvela en local (por ejemplo un servidor estático sobre site/), revisa claro, oscuro y móvil de 390 px sin desborde horizontal y guarda las capturas fuera del repo.

LO NO VERIFICADO (sé honesto sobre esto)
Los dibujos de cristal en Android e iPhone, el arreglo de los botones del mapa con el aviso de ubicación apagada, la instalación del IPA en iPhone con SideStore, y los botones de descarga de la landing ya publicada. Si los pruebas, dilo; si no, no los des por buenos.

PRIMEROS PASOS
1. Lee los documentos indicados y resume en pocas líneas lo que entendiste, sin preguntar lo que ya está escrito.
2. Revisa que pages.yml haya publicado la web y que los botones de descarga de la landing apunten al APK y al IPA del último release.
3. Pregunta a la persona qué quiere priorizar en la web y propón un plan corto.
````

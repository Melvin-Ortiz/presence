# 6. Distribución para dos personas (sin cuenta de Apple Developer y a costo cero)

**Restricción del proyecto:** no se usa ninguna cuenta de pago de Apple. Todo el diseño parte de ahí.

## Qué cambia en iPhone sin cuenta de pago

| Tema | Con Apple Developer (99 USD) | Sin ella (este proyecto) |
|---|---|---|
| Instalación | TestFlight | Instalación lateral (*sideloading*) con un Apple ID gratuito |
| Caducidad | 90 días | **7 días**: hay que volver a firmar la app cada semana |
| Ubicación en segundo plano | Sí | **Sí**: `UIBackgroundModes: location` no necesita cuenta de pago |
| Notificaciones push (APNs) | Sí | **No**: Apple las reserva a cuentas de pago. Se reemplazan por ntfy (ver abajo) |
| Compilar | EAS Build en la nube (de pago) | **GitHub Actions con un runner macOS**, sin firmar, y se firma al instalar |
| Límites | Ninguno relevante | Máximo 3 apps activas instaladas lateralmente por Apple ID (SideStore cuenta como una) y 10 identificadores de app nuevos cada 7 días |

## Android (APK directo)
- Se compila el `.apk` con Gradle en un workflow de GitHub Actions (runner Linux) o en local con Android Studio. Sin EAS de pago.
- Se descarga el APK del artefacto del workflow, se permite "Instalar apps desconocidas" para el navegador y se instala. Sin cuenta de pago y sin caducidad.
- Desde la 2.8.0 la propia app avisa del APK nuevo, lo descarga y abre el instalador (D39).
- El APK se firma siempre con el **mismo keystore** (secreto de GitHub `ANDROID_KEYSTORE_BASE64` y sus contraseñas), para poder instalar versiones nuevas encima sin desinstalar.
- Notificaciones: ntfy (igual que iPhone) para tener un solo canal. Sin Firebase.

## iPhone (instalación lateral con Apple ID gratuito)

### Compilar sin Mac propia
1. Workflow `.github/workflows/ios-unsigned.yml` en un runner `macos-latest`: `npx expo prebuild --platform ios`, `pod install`, `xcodebuild archive` con `CODE_SIGNING_ALLOWED=NO`, y empaquetar `Presence.ipa` sin firmar.
2. El IPA se descarga como artefacto del workflow.
3. Costo: en repo privado, GitHub Free incluye 12 USD/mes de cómputo y macOS cuesta 0,062 USD/min (≈190 min de macOS al mes, unos 5-8 builds de iOS si no se compila Android). Sin tarjeta registrada, al agotarse la cuota los workflows **se bloquean** hasta el mes siguiente; no se cobra nada. En repo público los runners estándar (incluido macOS) son gratis e ilimitados. El workflow de iOS se lanza a mano.
4. SDK 58 apunta al SDK de iOS 27 (EAS usa Xcode 27.1). `macos-latest` trae Xcode 26.6, así que el workflow usa el runner `xcode-27` (Xcode 27.1 por defecto), que también es estándar y gratuito en repos públicos.

### Instalar y renovar (con un computador, una vez)
Opciones, de más a menos recomendada:
- **SideStore**: se instala una vez con ayuda de un computador (genera un *pairing file*) y después **renueva desde el propio iPhone** usando una VPN local (LocalDevVPN), sin computador. Fuentes de la comunidad (marzo-mayo 2026) indican que funciona en iOS 26 usando la versión más reciente o *nightly*; versiones viejas fallaron en 26.4. Es la que mejor encaja con "activo todo el tiempo".
  **Pero la renovación automática es frágil** (diciembre de 2026): depende de que LocalDevVPN esté activo y bien configurado, hay reportes de fallos de abril a junio de 2026 en GitHub (SideStore #1332 y #1237, alguno cerrado sin arreglo) y iOS 26.4 y 26.5 la rompieron durante un tiempo. No hay confirmación oficial para iOS 27. Son fuentes de la comunidad, no pruebas propias.
- **AltStore**: requiere que **AltServer** corra en un PC o Mac en la misma red Wi-Fi para renovar cada semana.
- **Sideloadly**: se conecta el iPhone por cable y se firma el IPA con el Apple ID; hay que repetirlo cada 7 días a mano.

Pasos genéricos: usar un Apple ID gratuito de ella, activar **Modo desarrollador** (Ajustes > Privacidad y seguridad), instalar la herramienta, cargar `Presence.ipa`, confiar en el perfil (Ajustes > General > VPN y administración de dispositivos).

> Estas herramientas son de terceros y cambian con cada versión de iOS. Antes de la fase 5, comprobar su estado actual y qué iOS soportan. Plan B: una Mac prestada con Xcode.

### Otras vías investigadas (diciembre de 2026)

Se buscó una forma gratuita, segura y sin renovaciones de instalar Presence en un iPhone normal. No existe. Lo que se encontró:

| Vía | ¿Sirve? | Por qué |
|---|---|---|
| Tiendas alternativas de apps | **No en República Dominicana** | Solo existen en la Unión Europea, Japón y Brasil (fuentes secundarias, no de Apple). |
| Exención de la cuota de 99 USD | **No** | Apple la da solo a organizaciones sin fines de lucro, escuelas y gobiernos, no a personas. |
| Perfil *ad hoc* firmado por alguien con cuenta de pago | **Posible, sin probar** | Una cuenta de pago registra hasta 100 dispositivos por su UDID y el perfil dura unos 12 meses (fuente antigua, sin confirmar con documentación vigente). La renovación anual la haría esa persona; hay que confiarle el IPA. |
| TrollStore | **Casi seguro no** | Solo iOS 14.0 beta 2 a 16.6.1, 16.7 RC y 17.0. |
| PWA (web instalable) | **No** | No hay evidencia de ubicación en segundo plano fiable en iOS, que es el centro de Presence. |
| Servicios con certificados compartidos (estilo Scarlet) | **No recomendado** | Apple puede revocar el certificado sin aviso y no se pudo comprobar su seguridad; Presence maneja ubicaciones y chats privados. |

Conclusión: en iPhone hay que elegir entre SideStore (con su fragilidad), un firmante de confianza con cuenta de pago, pagar los 99 USD o usar un Android. El IPA sin firmar se sigue publicando en cada versión para cuando haga falta.

### Riesgo principal a aceptar
Si la renovación semanal falla, la app **deja de abrirse** hasta renovarla y su ubicación no se comparte. Por eso la app muestra a los demás "sin actualizar desde…" y recuerda a la persona renovar 2 días antes de caducar con una notificación local programada (la fecha de instalación se guarda en el propio teléfono; no hace falta subirla).

## Notificaciones de chat sin APNs

Apple reserva las notificaciones push a cuentas de pago. Diseño:

- **ntfy** (app gratuita en App Store y Android). Cada persona se suscribe a un tema privado e impredecible (`presence-<uuid>`). La Edge Function `notify-message` publica en ese tema con la API HTTP de ntfy; se usa `ntfy.sh` al inicio y un servidor propio más adelante si se quiere.
- Mientras la app esté viva por la ubicación en segundo plano, además se muestran **notificaciones locales** al recibir mensajes por Realtime, aunque iOS no garantiza que esa conexión siga abierta.
- El tema es secreto y no se comparte: vive en `notification_settings`, que solo su dueño puede leer.
- **Privacidad:** ntfy.sh no cifra de extremo a extremo; ve el texto que se publica, lo guarda en caché ~12 h y lo reenvía por Firebase para entregar a iPhone. Por eso, por defecto, la notificación dice solo **"Nuevo mensaje de Nombre"**, sin el texto del mensaje (decisión pendiente de confirmar por el dueño; ver [09-decisiones.md](09-decisiones.md)).
- **Límite de ntfy.sh:** sin cuenta, ~250 mensajes al día y ráfagas de 60 por IP. Las Edge Functions salen por IPs compartidas con otros proyectos de Supabase, así que ese cupo podría agotarse por terceros. Medirlo en la fase 4; si falla, plan B: que el teléfono del autor publique directamente (cada teléfono tiene su IP), con la contrapartida de que el tema dejaría de ser secreto frente al resto del círculo.

## Actualizaciones de la app

Desde la v2.0.0, la app usa **EAS Update** (plan gratuito de Expo, sin tarjeta). Proyecto `presence` de la cuenta `quisoft-one`; el secreto `EXPO_TOKEN` está en GitHub.

- **Cambios de pantallas y funciones** (JavaScript): al fusionar en `main`, el workflow `eas-update.yml` empaqueta la app con los mismos secretos que los builds y la publica en el canal `production`. También se puede lanzar a mano con *Run workflow*.
- **En el teléfono**: la app busca actualizaciones al abrirse y al volver a primer plano, como mucho cada 3 horas, porque el servicio de ubicación la mantiene viva durante días. La descarga en segundo plano y muestra "Nueva versión lista · Toca para aplicar"; si no se toca, se aplica al siguiente arranque. En Ajustes › Acerca de › **Buscar actualizaciones** se fuerza a mano.
- **Cambios nativos** (librería nueva, permiso, plugin, icono): hay que **subir `version` en `package.json`** e instalar un APK o IPA nuevo encima. Una actualización solo llega a las instalaciones con la misma versión (`runtimeVersion: appVersion`), así que nunca se envía código que el binario no sabe ejecutar.
- **iPhone**: las actualizaciones llegan igual, pero la firma semanal sigue siendo necesaria (ver "Instalar y renovar").
- **Volver atrás**: en expo.dev, proyecto › Updates, se puede republicar una actualización anterior (*Republish*), o revertir el cambio en `main`.

## Lo que tiene que preparar el dueño del proyecto
1. Cuenta de GitHub (ya existe).
2. Proyecto en Supabase (plan gratuito; se pausa tras 7 días sin actividad, lo que no ocurre con uso diario).
3. Nada de claves de mapa: MapLibre + OpenFreeMap no las usan.
4. Un Apple ID gratuito de ella y acceso a un computador (Windows o Mac) para la instalación inicial.
5. Variables en `.env` y secretos de GitHub: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NTFY_BASE_URL` (este último solo para Edge Functions).
6. Un keystore de Android generado por el dueño (ver "Crear el keystore" abajo) y guardado como secretos de GitHub (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`).

## Poner en marcha Supabase (una vez, en tu computador)

1. Crea el proyecto en supabase.com, plan **Free** (no pide tarjeta). Región cercana (por ejemplo, São Paulo).
2. En una terminal, dentro del repositorio:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref-del-proyecto>
   npx supabase db push
   npx supabase functions deploy delete-account notify-message
   ```
   `db push` aplica todas las migraciones de `supabase/migrations/`. Las funciones usan la *secret key* que Supabase les da automáticamente: no hay que copiarla en ningún sitio.

   El despliegue de las funciones lo hace el flujo `.github/workflows/supabase-functions.yml` cada vez que cambia `supabase/functions/` en `main` (también se puede lanzar a mano desde Actions). Usa el secreto `SUPABASE_ACCESS_TOKEN` del repositorio.
3. Authentication (Dashboard > Authentication), igual que `supabase/config.jsonc`:
   - URL Configuration: **Site URL** `presence://` y **Redirect URLs** `presence://**`.
   - Sign In / Providers > Email: **Confirm email** desactivado (el plan Free envía muy pocos correos por hora y el enlace no abriría la app) y contraseña mínima de **8** caracteres.
4. Opcional: `npx supabase secrets set NTFY_BASE_URL=https://ntfy.sh` (es el valor por defecto; solo cambia si usas otro servidor ntfy).
5. Dashboard > Advisors > Security Advisor: debe quedar sin avisos de RLS. Quedan avisos *WARN* por funciones `SECURITY DEFINER` ejecutables: son las RPC de la app (`create_circle`, `join_circle`, `get_or_create_direct`…), que comprueban la pertenencia por dentro, y `rls_auto_enable`, que es de Supabase (disparador de eventos, no se puede llamar por RPC).
6. Copia la URL del proyecto y la *publishable key* (Settings > API Keys) a los secretos de GitHub `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, y a tu `.env` local.

## Crear el keystore de Android (una vez, en tu computador)

Necesitas Java (JDK 17) para tener `keytool`. Guarda el archivo y las contraseñas en un gestor de contraseñas: si se pierden, habrá que desinstalar la app para instalar versiones nuevas.

```bash
keytool -genkeypair -v -keystore presence-upload.keystore -alias presence -keyalg RSA -keysize 2048 -validity 10000
```

Luego, en GitHub › repositorio › Settings › Secrets and variables › Actions › *New repository secret*:

| Secreto | Valor |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | salida de `base64 -w0 presence-upload.keystore` (en macOS: `base64 -i presence-upload.keystore`) |
| `ANDROID_KEYSTORE_PASSWORD` | contraseña del keystore |
| `ANDROID_KEY_ALIAS` | `presence` |
| `ANDROID_KEY_PASSWORD` | contraseña de la clave (la misma, si no pusiste otra) |

Nunca subas el archivo `.keystore` al repositorio (está en `.gitignore`).

## Publicar una versión (release)

1. Sube la versión en `package.json` (por ejemplo, `1.0.1`) y llévala a `main` con un PR.
2. Al llegar a `main`, `release.yml` publica la versión `v1.0.1` solo (una vez por versión). También se puede lanzar con una etiqueta (`git tag v1.0.1` y `git push origin v1.0.1`) o en GitHub, Actions > Release > Run workflow.
3. El workflow `release.yml` compila el APK y el IPA sin firmar y los publica juntos en Releases (gratis, también en repos privados). Usa minutos de macOS una vez por versión.
   Si GitHub no tiene un equipo macOS libre, el trabajo de iOS se cancela tras esperar unos 15 minutos. El APK se publica de todos modos; para añadir el IPA, vuelve a ejecutar Release con la misma etiqueta más tarde (reemplaza los archivos de esa versión).
4. El número de build es el número de minutos desde el 1 de enero de 2026. Siempre crece, así que el APK nuevo se instala encima del anterior sin desinstalar, siempre que esté firmado con el mismo keystore.

## Descargar los builds

GitHub › pestaña *Actions* › workflow "Android APK" o "iOS unsigned IPA" › la ejecución más reciente › sección *Artifacts*. Se guardan 14 días. El de iOS también se puede lanzar a mano con *Run workflow*.

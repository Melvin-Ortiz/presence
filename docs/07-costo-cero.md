# 7. Costo cero: reglas y límites

**Regla del proyecto:** Presence se desarrolla, compila, distribuye y opera **sin pagar nada** y sin tarjeta de crédito. Si una pieza exige pago o tarjeta, se cambia por una alternativa gratuita.

## Servicios y su plan gratuito

| Necesidad | Solución gratuita | Límite a vigilar |
|---|---|---|
| Base de datos, login, tiempo real, Edge Functions, almacenamiento | Supabase plan Free (sin tarjeta) | Verificado en diciembre 2026: 500 MB de base, 1 GB de archivos, 5 GB de egreso, 200 conexiones Realtime simultáneas, 2 millones de mensajes Realtime/mes, 500.000 invocaciones de Edge Functions/mes, 2 proyectos activos. Se pausa tras 1 semana sin actividad (no pasa con uso diario). **Sin copias descargables**: las cubre `backup.yml` (copia diaria cifrada en artefactos de GitHub, 90 días; ver [RECUPERACION.md](RECUPERACION.md)) |
| Código y CI | GitHub Free | Repo privado: 12 USD/mes de cómputo incluido (≈2.000 min de Linux o ≈190 min de macOS; unos 5-8 builds de iOS). Sin tarjeta, al agotarse se bloquea, no se cobra. Repo público: runners estándar gratis e ilimitados; el repo no contiene secretos, así que puede hacerse público si faltan minutos |
| Compilar Android | Gradle en GitHub Actions (Linux) o local; sin EAS de pago | Las builds en la nube de EAS tienen cuota gratuita limitada y cola; solo como respaldo |
| Compilar iPhone | GitHub Actions macOS sin firmar | Ver fila de GitHub |
| Instalar en iPhone | Apple ID gratuito + SideStore/AltStore/Sideloadly | Caduca cada 7 días; máx. 3 apps |
| Mapa | MapLibre + OpenFreeMap | Sin clave. Servicio comunitario gratuito: no abusar y atribuir "© OpenStreetMap" en el mapa |
| Dirección de un punto | `Location.reverseGeocodeAsync` (geocodificador del teléfono) | Puede limitarse por frecuencia: llamarlo solo al tocar un marcador y cachear |
| Página de estado y monitor | GitHub Actions + Pages (repo público) | Los flujos programados pueden retrasarse; ver [INCIDENTES.md](INCIDENTES.md) |
| Notificaciones | ntfy.sh público (sin cuenta) | Tema secreto con UUID; sin garantía de servicio, aceptable para 2 personas |
| Actualizaciones sin reinstalar | **EAS Update, plan gratuito de Expo** (sin tarjeta) desde la v2.0.0 | Los builds siguen en GitHub Actions. Si alguna vez superara el cupo gratuito, las actualizaciones dejan de publicarse y se vuelve a instalar APK/IPA; la app sigue funcionando |
| Desarrollo | Android Studio (emulador) y un Android real; el iPhone real solo para pruebas | iOS no tiene simulador gratuito en Linux/Windows: probar iOS en el iPhone de ella con el IPA |

Capacidad, qué límite se acaba primero y plan sin pagar: [`CAPACIDAD-Y-COSTOS.md`](CAPACIDAD-Y-COSTOS.md).

## Descartado por costo o tarjeta
Apple Developer, TestFlight, APNs, Sign in with Apple, Google Maps SDK (exige facturación), Firebase/FCM (se evita; ntfy cubre ambos), Mapbox, servidores propios y dominios.

## Correo de confirmación
El SMTP integrado de Supabase Free tiene un límite muy bajo de correos por hora. En la v1 se **desactiva la confirmación por correo** (círculo cerrado, registro con código de invitación) para no depender de un proveedor SMTP. Si algún día se necesita, usar el plan gratuito de un proveedor SMTP (por ejemplo Resend o Brevo).

## Claves de Supabase
Supabase retira las claves heredadas `anon` y `service_role` a principios de 2027. Presence usa desde el inicio la **publishable key** (`sb_publishable_…`, variable `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) en la app y la **secret key** (`sb_secret_…`) solo dentro de Edge Functions, sin guardarla nunca en el repo.

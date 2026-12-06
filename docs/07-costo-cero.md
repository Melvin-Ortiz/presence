# 7. Costo cero: reglas y límites

**Regla del proyecto:** Presence se desarrolla, compila, distribuye y opera **sin pagar nada** y sin tarjeta de crédito. Si una pieza exige pago o tarjeta, se cambia por una alternativa gratuita.

## Servicios y su plan gratuito

| Necesidad | Solución gratuita | Límite a vigilar |
|---|---|---|
| Base de datos, login, tiempo real, Edge Functions, almacenamiento | Supabase plan Free (sin tarjeta) | Pausa el proyecto tras ~7 días sin actividad (no pasa con uso diario); ~500 MB de base y 1 GB de archivos; cientos de conexiones Realtime simultáneas, de sobra para 2-20 personas. Comprobar los límites vigentes en la fase 0 |
| Código y CI | GitHub Free | Repo privado: ~2.000 min/mes de Linux y los de macOS cuentan x10 (≈200 min reales, unos 8 builds de iOS al mes). Repo público: minutos ilimitados; el repo no contiene secretos, así que puede hacerse público si faltan minutos |
| Compilar Android | Gradle en GitHub Actions (Linux) o local; sin EAS de pago | Las builds en la nube de EAS tienen cuota gratuita limitada y cola; solo como respaldo |
| Compilar iPhone | GitHub Actions macOS sin firmar | Ver fila de GitHub |
| Instalar en iPhone | Apple ID gratuito + SideStore/AltStore/Sideloadly | Caduca cada 7 días; máx. 3 apps |
| Mapa | MapLibre + OpenFreeMap | Sin clave. Servicio comunitario gratuito: no abusar y atribuir "© OpenStreetMap" en el mapa |
| Dirección de un punto | `Location.reverseGeocodeAsync` (geocodificador del teléfono) | Puede limitarse por frecuencia: llamarlo solo al tocar un marcador y cachear |
| Notificaciones | ntfy.sh público (sin cuenta) | Tema secreto con UUID; sin garantía de servicio, aceptable para 2 personas |
| Actualizaciones sin reinstalar | Se omite en v1: cada versión se instala de nuevo | `eas update` tiene plan gratuito pero requiere cuenta Expo; opcional y de bajo valor para 2 usuarios |
| Desarrollo | Claude Code, Android Studio (emulador) y un Android real; el iPhone real solo para pruebas | iOS no tiene simulador gratuito en Linux/Windows: probar iOS en el iPhone de ella con el IPA |

## Descartado por costo o tarjeta
Apple Developer, TestFlight, APNs, Sign in with Apple, Google Maps SDK (exige facturación), Firebase/FCM (se evita; ntfy cubre ambos), Mapbox, servidores propios y dominios.

## Correo de confirmación
El SMTP integrado de Supabase Free tiene un límite muy bajo de correos por hora. En la v1 se **desactiva la confirmación por correo** (círculo cerrado, registro con código de invitación) para no depender de un proveedor SMTP. Si algún día se necesita, usar el plan gratuito de un proveedor SMTP (por ejemplo Resend o Brevo).

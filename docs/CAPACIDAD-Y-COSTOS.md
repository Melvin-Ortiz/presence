# Capacidad y costos

Hasta cuántas personas aguanta Presence gratis, qué límite se acaba primero, cómo lo vemos venir y
qué hacer antes de llegar. Regla del proyecto: todo gratis y sin tarjeta (`07-costo-cero.md`).

> **Presence no usa Vercel.** No hay sitio web en Vercel ni funciones ahí: el sitio público
> (estado y ayuda) está en getpresenceapp.com (Hostinger) y el servidor es Supabase. Si un documento o una
> instrucción menciona Vercel para Presence, está equivocado.

## Uso actual (medido el 11 de diciembre de 2026)

| Medida                          | Valor          |
| ------------------------------- | -------------- |
| Personas registradas            | 2              |
| Círculos                        | 2              |
| Base de datos                   | 14 MB de 500   |
| Historial de ubicación (7 días) | 2.783 filas, 568 kB |
| Mensajes                        | 8, 88 kB       |
| Archivos (fotos, notas de voz)  | 3, 0,5 MB de 1 GB |

Casi todo el tamaño actual de la base es la estructura y las tablas del sistema, no los datos.

## Límites de los planes gratis

| Servicio          | Límite gratis                                                      | Qué pasa al llegar                         |
| ----------------- | ------------------------------------------------------------------ | ------------------------------------------ |
| Supabase          | 500 MB de base por proyecto                                        | Supabase puede dejar la base en solo lectura |
| Supabase          | 1 GB de archivos                                                   | No se suben más fotos ni notas de voz      |
| Supabase          | 5 GB de egreso al mes (toda la organización)                       | Supabase avisa y puede limitar el servicio |
| Supabase          | 50.000 usuarios activos al mes (MAU)                               | Lejano para Presence                       |
| Supabase          | 500.000 invocaciones de Edge Functions al mes                      | Lejano: solo exportar datos y avisos       |
| Supabase          | 200 conexiones Realtime simultáneas, 2 millones de mensajes al mes | Puede rechazar conexiones nuevas           |
| Supabase          | Pausa tras 1 semana sin actividad                                  | Con uso diario no pasa; el monitor de Hostinger consulta la base cada 5 minutos |
| Expo (EAS Update) | 1.000 usuarios activos al mes recibiendo actualizaciones           | Sin cobro posible en el plan gratis; las actualizaciones por aire dejan de llegar |
| GitHub Actions    | Ilimitado en repositorio público con runners estándar              | —                                          |
| GitHub Actions    | Los programados se apagan tras 60 días sin actividad en el repo    | Copias, uptime y simulacros se detienen    |
| Hostinger         | Sitio estático en el plan pagado (vence 2027-07-04)                | —                                          |
| ntfy.sh           | Límite diario de mensajes por IP (no publicado con certeza)        | Avisos que no llegan; la app sigue         |
| OpenFreeMap       | Sin cupo publicado; se pide uso razonable                          | Mapa sin fondo si nos limitan              |
| Brevo             | 300 correos al día                                                 | Los correos de soporte esperan al día siguiente |

Verificar los números en las fuentes (abajo) cada trimestre: cambian.

## Cuánto gasta cada persona

Estimación con lo medido en producción y la configuración de la app:

- **Ubicación**: unas 200 filas al día por persona activa, guardadas 7 días: unos 0,3 MB.
- **Analítica** (si se fusiona P3): con unos 50 eventos al día y 90 días de retención, cerca de
  0,9 MB por persona. El tope por persona es 1.000 eventos al día.
- **Chat**: texto despreciable. Fotos y voz van a archivos (1 GB).
- **Egreso en tiempo real**: cada punto de ubicación se envía a los miembros del círculo. Con
  unas 200 actualizaciones al día, unos 500 bytes cada una y 4 miembros: unos 12 MB al mes por
  persona. Las fotos y notas de voz que se abren suman aparte.

## Qué se acaba primero

| Personas activas | Qué pasa                                                                         |
| ---------------- | -------------------------------------------------------------------------------- |
| Hasta 300        | Todo dentro del plan gratis con margen.                                          |
| 300–400          | **Egreso de Supabase** (5 GB) es el primer riesgo, por la ubicación en tiempo real y los archivos. |
| 300–500          | **Base de datos** (500 MB) si la analítica está activa con 90 días.              |
| 1.000            | **EAS Update**: las actualizaciones por aire dejan de llegar a parte de las personas. |
| Miles            | Conexiones Realtime simultáneas (200).                                           |

Son estimaciones gruesas. El tablero de métricas (P3) y el panel de uso de Supabase dicen los
números reales: revisarlos cada mes.

**Desde D38 (21-dic-2026)** la tabla de arriba se queda corta en el buen sentido: las ubicaciones
van por Broadcast a un tema privado por persona (antes Realtime revisaba cada cambio contra cada
persona conectada, y eso fallaba antes de las 200), y un teléfono sube cada segundo solo cuando
alguien lo mira; si no, cada 15 s en movimiento y cada minuto quieto. El historial guarda, quieto,
un punto cada 4 minutos. Los números nuevos salen de la prueba de carga, no de cálculos.

## Prueba de carga

`scripts/load-test.mjs` crea N cuentas de prueba en círculos de 4, las hace subir ubicaciones al
ritmo de la app, escucha sus temas privados y muestra subidas por segundo, errores, tiempo de
respuesta (p50 y p95) y mensajes recibidos. Al terminar borra las cuentas. Se niega a correr contra
el proyecto de producción.

1. Crear un proyecto de Supabase aparte, gratis, solo para pruebas, y aplicarle las migraciones
   (`supabase link --project-ref <ref de prueba>` y `supabase db push`).
2. Desde la carpeta del repositorio:

   ```bash
   LOAD_URL=https://<ref de prueba>.supabase.co LOAD_ANON_KEY=<publishable> \
   LOAD_SERVICE_KEY=<secret del proyecto de prueba> USERS=200 MINUTES=3 node scripts/load-test.mjs
   ```

3. Subir `USERS` por tandas (200, 500, 1.000) hasta que aparezcan errores o el p95 pase de 1 s.
   Ese número, y el panel de uso del proyecto de prueba, dicen cuántas personas aguanta el plan.

Un solo equipo abre como mucho unas centenas de conexiones; para miles hacen falta varios
equipos a la vez.

## Descargas del APK

Diez mil descargas del APK (unos 65 MB desde la compresión de imágenes) son más de 600 GB desde
Hostinger. Sin pagar ni dar tarjeta: poner el dominio detrás del plan gratis de Cloudflare
(cambiar los servidores de nombres en Hostinger a los que da Cloudflare y dejar el proxy activo),
que guarda en caché los archivos de `/descargas/`. Cloudflare R2 pide tarjeta, así que no se usa.
Si las descargas se mueven a otro sitio, solo cambia `DOWNLOAD_BASE_URL` en `pages.yml`.

## Cómo lo vemos venir

Una vez al mes (o cuando el aviso diario de ntfy muestre un salto de activos):

1. Supabase › Organization › Usage: egreso, base y archivos del mes.
2. En el SQL Editor:

   ```sql
   select pg_size_pretty(pg_database_size(current_database())) as base,
     (select pg_size_pretty(sum((metadata->>'size')::bigint)) from storage.objects) as archivos,
     (select count(*) from public.profiles) as personas;
   ```

3. Expo › Project › Usage: usuarios activos de EAS Update.

Umbral de acción: **70 %** de cualquier límite.

## Qué hacer, sin pagar

En orden: primero lo que no cambia nada para las personas.

### Egreso (5 GB)

1. Subir el intervalo mínimo entre envíos en segundo plano y el filtro de distancia
   (`src/location/modes.ts`). Si alguien está quieto, no enviar.
2. Comprimir más las fotos antes de subirlas y bajar la calidad de las miniaturas.
3. No reenviar puntos que no cambian la posición en el mapa (menos de unos 10 m).

### Base de datos (500 MB)

1. Bajar la retención de eventos crudos de 90 a 30 días. Los totales diarios quedan.
2. Bajar el historial de ubicación de 7 a 3 días.
3. `vacuum full` en las tablas grandes después de una purga (recupera espacio).

### Archivos (1 GB)

1. Borrar fotos y notas de voz de chats con más de 6 meses. Avisar antes en la app.
2. Limitar la duración de las notas de voz.

### EAS Update (1.000 MAU)

1. Publicar menos actualizaciones: cada una cuenta para las personas que la descargan.
2. Seguir publicando APK en GitHub Releases. La app funciona aunque no llegue la actualización.
3. Alternativa a evaluar: servidor propio de actualizaciones con el protocolo abierto de
   expo-updates. No está probado en Presence. Antes de elegirlo, verificar que se pueda
   alojar gratis.

### Programados de GitHub (60 días)

El monitor de disponibilidad ya no corre en GitHub (pasó a un cron de Hostinger), así que no
depende de esta regla. Las copias y el simulacro sí: si GitHub los apaga, llega un correo y se
reactivan con un clic en la pestaña Actions.

## Plan de migración si se supera el plan gratis

Presence no se pasa a un plan pago: la regla lo prohíbe. Si los ajustes de arriba no alcanzan:

1. **Segundo proyecto de Supabase** (el plan gratis permite 2 activos) para separar la analítica
   y los errores de los datos de la app. La app escribe eventos en el segundo proyecto. Libera la
   base y el egreso del principal.
2. **Separar por región o por grupo**: un proyecto por grupo grande de personas. Solo si los
   círculos no se cruzan.
3. **Supabase autoalojado** (código abierto) en un equipo propio. Sin costo de servicio, pero
   requiere un equipo encendido, conexión estable y mantenimiento. Las copias (`backup.yml`) y el
   simulacro de restauración ya prueban que los datos se pueden mover a otra instancia.

Ningún paso de esta lista requiere tarjeta. Antes de ejecutar cualquiera, probarlo con el
simulacro de restauración (`docs/RECUPERACION.md`).

## Fuentes

- Supabase, precios y límites del plan Free: https://supabase.com/pricing
- Supabase, cómo se cobra y qué incluye cada cuota:
  https://supabase.com/docs/guides/platform/billing-on-supabase
- Expo, planes y preguntas de facturación (1.000 MAU de EAS Update gratis, sin cobros extra en
  el plan gratis): https://docs.expo.dev/billing/faq/ y https://expo.dev/pricing
- GitHub, facturación de Actions (gratis en repositorios públicos):
  https://docs.github.com/en/billing/concepts/product-billing/github-actions
- GitHub, uso y límites de Actions (programados apagados tras 60 días):
  https://docs.github.com/en/actions/concepts/billing-and-usage
- ntfy, términos del servidor público: https://docs.ntfy.sh/terms/
- OpenFreeMap, uso del servidor público: https://openfreemap.org
- Brevo, límites del plan Free: https://help.brevo.com/hc/en-us/articles/208580669

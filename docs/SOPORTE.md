# Soporte y ayuda

Cómo pide ayuda una persona, cómo respondemos y en cuánto tiempo. Todo funciona sin costo:
consultas en Supabase, ayuda pública en GitHub Pages y correo con el plan gratis de Brevo.

## Canales

| Canal                 | Dónde                                                     | Quién                  |
| --------------------- | --------------------------------------------------------- | ---------------------- |
| Ayuda en la app       | Ajustes › Acerca de Presence › Centro de ayuda | Todas las personas     |
| Escribir a soporte    | Centro de ayuda › Escribir a soporte | Con sesión             |
| Mis consultas         | Acerca de Presence › Mis consultas | Con sesión             |
| Ayuda en la web       | https://melvin-ortiz.github.io/presence/ayuda/            | Cualquiera             |
| Formulario de la web  | Al final de la ayuda web (pide un correo)                 | Sin cuenta o sin acceso |
| Estado del servicio   | https://melvin-ortiz.github.io/presence/estado/           | Cualquiera             |
| Bandeja del equipo    | Ajustes › Soporte (solo moderadores) | Equipo                 |

Las respuestas de la ayuda salen de un solo archivo, `src/features/help/articles.ts`. La app
las muestra tal cual y `scripts/build-help.mjs` genera la página web en cada publicación. Si
cambia cómo funciona algo, se corrige ahí y ambas quedan al día.

## Plazos (SLA)

Se cuentan en horas corridas desde que llega la consulta. La base de datos calcula los plazos al
crearla y los vuelve a calcular si el equipo cambia la prioridad.

| Prioridad | Cuándo                                              | 1ª respuesta | Resolución |
| --------- | --------------------------------------------------- | ------------ | ---------- |
| Urgente   | La asigna el equipo: nadie puede usar la app        | 4 h          | 24 h       |
| Alta      | Mapa y ubicación, Cuenta                            | 24 h         | 72 h       |
| Normal    | Chats, Avisos, Otro                                 | 48 h         | 7 días     |
| Baja      | Sugerencias                                         | 7 días       | Sin plazo  |

La app promete solo la primera respuesta («Te respondemos en 48 h o menos»). No promete
resolución: depende del problema. Las fuentes recomiendan empezar así en equipos chicos y
publicar solo plazos que se cumplen hasta en la peor semana normal.

Estados del plazo en la bandeja: **A tiempo**, **Vence pronto** (queda menos del 25 %),
**Vencida** y **Terminada**.

## Ciclo de una consulta

1. **Recibida** (`open`). Llega un correo de confirmación con el número y el plazo, y un aviso
   al tema de ntfy del equipo.
2. **Respondida** (`waiting`). El equipo respondió. La persona recibe un correo y lo ve en Mis
   consultas. Si responde, vuelve a **Recibida**.
3. **Resuelta** (`resolved`). La marca la persona («Ya está resuelto») o el equipo.
4. **Cerrada** (`closed`). Automático 7 días después de resuelta. Ya no admite respuestas; si
   hace falta, se abre otra.

## Triaje diario

1. Abre Ajustes › Soporte. La pestaña **Activas** muestra primero lo vencido.
2. Lee la consulta y los datos del teléfono (versión, sistema, permisos). No pidas nada que ya
   esté ahí.
3. Ajusta la prioridad si hace falta. Sube a **Urgente** solo si la app no sirve para nadie o hay
   riesgo para la seguridad de alguien.
4. Si es una falla de muchos, revisa el panel de errores y sigue `docs/INCIDENTES.md`.
5. Responde con una macro (abajo) adaptada. Una respuesta clara vale más que una rápida y vaga.
6. Si la consulta es un reporte de una persona o un contenido, deriva a Moderación.

## Respuestas tipo (macros)

Cortas, en tono neutro, de «tú». Cambia lo que está entre corchetes.

**Confirmación de que lo estamos viendo**

> Hola [nombre]. Gracias por escribirnos. Ya estamos revisando lo que nos cuentas y te escribimos
> en cuanto tengamos novedades.

**Falta de permisos de ubicación**

> Hola. Por lo que vemos, Presence no tiene el permiso de ubicación «Siempre». Abre Ajustes ›
> Estado de permisos en la app y activa lo que salga en amarillo. Con eso tu círculo te vuelve a
> ver. ¿Nos confirmas si funcionó?

**Ahorro de batería en Android**

> Hola. Algunas marcas de Android cierran las apps en segundo plano. Abre los ajustes del
> teléfono › Apps › Presence › Batería y elige «Sin restricciones». Luego abre Presence una vez.

**Falla conocida**

> Hola. Es una falla que ya conocemos y estamos corrigiendo. Puedes ver el avance en
> https://melvin-ortiz.github.io/presence/estado/. Te avisamos por aquí cuando esté resuelta.

**Corregido en una versión nueva**

> Hola. Ya lo corregimos. La app se actualiza sola: ciérrala y ábrela dos veces y debería quedar
> bien. Si sigue igual, cuéntanos.

**Sugerencia recibida**

> ¡Gracias por la idea! La anotamos para las próximas versiones. No podemos prometer fechas, pero
> leemos todas las sugerencias.

**No es posible**

> Hola. Entendemos lo que buscas, pero hoy Presence no lo permite porque [motivo]. Lo tenemos en
> cuenta para el futuro.

**Pedido de datos o borrado de cuenta**

> Hola. Puedes descargar todos tus datos en Ajustes › Privacidad y datos › Descargar mis datos, y borrar la
> cuenta en Ajustes › Eliminar cuenta. El borrado es definitivo.

## Métricas

La bandeja muestra los últimos 30 días (`staff_support_stats`):

- **Abiertas** y **Vencidas** ahora.
- **1ª respuesta**: mediana de horas hasta la primera respuesta del equipo.
- **En plazo**: porcentaje de primeras respuestas dentro del plazo.
- La resolución mediana también se calcula (`median_resolution_h`).

Primera respuesta y resolución se miden por separado: un promedio mezclado esconde consultas que
reciben una respuesta rápida y luego semanas de silencio.

Revisión mensual: si **En plazo** baja de 90 %, se ajustan los plazos o la forma de trabajar.
Las preguntas que se repiten se convierten en artículos nuevos de ayuda.

## Correo con Brevo (gratis)

El plan gratis de Brevo envía 300 correos por día, no pide tarjeta y no vence. Los correos llevan
la marca «Sent with Brevo». Sin configurarlo, todo funciona igual, salvo que no salen correos: la
persona ve las respuestas en Mis consultas.

Configuración (una vez, la hace el dueño del proyecto):

1. Crea una cuenta en https://www.brevo.com (plan Free).
2. En **Senders, Domains & Dedicated IPs** agrega y verifica el correo remitente.
3. En **SMTP & API › API Keys** crea una clave.
4. En Supabase › SQL Editor del proyecto de Presence ejecuta (con tus datos):

   ```sql
   insert into private.ops_config (key, value) values
     ('brevo_api_key', '<tu clave>'),
     ('support_from_email', '<correo verificado>'),
     ('support_from_name', 'Soporte de Presence')
   on conflict (key) do update set value = excluded.value;
   ```

La clave queda solo en la base de datos de producción, nunca en el repositorio. Los envíos salen
por `pg_net` desde `private.send_email`.

## Privacidad y retención

- La consulta guarda el texto, la categoría y, si la persona lo permite, datos técnicos del
  teléfono filtrados por una lista cerrada (`private.clean_device`): versión, sistema, permisos,
  modo de ubicación. Nunca la ubicación ni mensajes.
- El correo de contacto solo se pide en la web, y solo se usa para responder.
- La persona puede ver sus consultas y descargarlas en «Descargar mis datos».
- Se cierran 7 días después de resueltas y se borran 1 año después de cerradas.
- Límites contra abuso: 5 consultas por persona al día y 30 por hora desde la web en total.
  El formulario web también tiene un campo trampa para bots.

## Fuentes

- Brevo, API de correo con 300 envíos diarios gratis: https://www.brevo.com/features/email-api/
- Brevo, límites del plan Free: https://help.brevo.com/hc/en-us/articles/208580669
- Raise a Ticket, plazos para equipos chicos:
  https://help.raiseaticket.com/faq/recommended-sla-settings-for-a-small-support-team
- eesel.ai, buenas prácticas de SLA: https://www.eesel.ai/blog/sla-best-practices
- Bitrix24, el tiempo de primera respuesta como decisión de diseño:
  https://www.bitrix24.com/articles/first-response-time-design-decision.php
- HubSpot, gestión de SLA: https://blog.hubspot.com/service/sla-management-software
- Featurebase, niveles de prioridad: https://www.featurebase.app/blog/ticket-prioritization

## Si los correos no salen (error 401 de Brevo)

Brevo puede bloquear la API desde IP desconocidas. Los servidores de Supabase cambian de IP, así que
autorizar una sola no basta. En https://app.brevo.com/security/authorised_ips usa **Desactivar el
bloqueo**. La clave de API sigue protegiendo la cuenta. Para comprobarlo, mira la última respuesta en
`net._http_response`: debe ser 201, no 401.

## Diseño de los correos

Todo correo sale por `private.send_email` con una plantilla HTML: logo, título, texto, firma «Equipo de Presence» y enlaces al centro de ayuda y al estado. Quien llama sigue pasando texto plano; la plantilla (`private.email_html`) lo escapa y lo envuelve, y el texto plano va también como alternativa. El logo se sirve desde la web pública (`site/brand/logo-email.png`, GitHub Pages), así que un cambio de logo se despliega con ese workflow. Migración: `20261221000000_branded_emails.sql`.

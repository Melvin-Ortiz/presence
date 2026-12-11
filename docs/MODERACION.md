# Moderación y proceso de abuso

Cómo recibe, revisa y resuelve Presence los reportes, y qué hace el equipo en cada caso. Complementa las [Normas de la comunidad](../src/legal/content/normas.ts) y la [Política de Uso Aceptable](../src/legal/content/uso-aceptable.ts). El detalle técnico está en [SOCIAL.md](SOCIAL.md#fase-4-moderación).

## Canales de entrada

| Canal | Cómo llega |
|---|---|
| **Reportar** en un perfil | Fila en `reports` con motivo y comentario opcional |
| **Reportar** un mensaje (mantener pulsado) | Igual, con los últimos 5 mensajes de esa persona en ese chat como prueba |
| **Reportar círculo** (Círculo › Configuración) | Solo lo puede hacer un miembro que no sea quien lo creó. El reporte apunta a quien creó el círculo y guarda una foto del nombre y del tamaño. No se leen mensajes ni ubicaciones |
| Correo **quisoftone+abuso@gmail.com** | Bandeja de Gmail. Es un alias gratuito del correo legal: Gmail entrega en la misma cuenta lo enviado a `+abuso`. Conviene crear un filtro en Gmail que etiquete "Abuso" |
| Autoridades | Mismo correo. Se responde según la ley de República Dominicana |

## Prioridades y plazos objetivo

El equipo es pequeño (hoy, una persona). Los plazos son objetivos, no garantías.

| Prioridad | Motivo | Primera revisión |
|---|---|---|
| 1 · Urgente | Riesgo para menores | En el día |
| 2 | Contenido sexual | 24 horas |
| 3 | Acoso, odio | 48 horas |
| 4 | Suplantación | 72 horas |
| 5 | Spam, otro | 7 días |

Dentro de cada prioridad, la cola pone primero a quien acumula más personas distintas que lo reportan. Así se ven antes los casos de varias víctimas.

## Escalera de medidas

| Medida | Efecto | Cuándo |
|---|---|---|
| Advertencia | Solo el aviso | Primera falta leve |
| Silencio (1, 7 o 30 días) | No escribe por privado ni en grupos, ni envía solicitudes. Los chats de círculo siguen | Falta repetida o acoso leve |
| Suspensión (1, 7 o 30 días) | No escribe en ningún chat y desaparece de las búsquedas | Falta grave |
| Suspensión permanente | Lo mismo, sin fecha de fin | Riesgo para menores, amenazas graves o reincidencia tras suspensión |
| Eliminar mensaje | Se borra para todos | Además de cualquier otra medida |

**Moderar nunca corta la ubicación con el círculo.** Presence también es una herramienta de seguridad familiar, y cortar la ubicación podría poner a alguien en riesgo. Si el problema es dentro de un círculo, los demás pueden expulsar a la persona o salir.

## Revisar un reporte (panel de Moderación)

1. Abre **Ajustes > Moderación** (solo aparece para moderadores). Al abrir un reporte, pasa a "En revisión" a tu nombre y queda registrado en la auditoría.
2. Lee el motivo, el comentario y los mensajes de prueba. El mensaje reportado tiene un borde rojo.
3. Mira las medidas activas de la persona y su perfil.
4. Si el reporte es de un círculo, la fila dice «Círculo» y quien lo creó. Las medidas se aplican a esa persona. **Renombrar círculo** cambia el nombre a «Círculo» (es el único contenido de un círculo). Expulsar a alguien del círculo sigue siendo decisión de sus miembros.
5. Decide:
   - **Aplicar medida**: elige la medida, la duración y la norma incumplida, y escribe el **mensaje para la persona**: qué hizo y qué norma incumple, en una o dos frases y sin datos de quien reportó. La nota interna es opcional.
   - **Sin infracción** o **Duplicado**: cierra el reporte sin medida.
6. La persona recibe un aviso push sin detalles ("Hay un aviso sobre tu cuenta") y ve el motivo en **Ajustes > Avisos y reportes**. Quien reportó ve el estado ("Tomamos medidas" o "Sin infracción"), nunca la medida concreta.

## Riesgo para menores

1. Revisa el reporte **en el día**.
2. Si hay contenido sexual con un menor, o un intento de contactarle con fines sexuales: **suspensión permanente** y **eliminar el mensaje**.
3. **Denuncia a las autoridades.** En República Dominicana:
   - el Departamento de Investigación de Crímenes y Delitos de Alta Tecnología (DICAT) de la Policía Nacional;
   - la Procuraduría Especializada contra Crímenes y Delitos de Alta Tecnología (PEDATEC);
   - en otros países, la autoridad equivalente. Para material de abuso sexual infantil, también el [NCMEC](https://report.cybertip.org/) o la línea de [INHOPE](https://www.inhope.org/) del país.
4. **No descargues ni reenvíes** el material. Las pruebas del reporte guardan solo texto, nunca fotos ni notas de voz. Si una autoridad lo pide, se le entrega por el canal que indique.
5. Anota en la nota interna la fecha de la denuncia y el número de caso.

## Apelaciones

- La persona puede apelar **una vez en 30 días** desde **Avisos y reportes**.
- La apelación aparece en la pestaña **Apelaciones** del panel.
- Si hay dos o más moderadores, la base de datos exige que decida alguien distinto de quien tomó la medida.
- **Retirar**: la medida se revierte y la restricción se levanta al instante. **Mantener**: la persona lo ve en su aviso.
- Plazo objetivo de respuesta: 7 días.

## Errores

Si una medida fue un error, revócala desde SQL con `select public.mod_revert_action('<id>', 'motivo')` como moderador, o aceptando la apelación. Todo queda en la auditoría.

## Moderadores

Los moderadores están en `private.moderators`. Solo se añaden desde el editor SQL de Supabase, nunca desde la app:

```sql
insert into private.moderators (user_id)
  select id from auth.users where email = '<correo>';
```

Para quitar a alguien: `delete from private.moderators where user_id = '<id>';`

## Auditoría y conservación

- `private.moderation_audit` guarda cada paso: reportes vistos, cambios de estado, medidas, reversiones y apelaciones. Nadie puede leerla desde la app. Se conserva 2 años.
- Las pruebas de un reporte se vacían 90 días después de cerrarlo, y el reporte se borra al año.
- Las medidas y apelaciones se conservan mientras exista la cuenta. Así la persona siempre puede ver sus avisos, y la escalera de medidas tiene en cuenta la reincidencia.

## Filtros automáticos de spam

En la base de datos, para todos:

- más de 20 mensajes en 30 segundos: `slow_down`;
- el mismo texto (20 caracteres o más) en 5 chats o más en 10 minutos: `spam_suspected`;
- ningún enlace en una solicitud de mensaje: `links_not_allowed`;
- límites diarios: 20 solicitudes de amistad, 20 solicitudes de mensaje, 20 reportes, 500 búsquedas.

## Transparencia

Una vez al año, publicar en las notas de versión un resumen: reportes recibidos por motivo, medidas por tipo y apelaciones aceptadas. Se calcula con:

```sql
select reason, count(*) from public.reports group by reason;
select action, count(*), count(reverted_at) from public.moderation_actions group by action;
select status, count(*) from public.appeals group by status;
```

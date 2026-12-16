# Google Play · Seguridad de los datos

Respuestas para el formulario de Play Console. Revisarlas en cada versión que cambie qué datos
se guardan. Base: `src/legal/documents.ts` (Política de privacidad) y las migraciones de
`supabase/migrations/`.

## Preguntas generales

| Pregunta                                                   | Respuesta |
| ---------------------------------------------------------- | --------- |
| ¿La app recopila o comparte datos de los tipos requeridos? | Sí        |
| ¿Todos los datos se cifran en tránsito?                    | Sí (HTTPS y WSS hacia Supabase, ntfy y OpenFreeMap) |
| ¿Ofrecen una forma de pedir que se borren los datos?       | Sí: Ajustes › Eliminar cuenta, dentro de la app |
| Enlace para pedir el borrado sin la app                    | Pendiente: hace falta una página pública (ver checklist) |

«Compartir» en Play significa entregar datos a un tercero que los usa para sí. Supabase
(servidor), ntfy (avisos) y Brevo (correo de soporte) procesan datos **en nombre de Presence**:
según la guía de Play, eso no cuenta como compartir.

## Datos recopilados

| Tipo de Play                         | Qué es en Presence                          | ¿Obligatorio? | Para qué                         |
| ------------------------------------ | ------------------------------------------- | ------------- | -------------------------------- |
| Ubicación precisa                    | Punto en el mapa, historial de 7 días (30 en menores de un Círculo familiar), lugares guardados, viaje en curso, punto de encuentro y enlace en vivo | Sí | Funcionalidad de la app, seguridad |
| Nombre                               | Nombre visible del perfil                   | Sí            | Funcionalidad, gestión de cuenta |
| Dirección de correo                  | Correo de la cuenta; correo de contacto en soporte web | Sí | Gestión de cuenta, comunicaciones |
| ID de usuario                        | Identificador de la cuenta, nombre de usuario | Sí          | Funcionalidad, gestión de cuenta |
| Fotos                                | Foto de perfil y fotos enviadas en chats    | No            | Funcionalidad                    |
| Grabaciones de voz o sonido          | Notas de voz en chats                       | No            | Funcionalidad                    |
| Otros mensajes de la app             | Mensajes de chat                            | No            | Funcionalidad                    |
| Interacciones con la app             | Eventos de uso (si la analítica está activa) | No (se puede apagar) | Estadísticas         |
| Registros de fallos                  | Errores de la app (si está activo)          | No (se puede apagar) | Estadísticas, rendimiento |
| Diagnóstico                          | Versión, sistema y permisos al enviar una consulta | No     | Asistencia                       |
| Otra información de la app           | Año de nacimiento (opcional), para proteger a menores y para el Círculo familiar; avisos de seguridad (SOS, batería, choque) | No   | Seguridad, cumplimiento          |

Nada de esto se usa para publicidad ni se vende.

## Datos compartidos

- **Ubicación precisa: Sí**, con un tercero. Al seguir a alguien con una ruta o usar «Voy en camino», la app envía el punto de salida y el de llegada al servidor público de rutas de OpenStreetMap (routing.openstreetmap.de), sin nombre ni cuenta. Es para la función de la app, no para publicidad, y el tercero no es un encargado de Presence. Marcar «Compartido: Ubicación precisa, para funcionalidad de la app» (o quitar la ruta y volver a «No»).
- El resto: ninguno. Los tutores de un Círculo familiar y quien recibe un enlace en vivo son personas que ven datos dentro de la app, no terceros.

## Prácticas de seguridad

- Cifrado en tránsito: sí.
- Borrado a pedido: sí, desde la app.
- Revisión de seguridad independiente: no.

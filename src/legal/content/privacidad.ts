// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Legal review: version 1.2 was reviewed and approved by a lawyer. Version 1.3 only adds the Android
// push lines (Avisos and Proveedores: Expo + Google FCM); update this line once they are confirmed.
// Values in {LLAVES} are filled in from LEGAL_VALUES (src/legal/documents.ts).

export default `
## 1. Responsable

El responsable de tus datos es **Quisoft One** (nombre comercial, con domicilio en {DIRECCIÓN}). Contacto para privacidad: **soporte@getpresenceapp.com**.

## 2. Resumen

- Solo recogemos lo necesario para que tu círculo te vea en el mapa y puedan chatear.
- Tu ubicación la ven **solo** las personas de tus círculos y quien reciba un enlace en vivo que tú crees, y puedes pausarla. En un **Círculo familiar**, los tutores ven la de un menor, y el menor no puede pausarla: lo sabe desde antes de unirse (ver Círculo familiar).
- No vendemos tus datos, no mostramos anuncios y no usamos rastreadores ni servicios de analítica de terceros. Nuestras propias estadísticas de uso no incluyen mensajes ni ubicaciones, y puedes apagarlas.
- Puedes descargar tus datos y eliminar tu cuenta desde Ajustes.

## 3. Qué datos recogemos y para qué

### Cuenta

- **Correo y contraseña**: para crear tu cuenta e iniciar sesión. La contraseña se guarda cifrada (hash); nadie puede leerla.
- **Nombre visible, foto o emoji de perfil, color y estado** (opcional, hasta 60 caracteres): para que tu círculo te reconozca.
- **Aceptación de los documentos legales**: versión, fecha y hora, para demostrar tu consentimiento.

### Ubicación

- **Ubicación actual**: latitud, longitud, precisión, velocidad, rumbo, nivel de batería, si el teléfono está cargando y la actividad detectada (quieto, caminando, en vehículo). Se guarda una sola fila por persona que se reemplaza con cada actualización. Se usa para mostrarte en el mapa de tu círculo.
- **Historial de ubicación**: los puntos de los últimos **7 días**, visibles **solo para ti**. Se borran automáticamente después. Excepción: el de un menor en un Círculo familiar se guarda **30 días** y lo ven sus tutores.
- **Lugares** que guardas (nombre, punto y radio): visibles solo para ti. Tu teléfono vigila cuándo entras o sales y, si lo eliges, avisa en el chat de un círculo («llegó a uno de sus lugares», sin decir cuál).
- **Viajes y punto de encuentro**: si usas «Voy en camino», tu círculo ve el destino y la hora estimada de llegada mientras dura el viaje (máximo 6 horas). Un punto de encuentro lo ve todo el círculo hasta 12 horas.
- **Enlace en vivo**: si lo creas, cualquier persona que tenga el enlace ve tu nombre de pila, tu color y tu ubicación actual hasta que caduque (de 15 minutos a 24 horas) o lo canceles. No necesita cuenta.
- **Avisos de seguridad**: SOS, «Llegué», batería baja, posible choque y quedarte quieto mucho tiempo se envían como mensajes al chat de tus círculos, con tu ubicación en el SOS y el «Llegué». Tu teléfono los detecta con tu ubicación (no usa el micrófono ni la cámara) y no son un servicio de emergencias.
- **Pausa**: si pausas, tu círculo deja de ver tu ubicación.
- **Estado de los permisos** del teléfono (por ejemplo, "ubicación limitada"), para que tu círculo sepa que tu ubicación puede estar desactualizada.

### Círculo familiar

- Un adulto crea un **Círculo familiar** e invita a otros adultos (**tutores**) y a menores de 18 años. Tu edad sale del año de nacimiento que declaras al registrarte; **no la verificamos**.
- Antes de unirse, el menor ve una pantalla que dice qué ven sus tutores y debe aceptarla; guardamos la fecha de esa aceptación. La app le recuerda siempre que sus tutores ven su ubicación.
- Mientras el menor tenga menos de 18 años y haya un tutor en el círculo, sus tutores ven su ubicación en tiempo real, su historial de 30 días y su batería, y reciben avisos si apaga la ubicación, quita un permiso, no envía ubicación por más de 30 minutos o pide una pausa.
- El menor no puede pausar su ubicación, ocultarse de sus tutores, bloquearlos, borrar su historial ni salir del círculo; puede **pedir una pausa** de 30 minutos, 1 hora o 2 horas y un tutor la aprueba o la rechaza. Esto no afecta a sus otros círculos.
- Los avisos a los tutores llevan solo el nombre de pila y el tipo de aviso, nunca una ubicación.
- Al cumplir 18 años todo esto termina automáticamente.

### Círculos y chats

- **Círculos** a los que perteneces, tu rol y los **códigos de invitación** que creas (caducan a las 48 horas).
- **Mensajes**: texto, fotos, notas de voz, ubicaciones compartidas, respuestas y reacciones, y la hora de la última lectura de cada chat.
- **Intentos de unirse a un círculo** con un código incorrecto, para impedir que se adivinen códigos (se borran a las 24 horas).

### Amigos, perfil y búsqueda

- **Amistades, solicitudes y bloqueos**, y tus **ajustes de privacidad social** (quién puede enviarte solicitudes o escribirte, si muestras cuándo estás en línea, quién ve tu perfil y si apareces en búsquedas).
- **Nombre de usuario (@usuario) y bio** (opcionales, hasta 160 caracteres).
- **Año de nacimiento** (opcional): lo ves **solo tú**. Lo usamos para proteger a los menores: quien tiene menos de 18 años nunca aparece en búsquedas ni recibe mensajes de desconocidos. Una vez guardado no se puede cambiar.
- **Registro de búsquedas y solicitudes** (solo la hora, sin el texto buscado), para frenar abusos. Se borra a las 24 horas.

### Reportes y moderación

- **Reportes** que haces o que recibes: motivo, comentario opcional y, si reportas un mensaje, **los últimos 5 mensajes de esa persona en ese chat** como prueba. Nunca fotos ni notas de voz. A quien reportas no se le dice quién fue.
- **Medidas de moderación** (advertencias, silencios, suspensiones, mensajes eliminados), con la norma y el motivo, y tus **apelaciones**.
- **Registro interno** de cada paso del equipo de moderación, para revisar que se actúe bien.

### Estadísticas de uso e informes de errores

- **Estadísticas de uso** (puedes apagarlas en Ajustes > Privacidad): qué funciones usas y cuándo (por ejemplo, «abrió el mapa», «envió un mensaje de voz», «creó un círculo»), la duración de las sesiones, lo que tarda en cargar cada pantalla y si la conexión en tiempo real se cae. Van con tu identificador de cuenta, la versión de la app y el sistema del teléfono. **Nunca** incluyen el texto de tus mensajes, fotos, notas de voz, ubicaciones, nombres, correos, teléfonos ni lo que buscas: la base de datos solo admite una lista cerrada de eventos y datos, y descarta todo lo demás. A quien tiene menos de 18 años no se le recogen.
- **Informes de errores** (puedes apagarlos en Ajustes > Privacidad): cuando algo falla, el tipo de error, un mensaje técnico y en qué parte del código ocurrió, la versión de la app y del sistema. Antes de enviarlos borramos correos, números de teléfono y claves que pudieran aparecer en el texto. Si el fallo ocurre antes de iniciar sesión, se envía sin identificarte.
- Los usamos para **arreglar fallos, entender qué funciones sirven y mejorar la app**. No los vendemos, no los usamos para publicidad y no se comparten con nadie: se guardan en nuestra propia base de datos (Supabase), no en servicios de analítica de terceros.

### Avisos

- Un **tema privado de ntfy** generado al azar, para enviarte avisos de mensajes nuevos. El aviso incluye solo el nombre de quien escribe y el del chat, **nunca el texto del mensaje**.
- En Android, si lo activas, un **identificador del dispositivo** para enviarte esos mismos avisos directamente, sin ntfy. Pasa por los servidores de Expo y de Google (Firebase Cloud Messaging), que lo usan solo para entregar el aviso. Puedes apagarlo en Ajustes > Avisos y se borra al cerrar sesión.

### En tu teléfono

- La sesión y tus preferencias (tema, ajustes de la app) se guardan en el almacenamiento local del teléfono. Ver la Política de Almacenamiento Local.

**No recogemos**: contactos, cámara, datos de pago, identificadores publicitarios ni datos de navegación.

## 4. Base legal

Tratamos tus datos para **ejecutar el contrato** que aceptas al registrarte (prestar el servicio), con tu **consentimiento** para la ubicación, las fotos y el micrófono (que puedes retirar en los ajustes del teléfono), y por nuestro **interés legítimo** en mantener la seguridad del servicio, evitar abusos, corregir errores y mejorar la app con estadísticas de uso. Las estadísticas y los informes de errores se pueden apagar en cualquier momento.

## 5. Quién ve tus datos

- **Las personas de tus círculos**: tu nombre, foto, color, estado, ubicación actual (si no estás en pausa), tu viaje en curso, tus avisos de seguridad y el estado de tus permisos.
- **Quien tenga tu enlace en vivo**, mientras esté activo.
- **Los tutores de un Círculo familiar**: lo descrito arriba sobre los menores.
- **Las personas de cada chat**: los mensajes de ese chat.
- **Tus amigos**: tu nombre, foto, @usuario, bio y, si lo permites, cuándo estuviste en línea. **Nunca tu ubicación**, salvo que también estén en tu círculo.
- **Otras personas**: solo lo que permiten tus ajustes. Si activas «Aparecer en búsquedas», te pueden encontrar por nombre o @usuario; con «Quién ve tu perfil» decides si ven tu foto y tu bio. Un perfil privado no aparece para nadie fuera de tus amigos y círculos.
- **El equipo de moderación de Quisoft One**: los reportes, sus pruebas y las medidas, solo para revisarlos.
- **El equipo de Quisoft One**: las estadísticas de uso y los informes de errores, en un panel interno que muestra sobre todo totales (personas activas, funciones más usadas, errores por versión).
- La base de datos aplica reglas de seguridad por fila en todas las tablas: nadie ve nada tuyo fuera de lo anterior.
- **Quisoft One** solo accede a los datos cuando es necesario para operar, dar soporte, proteger el servicio o cumplir la ley.
- **Autoridades**, cuando una ley o una orden válida lo exija.

Las fotos de perfil se sirven con una dirección pública pero impredecible. Las fotos y notas de voz de los chats son privadas y se abren con enlaces temporales de 1 hora.

## 6. Proveedores

- **Supabase**: base de datos, inicio de sesión, archivos y funciones del servidor. Estados Unidos (Ohio).
- **Expo (EAS Update)**: entrega de actualizaciones de la app. Estados Unidos.
- **Expo (servicio de notificaciones) y Google (Firebase Cloud Messaging)**: entrega de avisos en Android, solo con el nombre de quien escribe y el del chat, nunca el texto. Estados Unidos.
- **ntfy.sh**: envío de avisos de mensajes, sin el texto, y de alertas internas al equipo (totales y errores técnicos, sin datos de personas).
- **OpenFreeMap y OpenStreetMap**: el mapa. Reciben tu dirección IP al descargar el mapa, no tu ubicación guardada.
- **Servidor de rutas público de OpenStreetMap (routing.openstreetmap.de)**: cuando sigues a alguien con una ruta o usas «Voy en camino», recibe el punto de salida y el de llegada para calcular el camino y la hora. No recibe tu nombre ni tu cuenta.
- **Hostinger**: alojamiento de la web getpresenceapp.com (ayuda, estado del servicio y página de ubicación en vivo) y distribución de los instaladores de la app. Recibe tu dirección IP cuando visitas la web o descargas la app.

Cada proveedor recibe solo los datos que necesita para prestar su servicio y debe protegerlos al menos como lo describe esta política.

Presence **no usa Vercel** ni otros servicios de alojamiento web para tus datos.

## 7. Transferencias internacionales

Tus datos se guardan en **Estados Unidos**. Al usar Presence aceptas esa transferencia. Aplicamos las garantías que exija la ley de {PAÍS/JURISDICCIÓN}.

## 8. Cuánto tiempo los guardamos

- **Historial de ubicación**: 7 días (30 días el de un menor en un Círculo familiar).
- **Viaje en curso**: hasta que llegas o lo terminas, y como máximo 6 horas. **Punto de encuentro**: 12 horas.
- **Enlaces en vivo**: hasta que caducan o los cancelas.
- **Solicitudes de pausa familiares**: 30 días.
- **Lugares guardados**: hasta que los borras o eliminas tu cuenta.
- **Ubicación actual**: hasta la siguiente actualización o hasta que elimines tu cuenta.
- **Códigos de invitación**: hasta 1 día después de caducar.
- **Intentos de unión fallidos**: 1 día.
- **Mensajes**: hasta que los elimines o elimines tu cuenta. Al eliminar un mensaje se borra su contenido.
- **Registro de búsquedas, solicitudes y reportes enviados**: 1 día.
- **Solicitudes de amistad rechazadas**: 7 días.
- **Reportes**: las pruebas (mensajes) se borran 90 días después de cerrar el reporte, y el reporte, al año.
- **Medidas de moderación y apelaciones**: mientras tengas cuenta; el registro interno del equipo, 2 años.
- **Estadísticas de uso e informes de errores**: 90 días. Los días en que usaste la app (sin más detalle), 400 días, para medir la retención. Los totales diarios sin datos personales, sin límite.
- **Copia de tus datos** (Descargar mis datos): en un espacio privado hasta que pidas otra copia o elimines tu cuenta. El enlace de descarga caduca en 1 hora.
- **Cuenta y perfil**: mientras tengas cuenta. Al eliminarla se borra todo (ver la Política de Eliminación).

## 9. Tus derechos

Puedes, en cualquier momento:

- **Acceder** a tus datos y **exportarlos**: Ajustes > Privacidad > Descargar mis datos.
- **Rectificarlos**: edita tu perfil en Ajustes.
- **Eliminarlos**: borra mensajes, sal de círculos o elimina tu cuenta en Ajustes.
- **Retirar tu consentimiento**: pausa tu ubicación o quita los permisos en los ajustes del teléfono.
- **Apagar y borrar las estadísticas y los informes de errores**: Ajustes > Privacidad > Datos de uso. «Borrar mis datos de uso» los elimina al instante, y también se incluyen en «Descargar mis datos».
- **Oponerte, limitar el tratamiento** o presentar una queja: escríbenos a **soporte@getpresenceapp.com**. También puedes acudir a la autoridad de protección de datos de tu país.

Respondemos en un plazo máximo de 30 días.

## 10. Seguridad

Usamos conexiones cifradas (HTTPS), contraseñas cifradas, reglas de seguridad por fila en todas las tablas, archivos privados con enlaces temporales y límites contra abusos. Ningún sistema es 100 % seguro; si detectamos una brecha que te afecte, te avisaremos como exija la ley.

## 11. Menores

Presence no está dirigido a menores de **{EDAD_MÍNIMA} años**. Los menores de 18 tienen protecciones adicionales: no aparecen en búsquedas, su perfil nunca es público y no reciben mensajes de desconocidos. Si forman parte de un Círculo familiar, sus tutores ven su ubicación como se explica arriba. No verificamos la edad: depende del año que cada persona declara. Ver el Aviso de Menores.

## 12. Cambios

Si cambiamos esta política de forma importante, la app te pedirá aceptar la nueva versión.

## 13. Contacto

**soporte@getpresenceapp.com**.
`;

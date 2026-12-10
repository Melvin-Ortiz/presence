// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Template: must be reviewed by a lawyer before publishing (placeholders in {LLAVES}).

export default `
## 1. Responsable

El responsable de tus datos es **Quisoft One** ({RAZÓN_SOCIAL}, identificación fiscal {RNC/ID_FISCAL}, con domicilio en {DIRECCIÓN}). Contacto para privacidad: **quisoftone@gmail.com**.

## 2. Resumen

- Solo recogemos lo necesario para que tu círculo te vea en el mapa y puedan chatear.
- Tu ubicación la ven **solo** las personas de tus círculos, y puedes pausarla.
- No vendemos tus datos, no mostramos anuncios y no usamos analítica ni rastreadores.
- Puedes descargar tus datos y eliminar tu cuenta desde Ajustes.

## 3. Qué datos recogemos y para qué

### Cuenta

- **Correo y contraseña**: para crear tu cuenta e iniciar sesión. La contraseña se guarda cifrada (hash); nadie puede leerla.
- **Nombre visible, foto o emoji de perfil, color y estado** (opcional, hasta 60 caracteres): para que tu círculo te reconozca.
- **Aceptación de los documentos legales**: versión, fecha y hora, para demostrar tu consentimiento.

### Ubicación

- **Ubicación actual**: latitud, longitud, precisión, velocidad, rumbo, nivel de batería, si el teléfono está cargando y la actividad detectada (quieto, caminando, en vehículo). Se guarda una sola fila por persona que se reemplaza con cada actualización. Se usa para mostrarte en el mapa de tu círculo.
- **Historial de ubicación**: los puntos de los últimos **7 días**, visibles **solo para ti**. Se borran automáticamente después.
- **Pausa**: si pausas, tu círculo deja de ver tu ubicación.
- **Estado de los permisos** del teléfono (por ejemplo, "ubicación limitada"), para que tu círculo sepa que tu ubicación puede estar desactualizada.

### Círculos y chats

- **Círculos** a los que perteneces, tu rol y los **códigos de invitación** que creas (caducan a las 48 horas).
- **Mensajes**: texto, fotos, notas de voz, ubicaciones compartidas, respuestas y reacciones, y la hora de la última lectura de cada chat.
- **Intentos de unirse a un círculo** con un código incorrecto, para impedir que se adivinen códigos (se borran a las 24 horas).

### Avisos

- Un **tema privado de ntfy** generado al azar, para enviarte avisos de mensajes nuevos. El aviso incluye solo el nombre de quien escribe y el del chat, **nunca el texto del mensaje**.

### En tu teléfono

- La sesión y tus preferencias (tema, ajustes de la app) se guardan en el almacenamiento local del teléfono. Ver la Política de Almacenamiento Local.

**No recogemos**: contactos, cámara, datos de pago, identificadores publicitarios ni datos de navegación.

## 4. Base legal

Tratamos tus datos para **ejecutar el contrato** que aceptas al registrarte (prestar el servicio), con tu **consentimiento** para la ubicación, las fotos y el micrófono (que puedes retirar en los ajustes del teléfono), y por nuestro **interés legítimo** en mantener la seguridad del servicio y evitar abusos.

## 5. Quién ve tus datos

- **Las personas de tus círculos**: tu nombre, foto, color, estado, ubicación actual (si no estás en pausa) y el estado de tus permisos.
- **Las personas de cada chat**: los mensajes de ese chat.
- **Nadie más dentro de la app.** La base de datos aplica reglas de seguridad por fila: una persona que no comparte círculo contigo no puede ver nada tuyo.
- **Quisoft One** solo accede a los datos cuando es necesario para operar, dar soporte, proteger el servicio o cumplir la ley.
- **Autoridades**, cuando una ley o una orden válida lo exija.

Las fotos de perfil se sirven con una dirección pública pero impredecible. Las fotos y notas de voz de los chats son privadas y se abren con enlaces temporales de 1 hora.

## 6. Proveedores

- **Supabase**: base de datos, inicio de sesión, archivos y funciones del servidor. Estados Unidos (Ohio).
- **Expo (EAS Update)**: entrega de actualizaciones de la app. Estados Unidos.
- **ntfy.sh**: envío de avisos de mensajes, sin el texto.
- **OpenFreeMap y OpenStreetMap**: el mapa. Reciben tu dirección IP al descargar el mapa, no tu ubicación guardada.
- **GitHub**: distribución de los instaladores de la app. Estados Unidos.

Cada proveedor trata los datos según sus propias condiciones y solo para prestar su servicio.

Presence **no usa Vercel** ni otros servicios de alojamiento web para tus datos.

## 7. Transferencias internacionales

Tus datos se guardan en **Estados Unidos**. Al usar Presence aceptas esa transferencia. Aplicamos las garantías que exija la ley de {PAÍS/JURISDICCIÓN}.

## 8. Cuánto tiempo los guardamos

- **Historial de ubicación**: 7 días.
- **Ubicación actual**: hasta la siguiente actualización o hasta que elimines tu cuenta.
- **Códigos de invitación**: hasta 1 día después de caducar.
- **Intentos de unión fallidos**: 1 día.
- **Mensajes**: hasta que los elimines o elimines tu cuenta. Al eliminar un mensaje se borra su contenido.
- **Copia de tus datos** (Descargar mis datos): en un espacio privado hasta que pidas otra copia o elimines tu cuenta. El enlace de descarga caduca en 1 hora.
- **Cuenta y perfil**: mientras tengas cuenta. Al eliminarla se borra todo (ver la Política de Eliminación).

## 9. Tus derechos

Puedes, en cualquier momento:

- **Acceder** a tus datos y **exportarlos**: Ajustes > Privacidad > Descargar mis datos.
- **Rectificarlos**: edita tu perfil en Ajustes.
- **Eliminarlos**: borra mensajes, sal de círculos o elimina tu cuenta en Ajustes.
- **Retirar tu consentimiento**: pausa tu ubicación o quita los permisos en los ajustes del teléfono.
- **Oponerte, limitar el tratamiento** o presentar una queja: escríbenos a **quisoftone@gmail.com**. También puedes acudir a la autoridad de protección de datos de tu país.

Respondemos en un plazo máximo de 30 días.

## 10. Seguridad

Usamos conexiones cifradas (HTTPS), contraseñas cifradas, reglas de seguridad por fila en todas las tablas, archivos privados con enlaces temporales y límites contra abusos. Ningún sistema es 100 % seguro; si detectamos una brecha que te afecte, te avisaremos como exija la ley.

## 11. Menores

Presence no está dirigido a menores de **{EDAD_MÍNIMA} años**. Ver el Aviso de Menores.

## 12. Cambios

Si cambiamos esta política de forma importante, la app te pedirá aceptar la nueva versión.

## 13. Contacto

**quisoftone@gmail.com**.
`;

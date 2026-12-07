# 1. Producto

## Visión

Presence mantiene conectadas a personas cercanas (pareja, familia, amigos): cada una ve dónde están las demás en un mapa en vivo y puede escribirles sin salir de la app. La confianza es la base: nadie comparte nada sin entender qué comparte, con quién y cómo detenerlo.

## Usuarios iniciales

| Persona | Teléfono | Rol |
|---|---|---|
| Usuario principal | Android | Crea el círculo e invita |
| Su pareja | iPhone | Se une por invitación |

El diseño debe soportar desde el principio círculos de 2 a ~20 personas y que una persona pertenezca a varios círculos.

## Conceptos

- **Círculo:** grupo de personas que comparten ubicación entre sí. Cada círculo tiene un chat grupal automático.
- **Miembro:** persona dentro de un círculo. Rol `admin` (puede invitar y expulsar) o `member`.
- **Invitación:** código corto (6 caracteres) o enlace con caducidad de 48 h para unirse a un círculo.
- **Conversación:** chat 1:1 entre dos personas que comparten al menos un círculo, o chat grupal (el del círculo o uno creado a mano).

## Funciones (versión 1)

### Cuenta
- Registro e inicio de sesión con correo y contraseña. Inicio con Google en fase posterior (Inicio con Apple queda fuera: exige cuenta de pago).
- Perfil: nombre visible, foto (avatar), color en el mapa.
- Cerrar sesión y **eliminar cuenta** (obligatorio para App Store), que borra ubicaciones, mensajes propios y membresías.

### Permisos explicados (onboarding)
- Antes de pedir cualquier permiso del sistema, una pantalla explica qué es, para qué se usa y qué pasa si no se concede. Ver [03-permisos.md](03-permisos.md).
- Pantalla "Estado de permisos" siempre accesible desde Ajustes, con semáforo por permiso y botón para corregirlo (abre ajustes del sistema).

### Mapa en vivo
- Mapa con un marcador por miembro del círculo activo: avatar, nombre, hace cuánto se actualizó ("hace 2 min"), batería y si está en movimiento.
- Tocar un marcador: tarjeta con dirección aproximada (geocodificación inversa del propio teléfono, gratis), precisión, batería, botón "Escribir" (abre chat 1:1) y "Cómo llegar" (abre Google Maps / Apple Maps).
- Selector de círculo si la persona pertenece a varios.
- Indicador de ubicación vieja: si la última actualización tiene más de 30 min se muestra en gris con el aviso "Sin actualizar".

### Compartir ubicación
- Activo por defecto al terminar el onboarding, en segundo plano, todo el tiempo.
- Interruptor visible "Compartiendo / En pausa" en el mapa. Pausar avisa a los demás ("Ana pausó su ubicación") y muestra la última conocida en gris.
- Pausa temporal: 1 h, 8 h, hasta mañana, indefinida.

### Chats
- Chat grupal por círculo (automático) y chats 1:1.
- Mensajes de texto, emoji, estado "enviado / leído", indicador "escribiendo…".
- Compartir "mi ubicación ahora" como mensaje (tarjeta con mini mapa).
- Notificaciones de mensajes nuevos vía ntfy (sin APNs; ver [06-distribucion.md](06-distribucion.md)).
- Fase posterior: fotos, notas de voz, reacciones.

### Ajustes
- Perfil, círculos (crear, invitar, salir, expulsar si es admin), estado de permisos, pausa, eliminar cuenta.
- Modo ahorro: reduce la frecuencia de ubicación cuando la batería baja de 20 %.

## Requisitos no funcionales

- **Frescura de ubicación:** con el mapa abierto, cada ~5 s; en segundo plano, cada ~15 s (subida cada 30 s), también estando quieto. En iOS en segundo plano depende del movimiento (ver D26).
- **Batería:** objetivo menos de 5 % diario adicional en uso normal.
- **Privacidad:** solo los miembros de un círculo ven la ubicación de ese círculo. Historial guardado 7 días como máximo; después se borra automáticamente. Nada se vende ni se comparte con terceros.
- **Idioma:** español en toda la interfaz (preparar i18n para añadir inglés después).
- **Accesibilidad:** textos escalables, contraste AA, etiquetas para lectores de pantalla.

## Fuera de alcance (v1)

- Geocercas ("llegó a casa"), alertas de choque, SOS, historial de rutas en el mapa, llamadas de voz o video, versión web, cifrado de extremo a extremo. Se documentan como ideas para versiones futuras en [05-plan-por-fases.md](05-plan-por-fases.md).

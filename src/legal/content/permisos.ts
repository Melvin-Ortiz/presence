// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Reviewed by a lawyer. Values in {LLAVES} are filled in from LEGAL_VALUES (src/legal/documents.ts).

export default `
## 1. Cómo pedimos permisos

Presence pide cada permiso **solo cuando hace falta** y te explica antes para qué sirve. Puedes negarlo o retirarlo cuando quieras en los ajustes del teléfono; la app seguirá funcionando con lo que permitas. En **Ajustes > Permisos** ves el estado de cada uno.

## 2. Ubicación

- **Mientras usas la app**: para mostrarte en el mapa de tu círculo.
- **Siempre (en segundo plano)**: para que tu círculo vea dónde estás aunque la app esté cerrada. En Android verás una notificación fija "Presence está activo" mientras se comparte.
- **Ubicación precisa**: para que el punto en el mapa sea exacto. Con ubicación aproximada, tu círculo verá un área en lugar de un punto.

Tu ubicación solo la ven las personas de tus círculos. Puedes **pausarla** en cualquier momento desde el mapa o Ajustes. Si eres menor en un **Círculo familiar**, la app te exige activar estos permisos y no puedes pausar: pides una pausa a tus tutores (ver el Aviso de Menores).

Con ubicación «Siempre», Presence también vigila tus **lugares guardados** (cuando entras o sales) y detecta un posible **choque** o que llevas mucho tiempo quieto. Usa solo tu ubicación, no sensores de movimiento ni micrófono.

## 3. Actividad física (movimiento)

Para saber si estás quieto, caminando o en vehículo. Así la app ahorra batería y muestra tu estado a tu círculo. Es opcional.

## 4. Notificaciones

- **Presence**: para avisos de la app, como el recordatorio de una pausa o la notificación del servicio de ubicación.
- **ntfy** (otra app, opcional): recibe los avisos de mensajes nuevos con tu tema privado. Pide su propio permiso. El aviso no incluye el texto del mensaje.

## 5. Fotos

Solo cuando eliges una foto para tu perfil o para enviarla en un chat, mediante el selector del sistema. Presence no ve el resto de tu galería.

## 6. Micrófono

Solo mientras grabas una nota de voz en un chat. No se graba nada en segundo plano.

## 7. Batería

En Android, Presence puede pedirte que la excluyas del ahorro de batería para que el sistema no detenga el envío de ubicación. Es opcional.

## 8. Lo que no pedimos

Presence **no usa la cámara**, ni tus contactos, calendario, llamadas, SMS, Bluetooth ni identificadores publicitarios.

## 9. Contacto

**soporte@getpresenceapp.com**.
`;

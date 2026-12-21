# 3. Permisos

Regla: **nunca** mostrar el diálogo del sistema sin antes mostrar la pantalla propia de Presence que explica el permiso. Cada pantalla tiene: título, qué es, para qué lo usamos, qué pasa si no lo das, y dos botones ("Continuar" y "Ahora no"). Los permisos se piden en el orden de la tabla.

Los textos de este documento son la fuente única; en código viven en `src/permissions/catalog.ts`.

## Resumen

| # | Permiso | Android | iOS | Obligatorio |
|---|---|---|---|---|
| 1 | Ubicación mientras se usa | `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION` | "Mientras se usa la app" (`NSLocationWhenInUseUsageDescription`) | Sí |
| 2 | Ubicación todo el tiempo | `ACCESS_BACKGROUND_LOCATION` | "Siempre" (`NSLocationAlwaysAndWhenInUseUsageDescription`) | Sí, para segundo plano |
| 3 | Ubicación precisa | Elegir "Precisa" en el diálogo | "Ubicación exacta" activada | Recomendado |
| 4 | Notificaciones | `POST_NOTIFICATIONS` (Android 13+) | Notificaciones | Recomendado (Android: necesario para ver el aviso del servicio) |
| 5 | Sin optimización de batería | `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` + ajustes del fabricante | No aplica | Recomendado |
| 6 | Actualización en segundo plano | No aplica | Ajustes > General > Actualización en segundo plano | Recomendado |
| 7 | Actividad física (opcional) | `ACTIVITY_RECOGNITION` | Movimiento y actividad física (`NSMotionUsageDescription`) | No |
| 8 | Instalar la versión nueva (solo APK) | `REQUEST_INSTALL_PACKAGES`; Android lo pide la primera vez que se instala un APK nuevo desde la app (D39) | No aplica | No |

Permisos técnicos que la persona no ve pero se declaran en Android: `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, `INTERNET`, `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED` (para reiniciar al encender el teléfono). En iOS: `UIBackgroundModes` = `location` únicamente (`remote-notification` no sirve sin APNs y `fetch` no se usa).

## Textos de cada pantalla

### 1. Ubicación mientras se usa
- **Título:** Ver tu ubicación en el mapa
- **Qué es:** Para mostrarte en el mapa con la app abierta.
- **Para qué:** Para ponerte en el mapa y que las personas de tu círculo te vean.
- **Si no lo das:** No aparecerás en el mapa. Los chats siguen funcionando.

### 2. Ubicación todo el tiempo
- **Título:** Seguir conectados aunque cierres la app
- **Qué es:** Para compartir tu ubicación con la app cerrada.
- **Para qué:** Así tu círculo te ve siempre. Solo ellos, y puedes pausar cuando quieras.
- **Cómo (Android):** Elige "Permitir todo el tiempo" en la pantalla que se abrirá.
- **Cómo (iPhone):** Elige "Cambiar a Permitir siempre" o, en Ajustes > Presence > Ubicación, "Siempre".
- **Si no lo das:** Solo compartirás ubicación mientras tengas la app abierta.

### 3. Ubicación precisa
- **Título:** Ubicación exacta
- **Qué es:** Usa GPS en vez de una zona aproximada de varios kilómetros.
- **Para qué:** Para que el marcador esté donde realmente estás.
- **Cómo (Android):** Elige "Precisa" en la pantalla que se abrirá.
- **Cómo (iPhone):** En Ajustes > Presence > Ubicación, activa "Ubicación exacta".
- **Si no lo das:** Tu círculo verá un círculo grande aproximado.

### 4. Notificaciones
- **Título:** Avisos de mensajes
- **Qué es:** Permite que Presence te muestre notificaciones.
- **Para qué:** Para avisarte de mensajes nuevos y, en Android, mostrar el aviso fijo "Presence está activo" que el sistema exige para compartir ubicación en segundo plano.
- **Si no lo das:** No sabrás de mensajes nuevos hasta abrir la app.
- **Nota (sin cuenta de Apple Developer):** los avisos de mensajes llegan por la app **ntfy**, que pide su propio permiso de notificaciones. Esta pantalla pide el permiso de Presence; la guía para instalar ntfy, suscribirse al tema privado, conceder su permiso y enviar un aviso de prueba está en **Ajustes > Avisos de mensajes** (fase 4), y el resumen final del onboarding la menciona. Además, un aviso opcional sobre el mapa ofrece instalar ntfy justo después del onboarding y lo recuerda con calma a quien no lo configuró (máximo una vez al día; ver `AVISOS-ALTERNATIVAS.md`).

### 5. Batería sin restricciones (Android)
- **Título:** Que Android no apague Presence
- **Qué es:** Evita que el ahorro de batería cierre Presence.
- **Para qué:** Sin esto, Android puede detener Presence y tu ubicación dejaría de actualizarse.
- **Extra por fabricante:** ver la tabla de abajo. La app detecta el fabricante (`expo-device`) y muestra solo sus pasos. Android no informa si se hicieron, así que la pantalla "Estado de permisos" los muestra siempre.
- **Si no lo das:** La ubicación puede dejar de actualizarse sin aviso.

### 6. Actualización en segundo plano (iPhone)
- **Título:** Mantener Presence al día
- **Qué es:** Ajuste de iOS que deja a las apps actualizarse en segundo plano.
- **Para qué:** Evita que iOS pause Presence. No la cierres deslizando hacia arriba: dejaría de enviar tu ubicación.
- **Cómo (iPhone):** Ajustes > General > Actualización en segundo plano: actívala y deja Presence encendido.
- **Si no lo das:** Tu ubicación puede pausarse durante horas.

### 7. Actividad física (opcional)
- **Título:** Saber si vas caminando o en carro
- **Qué es:** Detecta si estás quieto, caminando o en un vehículo.
- **Para qué:** Para mostrar tu estado y ahorrar batería.
- **Si no lo das:** Todo funciona igual, sin ese detalle.

### Pasos de batería por fabricante (Android)

| Fabricante | Pasos |
|---|---|
| Samsung | 1. Ajustes > Batería > Límites de uso en segundo plano: quita Presence de "Apps en suspensión" y "Apps en suspensión profunda". 2. Ajustes > Aplicaciones > Presence > Batería: elige "Sin restricciones". |
| Xiaomi, Redmi o POCO | 1. Ajustes > Aplicaciones > Presence: activa "Inicio automático". 2. En la misma pantalla, Ahorro de batería: elige "Sin restricciones". 3. En Recientes, mantén pulsada Presence y toca el candado. |
| Motorola | 1. Ajustes > Aplicaciones > Presence > Batería de la app: elige "Sin restricciones". |
| Huawei u Honor | 1. Ajustes > Batería > Inicio de aplicaciones: busca Presence, desactiva "Administrar automáticamente" y deja activados "Inicio automático", "Inicio secundario" y "Ejecutar en segundo plano". |
| OnePlus u OPPO | 1. Ajustes > Aplicaciones > Presence > Uso de la batería: activa "Permitir actividad en segundo plano" e "Inicio automático". 2. En Recientes, mantén pulsada Presence y elige "Bloquear". |
| Google Pixel | 1. Ajustes > Aplicaciones > Presence > Uso de la batería: elige "Sin restricciones". |
| Otros | 1. Ajustes > Aplicaciones > Presence > Batería: elige "Sin restricciones" o "No optimizar". |

Los nombres de los menús cambian entre versiones de cada fabricante; si un paso no coincide, se corrige aquí y en `src/permissions/manufacturers.ts` (una prueba comprueba que coincidan).

## Ubicación del teléfono apagada (no es un permiso)
Aunque todos los permisos estén concedidos, si el interruptor de ubicación del teléfono está apagado no llega ninguna ubicación. La app lo revisa al terminar el onboarding, al abrir y al volver a primer plano.
- Al terminar el onboarding, si está apagada: Android muestra el diálogo del sistema "Activar ubicación" sin salir de la app; iPhone no tiene ese diálogo y se abre Ajustes.
- Mientras siga apagada, banner rojo en el mapa y en la lista de círculos:
  - Título: "La ubicación del teléfono está apagada"
  - Texto: "Tu círculo no te verá hasta que la enciendas."
  - Botón: "Encender ubicación"
  - Solo iPhone, debajo: "En iPhone: Ajustes > Privacidad y seguridad > Localización."

## Foto de perfil (no es un permiso)
La foto se elige con el selector de fotos del sistema, que no pide permiso para imágenes (documentación de `expo-image-picker`, SDK 58). La cámara y el micrófono quedan bloqueados en el config plugin. iOS exige igualmente el texto `NSPhotoLibraryUsageDescription`: "Presence usa tus fotos solo cuando eliges una para tu perfil o para enviarla en un chat."

## Textos del sistema (app.config.ts)

- iOS `locationWhenInUsePermission`: "Presence usa tu ubicación para mostrarte en el mapa a las personas de tu círculo."
- iOS `locationAlwaysAndWhenInUsePermission`: "Presence usa tu ubicación en segundo plano para que tu círculo vea dónde estás aunque la app esté cerrada. Puedes pausarlo cuando quieras."
- iOS `motionUsagePermission`: "Presence detecta si caminas o vas en vehículo para ahorrar batería y mostrar tu estado a tu círculo."
- iOS y Android `microphonePermission` (expo-audio y expo-image-picker, el mismo texto): "Presence usa el micrófono solo mientras grabas una nota de voz en un chat." Se pide la primera vez que alguien mantiene pulsado el micrófono del chat, nunca en el onboarding. Si está bloqueado, la app ofrece abrir Ajustes.
- Android notificación del servicio: título "Presence está activo", cuerpo "Compartiendo tu ubicación con tu círculo".

## Comprobación continua

- Al abrir la app y cada vez que vuelve a primer plano, revisar todos los permisos. Si alguno obligatorio se perdió, mostrar un banner rojo en el mapa: "Tu ubicación no se está compartiendo: falta X. Arreglar". Hasta que exista el mapa (fase 3), el banner va en la lista de círculos.
- Estados internos: `granted` (verde), `undetermined` (nunca se preguntó), `denied` (se puede volver a preguntar), `blocked` (solo se arregla en Ajustes del sistema; el botón dice "Arreglar en Ajustes"). Semáforo: verde si está concedido; rojo si falta uno obligatorio; amarillo si falta uno recomendado u opcional. El color siempre va con texto ("Activado", "Falta", "Recomendado").
- iOS no deja volver a mostrar un diálogo de permiso ya rechazado ni activar "Ubicación exacta" desde la app: en esos casos se abre Ajustes.
- Guardar en `profiles.permission_status` (JSON) el estado de cada permiso para que los demás vean "Ubicación limitada" en vez de pensar que la persona está quieta.


## Nombres cortos (listas)

En el resumen del onboarding y en listas compactas se usan estos nombres: Ubicación, Ubicación siempre, Ubicación exacta, Avisos de mensajes, Batería sin límites, Actualizar en 2.º plano, Actividad física. Cada pantalla de permiso sigue usando su título completo.

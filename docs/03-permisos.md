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

Permisos técnicos que la persona no ve pero se declaran en Android: `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, `INTERNET`, `WAKE_LOCK`, `RECEIVE_BOOT_COMPLETED` (para reiniciar al encender el teléfono). En iOS: `UIBackgroundModes` = `location` únicamente (`remote-notification` no sirve sin APNs y `fetch` no se usa).

## Textos de cada pantalla

### 1. Ubicación mientras se usa
- **Título:** Ver tu ubicación en el mapa
- **Qué es:** Permite que Presence sepa dónde estás mientras tienes la app abierta.
- **Para qué:** Para ponerte en el mapa y que las personas de tu círculo te vean.
- **Si no lo das:** Presence no puede funcionar; nadie verá tu ubicación.

### 2. Ubicación todo el tiempo
- **Título:** Seguir conectados aunque cierres la app
- **Qué es:** Permite que Presence lea tu ubicación cuando la app está en segundo plano o la pantalla apagada.
- **Para qué:** Para que tu círculo vea dónde estás en todo momento, que es la idea de Presence. Solo se comparte con tu círculo y puedes pausarlo cuando quieras.
- **Cómo:** Android: elige **"Permitir todo el tiempo"** en la pantalla que se abrirá. iPhone: elige **"Cambiar a Permitir siempre"** o, en Ajustes > Presence > Ubicación, **"Siempre"**.
- **Si no lo das:** Solo compartirás ubicación mientras tengas la app abierta.

### 3. Ubicación precisa
- **Título:** Ubicación exacta
- **Qué es:** Usa GPS en vez de una zona aproximada de varios kilómetros.
- **Para qué:** Para que el marcador esté donde realmente estás.
- **Si no lo das:** Tu círculo verá un círculo grande aproximado.

### 4. Notificaciones
- **Título:** Avisos de mensajes
- **Qué es:** Permite que Presence te muestre notificaciones.
- **Para qué:** Para avisarte de mensajes nuevos y, en Android, mostrar el aviso fijo "Presence está activo" que el sistema exige para compartir ubicación en segundo plano.
- **Si no lo das:** No sabrás de mensajes nuevos hasta abrir la app.
- **Nota (sin cuenta de Apple Developer):** los avisos de mensajes llegan por la app **ntfy**, que pide su propio permiso de notificaciones. La pantalla debe guiar a instalar ntfy, suscribirse al tema privado de la persona y conceder ese permiso, además del de Presence.

### 5. Batería sin restricciones (Android)
- **Título:** Que Android no apague Presence
- **Qué es:** Excluye a Presence del ahorro de batería que cierra apps en segundo plano.
- **Para qué:** Sin esto, Android puede detener Presence a los pocos minutos y tu ubicación dejaría de actualizarse.
- **Extra por fabricante:** Samsung: Ajustes > Batería > Límites de uso en segundo plano > quitar Presence de "Apps en suspensión"; Ajustes de la app > Batería > "Sin restricciones". Xiaomi: activar "Inicio automático" y Ahorro de batería "Sin restricciones". (La app detecta el fabricante y muestra solo sus pasos.)
- **Si no lo das:** La ubicación puede dejar de actualizarse sin aviso.

### 6. Actualización en segundo plano (iPhone)
- **Título:** Mantener Presence al día
- **Qué es:** Ajuste de iOS que deja a las apps actualizarse en segundo plano.
- **Para qué:** Ayuda a que iOS no pause Presence. También recomienda no cerrar Presence deslizándola hacia arriba: si lo haces, iOS deja de enviar tu ubicación hasta que la abras.
- **Si no lo das:** Tu ubicación puede pausarse durante horas.

### 7. Actividad física (opcional)
- **Título:** Saber si vas caminando o en carro
- **Qué es:** Detecta si estás quieto, caminando o en un vehículo.
- **Para qué:** Mostrar el estado a tu círculo y ahorrar batería cuando estás quieto.
- **Si no lo das:** Todo funciona igual, sin ese detalle.

## Foto de perfil (no es un permiso)
La foto se elige con el selector de fotos del sistema, que no pide permiso para imágenes (documentación de `expo-image-picker`, SDK 58). La cámara y el micrófono quedan bloqueados en el config plugin. iOS exige igualmente el texto `NSPhotoLibraryUsageDescription`: "Presence usa tus fotos solo para que elijas tu foto de perfil."

## Textos del sistema (app.config.ts)

- iOS `locationWhenInUsePermission`: "Presence usa tu ubicación para mostrarte en el mapa a las personas de tu círculo."
- iOS `locationAlwaysAndWhenInUsePermission`: "Presence usa tu ubicación en segundo plano para que tu círculo vea dónde estás aunque la app esté cerrada. Puedes pausarlo cuando quieras."
- iOS `motionUsagePermission`: "Presence detecta si caminas o vas en vehículo para ahorrar batería y mostrar tu estado a tu círculo."
- Android notificación del servicio: título "Presence está activo", cuerpo "Compartiendo tu ubicación con tu círculo".

## Comprobación continua

- Al abrir la app y cada vez que vuelve a primer plano, revisar todos los permisos. Si alguno obligatorio se perdió, mostrar un banner rojo en el mapa: "Tu ubicación no se está compartiendo: falta X. Arreglar".
- Guardar en `profiles.permission_status` (JSON) el estado de cada permiso para que los demás vean "Ubicación limitada" en vez de pensar que la persona está quieta.

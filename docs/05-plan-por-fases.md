# 5. Plan por fases

Cada fase termina en un PR propio, con build instalable en los dos teléfonos y los criterios de aceptación comprobados.

## Fase 0: Cimientos
- Crear proyecto Expo SDK 58 (TypeScript, Expo Router, plantilla en `src/app`).
- `app.config.ts` con lectura de `.env`, nombre "Presence", bundle id `com.presence.app` (confirmar), esquema `presence://`.
- Workflows de GitHub Actions: `android-apk.yml` (Linux) e `ios-unsigned.yml` (macOS sin firmar, se lanza a mano con `workflow_dispatch` para ahorrar cuota). Sin `eas.json` de pago.
- El APK se firma con un **keystore estable** guardado como secreto de GitHub; si cada build usara una clave distinta, Android no dejaría actualizar la app sin desinstalarla (y perder la sesión).
- Infraestructura de pruebas: Jest (`jest-expo`) y pruebas SQL de RLS que corren contra un Postgres local en CI (sin Docker de Supabase de pago).
- Proyecto Supabase creado, primera migración del [modelo de datos](04-modelo-de-datos.md), RLS activado.
- ESLint, Prettier, `tsc --noEmit` en CI (GitHub Actions).

**Listo cuando:** el build de los workflows (con el JavaScript incluido, para no depender de un servidor de desarrollo en la misma red) abre en Android y iPhone y muestra "Hola Presence"; la migración aplica sin errores y el asesor de seguridad de Supabase no reporta tablas sin RLS. El *development build* (`expo-dev-client`) queda disponible para quien corra `npx expo start` en su propio computador.

## Fase 1: Cuenta y círculos
- Registro (sin confirmación por correo, ver [07-costo-cero.md](07-costo-cero.md)), inicio de sesión, cierre de sesión, sesión persistente.
- Perfil: nombre, color, avatar.
- Crear círculo, generar código de invitación, unirse con código.
- Salir de un círculo y, si eres admin, quitar a un miembro (lo pide 01-producto en Ajustes y ninguna otra fase lo incluye).
- Eliminar cuenta (Edge Function `delete-account`).

**Listo cuando:** las dos personas se registran, una crea el círculo "Nosotros", la otra se une con el código y ambas ven al otro miembro en la lista.

## Fase 2: Permisos explicados
- Catálogo de permisos (`src/permissions/catalog.ts`) con los textos de [03-permisos.md](03-permisos.md).
- Flujo de onboarding con una pantalla por permiso, en orden, antes del diálogo del sistema.
- Pantalla "Estado de permisos" en Ajustes con semáforo y botón "Arreglar".
- Instrucciones por fabricante en Android (Samsung, Xiaomi, Motorola, Huawei, OnePlus, Pixel).
- Banner en el mapa si falta un permiso obligatorio.

**Listo cuando:** en ambos teléfonos se completa el onboarding desde cero, todos los permisos quedan en verde y al revocar uno desde Ajustes del sistema la app lo detecta al volver.

## Fase 3: Ubicación en segundo plano y mapa en vivo
- Tarea de ubicación en segundo plano, cola sin conexión, batería.
- Ampliar el módulo local `modules/presence-device` (creado en la fase 2 para leer la optimización de batería): relanzar la tarea tras reiniciar el teléfono en Android (ver [02-arquitectura.md](02-arquitectura.md)).
- Mapa con marcadores en vivo, tarjeta de miembro, "Cómo llegar", indicador de ubicación vieja.
- Pausa de ubicación (1 h, 8 h, hasta mañana, indefinida).

**Listo cuando:** con la app en segundo plano y la pantalla apagada durante 2 h de uso normal (caminar, ir en carro), la otra persona ve la ubicación actualizarse con no más de 2 min de retraso en Android y 5 min en iOS en movimiento; tras reiniciar el Android, el servicio vuelve a arrancar solo; la batería extra medida es menor de 5 % en 8 h.

## Fase 4: Chats
- Lista de conversaciones con no leídos y último mensaje.
- Chat del círculo, chats 1:1 desde la tarjeta del mapa, grupos manuales.
- Envío, recepción en vivo, "escribiendo…", leído, compartir "mi ubicación ahora".
- Notificaciones vía ntfy (Edge Function `notify-message`, tema privado por usuario).

**Listo cuando:** un mensaje llega en menos de 2 s con la app abierta y como notificación con la app cerrada, en ambos sentidos Android↔iPhone (en iPhone vía ntfy).

## Fase 5: Pulido y distribución
- Modo ahorro de batería, estados vacíos, errores sin red, accesibilidad.
- Aviso a la persona cuando su ubicación lleva más de 1 h sin subir.
- Purga diaria del historial (pg_cron).
- Builds `preview`: APK para Android, IPA sin firmar para iPhone con instalación lateral (SideStore/AltStore). Ver [06-distribucion.md](06-distribucion.md).

**Listo cuando:** las dos personas usan la app una semana sin reinstalar y sin pérdidas de ubicación inexplicadas.

## Ideas para después de la v1
Geocercas con avisos ("llegó a casa"), botón SOS, historial de rutas en el mapa, fotos y notas de voz en el chat, reacciones, inicio con Google, widget de pantalla de inicio, Apple Watch, publicación en tiendas.

# Google Play · Ubicación en segundo plano

Presence pide `ACCESS_BACKGROUND_LOCATION`. Google Play exige tres cosas para aprobarlo: el
formulario de declaración de permisos, un video y un aviso destacado dentro de la app. Sin
aprobación puede bloquear actualizaciones o retirar la app.

## Formulario de declaración

**Función principal que usa la ubicación en segundo plano**

> Presence es una app para compartir la ubicación con un círculo cerrado de personas elegidas
> (familia, pareja o amigos). La función principal es que cada persona del círculo vea en el
> mapa dónde están las demás aunque tengan la app cerrada. Sin ubicación en segundo plano, la
> ubicación solo se actualiza con la app abierta y la función principal no sirve.

**Por qué no alcanza con la ubicación en primer plano**

> Las personas no tienen la app abierta mientras se mueven. El círculo necesita ver la
> ubicación actual aunque la otra persona tenga el teléfono en el bolsillo.

**Control de la persona**

> La persona puede pausar el envío (1 hora, 8 horas, hasta mañana o sin límite) desde el mapa.
> Mientras se envía, Android muestra una notificación permanente del servicio de ubicación.
> El historial se borra a los 7 días y solo lo ve su círculo.

## Aviso destacado (prominent disclosure)

Google pide una pantalla propia, antes del permiso del sistema, que diga qué datos se recopilan,
para qué, y que pasa **también con la app cerrada o sin usar**.

Texto actual (`src/permissions/catalog.ts`, `location_background`):

> **Seguir conectados aunque cierres la app.** Para compartir tu ubicación con la app cerrada.
> Así tu círculo te ve siempre. Solo ellos, y puedes pausar cuando quieras.

**Cambio necesario antes de enviar a Play:** decirlo con las palabras que busca el revisor.
Propuesta (cabe sin cortar la línea en el diseño actual, verificar en un teléfono chico):

> Presence recopila tu ubicación para mostrarla a tu círculo en el mapa, **incluso cuando la
> app está cerrada o no la usas**. Solo tu círculo la ve y puedes pausarla cuando quieras.

## Guion del video (30–60 s, sin cortes)

Grabar la pantalla de un Android real con una cuenta de prueba. Subir a YouTube como «no listado».

1. Abrir Presence desde el inicio del teléfono (cuenta nueva, sin permisos).
2. Pasar la bienvenida hasta la pantalla de permisos de ubicación.
3. Mostrar el aviso destacado completo; si hay que desplazar, hacerlo despacio.
4. Tocar continuar y elegir «Permitir mientras se usa la app».
5. Mostrar el segundo aviso y elegir «Permitir todo el tiempo» en Ajustes.
6. Volver al mapa: el propio punto aparece. Mostrar la notificación del servicio de ubicación.
7. Cerrar la app, esperar unos segundos y mostrar desde otro teléfono (o captura) que la
   ubicación siguió llegando.
8. Abrir Pausa y pausar una hora, para mostrar el control de la persona.

## Fuentes

- Google Play, ubicación en segundo plano:
  https://support.google.com/googleplay/android-developer/answer/9799150
- Google Play, aviso destacado y consentimiento:
  https://support.google.com/googleplay/android-developer/answer/11150561
- Android Developers Blog, consejos para aprobar ubicación en segundo plano (2020):
  https://android-developers.googleblog.com/2020/11/tips-for-getting-your-app-approved-for-background-location-access.html

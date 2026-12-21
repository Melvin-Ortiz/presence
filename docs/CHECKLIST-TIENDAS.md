# Checklist para publicar en tiendas

Presence se distribuye hoy sin tiendas: APK desde GitHub en Android e instalación lateral con
Apple ID gratuito en iPhone (`06-distribucion.md`). Este documento dice qué haría falta para
publicar en Google Play o App Store, qué ya está listo en `store/` y qué choca con las reglas
del proyecto.

## ⚠️ Lo que choca con la regla de costo cero

| Tienda      | Costo                                     | Estado                                   |
| ----------- | ----------------------------------------- | ---------------------------------------- |
| App Store   | **99 USD al año** (Apple Developer Program) | **Prohibido** por las reglas del proyecto: sin cuenta de Apple Developer. No se publica en App Store. |
| Google Play | **25 USD**, pago único, con tarjeta         | **Prohibido** mientras rija «nada de tarjeta ni planes de pago». Solo lo puede decidir el dueño. |

Nada de lo que sigue se ejecuta sin una decisión explícita del dueño de cambiar esas reglas.
Los textos de `store/` quedan listos por si eso pasa.

## Alternativas sin costo

| Canal                                      | Costo | Notas                                                                 |
| ------------------------------------------ | ----- | --------------------------------------------------------------------- |
| APK en GitHub Releases + página de descarga | 0     | Lo actual. Las personas permiten «instalar apps desconocidas».        |
| Obtainium                                  | 0     | App de terceros que instala y actualiza APK desde GitHub Releases.     |
| F-Droid / IzzyOnDroid                      | 0     | **No aplica**: exigen código abierto y Presence tiene todos los derechos reservados (`LICENSE`). |
| SideStore / AltStore (iPhone)              | 0     | Lo actual, con renovación cada 7 días. La automática de SideStore falla a veces (`06-distribucion.md`). |
| Tiendas alternativas de iOS                | 0 o más | **No aplican en República Dominicana**: solo existen en la UE, Japón y Brasil. |

### Anuncios (AdMob) sin tienda

AdMob exige que la app esté publicada y vinculada a una tienda compatible (Google Play, App Store
y algunas tiendas de fabricantes como Amazon, Samsung, OPPO, VIVO o Xiaomi). Una app que solo se
reparte como APK puede registrarse como «sin publicar», pero únicamente para pruebas y con
publicidad muy limitada. Es decir: **sin publicar en una tienda no hay ingresos por anuncios
reales.** Además, Google Play pide su propio sistema de pago para desbloquear funciones dentro de la
app (`MONETIZACION.md`). Los anuncios y los pagos siguen apagados por sus interruptores.

### Verificación de desarrolladores de Android

Google exigirá que las apps instaladas fuera de Play en teléfonos certificados vengan de un
desarrollador verificado: desde el 30 de septiembre de 2026 en Brasil, Indonesia, Singapur y
Tailandia, y en el resto del mundo desde 2027. Hay una cuenta **limitada y sin costo** para uso
personal, que permite instalar en **hasta 20 teléfonos** sin verificar identidad. La instalación
con ADB y un flujo avanzado para usuarios expertos siguen permitidos.

Para Presence:

- [ ] Antes de 2027, crear la cuenta limitada gratis en la Android Developer Console y registrar
      `com.presence.app`, si sigue alcanzando con 20 teléfonos.
- [ ] Si se necesitan más de 20, la cuenta completa pide verificar identidad. Revisar si tiene
      costo antes de decidir.

## Si el dueño aprueba Google Play

### Cuenta

- [ ] Crear la cuenta de desarrollador (25 USD, tarjeta). **Decisión del dueño.**
- [ ] Verificar la identidad y el teléfono que pide Play Console.
- [ ] Cuentas personales nuevas: **prueba cerrada con al menos 12 personas durante 14 días
      seguidos** antes de poder publicar. La prueba interna no cuenta.

### App

- [ ] Confirmar el identificador definitivo. Hoy es `com.presence.app`; no se puede cambiar
      después de publicar (`app.config.ts`).
- [ ] Generar un AAB (Android App Bundle) firmado, además del APK. Play no acepta APK nuevos.
- [ ] Activar la firma de apps de Play y guardar la clave de subida aparte del keystore actual.
- [ ] Revisar que el nivel de API objetivo cumpla el mínimo vigente de Play.

### Ficha (listo en `store/android/es-419/`)

- [x] Título (30 caracteres como máximo).
- [x] Descripción corta (80) y completa (4.000).
- [x] Notas de la versión, generadas desde `src/lib/releases.json`.
- [ ] Ícono de 512 × 512 y gráfico destacado de 1024 × 500 (prompts en `store/capturas.md`).
- [ ] 6 capturas con datos de prueba (`store/capturas.md`).
- [ ] Categoría: Social. Correo de contacto de soporte.

### Políticas

- [x] Respuestas de «Seguridad de los datos» (`store/seguridad-de-datos.md`).
- [x] Declaración de ubicación en segundo plano y guion del video
      (`store/ubicacion-en-segundo-plano.md`).
- [ ] **Cambiar el aviso destacado** de ubicación en la app con las palabras que pide Play
      («incluso cuando la app está cerrada o no la usas»). Propuesta en el mismo archivo.
- [ ] Grabar el video y subirlo a YouTube como no listado.
- [ ] **Publicar la política de privacidad en una URL pública.** Hoy los documentos legales solo
      se ven dentro de la app (`/legal/privacidad`). Opción gratis: generarlos en la web (getpresenceapp.com)
      como la ayuda (`scripts/build-help.mjs`).
- [ ] Página pública para pedir el borrado de la cuenta sin la app (Play lo exige). Puede ser
      una sección de la ayuda web con el formulario de soporte.
- [ ] Cuestionario de clasificación de contenido: hay chat entre personas y fotos.
- [ ] Público objetivo: mayores de 13. La app ya restringe a menores (`private.is_minor`).
- [ ] Declarar el permiso `ACTIVITY_RECOGNITION` (detección de movimiento para ahorrar batería).
- [ ] Quitar `REQUEST_INSTALL_PACKAGES` y el aviso de APK nuevo en la versión de Play (D39): Play
      actualiza la app y no permite ese permiso a apps como esta.
- [ ] «Sin anuncios» en la ficha solo mientras `ads_enabled` esté apagado. Si se encienden,
      declarar anuncios en Play y cambiar los textos.

## App Store

No se publica: requiere la cuenta de 99 USD al año. Los textos de `store/ios/es-MX/` y
`store/etiquetas-privacidad-ios.md` quedan como referencia por si las reglas cambian. Además
haría falta: APNs o seguir con ntfy, revisión de ubicación «Siempre», y política de privacidad
pública.

## Fuentes

- AdMob, la app debe estar en una tienda: https://support.google.com/admob/answer/10564477
- Apple, exención de la cuota del programa: https://developer.apple.com/support/fee-waiver
- SideStore, renovación automática: https://github.com/SideStore/SideStore/issues/1332 y
  https://github.com/SideStore/SideStore/issues/1237
- Tiendas alternativas en iOS (UE, Japón y Brasil):
  https://techcrunch.com/2026/02/22/move-over-apple-meet-the-alternative-app-stores-available-in-the-eu-and-elsewhere/

- Google Play, requisito de prueba cerrada para cuentas personales nuevas:
  https://support.google.com/googleplay/android-developer/answer/14151465
- Google Play, ubicación en segundo plano:
  https://support.google.com/googleplay/android-developer/answer/9799150
- Google Play, aviso destacado: https://support.google.com/googleplay/android-developer/answer/11150561
- Google Play, recursos de la ficha: https://support.google.com/googleplay/android-developer/answer/9866151
- Android, verificación de desarrolladores: https://developer.android.com/developer-verification/guides
- Android, cómo funciona la verificación:
  https://support.google.com/android-developer-console/answer/16561738
- Apple Developer Program (99 USD al año): https://developer.apple.com/programs/

# Monetización (lista, pero apagada)

Presence está preparada para mostrar anuncios o vender un plan Premium, pero **todo está
apagado** y no hay ningún proveedor conectado. Encender cualquiera de las dos cosas es una
decisión del dueño y, como se ve abajo, choca con reglas del proyecto o de las tiendas.

## Estado hoy

| Pieza                               | Estado                                                     |
| ----------------------------------- | ---------------------------------------------------------- |
| Flag `ads_enabled`                  | Apagado (0 %)                                              |
| Flag `premium_enabled`              | Apagado (0 %)                                              |
| SDK de anuncios                     | No instalado                                               |
| Proveedor de pagos                  | Ninguno: `noPayments` responde «todavía no está a la venta» |
| Claves de Stripe, AdMob u otros     | No existen, ni en el repositorio ni en producción          |
| Pantalla de consentimiento          | Existe, pero solo se ve con `ads_enabled` encendido        |

Mientras `premium_enabled` esté apagado, `can()` responde que sí a todo: nadie pierde nada.

## Cómo está armado

**Base de datos** (`supabase/migrations/20261218000000_monetization.sql`):

- Los dos flags en `public.feature_flags`, la tabla de P3. Se encienden desde el tablero de
  métricas (solo admins) o con `admin_set_flag`.
- `privacy_settings.ads_consent`: `unknown`, `personalized`, `non_personalized` o `none`, con su
  fecha. A menores nunca se les guarda `personalized`: un trigger lo baja a `non_personalized`.
- `public.entitlements`: el plan de cada persona. **Solo lo escribe el servidor** (un admin con
  `admin_grant_premium`, o un futuro webhook de pagos). La app solo lee con `my_plan()`.

**App** (`src/features/monetization/`):

- `model.ts`: reglas puras. `can(feature)`, `adDecision()` y `shouldAskConsent()`. Con pruebas.
- `api.ts`: `useMonetization()` junta los flags, el plan y el consentimiento. Con todo apagado
  ni siquiera consulta el servidor.
- `AdProvider.tsx`: `<AdSlot placement=…>` no muestra nada si no hay una red de anuncios
  registrada, los anuncios están apagados o la persona no dio permiso.
- `payments.ts`: la interfaz `PaymentProvider`, el proveedor `noPayments` y lo que tendría que
  hacer un adaptador de Stripe. Sin implementar a propósito.
- `settings/ads.tsx`: consentimiento de anuncios (Ninguno, Generales, Según mis intereses).

## Reglas que no cambian

1. Lo que hoy es gratis sigue gratis. Premium solo agrega (`PREMIUM_FEATURES`: historial de 30
   días, avisos de lugares, marcadores propios, sin anuncios; ninguna existe todavía).
2. **Nunca** anuncios en el mapa, en los chats ni en pantallas de seguridad o privacidad. Solo
   en `settings_footer` y `circles_list_footer`.
3. La ubicación y los mensajes nunca se usan para anuncios ni se entregan a una red de anuncios.
4. Sin consentimiento explícito no se pide ningún anuncio. A menores, nunca personalizados.
5. El plan se decide en el servidor. La app nunca se cree a sí misma que es Premium.

## Lo que choca si se enciende

### Anuncios

- **AdMob exige que la app esté publicada en una tienda** (Google Play o App Store) y vinculada
  para servir anuncios con normalidad. Presence se instala por APK y por instalación lateral:
  hoy AdMob prácticamente no serviría anuncios. Publicar en Play cuesta 25 USD
  (`docs/CHECKLIST-TIENDAS.md`), prohibido por la regla de costo cero.
- Instalar un SDK de anuncios es un cambio nativo: hace falta un APK/IPA nuevo y subir la
  versión.
- Hay que actualizar la política de privacidad (hoy dice que no hay anuncios), la pantalla de
  Privacidad (lo hace sola con el flag), la ficha de la tienda y la sección «Seguridad de los
  datos».
- En Europa y el Reino Unido hay que usar una plataforma de consentimiento certificada (por
  ejemplo la de Google, UMP) además de la pantalla propia.

### Premium

- **Google Play y App Store exigen sus propios sistemas de pago** para desbloquear funciones
  dentro de la app. Stripe solo serviría mientras la app se distribuya fuera de las tiendas.
- Stripe no cobra mensualidad, pero cobra una comisión por cada pago (en México, 3,6 % + 3 MXN
  por tarjeta nacional) y pide datos fiscales y una cuenta bancaria para recibir el dinero.
  Encenderlo es aceptar costos y obligaciones fiscales: decisión del dueño.
- Hay que agregar términos de suscripción, reembolsos y cancelación a los documentos legales.

## Cómo encenderlo (cuando el dueño decida)

1. Actualizar los documentos legales y que los revise un abogado.
2. Premium: crear las funciones de `PREMIUM_FEATURES` y probarlas con `admin_grant_premium`.
3. Pagos: crear `create-checkout`, `create-portal` y `stripe-webhook` como Edge Functions, con la
   clave secreta solo en los secretos de Supabase. Implementar el adaptador en `payments.ts`.
4. Anuncios: instalar el SDK, registrar un `AdNetwork` en `AdProvider` y agregar los `AdSlot`.
5. Encender el flag con un despliegue gradual. Los dos flags nacen con alcance de 0 %, así que
   tocar el interruptor del tablero por error no cambia nada para nadie. Para encender de verdad
   hay que fijar el alcance en el SQL Editor de Supabase:
   `update public.feature_flags set enabled = true, rollout = 10 where key = 'ads_enabled';`.
   Vigilar errores y bajas de cuentas
   antes de subir.

## Fuentes

- AdMob, la app debe estar publicada y vinculada a una tienda:
  https://support.google.com/admob/answer/10564477 y https://support.google.com/admob/answer/9989980
- Google Play, política de pagos: https://support.google.com/googleplay/android-developer/answer/9858738
- Google Play, sistema de facturación: https://support.google.com/googleplay/android-developer/answer/10281818
- Apple, App Store Review Guidelines (3.1.1, compras dentro de la app):
  https://developer.apple.com/app-store/review/guidelines/#in-app-purchase
- Stripe, precios en México: https://stripe.com/en-mx/pricing

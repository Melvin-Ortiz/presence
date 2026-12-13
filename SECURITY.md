# Política de seguridad

## Cómo reportar una vulnerabilidad

Escribe a **quisoftone@gmail.com** con el asunto «Seguridad: Presence». Incluye:

- Qué encontraste y dónde (pantalla, ruta, función o tabla).
- Pasos para reproducirlo.
- Qué impacto crees que tiene.

No abras un issue ni un PR público con los detalles, y no publiques el hallazgo hasta que esté corregido.

## Alcance

Dentro del alcance: la app, las Edge Functions, las migraciones y políticas RLS de `supabase/`, los flujos de GitHub Actions y el sitio público.

Fuera del alcance: fallos de Supabase, GitHub, Expo, ntfy u OpenFreeMap en sí (repórtalos a sus responsables), ingeniería social, ataques de denegación de servicio y pruebas contra datos de otras personas.

## Pruebas permitidas

Prueba solo con cuentas tuyas. No accedas, modifiques ni borres datos de otras personas, y no degrades el servicio. Si por accidente ves datos ajenos, deja de probar y avísanos.

## Qué esperar

Acusaremos recibo, evaluaremos el hallazgo y te diremos si procede y cuándo saldrá la corrección. Presence es un proyecto gratuito sin programa de recompensas.

## Versiones con soporte

Solo la última versión publicada en [Releases](https://github.com/Melvin-Ortiz/presence/releases/latest) recibe correcciones de seguridad.

## Lo que ya hacemos

- Todas las tablas tienen RLS y se prueban con pruebas SQL (`npm run test:sql`).
- En la app solo va la clave pública de Supabase; la clave secreta vive únicamente en las Edge Functions.
- Los secretos están en GitHub Secrets y nunca en el repositorio.
- Las dependencias de terceros se listan en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

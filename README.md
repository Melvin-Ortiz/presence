# Presence

Presence™ es un producto de Quisoft One. © 2026 Quisoft One. Todos los derechos reservados.

Aplicación móvil (Android y iPhone) para que dos o más personas vean en tiempo real la ubicación de las demás y conversen en chats individuales y grupales. Funciona en segundo plano todo el tiempo, con permisos que cada persona concede sabiendo exactamente qué son y para qué sirven.

Primeros usuarios: una pareja, una persona con Android y otra con iPhone.

## Estado

Las fases 0 a 5 del [plan por fases](docs/05-plan-por-fases.md) están implementadas (versión 1.0.0), con pruebas unitarias y pruebas de RLS. **Falta la prueba en teléfonos reales**: segundo plano, batería, reinicio del Android y avisos de ntfy. Para empezar hay que crear el proyecto de Supabase y los secretos de GitHub (ver [docs/06-distribucion.md](docs/06-distribucion.md), "Poner en marcha Supabase").

Qué hace la v1:
- Cuentas, perfil con foto y color, círculos con código de invitación.
- Permisos explicados antes de cada diálogo del sistema, y pantalla "Estado de permisos" con semáforo.
- Ubicación en segundo plano, cola sin conexión y mapa en vivo (MapLibre + OpenFreeMap).
- Pausa (1 h, 8 h, hasta mañana o indefinida) y modo ahorro de batería.
- Chats del círculo, 1:1 y grupos: escribiendo…, leído, compartir ubicación.
- Avisos por ntfy y aviso local si tu ubicación lleva 1 h sin enviarse.

## Desarrollo

```bash
npm ci
cp .env.example .env   # rellena la URL y la publishable key de Supabase
npx expo start         # con un development build instalado en el teléfono
```

Comprobaciones: `npx tsc --noEmit`, `npx expo lint`, `npx prettier --check .`, `npx jest` y `npm run test:sql`. Los builds instalables salen de GitHub Actions (ver [docs/06-distribucion.md](docs/06-distribucion.md)).

## Documentos

| Documento | Contenido |
|---|---|
| [docs/01-producto.md](docs/01-producto.md) | Visión, usuarios, funciones, lo que queda fuera |
| [docs/02-arquitectura.md](docs/02-arquitectura.md) | Stack, componentes, flujo de ubicación y chat, límites de iOS y Android |
| [docs/03-permisos.md](docs/03-permisos.md) | Cada permiso, para qué sirve y el texto exacto que verá la persona |
| [docs/04-modelo-de-datos.md](docs/04-modelo-de-datos.md) | Tablas, relaciones, políticas de seguridad (RLS) y tiempo real |
| [docs/05-plan-por-fases.md](docs/05-plan-por-fases.md) | Fases con criterios de aceptación |
| [docs/06-distribucion.md](docs/06-distribucion.md) | Cómo instalarla en los dos teléfonos (APK y instalación lateral en iPhone, sin cuenta de Apple Developer) |
| [docs/07-costo-cero.md](docs/07-costo-cero.md) | Qué servicios gratuitos se usan y sus límites |
| [docs/09-decisiones.md](docs/09-decisiones.md) | Registro de decisiones y verificaciones con fuentes |
| [docs/10-plan-v2.md](docs/10-plan-v2.md) | Plan de la v2 comercial y sistema de diseño |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Instrucciones para quien desarrolle |

## Propiedad y licencia

Presence, su código, su marca y su contenido son propiedad exclusiva de Quisoft One. No es software de código abierto: que el repositorio sea visible o que la app sea gratuita no concede ningún derecho de uso, copia ni distribución (ver [LICENSE](LICENSE)). Los componentes de terceros y sus licencias están en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); para regenerarlo tras cambiar dependencias: `node scripts/third-party-notices.mjs`.

Los documentos legales de la app (términos, privacidad y demás) viven en `src/legal/` y se muestran en la app en `/legal`.

# Presence

Aplicación móvil (Android y iPhone) para que dos o más personas vean en tiempo real la ubicación de las demás y conversen en chats individuales y grupales. Funciona en segundo plano todo el tiempo, con permisos que cada persona concede sabiendo exactamente qué son y para qué sirven.

Primeros usuarios: una pareja, una persona con Android y otra con iPhone.

## Estado

En desarrollo por fases, siguiendo [CONTRIBUTING.md](CONTRIBUTING.md) y el [plan por fases](docs/05-plan-por-fases.md). Fase actual: 0 (cimientos).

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
| [CONTRIBUTING.md](CONTRIBUTING.md) | Instrucciones para quien desarrolle |

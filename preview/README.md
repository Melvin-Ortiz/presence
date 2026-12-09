# Vista previa de diseño (web)

Renderiza las pantallas reales en un navegador con datos de ejemplo, para revisar el diseño en
tema claro y oscuro sin teléfono ni Supabase. No forma parte de la app: solo se activa con
`PRESENCE_PREVIEW=1`.

```bash
npm run preview:web
```

Luego sirve `dist-preview/` con cualquier servidor estático y abre, por ejemplo,
`/map?theme=dark`, `/settings`, `/circles/c0000000-0000-4000-8000-000000000001`, `/sign-in`,
`/register` u `/onboarding`.

- `preview/app/`: rutas de la vista previa (reexportan las pantallas de `src/app`).
- `preview/fixtures.ts`: personas y datos de ejemplo cargados en React Query.
- `preview/stubs/`: sustitutos web de módulos nativos (MapLibre, task manager, permisos).
- `metro.config.js` y `app.config.ts` solo cambian con `PRESENCE_PREVIEW=1`.

`?empty=1` muestra los estados vacíos (sin círculos, chats ni personas).
`?fail=offline` (o `server`, `permission`) muestra los estados de error de carga, y `/crash` la pantalla de fallo.

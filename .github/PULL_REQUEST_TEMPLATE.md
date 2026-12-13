## Qué cambia y por qué

<!-- Una o dos frases. Enlaza el issue o la decisión si existe. -->

## Tipo de cambio

- [ ] Solo JavaScript (llega por EAS Update; **no** sube la versión)
- [ ] Nativo: librería, permiso, plugin, ícono o splash (**sube `version`** en `package.json`)
- [ ] Migración de Supabase
- [ ] Documentación

## Comprobaciones

- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run format:check`
- [ ] `npm test`
- [ ] `npm run test:sql` (si toca `supabase/`)

## Si hay migración

- [ ] La tabla nueva tiene RLS y sus políticas en la misma migración
- [ ] Pasó el asesor de seguridad de Supabase
- [ ] Se aplicará en producción antes de fusionar

## Si cambia lo que ve la persona

- [ ] Texto en español neutro, corto, sin saltos de línea de más
- [ ] Ningún ícono repetido en la misma pantalla
- [ ] Probado en: <!-- Android / iPhone / vista previa web -->

## Qué no se pudo probar

<!-- Sé específico: segundo plano, batería y permisos solo se validan en teléfonos reales. -->

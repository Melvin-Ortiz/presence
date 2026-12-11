# Copias de seguridad y recuperación ante desastres

Cómo se respaldan los datos de Presence, cómo se restauran y cuánto se tarda. Todo usa servicios gratuitos ([07-costo-cero.md](07-costo-cero.md)). Los incidentes del día a día están en [INCIDENTES.md](INCIDENTES.md).

## Objetivos

| Objetivo | Meta | Por qué |
|---|---|---|
| **RPO** (datos que se pueden perder) | **24 h** | Hay una copia diaria a las 03:17 UTC. Ubicaciones y chats de las últimas horas se pierden solo en un desastre total de Supabase |
| **RTO** (tiempo hasta volver a funcionar) | **4 h** para un proyecto nuevo de Supabase; **15 min** para volver atrás una actualización de la app | El simulacro mensual mide el tiempo real de la parte de base de datos. El resto es trabajo manual: crear el proyecto, cambiar secretos y publicar |

Se revisan después de cada simulacro. Si el simulacro tarda más de 30 min en restaurar, se sube el RTO o se acorta el proceso.

## Qué se respalda

| Qué | Dónde vive | Copia | Retención |
|---|---|---|---|
| Base de datos: roles, esquema y datos (`public`, `private`, `auth`, etc.) | Supabase | `backup.yml`, diaria, cifrada con AES-256 | 90 días en artefactos de GitHub Actions |
| Migraciones y Edge Functions | Este repositorio | Git (GitHub) | Siempre |
| Código de la app y builds | Este repositorio y GitHub Releases | Git y Releases | Siempre |
| Actualizaciones JS publicadas | Expo (EAS Update) | Se pueden volver a generar desde cualquier commit | — |
| **Fotos y notas de voz** (Supabase Storage) | Supabase | **Sin copia** | — |

**Hueco conocido: Storage.** Las fotos de perfil, las fotos de chat y las notas de voz no entran en `pg_dump`, porque los archivos viven fuera de la base. Copiarlas exigiría guardar la clave secreta de Supabase en GitHub. Se acepta el riesgo porque, si se pierden, los chats y perfiles siguen funcionando y solo muestran la imagen o el audio como no disponible. Se revisará si el uso de fotos crece ([CAPACIDAD-Y-COSTOS.md](CAPACIDAD-Y-COSTOS.md)).

**Supabase Free no ofrece copias descargables ni recuperación a un punto en el tiempo.** Por eso existe `backup.yml`.

## Configuración (una sola vez)

En GitHub › Settings › Secrets and variables › Actions › New repository secret:

| Secreto | Valor | Dónde se obtiene |
|---|---|---|
| `SUPABASE_DB_URL` | Cadena de conexión del **Session pooler** (puerto 5432), con la contraseña de la base | Supabase › proyecto Presence › Connect › Session pooler. Los runners de GitHub no tienen IPv6, así que la conexión directa no sirve |
| `BACKUP_PASSPHRASE` | Frase aleatoria de 32 caracteres o más | Generarla en un gestor de contraseñas. **Guardar una copia fuera de GitHub**: sin ella, las copias no se pueden abrir |
| `NTFY_OPS_TOPIC` | El tema de ntfy del equipo (opcional) | El mismo que `private.ops_config` |

Después: Actions › Database backup › Run workflow. Luego Actions › Restore drill › Run workflow, para el primer simulacro.

## Restaurar a mano

1. **Descargar.** Actions › Database backup › la ejecución deseada › Artifacts › `presence-db-AAAAMMDD-HHMM`. Descomprimir el zip.
2. **Verificar y descifrar.**
   ```bash
   sha256sum -c presence-db-*.tar.gz.gpg.sha256
   gpg --pinentry-mode loopback -o backup.tar.gz -d presence-db-*.tar.gz.gpg
   mkdir backup && tar -C backup -xzf backup.tar.gz
   ```
3. **Destino.** Si el proyecto sigue existiendo pero tiene datos dañados, **nunca restaurar encima**. Crear un proyecto nuevo de Supabase (Free permite 2 activos), restaurar ahí, comprobar y luego cambiar la app al proyecto nuevo.
4. **Restaurar.** Usar el orden oficial de Supabase: roles, esquema y luego datos con los disparadores apagados.
   ```bash
   psql "$NUEVA_DB_URL" --single-transaction --variable ON_ERROR_STOP=1 \
     --file backup/roles.sql --file backup/schema.sql \
     --command 'SET session_replication_role = replica' --file backup/data.sql
   ```
5. **Comprobar.** Comparar los conteos con `backup/manifest.json`: es lo mismo que hace `restore-drill.yml`.
6. **Volver a conectar.**
   - Desplegar las Edge Functions con `supabase-functions.yml`, apuntando al nuevo `PROJECT_REF`.
   - Volver a crear sus secretos (clave secreta y temas).
   - Reprogramar los trabajos de `pg_cron`: se crean al aplicar las migraciones de telemetría y purga, y `cron.job` no siempre viaja en el volcado.
7. **Cambiar la app.**
   - Actualizar los secretos `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   - Ejecutar `eas-update.yml`: la URL va dentro del bundle JS, así que basta una actualización sin reinstalar.
8. **Avisar** con la plantilla "Resuelto" de [INCIDENTES.md](INCIDENTES.md).

## Escenarios

| Escenario | Qué hacer | RTO estimado |
|---|---|---|
| Actualización JS rota (pantalla en blanco, cierre al abrir) | `rollback.yml` › `previous`. Si no alcanza, `embedded`. Ver [INCIDENTES.md](INCIDENTES.md) | 15 min |
| Migración rota en producción | Migración correctiva hacia adelante (Postgres permite DDL transaccional). Si borró datos: restaurar las tablas afectadas desde la copia en un proyecto aparte y copiarlas | 1–4 h |
| Borrado accidental de datos | Igual que el caso anterior: restaurar en un proyecto aparte y copiar solo lo perdido | 1–4 h |
| Proyecto de Supabase pausado por inactividad | Supabase › Restore project. El monitor de `uptime.yml` lo consulta cada 5 min, así que no debería pasar | 10 min |
| Proyecto de Supabase borrado o cuenta perdida | Proyecto nuevo y restauración completa (sección anterior) | 4 h |
| Caída general de Supabase | Esperar. La app guarda ubicaciones y mensajes en el teléfono y muestra "Presence tiene fallas". Seguir status.supabase.com | Depende de Supabase |
| Expo (EAS Update) caído | Las apps siguen con su última actualización. Para urgencias, publicar un APK o IPA desde `release.yml` | — |
| GitHub caído | La app y Supabase siguen funcionando. Solo se detienen builds, copias y el monitor | — |
| ntfy caído | No llegan avisos de chat. La app funciona; los mensajes se ven al abrirla | — |
| OpenFreeMap caído | El mapa se ve sin fondo; los marcadores siguen. Plan B: cambiar el estilo a otro proveedor gratuito con una actualización JS | 1 h |
| Filtración de un secreto | Rotarlo en su origen (Supabase › API keys, Expo › tokens, ntfy tema nuevo), actualizar el secreto en GitHub y revisar los registros | 1 h |
| Pérdida de `BACKUP_PASSPHRASE` | Las copias existentes quedan inservibles. Crear una frase nueva y lanzar `backup.yml` en ese momento | 15 min |

## Simulacros

`restore-drill.yml` corre el día 1 de cada mes:
1. Descarga la copia más reciente y comprueba su suma.
2. La descifra y la restaura en una base de Supabase desechable dentro del runner, nunca en producción.
3. Compara las filas de cada tabla con el manifiesto.

El resumen de la ejecución guarda cuánto tardó cada paso. Si algo falla, avisa por ntfy.

Una vez por trimestre conviene un simulacro completo a mano: restaurar en un segundo proyecto de Supabase y abrir la app contra él con un build de desarrollo.

### Registro

| Fecha | Tipo | Copia usada | Tiempo de restauración | Resultado | Notas |
|---|---|---|---|---|---|
| Pendiente | Automático | — | — | — | Primera ejecución en cuanto existan los secretos `SUPABASE_DB_URL` y `BACKUP_PASSPHRASE` |

## Por qué así

- **Artefactos de GitHub Actions** como almacenamiento externo: gratis en repositorios públicos, fuera de Supabase y con retención de 90 días. El repositorio es público y cualquier persona con sesión en GitHub puede descargar artefactos, por eso se cifra antes de subir y el texto claro nunca sale del runner.
- **`supabase db dump`** y el orden de restauración siguen la receta oficial de Supabase.
- **Cifrado simétrico con gpg** (AES-256): viene instalado en los runners y se descifra en cualquier sistema.
- GitHub **desactiva los flujos programados** de un repositorio público tras 60 días sin actividad. Mientras haya commits no pasa. Si llega el correo de aviso, basta con volver a activarlo en Actions.

## Fuentes

- Supabase, "Automated backups using GitHub Actions": https://supabase.com/docs/guides/deployment/ci/backups
- Supabase, "Backup and Restore using the CLI": https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
- Supabase, precios y copias por plan: https://supabase.com/pricing
- GitHub, "Storing workflow data as artifacts" (retención máxima de 90 días): https://docs.github.com/actions/using-workflows/storing-workflow-data-as-artifacts
- GitHub, desactivación de flujos programados por inactividad: https://docs.github.com/actions/managing-workflow-runs/disabling-and-enabling-a-workflow
- Expo, "Rollbacks": https://docs.expo.dev/eas-update/rollbacks/

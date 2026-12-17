# Incidentes: detectar, responder y aprender

Qué hacer cuando Presence falla. Lo escribimos para un equipo de una o dos personas: cada paso cabe en el teléfono. Las copias de seguridad y los desastres mayores están en [RECUPERACION.md](RECUPERACION.md).

## Cómo nos enteramos

| Señal | Qué detecta | Cómo llega |
|---|---|---|
| **Monitor externo** (`site/_monitor/uptime.php` en Hostinger, cada 5 min) | Servidor, inicio de sesión, funciones, mapa y avisos que no responden durante 2 comprobaciones seguidas | ntfy (prioridad máxima) y un issue público con la etiqueta `incidente` |
| **Errores de la app** (telemetría, [PLAN-DE-EVENTOS.md](PLAN-DE-EVENTOS.md)) | Error nuevo, regresión o pico de errores | ntfy desde la base cada 10 min |
| **Copias** (`backup.yml`, `restore-drill.yml`) | La copia diaria o el simulacro mensual fallan | ntfy |
| **Personas** | Lo demás | Informar de un problema en la app, o reseñas en las tiendas |

La **página de estado** pública está en https://getpresenceapp.com/estado/. Muestra el estado actual, 90 días de disponibilidad por servicio y los incidentes, y se alimenta sola del monitor y de los issues. La app abre esa página desde el aviso "Presence tiene fallas".

**Cómo corre el monitor:** una tarea programada (cron) del hosting de Hostinger ejecuta `php …/public_html/_monitor/uptime.php` cada 5 minutos, sin GitHub Actions. Escribe `status.json`, `history.json` e `incidents.json` en `https://getpresenceapp.com/estado-data/`, que es de donde lee la página de estado. Sus ajustes (`_monitor/config.php`) los escribe `pages.yml` en cada despliegue a partir de los secretos del repositorio; el issue de GitHub usa el secreto `MONITOR_GITHUB_TOKEN` (token de acceso de grano fino, solo este repositorio, permiso Issues de lectura y escritura). Sin ese secreto, el monitor sigue avisando por ntfy pero no abre issues. Si la página de estado muestra "sin datos recientes", lo primero es revisar la tarea programada en hPanel (Avanzado > Cron Jobs).

## Severidad

| Nivel | Ejemplos | Respuesta |
|---|---|---|
| **SEV1 · Caída** | Nadie puede entrar, el mapa no se actualiza para nadie, datos expuestos o perdidos | Empezar ya, a cualquier hora. Avisar en la página de estado en menos de 30 min |
| **SEV2 · Degradado** | Falla una función (fotos, avisos, exportar) o falla para una plataforma o versión | Empezar el mismo día |
| **SEV3 · Menor** | Error raro con alternativa, texto o diseño roto | Próximo ciclo de trabajo |

**Ante la duda, subir de nivel.** Toda sospecha de **datos expuestos** es SEV1 y además sigue la sección "Datos personales".

## Respuesta

1. **Reconocer.** Comentar en el issue `incidente` ("Lo estamos revisando"). Si lo abrió una persona y no el monitor, crear el issue con la etiqueta `incidente`.
2. **Mirar.**
   - [Página de estado](https://getpresenceapp.com/estado/) y status.supabase.com: ¿es nuestro o del proveedor?
   - Panel de métricas de la app (Ajustes › Métricas): errores por versión.
   - Supabase › Logs.
   - Último merge a `main` y última actualización publicada (Actions › EAS Update).
3. **Detener el daño antes de entenderlo todo.**
   - Lo rompió una actualización JS: Actions › **Roll back the app** › `previous`.
   - Lo rompió una función nueva: apagar su feature flag en Ajustes › Métricas › Flags y experimentos.
   - Lo rompió una migración: migración correctiva ([RECUPERACION.md](RECUPERACION.md)).
4. **Comunicar** con las plantillas de abajo, en el issue (que muestra la página de estado). Actualizar al menos cada hora en SEV1.
5. **Resolver y verificar.** El monitor cierra solo los issues que abrió cuando el servicio vuelve. Los demás se cierran a mano, con lo que se hizo.
6. **Postmortem** en SEV1 y SEV2, dentro de los 5 días siguientes.

### Volver atrás

Presence **no usa Vercel**. El pedido original mencionaba "rollback con Vercel", pero aquí no aplica: la app se distribuye como APK/IPA más actualizaciones de EAS Update, y el backend es Supabase. Las equivalencias son estas:

| Qué se rompió | Cómo volver atrás |
|---|---|
| Código JS de la app | Actions › **Roll back the app**. Opciones: `previous` (la actualización anterior), `group` (una concreta), `embedded` (el código del APK/IPA instalado) o `pause` (no enviar más). Los teléfonos lo reciben al abrir la app |
| Código nativo (APK/IPA) | Volver a publicar el APK/IPA anterior desde GitHub Releases. En iPhone por instalación lateral, cada persona reinstala |
| Base de datos | Hacia adelante: migración correctiva. Datos perdidos: [RECUPERACION.md](RECUPERACION.md) |
| Edge Function | Revertir el commit en `main`: `supabase-functions.yml` despliega la versión anterior |
| Página pública | Revertir el commit: `pages.yml` vuelve a publicar |

Después de volver atrás, el siguiente merge a `main` publica una actualización nueva. Arreglar en una rama y fusionar.

### Qué hace la app durante una caída

- **Sin internet en el teléfono:** "Sin conexión · se enviará al volver". Las consultas se pausan y las ubicaciones y mensajes se guardan en cola.
- **Con internet pero sin servidor:** tras una petición fallida, la app consulta `status_ping` cada 20 s. Si falla dos veces, muestra "Presence tiene fallas · ver estado", que abre la página de estado. En el mapa se ve como una tarjeta. Las ubicaciones siguen guardándose en el teléfono y los reintentos usan espera creciente de 1 a 15 s. Al primer `status_ping` que responde, el aviso desaparece solo.
- Si la falla es de un tercero (mapa u OpenFreeMap, avisos o ntfy), el resto de la app sigue funcionando.

## Plantillas

Van en el issue `incidente`, que es lo que muestra la página de estado. Usar frases cortas, sin culpas y sin tecnicismos.

**Investigando**
> Algunas personas no pueden [ver el mapa / iniciar sesión / recibir avisos] desde las HH:MM. Lo estamos revisando. Tus datos están a salvo y lo que envíes se guardará en tu teléfono hasta que se resuelva.

**Identificado**
> Encontramos la causa: [explicación en una frase]. Estamos aplicando el arreglo. Próxima actualización: HH:MM.

**Resuelto**
> Resuelto a las HH:MM. [Qué pasó en una frase]. Duró N min. Si todavía ves fallas, cierra y abre la app. Si siguen, escríbenos desde Ajustes › Acerca de Presence › Centro de ayuda.

**Datos personales** (solo si aplica, revisado antes de publicar)
> El DD/MM detectamos [qué]. Afectó a [a quién / cuántas personas] y a [qué datos]. Ya [medida]. Te recomendamos [acción]. Escríbenos si tienes dudas.

## Datos personales

Si un incidente expuso o perdió datos personales:
1. Contener el problema (rotar claves, corregir la política RLS).
2. Anotar qué datos, de quién y durante cuánto tiempo.
3. Avisar a las personas afectadas. Revisar con asesoría legal si además hay que avisar a una autoridad: en el RGPD el plazo es de 72 horas, y en otros países varía. Ver [políticas legales](../src/features/legal/).

## Postmortem

Copiar en un issue con las etiquetas `incidente` y `postmortem`:

```
## Resumen
Qué pasó, a quién afectó y cuánto duró (una o dos frases).

## Línea de tiempo (UTC)
- HH:MM empieza
- HH:MM lo detectamos (cómo)
- HH:MM mitigado
- HH:MM resuelto

## Causa
La causa técnica, sin culpar a nadie.

## Qué funcionó / qué no
- Detección:
- Respuesta:
- Comunicación:

## Acciones
- [ ] Acción concreta (responsable, fecha)
```

## Simulacro de incidente

Una vez por trimestre, en un momento tranquilo:
1. En hPanel, ejecutar el cron del monitor a mano y comprobar que la página de estado se actualiza.
2. Lanzar `rollback.yml` con `pause` y luego `resume`. Así se comprueba el token de Expo sin afectar a nadie.
3. Leer este documento de arriba abajo y corregir lo que ya no sea cierto.
4. Anotar el simulacro en el registro de [RECUPERACION.md](RECUPERACION.md).

## Fuentes

- Google SRE Book, "Managing Incidents" y "Postmortem Culture": https://sre.google/sre-book/managing-incidents/ y https://sre.google/sre-book/postmortem-culture/
- Atlassian, "Incident severity levels" y plantillas de comunicación: https://www.atlassian.com/incident-management/kpis/severity-levels
- Upptime (monitor y página de estado sobre GitHub Actions, Issues y Pages; mismo enfoque): https://github.com/upptime/upptime
- GitHub, ejecución de flujos programados: https://docs.github.com/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows#schedule
- UptimeRobot, plan gratuito: https://uptimerobot.com/pricing/
- Expo, "Rollbacks" y `eas channel:pause`: https://docs.expo.dev/eas-update/rollbacks/
- Reglamento (UE) 2016/679 (RGPD), art. 33: https://eur-lex.europa.eu/eli/reg/2016/679/oj

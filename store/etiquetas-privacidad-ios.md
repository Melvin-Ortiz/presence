# App Store · Privacidad de la app

Respuestas para App Store Connect. Mismo origen que `seguridad-de-datos.md`.

**Rastreo (tracking):** No. Presence no cruza datos con otras empresas para publicidad ni usa
identificadores de publicidad.

## Datos vinculados a la persona

| Categoría de Apple   | Dato                     | Propósito                          |
| -------------------- | ------------------------ | ---------------------------------- |
| Ubicación precisa    | Punto en el mapa         | Funcionalidad de la app            |
| Información de contacto | Nombre, correo        | Funcionalidad, gestión de cuenta   |
| Contenido del usuario | Fotos, audio, mensajes, consultas de soporte | Funcionalidad, asistencia |
| Identificadores      | ID de usuario            | Funcionalidad                      |
| Uso                  | Interacciones con la app | Analítica (se puede apagar)        |
| Diagnóstico          | Fallos, rendimiento      | Funcionalidad (se puede apagar)    |

## Datos no vinculados

Ninguno: todo lo que se guarda está asociado a la cuenta, para poder exportarlo y borrarlo.

## Textos de permisos (Info.plist)

Salen de `app.config.ts` y `docs/03-permisos.md`. No cambiarlos aquí.

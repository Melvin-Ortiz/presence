# Fichas de tienda

Textos y respuestas listas para publicar Presence en una tienda, si algún día se decide.
Hoy Presence **no está en ninguna tienda**: se instala por APK (Android) y por instalación
lateral (iPhone). Ver `docs/CHECKLIST-TIENDAS.md` antes de usar nada de esto: las dos tiendas
cobran y eso choca con la regla de costo cero.

| Archivo                         | Para qué                                                        |
| ------------------------------- | --------------------------------------------------------------- |
| `android/es-419/`               | Google Play, formato de carpetas de fastlane `supply`           |
| `ios/es-MX/`                    | App Store, formato de carpetas de fastlane `deliver`            |
| `seguridad-de-datos.md`         | Respuestas del formulario «Seguridad de los datos» de Google Play |
| `etiquetas-privacidad-ios.md`   | Respuestas de «Privacidad de la app» de App Store               |
| `ubicacion-en-segundo-plano.md` | Declaración del permiso y guion del video que pide Google Play  |
| `capturas.md`                   | Capturas, gráfico destacado y prompts para generar el arte      |

Reglas:

- Los textos deben coincidir con lo que la app hace hoy. Si cambia una función, se corrige aquí.
- `src/features/help/store.test.ts` comprueba los límites de caracteres de cada campo.
- Las notas de la versión salen de `src/lib/releases.json` (la más reciente).
- «Sin anuncios» solo se puede decir mientras `ads_enabled` esté apagado (ver monetización).

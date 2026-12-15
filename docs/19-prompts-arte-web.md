# 19. Prompts de arte para la web

Estado: todas las piezas de arte de la web están generadas y colocadas (15-dic-2026). No queda nada pendiente de generar.

## Piezas colocadas (claro y oscuro)

| Pieza                                   | Dónde se usa                        | Formato          |
| --------------------------------------- | ----------------------------------- | ---------------- |
| `hero-main`                             | Hero, mapa principal                | PNG 1152×864     |
| `hero-backdrop`                         | Hero, fondo                         | WebP 1344×756    |
| `promise-1` a `promise-3`               | Sección 2, base de las tarjetas     | WebP 1024×1024   |
| `chapter-1` a `chapter-5`               | Historia, escena de cada paso       | WebP 1152×864    |
| `chapter-1-deco` a `chapter-5-deco`     | Historia, acento junto al texto     | WebP 1024×1024   |
| `install-device`                        | Instalación, teléfono               | WebP 756×1344    |
| `final-backdrop`                        | Cierre, fondo                       | WebP 1493×640    |

Cada pieza tiene su versión `-dark`. Los archivos están en `site/img/art/` y se registran en `site/art.json`.

## Cómo cambiar o añadir una pieza

1. Genera la imagen (PNG con transparencia para escenas y acentos; fondo opaco para `*-backdrop`).
2. Conviértela a WebP (calidad cercana a 86) y guárdala en `site/img/art/` con el nombre de la pieza y, para oscuro, el sufijo `-dark`.
3. Añade o actualiza la entrada en `site/art.json` con las rutas `light` y `dark` y el ancho y alto reales.
4. Revisa claro, oscuro y móvil. No subas capturas ni imágenes de vista previa al repositorio.

Los prompts usados quedaron en el historial de este documento (git).

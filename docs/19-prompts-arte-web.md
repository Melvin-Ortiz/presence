# 19. Prompts de arte para la web

Estado (15-dic-2026): todas las piezas anteriores están generadas y colocadas. Quedan 2 piezas opcionales para las secciones Privacidad e Historial: la web ya funciona con dibujos de código y las reemplaza solas cuando subas el arte (ver las dos fichas al final).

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

## Pendientes opcionales

Cada ficha es independiente y completa. Genera la versión clara y la oscura por separado, PNG con transparencia, 2K, relación 1:1.

### A. `privacy-shield` · Escudo de la sección Privacidad

**Clara.** Un escudo 3D grande, redondeado y de plástico suave en violeta índigo con degradado (de lila claro arriba a índigo profundo abajo), con un borde interior fino y brillante. En el centro, un candado blanco perla con la cerradura violeta. A la derecha del escudo, dos hojas verdes grandes y jugosas que asoman por detrás, como en un adorno de producto. Estilo de ilustración 3D de aplicación móvil, muy pulido, luz suave desde arriba a la izquierda, sombras suaves, sin suelo y sin texto. Fondo completamente transparente. Archivo: privacy-shield.png, 1:1, 2K.

**Oscura.** El mismo escudo con candado y hojas, pero en versión nocturna: violeta eléctrico con un resplandor suave en los bordes, candado gris perla con la cerradura índigo, hojas verde esmeralda profundo con un leve brillo. Misma composición, mismo encuadre, mismo estilo 3D pulido, sin suelo y sin texto. Fondo completamente transparente. Archivo: privacy-shield-dark.png, 1:1, 2K.

### B. `history-deco` · Reloj y calendario de la sección Historial

**Clara.** Dos objetos 3D juntos, en estilo de ilustración de aplicación móvil muy pulido. A la izquierda, un reloj redondo blanco con un anillo violeta degradado que da la vuelta (una flecha curva de retroceso en el anillo) y manecillas índigo. A la derecha y un poco detrás, un calendario de anillas con la cabecera violeta y una cuadrícula de días en tonos lila, con un solo día marcado en violeta intenso. Luz suave desde arriba a la izquierda, sombras suaves, sin suelo y sin texto. Fondo completamente transparente. Archivo: history-deco.png, 1:1, 2K.

**Oscura.** El mismo reloj y calendario, en versión nocturna: reloj gris perla con anillo violeta eléctrico luminoso, calendario con la cabecera violeta brillante y la cuadrícula en índigo oscuro con un día marcado en violeta claro. Misma composición y estilo, sin suelo y sin texto. Fondo completamente transparente. Archivo: history-deco-dark.png, 1:1, 2K.

Para colocarlas: convierte a WebP, guárdalas en `site/img/art/` y añade las entradas `privacy-shield` y `history-deco` (claro y oscuro, 1024×1024) en `site/art.json`.

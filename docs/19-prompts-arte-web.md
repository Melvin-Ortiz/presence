# 19. Prompts de arte para la web

Estado (15-dic-2026): todas las piezas anteriores están generadas y colocadas. Quedan por generar las bases de los dos mapas de Privacidad (4 piezas); el escudo y el reloj con calendario ya están colocados. Antes eran dos piezas opcionales para las secciones Privacidad e Historial: la web ya funciona con dibujos de código y las reemplaza solas cuando subas el arte (ver las dos fichas al final).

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

## Mapa único de Privacidad (rehecho)

Decisión: los dos mapas de Privacidad dejan de ser dos ciudades distintas. Es **una sola ciudad**: el mapa de la izquierda ("Lo que ves tú") es un recorte cercano del barrio donde estás, y el de la derecha ("Lo que ve tu círculo") es un recorte más amplio de la misma ciudad, con río y centro, donde aparecen las demás personas. Así lo que dice una imagen concuerda con la otra, y no se ven como duplicado porque cada recorte muestra una zona y un nivel de zoom distintos. Los vehículos, el bote y los pines **no van pintados**: se piden como piezas aparte (sprites) y el código los mueve por rutas exactas, para que nunca pasen sobre edificios ni sobre el puente.

Reglas comunes: vista cenital plana a 90 grados exactos, sin perspectiva ni isométrico, solo techos con sombras cortas y suaves. Ilustración 3D suave y pulida, de alta calidad (materiales mate, bordes redondeados, detalle fino, iluminación coherente), con el mapa principal de la web (hero-main) como referencia de estilo. Paleta pastel con acentos índigo/violeta, más sobria y refinada que la versión anterior. Sin texto, pines, avatares ni personas visibles de cerca.

### A. `city-map` · Ciudad completa · versión clara

Plano cenital de una ciudad pequeña, exactamente desde arriba, de borde a borde, **sin ningún vehículo, bote, persona ni animal**. Composición: a la izquierda un barrio residencial con manzanas de casas de tejados rojos, terracota y grises, jardines, una escuela con cancha, una panadería y una cafetería con toldos, y un parque con árboles, estanque, senderos y campo de fútbol; en el centro-derecha un centro de ciudad con plaza y fuente, edificios de oficinas y comercios con azoteas verdes, un teatro, un museo y una estación de metro. Un río ancho de agua turquesa cruza el mapa en diagonal, **completamente vacío**, con riberas arboladas, y lo cruzan dos puentes de calzada recta y bien definida (uno de piedra y uno moderno) cuyos extremos conectan con las avenidas. Red de calles en cuadrícula con una avenida diagonal: calzadas anchas, rectas y limpias, con líneas de carril, cruces peatonales y aceras, **totalmente despejadas** (sin coches, ni estacionados). Todos los edificios dentro de sus manzanas, sin invadir las calzadas. Luz de mañana desde arriba a la izquierda. 3:2, 4K, PNG. Archivo: city-map.png.

### B. `city-map-dark` · Ciudad completa · versión oscura

Exactamente la misma ciudad, el mismo trazado, los mismos edificios, calles, río y puentes en las mismas posiciones, pero de noche: ventanas encendidas en amarillo cálido, farolas con conos de luz, fuente iluminada, agua azul profundo con reflejos, paleta azul medianoche, índigo y violeta con luces cálidas. Sigue sin vehículos, botes ni personas. Misma proporción y tamaño. Archivo: city-map-dark.png. Si el generador permite editar, usa la imagen A como base y solo cambia la hora del día.

### C. `city-vehicles` · Vehículos cenitales (con transparencia)

Hoja de vehículos vistos exactamente desde arriba, mismo estilo 3D suave que el mapa, cada uno separado, fondo transparente, con una sombra pequeña y suave pegada: un coche rojo, uno azul, uno amarillo (taxi), uno violeta, uno blanco, una furgoneta de reparto, un autobús amarillo y un tranvía. Todos orientados con el frente hacia la derecha, alineados en una fila, con espacio entre ellos. PNG con alfa, 2K. Archivo: city-vehicles.png. Versión oscura aparte con faros encendidos y luces traseras rojas: city-vehicles-dark.png.

### D. `city-boats` · Bote y ferry cenitales (con transparencia)

Un bote pequeño de remos y un ferry pequeño, vistos exactamente desde arriba, mismo estilo, fondo transparente, sombra suave y una estela de espuma corta, el frente hacia la derecha. PNG con alfa. Archivo: city-boats.png (y city-boats-dark.png con farolillos y ventanas encendidas).

### E. Pines (los hago yo por código)

Los pines con caras de dibujos animados quedaban infantiles. Los rehago por código como pines modernos de cristal con el color de cada persona y una inicial o silueta neutra, sin pedirte arte.

### Cómo colocarlos

Entrégamelas igual que las anteriores. Yo recorto la ciudad en dos encuadres (cercano para "Lo que ves tú" y amplio para "Lo que ve tu círculo"), registro todo en `site/art.json` y trazo las rutas de coches y botes sobre las calzadas y el río reales del arte. Las piezas anteriores del mapa (`privacy-map-me`, `privacy-map-circle` y sus versiones oscuras) quedan reemplazadas.

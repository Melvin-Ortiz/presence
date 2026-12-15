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

## Bases de los dos mapas de Privacidad (4 piezas)

Cada mapa se genera por separado y son distintos entre sí: el de la izquierda ("Lo que ves tú") es un barrio residencial con parque y estanque, y el de la derecha ("Lo que ve tu círculo") es un centro de ciudad con plaza, río y puente. Comparten la misma paleta y el mismo estilo para que se lean como un par, pero ningún edificio, camino ni elemento se repite.

Reglas para las 4 piezas: vista cenital plana a 90 grados exactos, como un plano de mapa visto desde un dron justo encima, sin perspectiva, sin ángulo isométrico y sin ver las fachadas: de cada edificio solo se ve el techo, con una sombra suave y corta. Estilo de ilustración 3D suave y pulida de aplicación móvil, con materiales de plástico mate, bordes redondeados y colores pastel con acentos violeta índigo, el mismo estilo del mapa principal de la web. Imagen opaca que llena todo el cuadro de borde a borde, sin marco ni esquinas redondeadas (el marco y la inclinación los pone el código), 4:3, 2K, PNG. Nada de personas grandes, pines, avatares, burbujas, letras ni números: los pines y toda la animación los pone el código encima. Deja las calles principales despejadas y bien visibles, porque por ahí se moverán coches y pines. Puedes poner personas diminutas e irrelevantes solo como puntos de vida, nunca como retratos. Si el generador lo permite, adjunta como referencia de estilo el mapa principal de la web (hero-main).

### A. `privacy-map-me` · Barrio residencial · versión clara

Un barrio residencial visto exactamente desde arriba, a 90 grados, como un plano de mapa en ilustración 3D suave y pulida, muy detallado y lleno de vida, de borde a borde. Solo se ven los techos de las casas y los edificios, nunca las fachadas, sin perspectiva ni ángulo isométrico. Manzanas de casas con tejados rojos, terracota y grises y jardines con cercas, dos o tres edificios de apartamentos bajos, una escuela con patio y cancha, una panadería y una cafetería con toldos de rayas y mesas en la acera. Un parque grande con árboles de distinto tamaño, un estanque con patos, senderos curvos, bancas, un quiosco de música, un parque infantil con columpios y tobogán y un campo de fútbol pequeño. Calles con cruces peatonales, farolas, árboles en las aceras, coches de colores estacionados y en marcha, una ciclovía con un par de bicicletas, un autobús amarillo y un camión de reparto. Pequeños detalles de vida: sombras largas y suaves, setos recortados, macetas, un perro y su dueño diminutos en el parque, ropa tendida en un patio, una piscina azul en un jardín, un huerto con hileras de verduras. Calles principales anchas y despejadas, en forma de cuadrícula con una avenida diagonal. Paleta pastel luminosa: verdes frescos, azules suaves, crema y toques de violeta índigo, con luz de mañana desde arriba a la izquierda. Sin texto, sin pines, sin avatares ni retratos. Imagen opaca que llena todo el cuadro. Archivo: privacy-map-me.png, 4:3, 2K.

### B. `privacy-map-me-dark` · Barrio residencial · versión oscura

El mismo concepto de barrio residencial, pero de noche, en una versión completa e independiente. Visto exactamente desde arriba, a 90 grados, como un plano de mapa en ilustración 3D suave y pulida, muy detallado y lleno de vida, de borde a borde, con solo los techos a la vista y sin perspectiva ni ángulo isométrico: manzanas de casas con las ventanas encendidas en amarillo cálido, edificios de apartamentos bajos, una escuela con patio, una panadería y una cafetería con letreros luminosos sin texto y mesas con velas en la acera. Un parque grande con árboles en tonos azul verdoso oscuro, un estanque que refleja la luz de la luna con patos dormidos, senderos con farolas encendidas, un quiosco de música iluminado, un parque infantil y una cancha con focos. Calles con cruces peatonales, farolas con conos de luz, coches con faros encendidos y las luces traseras en rojo, una ciclovía, un autobús con las ventanas iluminadas y un camión de reparto. Detalles de vida: un perro con su dueño diminutos bajo una farola, una piscina que brilla en turquesa, luciérnagas en el parque, humo suave de una chimenea. Calles principales anchas y despejadas, en cuadrícula con una avenida diagonal. Paleta nocturna: azul medianoche, índigo y violeta profundo con luces cálidas amarillas y un toque de turquesa, sombras suaves y luz de luna desde arriba a la izquierda. Sin texto, sin pines, sin avatares ni retratos. Imagen opaca que llena todo el cuadro. Archivo: privacy-map-me-dark.png, 4:3, 2K.

### C. `privacy-map-circle` · Centro de ciudad con río · versión clara

Un centro de ciudad visto exactamente desde arriba, a 90 grados, como un plano de mapa en ilustración 3D suave y pulida, muy detallado y lleno de vida, de borde a borde, distinto de un barrio residencial. Solo se ven los techos, nunca las fachadas, sin perspectiva ni ángulo isométrico. Una plaza central con fuente grande, losas de colores y bancas rodeada de edificios de oficinas y comercios con azoteas verdes y terrazas, un teatro con fachada de columnas, un museo, una biblioteca y una estación de metro con su entrada. Un río ancho de agua azul turquesa que cruza el mapa en diagonal, con un puente de piedra de tres arcos, un puente peatonal moderno, un muelle con dos botes y un ferry pequeño, y árboles en la ribera. Mercadillo con puestos de toldos de colores, terrazas con sombrillas, un tranvía amarillo sobre rieles, taxis, un autobús rojo de dos pisos, bicicletas compartidas y un camión de bomberos estacionado. Detalles de vida: palomas en la plaza, globos de colores sobre un puesto, un artista callejero diminuto, paneles solares en las azoteas, una grúa pequeña en una obra, jardineras con flores, cruces peatonales y semáforos. Avenidas principales anchas y despejadas, con una gran avenida a lo largo del río y otra que cruza el puente. Paleta pastel luminosa pero con más variedad que el otro mapa: cremas, rosas empolvados, turquesas, verdes y toques de violeta índigo, con luz de mediodía desde arriba a la izquierda. Sin texto, sin pines, sin avatares ni retratos. Imagen opaca que llena todo el cuadro. Archivo: privacy-map-circle.png, 4:3, 2K.

### D. `privacy-map-circle-dark` · Centro de ciudad con río · versión oscura

El mismo concepto de centro de ciudad con río, pero de noche, en una versión completa e independiente. Visto exactamente desde arriba, a 90 grados, como un plano de mapa en ilustración 3D suave y pulida, muy detallado y lleno de vida, de borde a borde, con solo los techos a la vista y sin perspectiva ni ángulo isométrico: una plaza central con una fuente iluminada en azul y violeta, rodeada de edificios de oficinas y comercios con las ventanas encendidas y azoteas con jardín, un teatro con la fachada de columnas iluminada, un museo, una biblioteca y la entrada brillante de una estación de metro. Un río ancho que cruza el mapa en diagonal, de azul profundo con reflejos de las luces de la ciudad, con un puente de piedra de tres arcos iluminado, un puente peatonal moderno con luces, un muelle con dos botes con farolillos y un ferry pequeño con las ventanas encendidas, y árboles oscuros en la ribera. Mercadillo nocturno con puestos de toldos iluminados con guirnaldas de luces, terrazas con sombrillas y velas, un tranvía con las ventanas encendidas sobre rieles, taxis, un autobús de dos pisos y bicicletas compartidas. Detalles de vida: palomas durmiendo en las cornisas, globos luminosos, una grúa con luz roja, reflejos en el agua y un camión de bomberos con luces azules suaves. Avenidas principales anchas y despejadas, con una gran avenida a lo largo del río y otra que cruza el puente. Paleta nocturna: azul medianoche, índigo y violeta profundo con luces cálidas amarillas y toques de rosa y turquesa, con luz de luna desde arriba a la izquierda. Sin texto, sin pines, sin avatares ni retratos. Imagen opaca que llena todo el cuadro. Archivo: privacy-map-circle-dark.png, 4:3, 2K.

### Cómo colocarlas

Entrégamelas igual que las anteriores. Yo las convierto a WebP, las registro en `site/art.json` como `privacy-map-me` y `privacy-map-circle` (claro y oscuro, 4:3), y ajusto sobre cada una la posición de los pines y los elementos animados (coches, botes, pulsos, aves, luces), que van por código para que cada mapa tenga vida propia.

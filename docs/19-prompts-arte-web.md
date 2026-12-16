# 19. Prompts de arte para la web

Estado (16-dic-2026): solo quedan por generar las piezas de abajo (el mapa único de Privacidad, 4 piezas). Todo lo demás ya está generado y colocado, y sus prompts se quitaron de este documento (siguen en el historial de git).

Al entregarlas, conviértelas a WebP (calidad cercana a 86), guárdalas en `site/img/art/`, regístralas en `site/art.json` y revisa claro, oscuro y móvil. No subas capturas al repositorio.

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

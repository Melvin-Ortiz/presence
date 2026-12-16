# 19. Prompts de arte para la web

Estado (16-dic-2026): queda por generar una sola pieza, el mapa 3D de la sección Historial (versión clara y oscura). Todo lo demás de la web ya está generado y colocado, y sus prompts se quitaron de este documento (siguen en el historial de git).

Al entregarlas, conviértelas a WebP (calidad cercana a 86), guárdalas en `site/img/art/`, regístralas en `site/art.json` y revisa claro, oscuro y móvil. No subas capturas al repositorio.

## Mapa 3D de Historial (2 piezas)

Sustituye al mapa plano de la sección Historial. Es una losa de ciudad en 3D con volumen y detalle, vista en isométrico, como una maqueta flotante. La ruta violeta, el pin y los pulsos los dibujo yo por código encima, así que el arte no lleva ninguno. Para que cuadre con el texto de las paradas, el mapa debe tener lugares reconocibles: una casa con jardín, un colegio con patio y cancha, un parque con estanque, una tienda, un restaurante con terraza y un gimnasio.

Reglas de las dos piezas: ilustración 3D suave y pulida de aplicación móvil (plástico mate, bordes redondeados, sombras suaves), con el mapa principal de la web (hero-main) como referencia de estilo, y calidad alta con detalle fino en techos, árboles y mobiliario urbano. Vista isométrica fija, sin perspectiva extrema, y la misma cámara en las dos versiones. Fondo transparente alrededor de la losa. Calles anchas, claras y continuas, en cuadrícula simple de 3 columnas por 3 filas de manzanas, porque la ruta irá por ellas. Sin coches, sin personas, sin pines, sin rutas, sin letras ni números. 4:3, lo más grande que permita el generador (2K o más), PNG con transparencia.

### A. `history-map` · versión clara

Una losa de ciudad flotante en ilustración 3D isométrica, suave y muy detallada, sobre fondo transparente. La losa es un bloque grueso de bordes redondeados, blanco perla en los costados, con un resplandor suave violeta índigo debajo. Encima, una cuadrícula de 3 por 3 manzanas separadas por calles anchas y limpias de asfalto gris azulado claro con líneas discontinuas blancas y cruces peatonales. Cada manzana tiene su lugar: una casa de tejado rojizo con jardín cercado, árboles y un buzón; un colegio de ladrillo claro con patio, cancha de baloncesto naranja y un pequeño mástil; un parque grande con estanque azul, senderos curvos, bancas, farolas y árboles redondos de varios verdes; una tienda con toldo de rayas y cajas en la puerta; un restaurante con terraza, sombrillas y mesas; un gimnasio moderno con fachada de cristal azul; y manzanas de apartamentos bajos y edificios de oficinas con azoteas verdes y paneles solares. Aceras con árboles pequeños, farolas, bocas de incendio y jardineras con flores. Paleta pastel luminosa: crema, verdes frescos, azules suaves, rosas empolvados y acentos violeta índigo, con luz de mañana desde arriba a la izquierda y sombras suaves y cortas. Sin vehículos, sin personas, sin pines, sin rutas y sin texto. Fondo transparente. Archivo: history-map.png, 4:3.

### B. `history-map-dark` · versión oscura

La misma losa de ciudad, con exactamente el mismo trazado, los mismos edificios, calles y lugares en las mismas posiciones y la misma cámara, pero de noche. Ventanas encendidas en amarillo cálido, farolas con conos de luz, la terraza del restaurante con guirnaldas de luces, el gimnasio con cristal azul luminoso, el estanque del parque con reflejos de luna y los árboles en verde azulado oscuro. Costados de la losa en azul medianoche con un resplandor violeta eléctrico debajo. Asfalto azul grisáceo oscuro con líneas discontinuas claras. Sin vehículos, personas, pines, rutas ni texto. Fondo transparente. Si el generador permite editar, usa la imagen A como base y solo cambia la hora del día. Archivo: history-map-dark.png, 4:3.

### Cómo colocarlas

Entrégamelas igual que las anteriores. Las convierto a WebP, las registro en `site/art.json`, trazo las siete rutas diarias y la posición del pin sobre las calles reales del arte, y alineo cada parada con su lugar.

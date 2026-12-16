# 19. Prompts de arte para la web

Estado (16-dic-2026): quedan por generar las piezas del cierre comercial «Tu gente, siempre a la vista» (4 imágenes: la ciudad y el teléfono, cada una en versión clara y oscura). El resto del arte de la web ya está colocado, y sus prompts se quitaron de este documento (siguen en el historial de git). Mientras llega, el cierre usa el mapa plano anterior.

Al entregarlas, conviértelas a WebP (calidad cercana a 86), guárdalas en `site/img/art/`, regístralas en `site/art.json` y revisa claro, oscuro y móvil. No subas capturas al repositorio.

Sección Instalar: la escena `install-device` y los elementos sueltos (`chip-android`, `chip-apple`, `chip-cloud`, `chip-done`) se colocan en código; los textos de las burbujas no van en el arte.

Nota sobre el mapa de Historial (`history-map`): las rutas diarias y las marcas de parada del código siguen las calles reales del arte (cuadrícula medida: cruces en 574,302 · 773,415 · 576,531 · 375,416 sobre 1152×864). Si se regenera el arte con otro trazado, hay que volver a trazar las siete rutas (`data-d` 0 a 6 en `site/index.html`) y sus paradas.

## Cierre comercial: ciudad conectada y teléfono (4 piezas)

Referencia de composición y de estilo: tu prototipo «Presence: Tu gente, siempre a la vista» (adjúntalo al generador). Lo que NO debe llevar el arte, porque lo pone el código: ningún texto, ninguna etiqueta de beneficio, ningún botón, ninguna insignia de Google Play ni de App Store (Presence no está en las tiendas), ni nubes de fondo, ni barra de navegación.

Reglas comunes: ilustración 3D tipo render de producto premium de aplicación móvil, materiales satinados y vidriados, bordes muy redondeados, sombras suaves de contacto, oclusión ambiental y reflejos suaves; paleta violeta índigo #6D5DFC, lavanda, blanco perla, azul agua, verdes frescos y acentos coral, naranja y menta. Detalle fino y nítido, sin ruido ni bordes dentados. Fondo transparente real (PNG con canal alfa). Lo más grande que permita el generador (2K o más). La versión oscura usa exactamente la misma composición, forma y cámara; solo cambia la iluminación a noche y los materiales a su versión oscura.

### 1. `final-city` · ciudad conectada, versión clara (apaisada 16:9)

Una isla de ciudad isométrica 3D, ancha y baja, flotando sobre agua azul clara, como una maqueta de juguete de alta calidad. Se compone de varias plataformas redondeadas de color lavanda y blanco perla unidas por un puente de piedra y por calles curvas de asfalto gris azulado con líneas blancas: una plataforma grande central, una izquierda con edificios altos de oficinas y árboles, y una derecha con casas de tejado rojo y coral y un faro rojo y blanco. Parques con árboles redondos de varios verdes, lagos, rotondas y un puente en arco. En el centro, una glorieta con tres anillos luminosos concéntricos de luz violeta y, sobre ella, un pin de ubicación gigante de vidrio violeta con un agujero blanco, flotando. Alrededor, cinco pines más pequeños en forma de gota (rosa, azul, menta, naranja y coral), cada uno con el busto de un avatar de ilustración amable y diverso (sin rostros fotorrealistas), anclados sobre distintos puntos de la isla, unidos al pin central por líneas discontinuas violeta que dibujan arcos suaves por el aire. Pequeños destellos de cuatro puntas. Sombra suave debajo de la isla y resplandor violeta tenue en el agua. Sin teléfono, sin texto, sin insignias, sin nubes de fondo. El conjunto ocupa todo el ancho de la imagen y el 85 % del alto, con espacio transparente arriba para colocar etiquetas por código. Archivo: final-city.png.

### 2. `final-city-dark` · ciudad conectada, versión oscura

La misma isla, composición y cámara, de noche: agua azul profundo con reflejos violetas, plataformas en azul medianoche con canto violeta luminoso, ventanas encendidas en amarillo cálido, farolas con conos de luz, el faro con su haz encendido, árboles en verde azulado oscuro, el pin central con halo violeta eléctrico, anillos de luz intensos y las líneas discontinuas brillantes. Fondo transparente. Archivo: final-city-dark.png.

### 3. `final-phone` · teléfono con la app, versión clara (horizontal 4:3)

Un smartphone moderno de bordes muy redondeados, inclinado unos 25 grados sobre un costado y en perspectiva de tres cuartos, como si reposara sobre la plataforma de una ciudad, con marco de aluminio satinado plateado azulado y grosor visible. La pantalla encendida muestra la experiencia real de Presence: un mapa de ciudad claro con calles y parques, una ruta violeta, un punto azul de «tú estás aquí» con anillo y tres avatares en pines de colores, una barra superior limpia y una tarjeta inferior con el círculo, sin legibilidad de texto real (formas y líneas en lugar de letras). Brillo especular suave sobre el cristal. Sombra de contacto y resplandor violeta tenue. Fondo transparente. Archivo: final-phone.png.

### 4. `final-phone-dark` · teléfono con la app, versión oscura

El mismo teléfono con la misma inclinación y cámara, de noche: marco en grafito con brillos fríos, pantalla con el mapa en modo oscuro (calles azul noche, parques verde azulado, ruta violeta luminosa, avatares con halo). Fondo transparente. Archivo: final-phone-dark.png.

## Cómo colocarlas

Entrégamelas igual que las anteriores. Las convierto a WebP y las registro en `site/art.json` (los huecos `final-city` y `final-phone` ya existen en la página). El código pone encima el eyebrow, el título, los botones reales de descarga para Android y de acceso a iPhone, las cuatro etiquetas de beneficios, el avión de papel y el movimiento suave.

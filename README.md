# webcode-lab

Laboratorio de experimentos de [webcode.es](https://webcode.es), publicado en
[lab.webcode.es](https://lab.webcode.es).

Aquí se prueban ideas antes de llevarlas a la web real. Nada de lo que hay
aquí es la web oficial ni debe indexarse: el placeholder lleva `noindex` en
el HTML, en la cabecera `X-Robots-Tag` (`vercel.json`) y en `robots.txt`.
Mantén ese `noindex` en cualquier experimento que se publique aquí.

## Experimentos

- **01 · Barcelona isométrica** (`index.html`): la ciudad en miniatura en SVG
  isométrico —manzanas del Eixample con chaflán y patio, Sagrada Família,
  Torre Glòries, Arc de Triomf, Montjuïc, Tibidabo, Hotel W y el mar—, con modo día, atardecer y noche y ficha al tocar cada sitio.
  Recortes generados: dos variantes de manzana (alternadas y espejadas),
  Sagrada Família, Torre Glòries, Hotel W, Arc de Triomf, Tibidabo y Montjuïc, generados sobre
  fondo magenta, recortados a transparente y solapados en la geometría
  isométrica, con interruptor Vector/Recortes para comparar. Van incrustados
  en `index.html` como WebP en base64 porque el conector de GitHub solo sube
  texto. Parallax por capas con el ratón y al hacer scroll: fondo y
  colinas, suelo y mar, ciudad y primer plano se desplazan a distinta
  velocidad, más un tilt 3D suave en CSS sobre el SVG, sin Three.js;
  respeta `prefers-reduced-motion`.
- **02 · Barcelona 3D** (`barcelona-3d/`): la ciudad en miniatura en 3D con
  Three.js 0.188.0 por módulos ES desde CDN, sin build. Diorama comprimido
  —posiciones relativas reales, distancias acortadas— con manzanas del
  Eixample con chaflán, Ciutat Vella, la Diagonal, el puerto y la playa,
  Montjuïc y el Tibidabo, y quince edificios emblemáticos modelados pieza
  a pieza: Sagrada Família, Casa Batlló, La Pedrera, Torre Glòries, Hotel
  W, Arc de Triomf, Catedral, Santa Maria del Mar, Palau de la Música,
  Tibidabo y Torre de Collserola, castillo de Montjuïc, Colón, torres
  Mapfre y Arts y el pez de Gehry. Texturas híbridas: materiales generados
  sin luz cocida (piedra de la Sagrada y la Pedrera, ladrillo del Arc,
  trencadís de Batlló) en atlas WebP en base64, porque el conector de
  GitHub solo sube texto, y fachadas de relleno procedurales por código.
  Día, atardecer y noche con transición, cielo y mar con shader, ventanas
  y farolas encendidas, y vida en miniatura: tráfico con taxis y
  autobuses, peatones, veleros y una goleta en el puerto. Etiquetas
  ancladas a cada edificio y ficha al tocarlo; respeta
  `prefers-reduced-motion` y ajusta la resolución en móvil. Experimento
  cerrado; llevarlo a webcode.es queda como paso siguiente, con su propio
  análisis de encaje.

- **03 · Titanic** (`titanic/`): scrolltelling interactivo en español sobre
  el hundimiento, en estilo Vintage Engraving Collage. Diez escenas fijas
  movidas por el scroll, recortes generados sobre magenta y recortados a
  transparente, fotos de archivo de dominio público en duotono con crédito,
  gráficos SVG animados por scroll y apertura narrada con botón, sin
  autoplay; respeta `prefers-reduced-motion`.

- **04 · Tren de vapor** (`tren-de-vapor/`): scrolltelling interactivo y
  cinematográfico en español sobre el nacimiento de la máquina de vapor y
  del tren de vapor, «Cuando el país se encogió», en estilo Vintage
  Engraving Collage. Diez capítulos con cámara distinta en cada uno
  (acercamiento, barrido y retroceso), grano de película, viñeta y bandas
  negras, recortes generados sobre magenta y recortados a transparente,
  gráficos de datos dibujados como grabado, 14 piezas de archivo de
  dominio público o licencia libre en duotono con pie y crédito, y
  narración por capítulos con botón, sin autoplay; archivo y voz cargan
  aparte y solo cuando hacen falta. Respeta `prefers-reduced-motion`.

- **05 · Edad Media** (`edad-media/`): scrolltelling interactivo y
  cinematográfico en español sobre la transición de la Alta a la Plena y
  Baja Edad Media, «Cuando Europa volvió a llenarse de ciudades», en
  estilo manuscrito iluminado y collage de pergamino. Diez capítulos con
  cámara distinta en cada uno, escenas de papel recortado que se mueven
  con el scroll, gráficos de datos dibujados como miniatura con rangos
  cuando las fuentes difieren, 16 piezas de archivo de dominio público o
  licencia libre con pie y crédito en cada cartela, y narración por
  capítulos con botón, sin autoplay; archivo y voz cargan aparte y solo
  cuando hacen falta. Lo generado va etiquetado «Recreación». Respeta
  `prefers-reduced-motion`. Experimento cerrado.

## Despliegue

- Repo público de GitHub enlazado a un proyecto de Vercel (`webcode-lab`).
- Cada push a `main` despliega en lab.webcode.es.
- El DNS de `lab` vive en Piensa Solutions como CNAME hacia Vercel.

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
  Eixample con chaflán, la Diagonal, el mar, Montjuïc y el Tibidabo, y los
  edificios emblemáticos como siluetas. Se construye por fases: estructura,
  geometría de cada hito, texturas, iluminación, detalle y rendimiento.
  **Fase 1 (actual): estructura en gris** para revisar la composición, con
  cámara orbital con límites, etiquetas de cada hito y ficha al tocarlo;
  respeta `prefers-reduced-motion`.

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

## Despliegue

- Repo público de GitHub enlazado a un proyecto de Vercel (`webcode-lab`).
- Cada push a `main` despliega en lab.webcode.es.
- El DNS de `lab` vive en Piensa Solutions como CNAME hacia Vercel.

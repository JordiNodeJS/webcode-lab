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

## Despliegue

- Repo público de GitHub enlazado a un proyecto de Vercel (`webcode-lab`).
- Cada push a `main` despliega en lab.webcode.es.
- El DNS de `lab` vive en Piensa Solutions como CNAME hacia Vercel.

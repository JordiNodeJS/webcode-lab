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
  Torre Glòries, Arc de Triomf, Montjuïc, Tibidabo, Hotel W, el mar y un gato
  de paseo—, con modo día, atardecer y noche y ficha al tocar cada sitio.
  Prueba piloto de recortes: una manzana y la Sagrada Família generadas con el
  generador de imágenes sobre fondo magenta, recortadas a transparente y
  solapadas en la geometría isométrica, con interruptor Vector/Recortes para
  comparar. Van incrustadas en `index.html` como WebP en base64 porque el
  conector de GitHub solo sube texto.

## Despliegue

- Repo público de GitHub enlazado a un proyecto de Vercel (`webcode-lab`).
- Cada push a `main` despliega en lab.webcode.es.
- El DNS de `lab` vive en Piensa Solutions como CNAME hacia Vercel.

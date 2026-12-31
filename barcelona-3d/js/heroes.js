// Hitos con geometría detallada y texturas (fase 3; representación revisada
// edificio a edificio en la fase 5 tras la auditoría visual del usuario).
// Cada héroe se construye pieza a pieza con Piezas, que fusiona por material:
// cientos de piezas cuestan unas pocas llamadas de dibujo. Materiales PBR
// generados en Sagrada, Arc, Batlló y Pedrera; procedurales y físicos en el
// resto (ver materiales.js). Posiciones y composición: las de la
// fase 1, salvo La Pedrera y Casa Batlló, recolocadas fuera de la calzada del
// Passeig de Gràcia a petición del usuario (la Pedrera además quedaba cruzada
// por la Diagonal; ahora está en la manzana noroeste y Batlló en la este).
import * as THREE from 'three';
import { MAT, Piezas } from './materiales.js';

function grupo(escena, x, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  escena.add(g);
  return g;
}

// Fachada ondulada: lámina desplazada por senos, con grosor visual por detrás.
// Material: trencadís (Batlló) o piedra ondulada (Pedrera), UV a tamaño físico.
function fachadaOndulada(p, ancho, alto, x, y, z, mat, amplitud = 0.55, ondas = 3.2, escalaUV = 4) {
  const geo = new THREE.PlaneGeometry(ancho, alto, 40, 6);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    pos.setZ(i, Math.sin((px / ancho) * Math.PI * ondas) * amplitud * (0.75 + 0.25 * Math.cos((py / alto) * Math.PI)));
    uv.setXY(i, (px + ancho / 2) / escalaUV, (py + alto / 2) / escalaUV);
  }
  geo.computeVertexNormals();
  p.add(geo, mat, { x, y: y + alto / 2, z });
}

// Rosetón rehundido: disco oscuro, anillo de piedra y radios. Material: vidriera.
function roseton(p, x, y, z, r, ry = 0) {
  const cos = Math.cos(ry);
  const sin = Math.sin(ry);
  const dx = sin * 0.06;
  const dz = cos * 0.06;
  p.disco(r, x, y, z, MAT.vidriera, { ry });
  p.toro(r, r * 0.14, x + dx, y, z + dz, MAT.piedra, { ry });
  p.toro(r * 0.45, r * 0.09, x + dx, y, z + dz, MAT.piedra, { ry });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    p.caja(r * 1.9, r * 0.12, 0.12, x + dx, z + dz, MAT.piedra, { y: y - r * 0.06, ry, rz: a });
  }
}

// Ventanas rehundidas en filas sobre una fachada plana mirando a +z local.
// Material: el hueco llevará cristal; el marco, piedra o ladrillo según el héroe.
function ventanas(p, x0, x1, y0, filas, pasoY, z, ancho = 0.9, alto = 1.6, mat = MAT.hueco) {
  const n = Math.max(1, Math.round((x1 - x0) / 2.2));
  for (let f = 0; f < filas; f++) {
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      p.caja(ancho, alto, 0.18, x, z, mat, { y: y0 + f * pasoY });
    }
  }
}

// Torre campanario ahusada con anillos, vanos y pináculo. Material: piedra.
function campanario(p, x, z, h, r, { y = 0, lados = 12, mat = MAT.piedraGotica, remate = MAT.piedraGotica, cono = true } = {}) {
  p.cilindro(r * 0.78, r * 1.12, h, x, z, mat, { y, lados });
  for (const t of [0.35, 0.62, 0.86]) {
    p.cilindro(r * (1.06 - t * 0.28), r * (1.06 - t * 0.28), 0.45, x, z, MAT.heroe, { y: y + h * t, lados });
  }
  // Vanos verticales cerca de la coronación, en cuatro caras.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    p.caja(r * 0.42, h * 0.16, 0.16, x + Math.sin(a) * r * 0.82, z + Math.cos(a) * r * 0.82, MAT.hueco,
      { y: y + h * 0.72, ry: a });
  }
  if (cono) {
    p.cono(r * 1.05, h * 0.22, x, z, remate, { y: y + h, lados });
    p.esfera(r * 0.3, x, y + h * 1.22 + 0.25, z, remate);
  } else {
    // Coronación plana octogonal con pináculos en las esquinas.
    p.cilindro(r * 0.95, r * 0.95, 0.5, x, z, remate, { y: y + h, lados });
    for (let i = 0; i < lados; i++) {
      const a = (i / lados) * Math.PI * 2;
      p.cono(r * 0.2, r * 0.95, x + Math.sin(a) * r * 0.85, z + Math.cos(a) * r * 0.85, remate,
        { y: y + h + 0.5, lados: 6 });
    }
  }
}

function cruz(p, x, y, z, s = 1, mat = MAT.dorado) {
  p.caja(0.22 * s, 1.7 * s, 0.22 * s, x, z, mat, { y });
  p.caja(1.15 * s, 0.22 * s, 0.22 * s, x, z, mat, { y: y + 1.05 * s });
  p.caja(0.22 * s, 0.22 * s, 1.15 * s, x, z, mat, { y: y + 1.05 * s });
}

// Cubierta a dos aguas: prisma triangular a lo largo de z. Material: teja.
function cubierta(p, ancho, alto, largo, x, y, z, mat = MAT.tejado) {
  // Extrusión del triángulo en el plano x-y a lo largo de z.
  const forma = new THREE.Shape();
  forma.moveTo(-ancho / 2, 0);
  forma.lineTo(ancho / 2, 0);
  forma.lineTo(0, alto);
  forma.closePath();
  const geo = new THREE.ExtrudeGeometry(forma, { depth: largo, bevelEnabled: false });
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  p.add(geo, mat, { x, y, z: z - largo / 2 });
}

function sagrada(escena) {
  const g = grupo(escena, 42, -38, 0.12);
  const p = new Piezas();
  // Plinto de la manzana y cuerpo: nave, transepto y ábside. Material: piedra.
  p.caja(19, 1, 19, 0, 0, MAT.acera);
  p.caja(10, 9, 15, 0, 0, MAT.piedraSagrada, { y: 1 });
  p.caja(15, 9.5, 9, 0, 0, MAT.piedraSagrada, { y: 1 });
  p.cilindro(4.6, 4.6, 9, 0, -8.6, MAT.piedraSagrada, { y: 1, lados: 14 }); // ábside
  cubierta(p, 10.6, 3.4, 15.4, 0, 10, 0, MAT.heroe);
  // Contrafuertes de la nave y arbotantes sugeridos.
  for (const lado of [-1, 1]) {
    for (const z of [-5.5, -2, 2, 5.5]) {
      p.caja(1.1, 8.5, 1.4, lado * 5.4, z, MAT.heroe, { y: 1 });
      p.tubo(lado * 5.6, 8.6, z, lado * 3.4, 11.4, z, 0.32, MAT.heroe);
    }
  }
  // Fachada del Nacimiento (+x): portalada orgánica con pináculos y escultura.
  p.caja(1.6, 8, 9.6, 7.9, 0, MAT.piedraSagrada, { y: 1 });
  for (const z of [-3.4, 0, 3.4]) {
    p.caja(0.5, 4.6, 1.7, 8.8, z, MAT.hueco, { y: 1 });
    p.esfera(0.95, 8.9, 6.6, z, MAT.heroe, [0.55, 1.25, 0.9]);
    p.cono(0.65, 2.6, 8.2, z, MAT.ceramica, { y: 9, lados: 8 });
  }
  roseton(p, 8.75, 8.2, 0, 1.5, Math.PI / 2);
  // Fachada de la Pasión (-x): más angulosa, columnas inclinadas y huesos.
  p.caja(1.4, 8, 9.6, -7.9, 0, MAT.heroe, { y: 1 });
  for (const z of [-3.8, -1.9, 0, 1.9, 3.8]) {
    p.tubo(-9.6, 1, z, -8.5, 8.6, z, 0.42, MAT.piedraSagrada);
  }
  p.caja(0.4, 1.1, 10.4, -8.9, 0, MAT.piedraSagrada, { y: 8.6 });
  roseton(p, -8.65, 6.4, 0, 1.3, -Math.PI / 2);
  // Fachada de la Gloria (+z): pórtico con columnas y escalinata.
  for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) {
    p.cilindro(0.42, 0.55, 6.5, x, 8.4, MAT.piedraSagrada, { y: 1, lados: 10 });
  }
  p.caja(9.6, 1.2, 1.6, 0, 8.4, MAT.piedraSagrada, { y: 7.5 });
  p.caja(11, 0.5, 3.4, 0, 9.6, MAT.acera, { y: 0.5 });
  // Ocho torres campanario diferenciadas por fachada: Pasión (-x) más alta y
  // sobria, Nacimiento (+x) con pináculos de cerámica, Gloria (+z) menor.
  const torres = [
    [-7, -4.5, 26, MAT.piedraOscura], [-7, 4.5, 26, MAT.piedraOscura],
    [7, -4.5, 23, MAT.ceramica], [7, 4.5, 23, MAT.ceramica],
    [-3.5, -6.5, 19, MAT.piedraSagrada], [3.5, -6.5, 19, MAT.ceramica],
    [-3.5, 6.5, 21, MAT.piedraSagrada], [3.5, 6.5, 21, MAT.piedraSagrada],
  ];
  for (const [x, z, h, remate] of torres) campanario(p, x, z, h, 1.55, { y: 1, mat: MAT.piedraSagrada, remate });
  // Cuatro torres de los evangelistas y la central de Jesucristo con cruz.
  for (const [x, z] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]]) {
    campanario(p, x, z, 24, 1.25, { y: 6, mat: MAT.piedraSagrada, remate: MAT.ceramica });
  }
  p.cilindro(1.7, 2.7, 27, 0, 0, MAT.piedraSagrada, { y: 6, lados: 12 });
  p.cilindro(2.15, 2.15, 0.7, 0, 0, MAT.heroe, { y: 24, lados: 12 });
  p.cono(2.05, 5.5, 0, 0, MAT.heroe, { y: 33, lados: 12 });
  cruz(p, 0, 38.3, 0, 1.25);
  // Grúa de obra en terracota, legible como grúa: mástil, pluma,
  // contrapluma con contrapeso, cabina y carga colgando.
  p.caja(0.4, 26, 0.4, -10.5, -8, MAT.carrilBici, { y: 1 });
  p.caja(11, 0.34, 0.34, -5.6, -8, MAT.carrilBici, { y: 26.4 });
  p.caja(3.4, 0.34, 0.34, -12.4, -8, MAT.carrilBici, { y: 26.4 });
  p.caja(1.1, 1.6, 0.9, -13.9, -8, MAT.hierro, { y: 24.9 });
  p.caja(1, 1, 1, -10.5, -7.2, MAT.hueco, { y: 25.2 });
  p.tubo(-10.5, 28.2, -8, -1, 26.6, -8, 0.08, MAT.carrilBici);
  p.tubo(-10.5, 28.2, -8, -13.8, 26.6, -8, 0.08, MAT.carrilBici);
  p.tubo(-1.6, 26.4, -8, -1.6, 20, -8, 0.07, MAT.hierro);
  p.caja(1.1, 1.1, 1.1, -1.6, -8, MAT.heroe, { y: 18.9 });
  p.construir(g);
  return { nombre: 'Sagrada Família', dato: 'La obra de Gaudí y el perfil más alto de la ciudad; aquí manda en la jerarquía del diorama.', grupo: g, etiqueta: new THREE.Vector3(42, 41, -38) };
}

function glories(escena) {
  const g = grupo(escena, 80, -6);
  const p = new Piezas();
  // Podio y base. Material: hormigón y cristal.
  p.cilindro(8.5, 9.5, 1, 0, 0, MAT.acera, { lados: 28 });
  p.cilindro(6.9, 7.6, 2.2, 0, 0, MAT.heroeClaro, { y: 1, lados: 28 });
  // Perfil bala por lathe, más fiel: panza baja y cierre suave arriba.
  const radio = (t) => Math.max(0.02,
    6.3 * Math.pow(1 - Math.pow(t, 2.6), 0.42)
    * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08))));
  const perfil = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    perfil.push(new THREE.Vector2(radio(t), t * 36));
  }
  const geo = new THREE.LatheGeometry(perfil, 36);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i)); // degradado entero en altura
  p.add(geo, MAT.cristalGlories, { y: 3.2 });
  // Piel de lamas: anillos horizontales y montantes verticales por tramos.
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    p.toro(radio(t) + 0.05, 0.06, 0, 3.2 + t * 36, 0, MAT.lamaAzul, { rx: Math.PI / 2, seg: 36 });
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    for (let tramo = 0; tramo < 3; tramo++) {
      const t0 = tramo / 3;
      const t1 = (tramo + 1) / 3;
      p.tubo(
        Math.sin(a) * (radio(t0) + 0.08), 3.2 + t0 * 36, Math.cos(a) * (radio(t0) + 0.08),
        Math.sin(a) * (radio(t1) + 0.08), 3.2 + t1 * 36, Math.cos(a) * (radio(t1) + 0.08),
        0.07, MAT.lamaAzul,
      );
    }
  }
  p.esfera(0.85, 0, 39.2, 0, MAT.cristalGlories, [1, 1.35, 1]); // coronación ojival cerrada
  p.construir(g);
  return { nombre: 'Torre Glòries', dato: 'La bala de cristal de Jean Nouvel junto a la Diagonal; de noche se ilumina de colores.', grupo: g, etiqueta: new THREE.Vector3(80, 41.5, -6) };
}

function hotelW(escena) {
  const g = grupo(escena, 8, 66, 0.5);
  const p = new Piezas();
  // Podio en dos niveles sobre el muelle, con terraza. Material: hormigón claro.
  p.caja(20, 2.2, 13, 0, 0, MAT.acera);
  p.caja(16, 1.6, 10.5, 0, 0, MAT.blanco, { y: 2.2 });
  p.caja(7, 0.35, 4.5, 4.5, 2.5, MAT.cristalClaro, { y: 3.8 }); // lámina de la piscina
  ventanas(p, -7, 7, 2.6, 1, 1, 5.32, 1.1, 1.1);
  // Vela curva extruida. Material: cristal con reflejo.
  const forma = new THREE.Shape();
  forma.moveTo(-6, 0);
  forma.quadraticCurveTo(-9.2, 14, -0.6, 26.5);
  forma.quadraticCurveTo(3.2, 17, 5.4, 0);
  forma.closePath();
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 5.5, bevelEnabled: false, curveSegments: 24 });
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  p.add(geo, MAT.cristalW, { y: 3.8, z: -2.75 });
  // Costillas verticales siguiendo la curva, en ambas caras de la vela.
  for (const zc of [-2.85, 2.85]) {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const xBase = -5.4 + t * 10.2;
      const xCima = -1.2 + (t - 0.42) * 3.2;
      const curva = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(xBase, 3.8, zc),
        new THREE.Vector3(xBase - 1.1, 18, zc),
        new THREE.Vector3(xCima, 3.8 + 25.4 - Math.abs(t - 0.42) * 7, zc),
      );
      p.add(new THREE.TubeGeometry(curva, 14, 0.13, 5), MAT.blanco);
    }
    // Bandas horizontales de plantas, recortadas a la anchura de la vela.
    for (let f = 1; f <= 7; f++) {
      const y = 3.8 + f * 3.4;
      const ancho = 11.4 - f * 0.85;
      p.caja(ancho, 0.22, 0.18, -0.4 - f * 0.18, zc, MAT.blanco, { y });
    }
  }
  p.construir(g);
  return { nombre: 'Hotel W', dato: 'La vela de cristal al final del espigón, sobre el mar.', grupo: g, etiqueta: new THREE.Vector3(8, 32, 66) };
}

// Palmera: tronco curvo por tramos y copa de hojas arqueadas.
function palmera(p, x, z, h = 6.5) {
  let px = x;
  let py = 0.8;
  for (let i = 0; i < 4; i++) {
    const nx = px + 0.22;
    const ny = py + h / 4;
    p.tubo(px, py, z, nx, ny, z, 0.24 - i * 0.035, MAT.tronco);
    px = nx; py = ny;
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    p.tubo(px, py, z, px + Math.sin(a) * 2.3, py + 0.9, z + Math.cos(a) * 2.3, 0.13, MAT.palmera);
    p.tubo(px + Math.sin(a) * 2.3, py + 0.9, z + Math.cos(a) * 2.3,
      px + Math.sin(a) * 3.4, py + 0.1, z + Math.cos(a) * 3.4, 0.09, MAT.palmera);
  }
  p.esfera(0.42, px, py - 0.15, z, MAT.tronco);
}

// Farola clásica: fuste, brazo y globo. Fase 4: punto de luz nocturno.
function farola(p, x, z, ry = 0) {
  p.cilindro(0.34, 0.48, 0.7, x, z, MAT.hierro, { y: 0.8, lados: 8 });
  p.cilindro(0.11, 0.17, 4.6, x, z, MAT.hierro, { y: 1.5, lados: 8 });
  p.esfera(0.42, x + Math.sin(ry) * 0.9, 6.45, z + Math.cos(ry) * 0.9, MAT.blanco);
  p.tubo(x, 6.1, z, x + Math.sin(ry) * 0.9, 6.35, z + Math.cos(ry) * 0.9, 0.08, MAT.hierro);
}

function arc(escena) {
  const g = grupo(escena, 38, 18);
  const p = new Piezas();
  // Plataforma y paseo alineado hacia la Ciutadella. Material: piedra y panot.
  p.caja(15, 0.8, 9, 0, 0, MAT.acera);
  p.caja(7, 0.5, 17, 0, 8.5, MAT.acera, { y: 0 });
  // Pilares esbeltos con pilastras y vano real entre ellos. Ladrillo visto.
  for (const lado of [-1, 1]) {
    p.caja(2.6, 12, 3.8, lado * 4.4, 0, MAT.ladrillo, { y: 0.8 });
    p.caja(3.3, 1.1, 4.5, lado * 4.4, 0, MAT.piedraClara, { y: 0.8 }); // zócalo
    p.caja(3.3, 0.8, 4.5, lado * 4.4, 0, MAT.piedraClara, { y: 12 }); // capitel
    for (const dz of [-1.95, 1.95]) {
      p.caja(0.8, 10.4, 0.35, lado * 4.4, dz, MAT.heroe, { y: 1.9 });
      p.caja(0.85, 1.9, 0.16, lado * 4.4, dz + Math.sign(dz) * 0.2, MAT.hueco, { y: 5.2 });
      p.caja(0.85, 1.9, 0.16, lado * 4.4, dz + Math.sign(dz) * 0.2, MAT.hueco, { y: 9 });
    }
  }
  // Arco de medio punto recogido dentro de la fachada, sin cúpula encima.
  p.toro(4.4, 1.35, 0, 12.6, 0, MAT.ladrillo, { arco: Math.PI, seg: 30 });
  p.toro(3.3, 0.4, 0, 12.6, 1.75, MAT.piedraClara, { arco: Math.PI, seg: 26 });
  p.toro(3.3, 0.4, 0, 12.6, -1.75, MAT.piedraClara, { arco: Math.PI, seg: 26 });
  p.caja(1.4, 2.4, 4.1, 0, 0, MAT.piedraClara, { y: 15.4 }); // clave
  // Friso plano con paneles, cornisa y remates de esquina: coronación plana.
  p.caja(12.6, 2.3, 4, 0, 0, MAT.ladrillo, { y: 15.6 });
  for (const dz of [-2.06, 2.06]) {
    for (let i = -3; i <= 3; i++) {
      p.caja(1.25, 1.55, 0.16, i * 1.7, dz, MAT.heroe, { y: 15.95 });
    }
  }
  p.caja(13.4, 0.7, 4.7, 0, 0, MAT.piedraClara, { y: 17.9 });
  for (const lado of [-1, 1]) {
    p.caja(1.2, 1.5, 1.2, lado * 5.7, 0, MAT.piedraClara, { y: 18.6 });
    p.esfera(0.62, lado * 5.7, 20.4, 0, MAT.ceramica);
  }
  // Palmeras y farolas del paseo, apartadas del eje para no tapar el vano.
  for (const z of [4, 7.5, 11]) {
    palmera(p, -3.6, z, 5.8);
    palmera(p, 3.6, z + 2, 5.8);
    farola(p, -2.6, z + 2, Math.PI / 2);
    farola(p, 2.6, z, -Math.PI / 2);
  }
  p.construir(g);
  return { nombre: 'Arc de Triomf', dato: 'Puerta de la Exposición Universal de 1888, de ladrillo visto, al final de su paseo.', grupo: g, etiqueta: new THREE.Vector3(38, 21.5, 18) };
}

function batllo(escena) {
  // Manzana este del Passeig de Gràcia, fachada mirando al paseo (-x mundial),
  // entre medianeras: los vecinos pegados evitan el cubo exento.
  const g = grupo(escena, -15.7, -7, -Math.PI / 2);
  const p = new Piezas();
  for (const lado of [-1, 1]) {
    p.caja(6.4, 9.6, 6.6, lado * 7.45, -0.2, MAT.heroe);
    ventanas(p, lado * 7.45 - 2.2, lado * 7.45 + 2.2, 1.6, 4, 2.05, 3.16, 0.95, 1.5);
    p.caja(6.7, 0.45, 6.9, lado * 7.45, -0.2, MAT.piedraClara, { y: 9.6 });
  }
  // Cuerpo y fachada ondulada marcada. Material: trencadís de colores.
  p.caja(8.5, 11, 7, 0, 0, MAT.ceramica);
  fachadaOndulada(p, 8.5, 11, 0, 0, 3.55, MAT.ceramica, 0.85, 2.6, 7);
  // Planta noble ósea: tribuna de cristal con columnas de hueso delante.
  fachadaOndulada(p, 6.6, 3.2, 0, 2.1, 4.0, MAT.hueco, 0.7, 2.2);
  for (const x of [-3.1, -1.55, 0, 1.55, 3.1]) {
    p.tubo(x, 2.1, 4.75, x * 0.92, 5.3, 4.6, 0.3, MAT.piedraClara);
    p.esfera(0.42, x, 2.25, 4.75, MAT.piedraClara, [1, 0.8, 1]);
  }
  p.caja(7, 0.45, 1.2, 0, 3.9, MAT.piedraClara, { y: 1.9 });
  // Balcones-máscara oscuros y grandes, con ventanal detrás.
  for (let f = 0; f < 3; f++) {
    const y = 6.1 + f * 1.8;
    for (const x of [-3.1, -1.05, 1.05, 3.1]) {
      p.caja(1.05, 1.5, 0.18, x, 4.15, MAT.hueco, { y: y - 0.45 });
      p.esfera(0.95, x, y, 4.45, MAT.hierro, [1.25, 0.78, 0.55]);
    }
  }
  ventanas(p, -3.4, 3.4, 0.55, 1, 1, 3.95, 1.1, 1.5);
  // Tejado como lomo de dragón: masa arqueada de escamas verde-azuladas
  // sobre la fachada, cresta curva y torreta integrada en un extremo.
  for (let i = 0; i <= 8; i++) {
    const x = -3.9 + i * 0.98;
    const y = 11.25 + Math.sin((i / 8) * Math.PI) * 1.05;
    p.esfera(1.55, x, y, 0.7, MAT.tejadoBatllo, [0.95, 0.72, 1.85]);
  }
  const cresta = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.3, 12.1, 2.2), new THREE.Vector3(-1.6, 13.5, 2.5),
    new THREE.Vector3(1.4, 13.2, 2.5), new THREE.Vector3(4.3, 12, 2.1),
  ]);
  p.add(new THREE.TubeGeometry(cresta, 20, 0.34, 7), MAT.ceramica);
  p.cilindro(0.85, 1.1, 3.6, -3.6, 1.6, MAT.ceramica, { y: 11, lados: 12 });
  p.cono(1.15, 1.9, -3.6, 1.6, MAT.tejadoBatllo, { y: 14.6, lados: 12 });
  cruz(p, -3.6, 16.3, 1.6, 1.0);
  p.construir(g);
  return { nombre: 'Casa Batlló', dato: 'Gaudí en el Passeig de Gràcia: fachada ondulada de trencadís y tejado como lomo de dragón.', grupo: g, etiqueta: new THREE.Vector3(-15.7, 19.5, -7) };
}

function pedrera(escena) {
  // Manzana noroeste del Passeig de Gràcia, fachada ondulada mirando al paseo
  // (+x mundial) y fuera de la Diagonal, que cruza más al sur. Vecino pegado
  // al sur para que no se lea como prisma aislado.
  const g = grupo(escena, -36.4, -44, Math.PI / 2);
  const p = new Piezas();
  p.caja(6.4, 9.4, 9.4, -10.2, -0.3, MAT.heroe);
  ventanas(p, -12.4, -8, 1.6, 4, 2.05, 4.46, 0.95, 1.5);
  p.caja(6.7, 0.45, 9.7, -10.2, -0.3, MAT.piedraPedrera, { y: 9.4 });
  // Cuerpo y fachadas onduladas de las dos calles. Material: piedra caliza.
  p.caja(14, 10, 10, 0, 0, MAT.piedraPedrera);
  fachadaOndulada(p, 14, 10, 0, 0, 5.05, MAT.piedraPedrera, 0.95, 3.6, 5.5);
  const lateral = new THREE.PlaneGeometry(10, 10, 30, 6);
  const pos = lateral.attributes.position;
  const uvL = lateral.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    pos.setZ(i, Math.sin((pos.getX(i) / 10) * Math.PI * 3.4) * 0.75);
    uvL.setXY(i, (pos.getX(i) + 5) / 5.5, (pos.getY(i) + 5) / 5.5);
  }
  lateral.computeVertexNormals();
  p.add(lateral, MAT.piedraPedrera, { x: 7.05, y: 5, ry: Math.PI / 2 });
  // Esquina curva de piedra entre las dos fachadas.
  p.cilindro(1.7, 1.7, 10, 6.6, 4.6, MAT.piedraPedrera, { lados: 14 });
  // Balcones de forja oscura siguiendo la onda, con ventanal detrás.
  for (let f = 0; f < 4; f++) {
    const y = 2.1 + f * 2.05;
    for (let i = 0; i < 7; i++) {
      const x = -5.7 + i * 1.9;
      const z = 5.85 + Math.sin((x / 14) * Math.PI * 3.6) * 0.95;
      p.caja(1.05, 1.6, 0.18, x, z - 0.55, MAT.hueco, { y: y - 0.15 });
      p.caja(1.55, 0.16, 0.75, x, z - 0.2, MAT.hierro, { y: y - 0.2 });
      p.caja(1.55, 0.75, 0.12, x, z + 0.18, MAT.hierro, { y: y - 0.05 });
      p.toro(0.72, 0.11, x, y + 0.68, z + 0.1, MAT.hierro, { arco: Math.PI, rz: Math.PI, seg: 14 });
    }
  }
  ventanas(p, -6, 6, 0.5, 1, 1, 5.6, 1.2, 1.4);
  // Azotea: patio, chimeneas helicoidales escultóricas y salidas de escalera,
  // todo en piedra crema, sin puntas de teja.
  p.caja(5.4, 0.5, 4.4, 0, 0, MAT.oscuro, { y: 10 });
  p.toro(2.5, 0.32, 0, 10.45, 0, MAT.heroe, { rx: Math.PI / 2, seg: 24 });
  const chimenea = (x, z, h) => {
    const pasos = 6;
    for (let i = 0; i < pasos; i++) {
      const t = i / pasos;
      p.caja(1.3 - t * 0.5, h / pasos + 0.06, 1.3 - t * 0.5, x, z, MAT.piedraPedrera,
        { y: 10 + t * h, ry: t * 1.5 });
    }
    p.esfera(0.58, x, 10 + h + 0.35, z, MAT.piedraPedrera, [1, 1.25, 1]);
  };
  chimenea(-5.2, -3, 3.6);
  chimenea(-2.1, 3.5, 3.1);
  chimenea(1.6, -3.5, 3.9);
  chimenea(4.7, 3.1, 3.3);
  chimenea(5.8, -1.2, 2.8);
  for (const [x, z] of [[-4.4, 3.4], [3.9, -3.6]]) {
    p.cilindro(1.05, 1.3, 3.4, x, z, MAT.piedraPedrera, { y: 10, lados: 10 });
    p.esfera(1.15, x, 13.7, z, MAT.piedraPedrera, [1, 0.75, 1]);
  }
  p.construir(g);
  return { nombre: 'La Pedrera', dato: 'La Casa Milà de Gaudí: piedra ondulada y azotea de chimeneas helicoidales.', grupo: g, etiqueta: new THREE.Vector3(-36.4, 16, -44) };
}

function iglesiaGotica(p, { ancho, largo, alto, torres, cimborrio }) {
  p.caja(ancho + 5, 0.8, largo + 3, 0, 0, MAT.acera);
  p.caja(ancho, alto, largo, 0, 0, MAT.piedra, { y: 0.8 });
  p.caja(ancho + 2.6, alto * 0.62, largo - 1.5, 0, 0, MAT.piedra, { y: 0.8 }); // naves laterales
  // Cubierta plana de piedra, como el gótico catalán: nada de teja naranja.
  p.caja(ancho + 0.9, 0.65, largo + 0.7, 0, 0, MAT.piedraOscura, { y: alto + 0.8 });
  p.caja(ancho - 1.6, 1.5, largo - 3.4, 0, -0.6, MAT.piedra, { y: alto + 1.45 }); // nave alta
  p.cilindro(ancho * 0.42, ancho * 0.42, alto * 0.9, 0, -largo / 2 - 0.8, MAT.piedra, { y: 0.8, lados: 12 }); // ábside
  // Contrafuertes y arbotantes en ambos lados.
  for (const lado of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = -largo / 2 + 2 + i * ((largo - 4) / 3);
      p.caja(1.15, alto * 0.78, 1.5, lado * (ancho / 2 + 1.7), z, MAT.piedra, { y: 0.8 });
      p.cono(0.55, 1.7, lado * (ancho / 2 + 1.7), z, MAT.piedra, { y: 0.8 + alto * 0.78, lados: 6 });
      p.tubo(lado * (ancho / 2 + 1.7), alto * 0.82, z, lado * (ancho / 2 - 0.4), alto + 0.6, z, 0.3, MAT.piedra);
    }
  }
  // Fachada principal (+z): portal apuntado, rosetón y pináculos.
  p.caja(2.6, 4.6, 0.5, 0, largo / 2 + 0.15, MAT.hueco, { y: 0.8 });
  p.toro(1.55, 0.34, 0, 5.4, largo / 2 + 0.35, MAT.piedra, { arco: Math.PI, seg: 18 });
  roseton(p, 0, alto * 0.78, largo / 2 + 0.12, ancho * 0.21);
  for (const lado of [-1, 1]) {
    p.cono(0.5, 2.4, lado * (ancho / 2 - 0.3), largo / 2, MAT.piedra, { y: alto + 0.8, lados: 6 });
  }
  if (cimborrio) {
    // Aguja calada de la Catedral sobre el crucero, sin conos laterales.
    p.cilindro(1.9, 2.4, 8.5, 0, 1.5, MAT.piedra, { y: alto, lados: 8 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      p.cono(0.32, 1.6, Math.sin(a) * 2.15, 1.5 + Math.cos(a) * 2.15, MAT.piedra, { y: alto + 7.6, lados: 6 });
      p.caja(0.55, 3.4, 0.18, Math.sin(a) * 2.02, 1.5 + Math.cos(a) * 2.02, MAT.hueco,
        { y: alto + 3.4, ry: a });
    }
    p.cono(2.15, 6.8, 0, 1.5, MAT.piedra, { y: alto + 8.5, lados: 8 });
    cruz(p, 0, alto + 15.1, 1.5, 0.8);
  }
  // Torres octogonales sin chapitel, como las reales de ambas iglesias.
  for (const [x, z, h, r] of torres) {
    campanario(p, x, z, h, r, { y: 0.8, lados: 8, mat: MAT.piedra, remate: MAT.piedra, cono: false });
  }
}

function catedral(escena) {
  const g = grupo(escena, -4, 24, -0.25);
  const p = new Piezas();
  iglesiaGotica(p, {
    ancho: 9, largo: 14, alto: 10, cimborrio: true,
    torres: [[-4.4, 6.4, 16.5, 1.75], [4.4, 6.4, 16.5, 1.75]],
  });
  p.construir(g);
  return { nombre: 'Catedral', dato: 'La catedral gótica en el corazón de la Ciutat Vella.', grupo: g, etiqueta: new THREE.Vector3(-4, 27.5, 24) };
}

function santaMaria(escena) {
  const g = grupo(escena, 25, 35, 0.35);
  const p = new Piezas();
  iglesiaGotica(p, {
    ancho: 10, largo: 13, alto: 10.5, cimborrio: false,
    torres: [[-4.6, 5.6, 18, 2.05], [4.6, 5.6, 15.5, 1.8]],
  });
  p.construir(g);
  return { nombre: 'Santa Maria del Mar', dato: 'El gótico catalán del Born, con sus campanarios octogonales.', grupo: g, etiqueta: new THREE.Vector3(25, 21.5, 35) };
}

function palau(escena) {
  const g = grupo(escena, 14, 9, -0.3);
  const p = new Piezas();
  // Cuerpo de ladrillo rojo con arquerías y columnas cerámicas policromas.
  p.caja(10, 10, 9, 0, 0, MAT.ladrillo);
  p.caja(10.7, 0.9, 9.7, 0, 0, MAT.ceramicaPalau, { y: 10 });
  p.caja(11.1, 0.5, 10.1, 0, 0, MAT.piedraClara, { y: 10.9 });
  for (let f = 0; f < 2; f++) {
    const y = 2.6 + f * 3.6;
    for (let i = 0; i < 5; i++) {
      const x = -3.6 + i * 1.8;
      p.caja(1.05, 2.5, 0.2, x, 4.56, MAT.hueco, { y });
      p.toro(0.62, 0.16, x, y + 2.5, 4.62, MAT.ceramicaPalau, { arco: Math.PI, seg: 14 });
      p.cilindro(0.22, 0.22, 2.5, x - 0.72, 4.62, MAT.ceramicaPalau, { y, lados: 8 });
    }
  }
  // Gran cristalera semicircular de vidrieras con parteluces.
  p.disco(3, 0.5, 6.2, 4.58, MAT.vidriera, { inicio: 0, arco: Math.PI });
  p.caja(6, 6.2, 0.18, 0.5, 4.52, MAT.vidriera, { y: 0 });
  for (let i = -2; i <= 2; i++) {
    p.caja(0.18, 6.4, 0.14, 0.5 + i * 1.25, 4.66, MAT.hierro, { y: 0 });
  }
  p.toro(3, 0.22, 0.5, 6.2, 4.66, MAT.ceramicaPalau, { arco: Math.PI, seg: 22 });
  // Columna esquinera escultórica con cerámica, sin bola encima.
  p.cilindro(1.25, 1.5, 11.4, -5, 4.5, MAT.ceramicaPalau, { lados: 14 });
  for (let i = 0; i < 5; i++) {
    p.esfera(0.55, -5 + Math.sin(i * 2.2) * 0.95, 2.2 + i * 2.1, 4.5 + Math.cos(i * 2.2) * 0.95,
      i % 2 ? MAT.ceramicaPalau : MAT.dorado, [1, 1.3, 1]);
  }
  p.cilindro(1.45, 1.25, 0.7, -5, 4.5, MAT.piedraClara, { y: 11.4, lados: 14 });
  // Cúpula invertida de vidrieras hundida en la cubierta, visible desde arriba.
  p.toro(3.1, 0.35, 0.5, 11.35, 0, MAT.ceramicaPalau, { rx: Math.PI / 2, seg: 26 });
  p.esfera(3, 0.5, 10.9, 0, MAT.vidriera, [1, 0.42, 1]);
  p.esfera(0.85, 0.5, 11.15, 0, MAT.dorado, [1, 0.5, 1]); // sol central
  p.construir(g);
  return { nombre: 'Palau de la Música', dato: 'Domènech i Montaner: ladrillo, cerámica y la cúpula invertida de vidrieras.', grupo: g, etiqueta: new THREE.Vector3(14, 14.5, 9) };
}

function tibidabo(escena) {
  const g = grupo(escena, -52, -70);
  g.position.y = 19; // cima de la colina
  const p = new Piezas();
  // Cripta con arquería y templo encima. Material: piedra clara.
  p.caja(11.5, 4.6, 8.5, 0, 0, MAT.piedra);
  for (let i = 0; i < 5; i++) {
    const x = -4 + i * 2;
    p.caja(1.15, 2.9, 0.25, x, 4.32, MAT.hueco, { y: 0.5 });
    p.toro(0.68, 0.17, x, 3.4, 4.4, MAT.piedraClara, { arco: Math.PI, seg: 14 });
  }
  p.caja(9, 4.2, 7, 0, 0, MAT.piedra, { y: 4.6 });
  cubierta(p, 9.6, 2.6, 7.6, 0, 8.8, 0, MAT.piedraOscura);
  ventanas(p, -3.4, 3.4, 5.6, 1, 1, 3.56, 0.8, 2.1);
  roseton(p, 0, 7.6, 3.58, 1.05);
  // Torre central con el Cristo de brazos abiertos y torres laterales.
  campanario(p, 0, -0.6, 12.5, 1.75, { y: 6.5, lados: 8, mat: MAT.piedra, remate: MAT.piedra });
  p.caja(0.7, 3.2, 0.7, 0, -0.6, MAT.blanco, { y: 21.6 });
  p.caja(3.4, 0.5, 0.5, 0, -0.6, MAT.blanco, { y: 23.6 });
  p.esfera(0.52, 0, 25.2, -0.6, MAT.blanco);
  campanario(p, -4.6, 2.6, 8, 1.25, { y: 6.5, lados: 8, mat: MAT.piedra, remate: MAT.piedra });
  campanario(p, 4.6, 2.6, 8, 1.25, { y: 6.5, lados: 8, mat: MAT.piedra, remate: MAT.piedra });
  p.construir(g);
  return { nombre: 'Tibidabo', dato: 'El templo expiatorio sobre la sierra de Collserola, al fondo del diorama.', grupo: g, etiqueta: new THREE.Vector3(-52, 46, -70) };
}

function collserola(escena) {
  const g = grupo(escena, -84, -70);
  g.position.y = 12;
  const p = new Piezas();
  // Fuste continuo de hormigón con plataformas anulares, sin tirantes.
  p.cilindro(3.4, 4.4, 1.4, 0, 0, MAT.acera, { lados: 18 });
  p.cilindro(0.85, 2.1, 30, 0, 0, MAT.piedra, { y: 1.4, lados: 14 });
  p.cilindro(4.1, 3.4, 1.9, 0, 0, MAT.piedra, { y: 20.8, lados: 18 });
  p.cilindro(4.18, 4.18, 0.6, 0, 0, MAT.cristalOscuro, { y: 21.5, lados: 18 });
  p.cilindro(2.7, 2.2, 1.4, 0, 0, MAT.piedra, { y: 25.4, lados: 16 });
  p.cilindro(2.76, 2.76, 0.45, 0, 0, MAT.cristalOscuro, { y: 26, lados: 16 });
  p.cilindro(0.14, 0.32, 8, 0, 0, MAT.hierro, { y: 31.4, lados: 6 });
  p.construir(g);
  return { nombre: 'Torre de Collserola', dato: 'La torre de comunicaciones de Norman Foster, sobre la sierra.', grupo: g, etiqueta: new THREE.Vector3(-84, 52.5, -70) };
}

function montjuic(escena) {
  const g = grupo(escena, -92, 28);
  g.position.y = 11; // cima de la colina
  const p = new Piezas();
  // Talud de piedra que asienta la fortaleza en la ladera, sin flotar.
  p.caja(22, 2.4, 16.5, 0, 0, MAT.piedraOscura, { y: -2.2 });
  // Foso sugerido y murallas bajas con baluartes en las esquinas.
  p.caja(20.5, 0.5, 2.2, 0, -8.6, MAT.oscuro);
  p.caja(20.5, 0.5, 2.2, 0, 8.6, MAT.oscuro);
  p.caja(2.2, 0.5, 15, -9.6, 0, MAT.oscuro);
  p.caja(2.2, 0.5, 15, 9.6, 0, MAT.oscuro);
  p.caja(16, 3.4, 12, 0, 0, MAT.piedra);
  p.caja(16.8, 0.7, 12.8, 0, 0, MAT.piedra, { y: 3.4 });
  for (const [x, z] of [[-8, -6], [8, -6], [-8, 6], [8, 6]]) {
    p.caja(3.6, 4.2, 3.6, x, z, MAT.piedra, { ry: Math.PI / 4 });
    p.caja(2.6, 0.6, 2.6, x, z, MAT.piedraOscura, { y: 4.2, ry: Math.PI / 4 });
  }
  // Patio de armas y edificios interiores bajos con cubierta de piedra.
  p.caja(11, 0.5, 7.5, 0, 0, MAT.acera, { y: 3.4 });
  p.caja(8.5, 2.6, 3.4, -1, -3.4, MAT.piedra, { y: 3.9 });
  cubierta(p, 3.9, 1.2, 8.9, -1, 6.5, -3.4, MAT.piedraOscura);
  ventanas(p, -4.4, 2.4, 4.6, 1, 1, -1.62, 0.75, 1.25);
  p.caja(4.6, 2.2, 3, 4.2, 2.8, MAT.piedra, { y: 3.9 });
  p.caja(5, 0.5, 3.4, 4.2, 2.8, MAT.piedraOscura, { y: 6.1 });
  p.caja(1.5, 2.4, 0.4, 0, 6.1, MAT.hueco, { y: 0 }); // puerta
  // Mástil y bandera.
  p.cilindro(0.1, 0.14, 7, -3.5, 1.5, MAT.hierro, { y: 3.9, lados: 6 });
  p.caja(2.7, 1.55, 0.12, -2.05, 1.5, MAT.bandera, { y: 9.2 });
  p.construir(g);
  return { nombre: 'Castillo de Montjuïc', dato: 'La fortaleza sobre la colina, mirando al puerto.', grupo: g, etiqueta: new THREE.Vector3(-92, 22.5, 28) };
}

function colon(escena) {
  const g = grupo(escena, -24, 46);
  const p = new Piezas();
  // Plaza circular en tierra firme sobre el muelle.
  p.cilindro(6.8, 7.2, 0.5, 0, 0, MAT.acera, { lados: 22 });
  // Basamento escalonado con leones sugeridos en las esquinas. Material: piedra y bronce.
  p.cilindro(4.4, 5, 1.1, 0, 0, MAT.acera, { lados: 18 });
  p.cilindro(3.3, 3.9, 1.5, 0, 0, MAT.piedraClara, { y: 1.1, lados: 8 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const x = Math.sin(a) * 3.9;
    const z = Math.cos(a) * 3.9;
    p.caja(1.7, 0.95, 0.85, x, z, MAT.dorado, { y: 1.1, ry: a });
    p.esfera(0.52, x + Math.sin(a) * 0.95, 2.15, z + Math.cos(a) * 0.95, MAT.dorado, [1, 0.95, 1]);
  }
  // Columna estriada: fuste y estrías verticales alrededor.
  p.cilindro(0.82, 1.2, 14.5, 0, 0, MAT.piedraClara, { y: 2.6, lados: 18 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    p.tubo(Math.sin(a) * 1.14, 2.7, Math.cos(a) * 1.14, Math.sin(a) * 0.8, 17, Math.cos(a) * 0.8, 0.09, MAT.piedraClara);
  }
  p.cilindro(1.55, 1.1, 1.1, 0, 0, MAT.piedraClara, { y: 17.1, lados: 14 }); // capitel
  p.cilindro(1.7, 1.7, 0.55, 0, 0, MAT.piedraClara, { y: 18.2, lados: 14 });
  // Estatua simplificada señalando al mar.
  p.caja(1.35, 3.7, 1.35, 0, 0, MAT.dorado, { y: 18.75 });
  p.esfera(0.62, 0, 22.85, 0, MAT.dorado);
  p.tubo(0.55, 21.9, 0, 3.4, 21.1, 0, 0.3, MAT.dorado);
  p.tubo(-0.55, 21.9, 0, -1.9, 20.1, 0, 0.3, MAT.dorado);
  p.construir(g);
  return { nombre: 'Colón', dato: 'El monumento al final de la Rambla, junto al puerto.', grupo: g, etiqueta: new THREE.Vector3(-24, 24.5, 46) };
}

function torreOficinas(p, x, mat, estructura, grosor = 0.2) {
  // Material: cristal con retícula fina; la geometría marca plantas y montantes.
  p.caja(8, 30, 8, x, 0, mat);
  for (let f = 1; f < 20; f++) {
    const y = f * 1.5;
    p.caja(8.18, 0.17, 8.18, x, 0, estructura, { y });
  }
  for (const dx of [-4.06, -2.7, -1.35, 0, 1.35, 2.7, 4.06]) {
    p.caja(grosor, 30, grosor, x + dx, 4.06, estructura);
    p.caja(grosor, 30, grosor, x + dx, -4.06, estructura);
    p.caja(grosor, 30, grosor, x - 4.06, dx, estructura);
    p.caja(grosor, 30, grosor, x + 4.06, dx, estructura);
  }
}

function mapfreArts(escena) {
  const g = grupo(escena, 80, 38);
  const p = new Piezas();
  // Podio común de las dos torres sobre la Vila Olímpica.
  p.caja(23, 0.8, 13, 0, 0, MAT.acera);
  p.caja(21, 1.7, 11, 0, 0, MAT.acera, { y: 0.8 });
  ventanas(p, -9.5, 9.5, 1.05, 1, 1, 5.56, 1.2, 1.15);
  torreOficinas(p, -6, MAT.cristalOscuro, MAT.hierro);
  torreOficinas(p, 6, MAT.cristalArts, MAT.blanco, 0.42); // exoesqueleto blanco visible
  // Diagonales del exoesqueleto de Arts en las caras del mar y de tierra.
  for (const dz of [-4.15, 4.15]) {
    for (let tramo = 0; tramo < 3; tramo++) {
      const y0 = tramo * 10;
      p.tubo(2.1, y0, dz, 9.9, y0 + 10, dz, 0.17, MAT.blanco);
      p.tubo(9.9, y0, dz, 2.1, y0 + 10, dz, 0.17, MAT.blanco);
    }
  }
  // Coronaciones distintas: Mapfre plana, Arts con estructura metálica abierta.
  p.caja(8.8, 1, 8.8, -6, 0, MAT.oscuro, { y: 30 });
  p.caja(3.4, 1.8, 3.4, -6, 0, MAT.hierro, { y: 31 });
  for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
    p.caja(0.42, 3.6, 0.42, 6 + dx, dz, MAT.blanco, { y: 30 });
  }
  p.caja(8.8, 0.45, 8.8, 6, 0, MAT.blanco, { y: 33.6 });
  p.tubo(2.2, 30.2, -4, 9.8, 33.6, -4, 0.16, MAT.blanco);
  p.tubo(9.8, 30.2, -4, 2.2, 33.6, -4, 0.16, MAT.blanco);
  p.tubo(2.2, 30.2, 4, 9.8, 33.6, 4, 0.16, MAT.blanco);
  p.tubo(9.8, 30.2, 4, 2.2, 33.6, 4, 0.16, MAT.blanco);
  p.construir(g);
  return { nombre: 'Torres Mapfre y Arts', dato: 'Las dos torres de la Vila Olímpica, junto a la playa.', grupo: g, etiqueta: new THREE.Vector3(80, 35.5, 38) };
}

function pez(escena) {
  // En el Port Olímpic, junto a Mapfre y Arts, sobre la playa.
  const g = grupo(escena, 58, 45.5, -0.35);
  const p = new Piezas();
  p.caja(15, 0.7, 7.5, 0, 0, MAT.acera);
  // Cuerpo arqueado de pez: masa ahusada de malla dorada semitransparente,
  // cabeza redondeada, cola en abanico y costillas de la malla.
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    const x = -5.6 + t * 10.4;
    const y = 6.4 + Math.sin(t * Math.PI * 0.92) * 3.4;
    const r = 1.15 + Math.sin(t * Math.PI) * 1.55;
    p.esfera(r, x, y, 0, MAT.mallaPez, [1.25, 1, 0.42]);
    p.toro(r * 0.98, 0.07, x, y, 0, MAT.dorado, { ry: Math.PI / 2, seg: 20 });
  }
  p.esfera(1.5, -6.6, 6.2, 0, MAT.mallaPez, [1, 1.05, 0.45]); // cabeza
  p.esfera(0.34, -7.3, 6.9, 0.62, MAT.hierro); // ojo
  // Cola en abanico vertical.
  const cola = new THREE.Shape();
  cola.moveTo(0, 0);
  cola.quadraticCurveTo(2.6, 2.9, 3.4, 3.6);
  cola.quadraticCurveTo(2.2, 0.6, 3.4, -2.2);
  cola.quadraticCurveTo(1.8, -1.4, 0, -0.9);
  cola.closePath();
  const geoCola = new THREE.ExtrudeGeometry(cola, { depth: 0.35, bevelEnabled: false, curveSegments: 12 });
  p.add(geoCola, MAT.mallaPez, { x: 4.6, y: 7.6, z: -0.18, rz: 0.35 });
  // Aleta dorsal como cresta fina sobre el lomo.
  const lomo = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.4, 8.6, 0), new THREE.Vector3(-1, 11.6, 0),
    new THREE.Vector3(3.4, 10.6, 0), new THREE.Vector3(5.4, 8.9, 0),
  ]);
  p.add(new THREE.TubeGeometry(lomo, 18, 0.16, 6), MAT.dorado);
  // Dos apoyos discretos hasta la plataforma.
  p.tubo(-3.4, 0.7, 0, -2.6, 5.6, 0, 0.3, MAT.hierro);
  p.tubo(3.2, 0.7, 0, 3.8, 6.4, 0, 0.3, MAT.hierro);
  p.construir(g, { proyectanExtra: [MAT.mallaPez] });
  return { nombre: 'Pez de Gehry', dato: 'La escultura dorada del Port Olímpic, de Frank Gehry.', grupo: g, etiqueta: new THREE.Vector3(58, 14, 45.5) };
}

export function construirHeroes(escena) {
  const hitos = [
    sagrada(escena), glories(escena), hotelW(escena), arc(escena),
    batllo(escena), pedrera(escena), catedral(escena), santaMaria(escena),
    palau(escena), tibidabo(escena), collserola(escena), montjuic(escena),
    colon(escena), mapfreArts(escena), pez(escena),
  ];
  for (const hito of hitos) {
    hito.grupo.traverse((obj) => { obj.userData.hito = hito; });
  }
  return hitos;
}

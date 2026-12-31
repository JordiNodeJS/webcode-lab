// Base del diorama y ciudad de relleno (fase 1).
// Coordenadas: x+ hacia el Besòs (Glòries), x- hacia el Llobregat (Montjuïc),
// z+ hacia el mar, z- hacia el interior (Tibidabo). Diorama comprimido:
// posiciones relativas reales, distancias acortadas.
import * as THREE from 'three';
import { MAT, mulberry32, caja, suelo, calle, distanciaSegmento } from './materiales.js';

export const ANCHO = 250;
export const FONDO = 180;

// Línea de costa (de oeste a este): el mar queda al sureste, en diagonal.
const COSTA = [
  [-125, 42], [-92, 56], [-55, 61], [-10, 58], [30, 52], [70, 44], [105, 37], [125, 33],
];

function base(escena) {
  // Plataforma fina: la ciudad apoya encima, nada levita.
  const plataforma = caja(escena, ANCHO, 3, FONDO, 0, 0, MAT.plataforma, { y: -3 });
  plataforma.castShadow = false;

  // Tierra: todo lo que queda al norte de la costa.
  suelo(escena, [[-125, -90], [125, -90], ...[...COSTA].reverse()], MAT.suelo, 0.03);
  // Mar: de la costa hacia el frente.
  suelo(escena, [...COSTA, [125, 90], [-125, 90]], MAT.mar, 0.05);
  // Dársena del puerto, recortada visualmente sobre la tierra.
  suelo(escena, [[-52, 40], [2, 44], [6, 60], [-30, 66], [-54, 58]], MAT.puerto, 0.06);

  // Playa y paseo marítimo siguiendo la costa (tramo de la Barceloneta al Besòs).
  for (let i = 3; i < COSTA.length - 1; i++) {
    const [x1, z1] = COSTA[i];
    const [x2, z2] = COSTA[i + 1];
    calle(escena, x1, z1 + 2.2, x2, z2 + 2.2, 5.5, MAT.arena, 0.08);
    calle(escena, x1, z1 - 2.4, x2, z2 - 2.4, 3.2, MAT.acera, 0.08);
  }
  // Muelles del puerto y espigón del Hotel W.
  caja(escena, 46, 0.7, 5, -28, 43, MAT.acera);
  caja(escena, 5, 0.7, 26, -46, 52, MAT.acera);
  caja(escena, 30, 0.7, 6, 8, 66, MAT.acera, { ry: 0.5 });
}

// Colina como semiesfera apoyada en el suelo: nunca sobresale bajo la plataforma.
function colina(escena, r, x, z, mat, escala) {
  const geo = new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, 0, z);
  m.scale.set(...escala);
  m.castShadow = true;
  m.receiveShadow = true;
  escena.add(m);
  return m;
}

function colinas(escena) {
  // Tibidabo al fondo, Montjuïc a un lado, dentro de la plataforma.
  colina(escena, 48, -52, -70, MAT.colinaLejos, [1.25, 0.48, 0.42]);
  colina(escena, 34, -84, -70, MAT.colinaLejos, [1, 0.42, 0.58]);
  colina(escena, 32, -92, 30, MAT.colina, [1, 0.38, 0.85]);
  colina(escena, 20, -68, 46, MAT.colina, [0.9, 0.3, 0.75]);
}

function calles(escena) {
  // La Diagonal cruzando en diagonal de verdad, de Les Corts a Glòries.
  calle(escena, -118, -58, 92, 18, 8, MAT.calleAncha);
  // Gran Via, de lado a lado.
  calle(escena, -122, 4, 118, 4, 7.5, MAT.calleAncha);
  // Passeig de Gràcia, de la Diagonal a la plaza de Catalunya.
  calle(escena, -25, -46, -25, 14, 8, MAT.calleAncha);
  // La Rambla, de Catalunya a Colón.
  calle(escena, -18, 12, -24, 46, 6, MAT.calle);
  // Paseo del Arc de Triomf hacia la Ciutadella.
  calle(escena, 38, 6, 38, 34, 6, MAT.acera);
  // Ronda litoral y Meridiana como ejes secundarios.
  calle(escena, -70, 38, 112, 22, 5, MAT.calle);
  calle(escena, 66, -70, 80, 16, 5.5, MAT.calle);
}

// Manzana del Eixample: octógono con chaflán, unidad para instanciar.
function geometriaManzana() {
  const s = 5.6; // semilado
  const c = 2.6; // chaflán
  const puntos = [
    [-s + c, -s], [s - c, -s], [s, -s + c], [s, s - c],
    [s - c, s], [-s + c, s], [-s, s - c], [-s, -s + c],
  ];
  const shape = new THREE.Shape(puntos.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function geometriaPatio() {
  const s = 2.7;
  const c = 1.2;
  const puntos = [
    [-s + c, -s], [s - c, -s], [s, -s + c], [s, s - c],
    [s - c, s], [-s + c, s], [-s, s - c], [-s, -s + c],
  ];
  const shape = new THREE.Shape(puntos.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

const HUECOS = [
  // [x, z, radio] donde va un hito y no debe plantar relleno
  [42, -38, 15], // Sagrada Família
  [80, -6, 13], // Torre Glòries
  [-28, -27, 11], // La Pedrera
  [-21, -7, 9], // Casa Batlló
  [38, 18, 10], // Arc de Triomf
  [-4, 24, 12], // Catedral
  [25, 35, 11], // Santa Maria del Mar
  [14, 9, 9], // Palau de la Música
];

function libre(x, z) {
  if (z < -44 && x < 12) return false; // falda del Tibidabo
  if (HUECOS.some(([hx, hz, r]) => Math.hypot(x - hx, z - hz) < r)) return false;
  if (distanciaSegmento(x, z, -118, -58, 92, 18) < 10) return false; // Diagonal
  if (Math.abs(z - 4) < 9) return false; // Gran Via
  if (Math.abs(x + 25) < 10 && z > -52 && z < 18) return false; // Passeig de Gràcia
  return true;
}

function eixample(escena) {
  const rng = mulberry32(20261231);
  const sitios = [];
  for (let x = -74; x <= 74; x += 14.8) {
    for (let z = -66; z <= 0; z += 14.8) {
      const jx = x + (rng() - 0.5) * 1.2;
      const jz = z + (rng() - 0.5) * 1.2;
      if (!libre(jx, jz)) continue;
      // Hacia el Besòs y hacia Gràcia la manzana baja un poco.
      const altura = 5.5 + rng() * 4 - Math.max(0, (Math.abs(jx) - 55)) * 0.03;
      sitios.push({ x: jx, z: jz, h: Math.max(3.8, altura), tono: rng() });
    }
  }

  const manzanas = new THREE.InstancedMesh(geometriaManzana(), MAT.relleno, sitios.length);
  const patios = new THREE.InstancedMesh(geometriaPatio(), MAT.patio, sitios.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  sitios.forEach((s, i) => {
    dummy.position.set(s.x, 0, s.z);
    dummy.scale.set(1, s.h, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    manzanas.setMatrixAt(i, dummy.matrix);
    // Grises cálidos con variación, sin que ninguna manzana grite.
    color.setHSL(0.09, 0.16 + s.tono * 0.1, 0.62 + s.tono * 0.14);
    manzanas.setColorAt(i, color);
    dummy.position.y = s.h + 0.04;
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    patios.setMatrixAt(i, dummy.matrix);
  });
  manzanas.castShadow = true;
  manzanas.receiveShadow = true;
  patios.receiveShadow = true;
  escena.add(manzanas, patios);
}

function ciutatVella(escena) {
  const rng = mulberry32(1888);
  const sitios = [];
  for (let x = -52; x <= 62; x += 7.4) {
    for (let z = 12; z <= 42; z += 7.4) {
      const jx = x + (rng() - 0.5) * 2.4;
      const jz = z + (rng() - 0.5) * 2.4;
      if (jz > 52 - 0.16 * jx) continue; // no meterse en el mar
      if (HUECOS.some(([hx, hz, r]) => Math.hypot(jx - hx, jz - hz) < r - 2)) continue;
      if (distanciaSegmento(jx, jz, -18, 12, -24, 46) < 7) continue; // Rambla
      if (distanciaSegmento(jx, jz, -70, 38, 112, 22) < 6) continue; // ronda litoral
      if (jx < -34 && jz > 30) continue; // puerto y Montjuïc
      sitios.push({
        x: jx, z: jz,
        w: 4.6 + rng() * 2.2, d: 4.6 + rng() * 2.2,
        h: 3.6 + rng() * 3.6, ry: (rng() - 0.5) * 0.5, tono: rng(),
      });
    }
  }
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const casas = new THREE.InstancedMesh(geo, MAT.relleno, sitios.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  sitios.forEach((s, i) => {
    dummy.position.set(s.x, 0, s.z);
    dummy.scale.set(s.w, s.h, s.d);
    dummy.rotation.set(0, s.ry, 0);
    dummy.updateMatrix();
    casas.setMatrixAt(i, dummy.matrix);
    color.setHSL(0.08, 0.2 + s.tono * 0.12, 0.55 + s.tono * 0.16);
    casas.setColorAt(i, color);
  });
  casas.castShadow = true;
  casas.receiveShadow = true;
  escena.add(casas);
}

function arboles(escena) {
  const sitios = [];
  const fila = (x1, z1, x2, z2, paso, desvio) => {
    const largo = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.floor(largo / paso);
    const px = (-(z2 - z1) / largo) * desvio;
    const pz = ((x2 - x1) / largo) * desvio;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      sitios.push([x1 + (x2 - x1) * t + px, z1 + (z2 - z1) * t + pz]);
      sitios.push([x1 + (x2 - x1) * t - px, z1 + (z2 - z1) * t - pz]);
    }
  };
  fila(-25, -44, -25, 12, 7, 5.2); // Passeig de Gràcia
  fila(-19, 14, -24, 44, 6, 4); // Rambla
  fila(38, 8, 38, 32, 6, 4.4); // paseo del Arc
  fila(-100, -50, 80, 14, 11, 5.6); // Diagonal
  fila(34, 47, 112, 30, 9, 4.6); // paseo marítimo

  const copa = new THREE.IcosahedronGeometry(1.5, 1);
  copa.translate(0, 2.6, 0);
  const arbolado = new THREE.InstancedMesh(copa, MAT.arbol, sitios.length);
  const dummy = new THREE.Object3D();
  const rng = mulberry32(42);
  sitios.forEach(([x, z], i) => {
    const s = 0.8 + rng() * 0.5;
    dummy.position.set(x, 0, z);
    dummy.scale.set(s, s * 1.15, s);
    dummy.rotation.set(0, rng() * Math.PI, 0);
    dummy.updateMatrix();
    arbolado.setMatrixAt(i, dummy.matrix);
  });
  arbolado.castShadow = true;
  escena.add(arbolado);
}

export function construirCiudad(escena) {
  base(escena);
  colinas(escena);
  calles(escena);
  eixample(escena);
  ciutatVella(escena);
  arboles(escena);
}

// Materiales y ayudantes compartidos de la fase 1 (estructura en gris).
// Grises cálidos diferenciados por tipo para leer la jerarquía de la escena;
// el color de verdad llega en la fase 3 (texturas) y la 4 (iluminación).
import * as THREE from 'three';

const estandar = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...extra });

export const MAT = {
  plataforma: estandar(0xb8a88f),
  suelo: estandar(0xd8cbb2),
  calle: estandar(0x8d8378),
  calleAncha: estandar(0x7e7468),
  acera: estandar(0xcbbc9e),
  arena: estandar(0xe6d3a3),
  mar: estandar(0x5f8f8a, { roughness: 0.35 }),
  puerto: estandar(0x4f7d7c, { roughness: 0.35 }),
  colina: estandar(0x8fa07e),
  colinaLejos: estandar(0x9db08c),
  relleno: estandar(0xffffff), // el color va por instancia
  patio: estandar(0x7d9271),
  arbol: estandar(0x6d8a5f),
  heroe: estandar(0x8a7a68),
  heroeClaro: estandar(0xa08b74),
  piedra: estandar(0xb09a7e),
  ladrillo: estandar(0xa96a4e),
  tejado: estandar(0xb05c38),
  cristal: estandar(0x7fa3ad, { roughness: 0.25, metalness: 0.1 }),
  cristalOscuro: estandar(0x5d7f8c, { roughness: 0.25, metalness: 0.1 }),
  dorado: estandar(0xc99a3f, { roughness: 0.5, metalness: 0.35 }),
  oscuro: estandar(0x5f554a),
  blanco: estandar(0xe9e0cd),
};

// Aleatorio con semilla: la ciudad sale igual en cada visita.
export function mulberry32(semilla) {
  let a = semilla >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sombra(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Caja apoyada en el suelo (y = altura de la base, por defecto 0).
export function caja(padre, w, h, d, x, z, mat = MAT.heroe, { y = 0, ry = 0 } = {}) {
  const m = sombra(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
  m.position.set(x, y + h / 2, z);
  m.rotation.y = ry;
  padre.add(m);
  return m;
}

export function cilindro(padre, rTop, rBase, h, x, z, mat = MAT.heroe, { y = 0, lados = 20 } = {}) {
  const m = sombra(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBase, h, lados), mat));
  m.position.set(x, y + h / 2, z);
  padre.add(m);
  return m;
}

export function cono(padre, r, h, x, z, mat = MAT.tejado, { y = 0, lados = 20 } = {}) {
  const m = sombra(new THREE.Mesh(new THREE.ConeGeometry(r, h, lados), mat));
  m.position.set(x, y + h / 2, z);
  padre.add(m);
  return m;
}

export function esfera(padre, r, x, y, z, mat = MAT.heroe, escala = [1, 1, 1]) {
  const m = sombra(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat));
  m.position.set(x, y, z);
  m.scale.set(...escala);
  padre.add(m);
  return m;
}

// Prisma con planta poligonal (puntos [x, z] relativos) extruido hacia arriba.
export function prisma(padre, puntos, h, x, z, mat = MAT.heroe, { y = 0, ry = 0 } = {}) {
  const shape = new THREE.Shape(puntos.map(([px, pz]) => new THREE.Vector2(px, -pz)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); // la extrusión pasa a ser altura (+y)
  const m = sombra(new THREE.Mesh(geo, mat));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  padre.add(m);
  return m;
}

// Superficie plana con planta poligonal en el suelo (puntos [x, z] absolutos).
export function suelo(padre, puntos, mat, y = 0.04) {
  const shape = new THREE.Shape(puntos.map(([px, pz]) => new THREE.Vector2(px, -pz)));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat);
  m.position.y = y;
  m.receiveShadow = true;
  padre.add(m);
  return m;
}

// Calle recta entre dos puntos, como franja plana sobre el suelo.
export function calle(padre, x1, z1, x2, z2, ancho, mat = MAT.calle, y = 0.07) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const largo = Math.hypot(dx, dz);
  const m = new THREE.Mesh(new THREE.BoxGeometry(largo, 0.1, ancho), mat);
  m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
  m.rotation.y = -Math.atan2(dz, dx);
  m.receiveShadow = true;
  padre.add(m);
  return m;
}

// Distancia de un punto a un segmento (para no plantar manzanas sobre calles).
export function distanciaSegmento(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

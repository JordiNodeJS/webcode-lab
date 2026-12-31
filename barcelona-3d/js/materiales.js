// Materiales y ayudantes compartidos (fase 2: geometría detallada en gris).
// Grises cálidos diferenciados por tipo para leer la jerarquía de la escena;
// el color de verdad llega en la fase 3 (texturas) y la 4 (iluminación).
// Cada grupo de piezas declara en heroes.js qué material llevará en la fase 3,
// y las UV se escalan a tamaño físico (una repetición cada 4 unidades) para
// que la densidad de texel sea coherente entre piezas grandes y pequeñas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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
  // Acentos contenidos de la fase 2 (siguen siendo gris cálido, no color final).
  piedraOscura: estandar(0x8d7a63),
  hueco: estandar(0x4a4238, { roughness: 0.6 }), // ventanas y vanos rehundidos
  hierro: estandar(0x55483c, { roughness: 0.55, metalness: 0.45 }),
  ceramica: estandar(0x7d9b8a, { roughness: 0.45 }), // trencadís y vidriado, apagado
  cristalClaro: estandar(0xa8c4c6, { roughness: 0.18, metalness: 0.15 }),
  palmera: estandar(0x74906a),
  tronco: estandar(0x8a7358),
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

// ---------------------------------------------------------------------------
// Piezas: acumula geometrías por material y las fusiona en un solo mesh por
// material. Así un héroe con cientos de balcones, pináculos o lamas cuesta
// unas pocas llamadas de dibujo. Las UV se escalan a tamaño físico al crear
// cada pieza (repetición cada 4 unidades) pensando en las texturas de la
// fase 3.
const UV_ESCALA = 1 / 4;

function escalarUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}

export class Piezas {
  constructor() {
    this.porMaterial = new Map();
    this.cuenta = 0;
  }

  // Añade una geometría ya construida, colocada con posición/rotación/escala.
  add(geo, mat, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz),
    );
    g.applyMatrix4(m);
    if (!this.porMaterial.has(mat)) this.porMaterial.set(mat, []);
    this.porMaterial.get(mat).push(g);
    this.cuenta++;
    return this;
  }

  // Caja con base en y (como el ayudante caja) y UV por cara a tamaño físico.
  caja(w, h, d, x, z, mat = MAT.heroe, { y = 0, ry = 0, rx = 0, rz = 0 } = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    // Orden de caras de BoxGeometry: +x, -x, +y, -y, +z, -z (4 vértices cada una).
    const caras = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    const uv = geo.attributes.uv;
    caras.forEach(([cu, cv], cara) => {
      for (let i = cara * 4; i < cara * 4 + 4; i++) {
        uv.setXY(i, uv.getX(i) * cu * UV_ESCALA, uv.getY(i) * cv * UV_ESCALA);
      }
    });
    return this.add(geo, mat, { x, y: y + h / 2, z, rx, ry, rz });
  }

  cilindro(rTop, rBase, h, x, z, mat = MAT.heroe, { y = 0, lados = 16, rx = 0, rz = 0, abierto = false } = {}) {
    const geo = new THREE.CylinderGeometry(rTop, rBase, h, lados, 1, abierto);
    escalarUV(geo, Math.PI * (rTop + rBase) * UV_ESCALA, h * UV_ESCALA);
    return this.add(geo, mat, { x, y: y + h / 2, z, rx, rz });
  }

  cono(r, h, x, z, mat = MAT.tejado, { y = 0, lados = 16, ry = 0 } = {}) {
    const geo = new THREE.ConeGeometry(r, h, lados);
    escalarUV(geo, Math.PI * r * 2 * UV_ESCALA, h * UV_ESCALA);
    return this.add(geo, mat, { x, y: y + h / 2, z, ry });
  }

  esfera(r, x, y, z, mat = MAT.heroe, escala = [1, 1, 1]) {
    const geo = new THREE.SphereGeometry(r, 18, 12);
    escalarUV(geo, Math.PI * r * 2 * UV_ESCALA, Math.PI * r * UV_ESCALA);
    return this.add(geo, mat, { x, y, z, sx: escala[0], sy: escala[1], sz: escala[2] });
  }

  // Toro (arcos, anillos, rosetones) con centro en (x, y, z).
  toro(r, tubo, x, y, z, mat = MAT.piedra, { arco = Math.PI * 2, rx = 0, ry = 0, rz = 0, seg = 28 } = {}) {
    const geo = new THREE.TorusGeometry(r, tubo, 8, seg, arco);
    escalarUV(geo, Math.PI * r * 2 * UV_ESCALA, Math.PI * tubo * 2 * UV_ESCALA);
    return this.add(geo, mat, { x, y, z, rx, ry, rz });
  }

  // Disco (rosetón, cristalera) mirando a +z salvo rotación.
  disco(r, x, y, z, mat = MAT.hueco, { ry = 0, rx = 0, inicio = 0, arco = Math.PI * 2 } = {}) {
    const geo = new THREE.CircleGeometry(r, 24, inicio, arco);
    escalarUV(geo, r * 2 * UV_ESCALA, r * 2 * UV_ESCALA);
    return this.add(geo, mat, { x, y, z, rx, ry });
  }

  // Prisma con planta poligonal [x, z] extruido hacia arriba desde y.
  prisma(puntos, h, x, z, mat = MAT.heroe, { y = 0, ry = 0 } = {}) {
    const shape = new THREE.Shape(puntos.map(([px, pz]) => new THREE.Vector2(px, -pz)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    escalarUV(geo, UV_ESCALA, UV_ESCALA); // la extrusión ya trae UV en unidades de planta
    return this.add(geo, mat, { x, y, z, ry });
  }

  // Tubo entre dos puntos (tirantes, arbotantes, cables, costillas rectas).
  tubo(x1, y1, z1, x2, y2, z2, r, mat = MAT.hierro) {
    const a = new THREE.Vector3(x1, y1, z1);
    const b = new THREE.Vector3(x2, y2, z2);
    const dir = b.clone().sub(a);
    const largo = dir.length();
    const geo = new THREE.CylinderGeometry(r, r, largo, 6);
    escalarUV(geo, Math.PI * r * 2 * UV_ESCALA, largo * UV_ESCALA);
    const g = geo.toNonIndexed();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(
      a.clone().add(b).multiplyScalar(0.5), quat, new THREE.Vector3(1, 1, 1),
    ));
    if (!this.porMaterial.has(mat)) this.porMaterial.set(mat, []);
    this.porMaterial.get(mat).push(g);
    this.cuenta++;
    return this;
  }

  // Fusiona y añade al grupo: un mesh por material. Solo proyectan sombra
  // los materiales de volumen; el detalle fino (huecos, hierro, cerámica,
  // dorados, suelos y calles) recibe pero no proyecta, para que el pase de
  // sombras no duplique las llamadas de dibujo. proyectanExtra lo revierte
  // donde el acento es el volumen (el pez dorado).
  construir(padre, { proyectanExtra = [] } = {}) {
    const noProyectan = new Set([
      MAT.hueco, MAT.hierro, MAT.ceramica, MAT.dorado, MAT.cristalClaro,
      MAT.acera, MAT.suelo, MAT.mar, MAT.puerto, MAT.arena, MAT.calle,
      MAT.calleAncha, MAT.plataforma, MAT.patio, MAT.palmera, MAT.tronco, MAT.oscuro, MAT.heroe,
    ]);
    for (const mat of proyectanExtra) noProyectan.delete(mat);
    for (const [mat, geos] of this.porMaterial) {
      const fusionada = mergeGeometries(geos, false);
      if (!fusionada) throw new Error('No se pudieron fusionar piezas de un material');
      const mesh = new THREE.Mesh(fusionada, mat);
      mesh.castShadow = !noProyectan.has(mat);
      mesh.receiveShadow = true;
      padre.add(mesh);
    }
    return padre;
  }
}

// Materiales y ayudantes compartidos (fase 3: texturas).
// Sistema híbrido: PBR generados para piedra de la Sagrada, ladrillo del
// Arc, trencadís de Batlló y piedra de La Pedrera (atlas en base64, ver
// texturas.js); el resto, texturas procedurales dibujadas en canvas y
// materiales físicos para cristal y metal. Las UV van a tamaño físico
// (una repetición cada 4 unidades) para una densidad de texel coherente.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pbrGenerado, texturaProcedural, texturaAtlasFachadas, texturaAtlasFachadasEmisiva, texturaGlories } from './texturas.js';

const estandar = (color, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0, ...extra });

const fisico = (color, extra = {}) =>
  new THREE.MeshPhysicalMaterial({
    color, roughness: 0.16, metalness: 0, envMapIntensity: 1.15, ...extra,
  });

// Material con textura procedural repetida a tamaño físico.
const conTextura = (nombre, color = 0xffffff, extra = {}) =>
  estandar(color, { map: texturaProcedural(nombre), ...extra });

// Material PBR generado completo (color + normal + rugosidad derivadas).
const generado = (nombre, { repeticion = 1, color = 0xffffff, ...extra } = {}) =>
  estandar(color, { ...pbrGenerado(nombre, { repeticion }), roughness: 1, ...extra });

export const MAT = {
  plataforma: conTextura('hormigon', 0xcbbc9e),
  suelo: conTextura('sueloUrbano'),
  calle: conTextura('asfalto', 0xffffff, { roughness: 0.96 }),
  calleAncha: conTextura('asfalto', 0xe8e2d8, { roughness: 0.96 }),
  acera: conTextura('panot'),
  arena: conTextura('arena'),
  mar: fisico(0x1f6f78, { roughness: 0.1, envMapIntensity: 1.35 }),
  puerto: fisico(0x1b5f68, { roughness: 0.13, envMapIntensity: 1.25 }),
  colina: conTextura('colina'),
  colinaLejos: conTextura('colina', 0xbcc9a8),
  relleno: estandar(0xffffff), // el color va por instancia
  patio: conTextura('patioVerde'),
  arbol: conTextura('colina', 0xd8e8c8, { flatShading: true }),
  // Piedras: generadas donde la fachada es el edificio, procedurales en el resto.
  piedraSagrada: generado('sagrada', { repeticion: 0.8, normalScale: new THREE.Vector2(0.7, 0.7) }),
  piedraPedrera: generado('pedrera', { repeticion: 0.8, normalScale: new THREE.Vector2(0.85, 0.85) }),
  piedra: conTextura('piedraGotica'),
  piedraGotica: conTextura('piedraGotica', 0xe2d4ba),
  piedraClara: generado('pedrera', { repeticion: 0.7, color: 0xf2ead6, normalScale: new THREE.Vector2(0.55, 0.55) }),
  heroe: generado('sagrada', { repeticion: 0.8, color: 0xcdbb9e, normalScale: new THREE.Vector2(0.6, 0.6) }),
  heroeClaro: conTextura('revoque', 0xf2e6cc),
  ladrillo: generado('ladrillo', { repeticion: 0.55, normalScale: new THREE.Vector2(0.8, 0.8) }),
  ceramica: generado('trencadis', { repeticion: 0.75, roughness: 0.55, normalScale: new THREE.Vector2(0.6, 0.6) }),
  ceramicaPalau: conTextura('ceramicaPalau', 0xffffff, { roughness: 0.5 }),
  tejado: conTextura('teja'),
  tejadoBatllo: conTextura('escamasBatllo', 0xffffff, { roughness: 0.55 }),
  // Cristales físicos reflectantes, cada torre con su tinte.
  cristal: fisico(0x6fa8b8),
  cristalW: fisico(0x5f9aa8, { roughness: 0.12, envMapIntensity: 1.4 }),
  cristalOscuro: fisico(0x3d6076, { roughness: 0.14, envMapIntensity: 1.3 }), // Mapfre, azul grisáceo
  cristalArts: fisico(0xc7d8d8, { roughness: 0.18 }), // Hotel Arts, pálido tras el exoesqueleto
  cristalGlories: fisico(0xffffff, { map: texturaGlories(), roughness: 0.2, envMapIntensity: 1.3 }),
  cristalClaro: fisico(0xbcd8da, { roughness: 0.1, envMapIntensity: 1.3 }),
  lamaAzul: fisico(0x31588f, { roughness: 0.35 }),
  lamaTurquesa: fisico(0x2e8f8f, { roughness: 0.35 }),
  lamaRoja: fisico(0xa83a3a, { roughness: 0.35 }),
  dorado: estandar(0xb08a3e, { roughness: 0.38, metalness: 0.85, envMapIntensity: 1.2 }),
  cobre: estandar(0xb87333, { roughness: 0.34, metalness: 0.9, envMapIntensity: 1.35 }),
  oscuro: conTextura('asfalto', 0x8a8078),
  blanco: conTextura('revoque'),
  piedraOscura: conTextura('piedraGotica', 0xbfae94),
  mallaPez: estandar(0xc9973f, { roughness: 0.3, metalness: 0.9, envMapIntensity: 1.4, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  hueco: fisico(0x24333d, { roughness: 0.22, envMapIntensity: 0.9 }), // cristal de ventana
  vidriera: estandar(0xffffff, { map: texturaProcedural('vidriera'), roughness: 0.35, emissive: 0x1c2836, emissiveIntensity: 0.55 }),
  hierro: estandar(0x3d3630, { roughness: 0.5, metalness: 0.65 }),
  palmera: conTextura('colina', 0xcfe0b8, { flatShading: true }),
  tronco: estandar(0x7a5f42, { roughness: 0.98 }),
  marcaVial: estandar(0xf4f0e4, { roughness: 0.85 }),
  carrilBici: estandar(0x8a3a34, { roughness: 0.9 }),
  bandera: estandar(0xffffff, { map: texturaProcedural('bandera'), roughness: 0.85 }),
};

// Fachadas de relleno: atlas 2x2 de variantes por barrio y desplazamiento
// UV por instancia (atributo instanciado + parche de shader), para que
// variar no multiplique llamadas de dibujo.
function materialAtlasFachadas(variantes) {
  // Mapa emisivo gemelo (fase 4): las ventanas encendidas de noche caen
  // sobre las ventanas dibujadas. Intensidad 0 de día; la sube
  // iluminacion.js al atardecer y de noche.
  const mat = estandar(0xffffff, {
    map: texturaAtlasFachadas(variantes),
    emissive: 0xffffff,
    emissiveMap: texturaAtlasFachadasEmisiva(variantes),
    emissiveIntensity: 0,
    roughness: 0.94,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec2 desplazamientoFachada;\n' + shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv = vMapUv * vec2(0.498, 0.498) + desplazamientoFachada + vec2(0.001, 0.001);
#endif
#ifdef USE_EMISSIVEMAP
  vEmissiveMapUv = vEmissiveMapUv * vec2(0.498, 0.498) + desplazamientoFachada + vec2(0.001, 0.001);
#endif`,
    );
  };
  return mat;
}

// Desplazamiento UV de cada celda del atlas (la fila 0 del lienzo queda
// arriba, así que en UV es la mitad superior).
export const desplazamientoVariante = (i) =>
  [(i % 2) * 0.5, i < 2 ? 0.5 : 0];

export const FACHADA_EIXAMPLE = materialAtlasFachadas([
  ['eixample', 3, 1101],
  ['eixample', 4, 1102],
  ['eixample', 5, 1103],
  ['moderno', 4, 1104],
]);
export const FACHADA_VELLA = materialAtlasFachadas([
  ['vella', 4, 1201],
  ['vella', 3, 1202],
  ['vella', 5, 1203],
  ['moderno', 4, 1204],
]);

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
// cada pieza (repetición cada 4 unidades).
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
  // donde el acento es el volumen (el pez de cobre).
  construir(padre, { proyectanExtra = [] } = {}) {
    const noProyectan = new Set([
      MAT.hueco, MAT.hierro, MAT.ceramica, MAT.dorado, MAT.cristalClaro,
      MAT.acera, MAT.suelo, MAT.mar, MAT.puerto, MAT.arena, MAT.calle,
      MAT.calleAncha, MAT.plataforma, MAT.patio, MAT.palmera, MAT.tronco, MAT.oscuro, MAT.heroe,
      MAT.vidriera, MAT.marcaVial, MAT.carrilBici, MAT.bandera, MAT.ceramicaPalau, MAT.mallaPez,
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

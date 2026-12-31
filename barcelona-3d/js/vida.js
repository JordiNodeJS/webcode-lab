// Vida y detalle fino (fase 5): tráfico por las avenidas ya dibujadas,
// peatones por aceras y paseos, veleros en el puerto y el mar abierto,
// una goleta tipo Golondrinas, sombrillas en la playa y gaviotas.
// Todo instanciado o fusionado (una llamada por familia) y sin binarios:
// las formas son geometría por código con color por vértice e instancia.
// Los faros y las luces de los barcos siguen el momento del día que
// marca iluminacion.js (0 de día, ~0,75 al atardecer, 1 de noche).
// Con prefers-reduced-motion la escena queda quieta y completa.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from './materiales.js';

// --- Ayudantes de geometría con color por vértice -------------------------
// Cada pieza lleva su color en el atributo color; el color de instancia
// tiñe el conjunto. Las piezas oscuras (cristal, ruedas) van casi negras
// para que el tinte apenas las toque.
function pintar(geo, hex) {
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const colores = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colores.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  return geo;
}

function caja(w, h, d, x, y, z, hex, ry = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (ry) geo.rotateY(ry);
  geo.translate(x, y, z);
  return pintar(geo, hex);
}

function cilindro(rTop, rBase, h, x, y, z, hex, lados = 8, rz = 0, rx = 0) {
  const geo = new THREE.CylinderGeometry(rTop, rBase, h, lados);
  if (rz) geo.rotateZ(rz);
  if (rx) geo.rotateX(rx);
  geo.translate(x, y, z);
  return pintar(geo, hex);
}

// Fusiona piezas indexadas y sin indexar (extrusiones, velas) en una
// sola geometría: una llamada de dibujo por familia.
const fusionar = (piezas) =>
  mergeGeometries(piezas.map((g) => (g.index ? g.toNonIndexed() : g)));

const materialVida = (extra = {}) => new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.72, metalness: 0.05, ...extra,
});

// --- Rutas: polilínea con carril a la derecha del sentido de marcha ------
// Los puntos son el eje de la calle tal como la dibuja ciudad.js; el
// desplazamiento de carril va a la derecha (circulación por la derecha),
// así ida y vuelta nunca comparten carril.
class Ruta {
  constructor(puntos, { carril = 0, cerrada = false, cruces = [] } = {}) {
    this.cerrada = cerrada;
    this.cruces = cruces;
    const n = puntos.length;
    this.puntos = puntos.map(([x, z], i) => {
      if (!carril) return [x, z];
      const [ax, az] = puntos[cerrada ? (i - 1 + n) % n : Math.max(0, i - 1)];
      const [bx, bz] = puntos[cerrada ? (i + 1) % n : Math.min(n - 1, i + 1)];
      const dx = bx - ax;
      const dz = bz - az;
      const largo = Math.hypot(dx, dz) || 1;
      // Derecha del sentido de marcha en el plano xz (y hacia arriba).
      return [x + (-dz / largo) * carril, z + (dx / largo) * carril];
    });
    this.segmentos = [];
    this.total = 0;
    const ultimo = cerrada ? n : n - 1;
    for (let i = 0; i < ultimo; i++) {
      const a = this.puntos[i];
      const b = this.puntos[(i + 1) % n];
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
      this.segmentos.push({ a, b, largo, desde: this.total });
      this.total += largo;
    }
  }

  // Posición y rumbo a una distancia s del inicio (con vuelta completa
  // en rutas abiertas: el vehículo reaparece por el otro extremo, junto
  // al borde de la plataforma, como si entrara en la ciudad).
  en(s) {
    let d = ((s % this.total) + this.total) % this.total;
    for (const seg of this.segmentos) {
      if (d <= seg.largo || seg === this.segmentos[this.segmentos.length - 1]) {
        const t = seg.largo ? Math.min(1, d / seg.largo) : 0;
        const x = seg.a[0] + (seg.b[0] - seg.a[0]) * t;
        const z = seg.a[1] + (seg.b[1] - seg.a[1]) * t;
        const angulo = Math.atan2(seg.b[0] - seg.a[0], seg.b[1] - seg.a[1]);
        return { x, z, angulo };
      }
      d -= seg.largo;
    }
    const [x, z] = this.puntos[0];
    return { x, z, angulo: 0 };
  }

  // Frenada suave al acercarse a un cruce conocido (s en unidades de ruta).
  factorCruce(s) {
    let factor = 1;
    for (const cruce of this.cruces) {
      let d = Math.abs(((s - cruce) % this.total + this.total) % this.total);
      d = Math.min(d, this.total - d);
      if (d < 7) factor = Math.min(factor, 0.42 + 0.58 * (d / 7));
    }
    return factor;
  }
}

const girarHacia = (actual, destino, paso) => {
  let dif = ((destino - actual + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return actual + dif * Math.min(1, paso);
};

// --- Tráfico ---------------------------------------------------------------
// Ejes tal como están dibujados en ciudad.js (calles()): Diagonal de
// (-118,-58) a (92,18), Gran Via z=4, Passeig de Gràcia x=-25,
// ronda litoral de (-70,38) a (112,22) y Meridiana de (66,-70) a (80,16).
// Además un anillo triangular Passeig → Gran Via → Meridiana → Diagonal
// en ambos sentidos, para que parte del tráfico gire en los cruces.
function rutasTrafico() {
  const diagonal = [[-108, -54.4], [90, 17.3]];
  const granVia = [[-118, 4], [116, 4]];
  const passeig = [[-25, 12], [-25, -44]];
  const ronda = [[-66, 37.6], [110, 22.2]];
  // Sin ruta propia por la Meridiana: su tramo norte atraviesa manzanas
  // del relleno y el sur pisa el podio de Glòries. El anillo triangular
  // ya la recorre en su tramo limpio, junto a la Gran Via.
  const anillo = [[-25, -24.3], [-25, 4], [76, 4], [79.5, 13.5]];
  const ida = (puntos, carril, cruces) => new Ruta(puntos, { carril, cruces });
  const vuelta = (puntos, carril, cruces) =>
    new Ruta([...puntos].reverse(), { carril, cruces: cruces.map((s) => -s) });
  return [
    { ruta: ida(diagonal, 1.9, [94, 171]), vehiculos: 7, bus: true },
    { ruta: vuelta(diagonal, 1.9, [94, 171]), vehiculos: 7, bus: true },
    { ruta: ida(granVia, 1.9, [93, 156, 195]), vehiculos: 8, bus: true },
    { ruta: vuelta(granVia, 1.9, [93, 156, 195]), vehiculos: 8, bus: true },
    { ruta: ida(passeig, 1.9, [8, 36]), vehiculos: 4 },
    { ruta: vuelta(passeig, 1.9, [8, 36]), vehiculos: 4 },
    { ruta: ida(ronda, 1.35, [42, 104]), vehiculos: 5 },
    { ruta: vuelta(ronda, 1.35, [42, 104]), vehiculos: 5 },
    { ruta: new Ruta(anillo, { carril: 1.9, cerrada: true, cruces: [28, 129] }), vehiculos: 6, bus: true },
    { ruta: new Ruta([...anillo].reverse(), { carril: 1.9, cerrada: true, cruces: [112, 223] }), vehiculos: 6, bus: true },
  ];
}

// Coche en miniatura mirando a +z: carrocería blanca (la tiñe la
// instancia), cabina de cristal oscuro y ruedas casi negras, fusionado.
function geometriaCoche() {
  const piezas = [
    caja(1.05, 0.42, 2.4, 0, 0.42, 0, 0xffffff),
    caja(0.92, 0.36, 1.25, 0, 0.8, -0.12, 0x1a2733),
    caja(1.0, 0.16, 0.5, 0, 0.3, 1.08, 0xf2f2f2),
  ];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      piezas.push(cilindro(0.21, 0.21, 0.14, sx * 0.5, 0.21, sz * 0.78, 0x141414, 7, Math.PI / 2));
    }
  }
  return fusionar(piezas);
}

// Taxi barcelonés: negro con las puertas amarillas y letrero en el techo.
// Geometría propia porque el amarillo no puede salir del tinte de instancia.
function geometriaTaxi() {
  const piezas = [
    caja(1.05, 0.42, 2.4, 0, 0.42, 0, 0x17181a),
    caja(0.92, 0.36, 1.25, 0, 0.8, -0.12, 0x1a2733),
    caja(0.34, 0.14, 0.2, 0, 1.05, -0.12, 0xf7c948),
  ];
  for (const sx of [-1, 1]) {
    piezas.push(caja(0.04, 0.34, 1.15, sx * 0.54, 0.42, -0.05, 0xf7c948));
    for (const sz of [-1, 1]) {
      piezas.push(cilindro(0.21, 0.21, 0.14, sx * 0.5, 0.21, sz * 0.78, 0x141414, 7, Math.PI / 2));
    }
  }
  return fusionar(piezas);
}

const COLORES_COCHE = [
  0xf4f1ea, 0xd8d8dc, 0x9aa0a8, 0x3c4048, 0x1f2226, 0x8a2f2b, 0xb84a3a,
  0x2e4a6b, 0x4a6b8a, 0x5b7a5e, 0xc8a24a, 0xe8e0d0, 0x7a4a5e, 0x2e6b6b,
];

function crearTrafico(escena, rng) {
  const definiciones = rutasTrafico();
  const vehiculos = [];
  for (const { ruta, vehiculos: n, bus } of definiciones) {
    for (let i = 0; i < n; i++) {
      const dado = rng();
      const tipo = dado < 0.15 ? 'taxi' : bus && dado < 0.34 ? 'bus' : 'coche';
      vehiculos.push({
        ruta, tipo,
        s: (i + 0.25 + rng() * 0.5) * (ruta.total / n),
        velocidadBase: tipo === 'bus' ? 5.6 + rng() * 0.8 : 6.4 + rng() * 2.6,
        velocidad: 0,
        angulo: 0, x: 0, z: 0,
        largo: tipo === 'bus' ? 5.2 : 2.4,
        escala: tipo === 'bus' ? [1.28, 1.95, 2.15] : [1, 1, 1],
        color: tipo === 'bus'
          ? (rng() < 0.75 ? 0xb03030 : 0xe8e4da)
          : COLORES_COCHE[Math.floor(rng() * COLORES_COCHE.length)],
        indice: 0,
      });
    }
  }
  const coches = vehiculos.filter((v) => v.tipo !== 'taxi');
  const taxis = vehiculos.filter((v) => v.tipo === 'taxi');
  const mallaCoches = new THREE.InstancedMesh(geometriaCoche(), materialVida(), coches.length);
  const mallaTaxis = new THREE.InstancedMesh(geometriaTaxi(), materialVida(), taxis.length);
  const color = new THREE.Color();
  coches.forEach((v, i) => { v.indice = i; mallaCoches.setColorAt(i, color.set(v.color)); });
  taxis.forEach((v, i) => { v.indice = i; });
  for (const malla of [mallaCoches, mallaTaxis]) {
    malla.castShadow = true;
    malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malla.frustumCulled = false;
    escena.add(malla);
  }
  return { vehiculos, mallaCoches, mallaTaxis, definiciones };
}

const dummy = new THREE.Object3D();
function colocarVehiculos(trafico, dt, tiempo) {
  // Velocidad deseada con frenada en cruces y respiro propio; después
  // cada vehículo respeta la distancia con el de delante en su ruta.
  for (const v of trafico.vehiculos) {
    const respiro = 0.92 + 0.08 * Math.sin(tiempo * 0.35 + v.s * 0.05);
    v.deseada = v.velocidadBase * respiro * v.ruta.factorCruce(v.s);
  }
  const porRuta = new Map();
  for (const v of trafico.vehiculos) {
    if (!porRuta.has(v.ruta)) porRuta.set(v.ruta, []);
    porRuta.get(v.ruta).push(v);
  }
  for (const grupo of porRuta.values()) {
    const orden = [...grupo].sort((a, b) => a.s - b.s);
    for (let pasada = 0; pasada < 2; pasada++) {
      for (let i = 0; i < orden.length; i++) {
        const v = orden[i];
        const delante = orden[(i + 1) % orden.length];
        let hueco = delante.s - v.s;
        if (hueco <= 0) hueco += v.ruta.total;
        const minimo = (v.largo + delante.largo) / 2 + 2.4;
        v.velocidad = hueco < minimo * 1.7
          ? Math.min(v.deseada, delante.velocidad * Math.max(0.25, hueco / (minimo * 1.7)))
          : v.deseada;
      }
    }
  }
  for (const v of trafico.vehiculos) {
    v.s = (v.s + v.velocidad * dt) % v.ruta.total;
    const pos = v.ruta.en(v.s);
    v.x = pos.x;
    v.z = pos.z;
    v.angulo = dt > 0 ? girarHacia(v.angulo, pos.angulo, dt * 3.2) : pos.angulo;
    dummy.position.set(v.x, 0.12, v.z);
    dummy.rotation.set(0, v.angulo, 0);
    dummy.scale.set(...v.escala);
    dummy.updateMatrix();
    (v.tipo === 'taxi' ? trafico.mallaTaxis : trafico.mallaCoches)
      .setMatrixAt(v.indice, dummy.matrix);
  }
  trafico.mallaCoches.instanceMatrix.needsUpdate = true;
  trafico.mallaTaxis.instanceMatrix.needsUpdate = true;
}

// --- Peatones --------------------------------------------------------------
// Paseos reales del diorama: Rambla, acera oeste del Passeig de Gràcia,
// paseo del Arc, paseo marítimo, vuelta a la Sagrada y a la Catedral,
// acera sur de la Gran Via y gente quieta en la arena y la orilla.
function rutasPeatones() {
  const elipse = (cx, cz, rx, rz, n = 20) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz];
  });
  return [
    { ruta: new Ruta([[-19.2, 15], [-23.2, 43]]), n: 26, lateral: 1.6 },
    { ruta: new Ruta([[-30.4, -40], [-30.4, 10]]), n: 16, lateral: 0.7 },
    { ruta: new Ruta([[36.2, 9], [36.2, 31]]), n: 8, lateral: 0.6 },
    { ruta: new Ruta([[39.8, 9], [39.8, 31]]), n: 8, lateral: 0.6 },
    { ruta: new Ruta([[-8, 58.6], [28, 50.5], [52, 44.6], [72, 42.2], [102, 35.8]]), n: 30, lateral: 0.6 },
    { ruta: new Ruta(elipse(42, -38, 11, 10.5), { cerrada: true }), n: 18, lateral: 0.5 },
    { ruta: new Ruta(elipse(-4, 24, 10, 8), { cerrada: true }), n: 12, lateral: 0.5 },
    { ruta: new Ruta([[-62, 10.3], [58, 10.3]]), n: 14, lateral: 0.5 },
  ];
}

const COLORES_ROPA = [
  0xb84a3a, 0x2e4a6b, 0xe8e0d0, 0x3a3f47, 0xc8a24a, 0x5b7a5e, 0x8a5a7a,
  0xd97b4f, 0x4a7a8a, 0xf0ead8, 0x7a2e2e, 0x2e6b6b, 0xe3b7c8, 0x606a7a,
];
const TONOS_PIEL = [0xf2c9a4, 0xe0ac82, 0xc68642, 0x8d5524, 0xffdbac];

function crearPeatones(escena, rng, sombrillas) {
  const gente = [];
  for (const { ruta, n, lateral } of rutasPeatones()) {
    for (let i = 0; i < n; i++) {
      gente.push({
        ruta,
        s: rng() * ruta.total,
        sentido: rng() < 0.5 ? 1 : -1,
        velocidad: 1.05 + rng() * 0.75,
        lateral: (rng() - 0.5) * 2 * lateral,
        fase: rng() * Math.PI * 2,
        escala: rng() < 0.08 ? 0.68 : 0.9 + rng() * 0.2,
        angulo: 0, x: 0, z: 0, quieto: false,
      });
    }
  }
  // Bañistas y paseantes quietos junto a las sombrillas y en la orilla.
  for (const [x, z] of sombrillas) {
    if (rng() < 0.72) {
      gente.push({
        ruta: null, s: 0, sentido: 1, velocidad: 0,
        lateral: 0, fase: rng() * Math.PI * 2,
        escala: 0.9 + rng() * 0.2,
        angulo: rng() * Math.PI * 2,
        x: x + (rng() - 0.5) * 2.2, z: z + (rng() - 0.5) * 1.6, quieto: true,
      });
    }
  }
  const cuerpoGeo = new THREE.CylinderGeometry(0.15, 0.26, 0.9, 7);
  cuerpoGeo.translate(0, 0.47, 0);
  pintar(cuerpoGeo, 0xffffff);
  const cabezaGeo = new THREE.IcosahedronGeometry(0.175, 0);
  cabezaGeo.translate(0, 1.04, 0);
  pintar(cabezaGeo, 0xffffff);
  const cuerpos = new THREE.InstancedMesh(cuerpoGeo, materialVida({ roughness: 0.9, flatShading: true }), gente.length);
  const cabezas = new THREE.InstancedMesh(cabezaGeo, materialVida({ roughness: 0.85, flatShading: true }), gente.length);
  const color = new THREE.Color();
  gente.forEach((p, i) => {
    cuerpos.setColorAt(i, color.set(COLORES_ROPA[Math.floor(rng() * COLORES_ROPA.length)]));
    cabezas.setColorAt(i, color.set(TONOS_PIEL[Math.floor(rng() * TONOS_PIEL.length)]));
  });
  for (const malla of [cuerpos, cabezas]) {
    malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    malla.frustumCulled = false;
    escena.add(malla);
  }
  return { gente, cuerpos, cabezas };
}

function colocarPeatones(peatones, dt, tiempo) {
  peatones.gente.forEach((p, i) => {
    let balanceo = 0;
    if (!p.quieto && p.ruta) {
      p.s += p.velocidad * p.sentido * dt;
      if (!p.ruta.cerrada) {
        if (p.s > p.ruta.total) { p.s = p.ruta.total; p.sentido = -1; }
        if (p.s < 0) { p.s = 0; p.sentido = 1; }
      }
      const pos = p.ruta.en(p.s);
      const rumbo = pos.angulo + (p.sentido < 0 ? Math.PI : 0);
      // Desplazamiento lateral fijo dentro del paseo.
      p.x = pos.x + Math.cos(pos.angulo) * p.lateral;
      p.z = pos.z - Math.sin(pos.angulo) * p.lateral;
      p.angulo = dt > 0 ? girarHacia(p.angulo, rumbo, dt * 2.6) : rumbo;
      balanceo = Math.sin(tiempo * 5.2 * p.velocidad + p.fase);
    }
    const salto = p.quieto ? 0 : Math.abs(balanceo) * 0.045;
    dummy.position.set(p.x, 0.1 + salto, p.z);
    dummy.rotation.set(0, p.angulo, balanceo * 0.05);
    dummy.scale.setScalar(p.escala);
    dummy.updateMatrix();
    peatones.cuerpos.setMatrixAt(i, dummy.matrix);
    peatones.cabezas.setMatrixAt(i, dummy.matrix);
  });
  peatones.cuerpos.instanceMatrix.needsUpdate = true;
  peatones.cabezas.instanceMatrix.needsUpdate = true;
}

// --- Barcos ------------------------------------------------------------------
// Velero en miniatura mirando a +z: casco con proa, mástil y vela mayor
// triangular. El tinte de instancia va casi blanco para que la vela no
// se tiña de colores imposibles; algún casco de color se lee igual.
function geometriaVelero() {
  const forma = new THREE.Shape([
    new THREE.Vector2(-0.45, -1.3), new THREE.Vector2(0.45, -1.3),
    new THREE.Vector2(0.42, 0.55), new THREE.Vector2(0, 1.45),
    new THREE.Vector2(-0.42, 0.55),
  ]);
  const casco = new THREE.ExtrudeGeometry(forma, { depth: 0.42, bevelEnabled: false });
  casco.rotateX(Math.PI / 2); // planta en xz, extrusión hacia abajo
  casco.translate(0, 0.42, 0);
  pintar(casco, 0xffffff);
  const vela = new THREE.BufferGeometry();
  vela.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    0, 0.75, 0.15, 0, 3.15, 0.15, 0, 0.85, -1.15,
    0, 0.75, 0.28, 0, 2.5, 0.28, 0, 0.85, 1.15,
  ]), 3));
  vela.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
  vela.computeVertexNormals();
  pintar(vela, 0xf7f3e8);
  const piezas = [
    casco, vela,
    caja(0.7, 0.16, 1.1, 0, 0.5, -0.25, 0xd8cdb8),
    cilindro(0.045, 0.045, 2.9, 0, 1.85, 0.18, 0x6b5138, 6),
  ];
  return fusionar(piezas);
}

// Goleta de las Golondrinas: casco largo, cabina con toldo y dos mástiles
// sin vela, paseando por la dársena.
function geometriaGoleta() {
  const forma = new THREE.Shape([
    new THREE.Vector2(-1.05, -3.1), new THREE.Vector2(1.05, -3.1),
    new THREE.Vector2(1.0, 1.6), new THREE.Vector2(0, 3.5),
    new THREE.Vector2(-1.0, 1.6),
  ]);
  const casco = new THREE.ExtrudeGeometry(forma, { depth: 0.85, bevelEnabled: false });
  casco.rotateX(Math.PI / 2);
  casco.translate(0, 0.85, 0);
  pintar(casco, 0x274b5c);
  const piezas = [
    casco,
    caja(2.16, 0.22, 5.6, 0, 0.92, -0.3, 0xf2ead8),
    caja(1.7, 0.85, 3.4, 0, 1.45, -0.5, 0xf7f3e8),
    caja(1.9, 0.14, 3.8, 0, 1.95, -0.5, 0xb84a3a),
    cilindro(0.06, 0.06, 3.6, 0, 2.6, 1.7, 0x6b5138, 6),
    cilindro(0.06, 0.06, 3.2, 0, 2.4, -2.2, 0x6b5138, 6),
  ];
  return fusionar(piezas);
}

// Costa del diorama (misma línea que ciudad.js) para apoyar la playa.
const COSTA = [
  [-125, 42], [-92, 56], [-55, 61], [-10, 58], [30, 52], [70, 44], [105, 37], [125, 33],
];
function costaZ(x) {
  for (let i = 0; i < COSTA.length - 1; i++) {
    const [x1, z1] = COSTA[i];
    const [x2, z2] = COSTA[i + 1];
    if (x >= x1 && x <= x2) return z1 + (z2 - z1) * ((x - x1) / (x2 - x1));
  }
  return 42;
}

function crearBarcos(escena, rng) {
  const barcos = [];
  // Amarrados en la dársena, en dos filas junto a los muelles, dejando
  // libre el óvalo central por donde pasea la goleta.
  for (let x = -40; x <= -4; x += 4.4) {
    barcos.push({ tipo: 'amarrado', x: x + (rng() - 0.5), z: 47.6 + (rng() - 0.5) * 0.5, angulo: Math.PI / 2 + (rng() - 0.5) * 0.24, fase: rng() * 9 });
    if (x < -8) barcos.push({ tipo: 'amarrado', x: x + (rng() - 0.5), z: 60 + (rng() - 0.5) * 0.5, angulo: Math.PI / 2 + (rng() - 0.5) * 0.24, fase: rng() * 9 });
  }
  // Navegando en mar abierto, en óvalos lentos lejos de la orilla.
  const ovalos = [
    { cx: 52, cz: 70, rx: 36, rz: 8.5, velocidad: 0.045 },
    { cx: 84, cz: 59, rx: 24, rz: 6.5, velocidad: -0.055 },
    { cx: -72, cz: 74, rx: 28, rz: 7.5, velocidad: 0.04 },
  ];
  ovalos.forEach((ovalo, i) => {
    for (let k = 0; k < 2; k++) {
      barcos.push({
        tipo: 'navegando', ...ovalo,
        fase: rng() * Math.PI * 2, escala: 1.25 + rng() * 0.5, x: 0, z: 0, angulo: 0,
        indiceOvalo: i,
      });
    }
  });
  const malla = new THREE.InstancedMesh(
    geometriaVelero(),
    materialVida({ side: THREE.DoubleSide, roughness: 0.6 }),
    barcos.length,
  );
  const color = new THREE.Color();
  const tintes = [0xffffff, 0xf4ead8, 0xdfe8ee, 0xf0d8c8, 0xd8e4d8];
  barcos.forEach((b, i) => {
    b.indice = i;
    b.escala = b.escala || 0.92 + rng() * 0.25;
    malla.setColorAt(i, color.set(tintes[Math.floor(rng() * tintes.length)]));
  });
  malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malla.frustumCulled = false;
  escena.add(malla);

  const goleta = new THREE.Mesh(geometriaGoleta(), materialVida({ roughness: 0.62 }));
  goleta.frustumCulled = false;
  goleta.userData.movil = true; // main.js no le congela la matriz (fase 6)
  escena.add(goleta);
  const paseoGoleta = { cx: -22, cz: 54, rx: 14.5, rz: 3.8, velocidad: 0.055, fase: 0.6 };
  return { barcos, malla, goleta, paseoGoleta };
}

function colocarBarcos(flota, tiempo) {
  for (const b of flota.barcos) {
    let balanceo;
    if (b.tipo === 'navegando') {
      const a = b.fase + tiempo * b.velocidad;
      b.x = b.cx + Math.cos(a) * b.rx;
      b.z = b.cz + Math.sin(a) * b.rz;
      const dx = -Math.sin(a) * b.rx * Math.sign(b.velocidad);
      const dz = Math.cos(a) * b.rz * Math.sign(b.velocidad);
      b.angulo = Math.atan2(dx, dz);
      balanceo = Math.sin(tiempo * 0.9 + b.fase * 3) * 0.055;
    } else {
      balanceo = Math.sin(tiempo * 1.1 + b.fase) * 0.03;
    }
    const cabeceo = Math.sin(tiempo * 0.8 + b.fase * 2) * 0.02;
    dummy.position.set(b.x, 0.02 + Math.sin(tiempo * 1.3 + b.fase) * 0.045, b.z);
    dummy.rotation.set(cabeceo, b.angulo, balanceo);
    dummy.scale.setScalar(b.escala);
    dummy.updateMatrix();
    flota.malla.setMatrixAt(b.indice, dummy.matrix);
  }
  flota.malla.instanceMatrix.needsUpdate = true;
  const g = flota.paseoGoleta;
  const a = g.fase + tiempo * g.velocidad;
  const gx = g.cx + Math.cos(a) * g.rx;
  const gz = g.cz + Math.sin(a) * g.rz;
  flota.goleta.position.set(gx, 0.02 + Math.sin(tiempo * 1.1) * 0.04, gz);
  flota.goleta.rotation.set(
    Math.sin(tiempo * 0.7) * 0.015,
    Math.atan2(-Math.sin(a) * g.rx, Math.cos(a) * g.rz),
    Math.sin(tiempo * 0.9) * 0.02,
  );
  flota.goletaX = gx;
  flota.goletaZ = gz;
}

// --- Sombrillas y gaviotas (detalle fino) ----------------------------------
function crearSombrillas(escena, rng) {
  const sitios = [];
  for (let x = 2; x <= 108; x += 3.1) {
    if (x > 50 && x < 67) continue; // el pez de Gehry manda en su tramo
    if (rng() < 0.22) continue;
    sitios.push([x + (rng() - 0.5) * 1.6, costaZ(x) + 2.3 + (rng() - 0.5) * 2.0]);
  }
  const cono = new THREE.ConeGeometry(1.45, 0.55, 9);
  cono.translate(0, 1.28, 0);
  pintar(cono, 0xffffff);
  const geo = fusionar([
    cono,
    cilindro(0.045, 0.045, 1.35, 0, 0.67, 0, 0x8a6f4d, 6),
  ]);
  const malla = new THREE.InstancedMesh(geo, materialVida({ roughness: 0.85 }), sitios.length);
  const color = new THREE.Color();
  const colores = [0xb84a3a, 0xc8a24a, 0x2e6b6b, 0xe8e0d0, 0x4a6b8a, 0xd97b4f, 0x5b7a5e];
  sitios.forEach(([x, z], i) => {
    dummy.position.set(x, 0.1, z);
    dummy.rotation.set((rng() - 0.5) * 0.16, rng() * Math.PI, (rng() - 0.5) * 0.16);
    dummy.scale.setScalar(0.9 + rng() * 0.3);
    dummy.updateMatrix();
    malla.setMatrixAt(i, dummy.matrix);
    malla.setColorAt(i, color.set(colores[Math.floor(rng() * colores.length)]));
  });
  // Sin sombra propia (fase 6): 23 sombrillas no justifican un pase de
  // sombras; el bañista de al lado ya marca el sitio.
  escena.add(malla);
  return sitios;
}

function crearGaviotas(escena, rng) {
  // Dos alas como triángulos finos en V, instanciadas; el aleteo es el
  // balanceo del conjunto y un vaivén de altura, sin huesos ni shader.
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    0, 0, 0.34, -1.05, 0.22, -0.28, 0, 0, -0.3,
    0, 0, 0.34, 0, 0, -0.3, 1.05, 0.22, -0.28,
  ]), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
  geo.computeVertexNormals();
  pintar(geo, 0xf4f6f8);
  const bandadas = [
    { cx: -24, cz: 58, radio: 24, altura: 24, n: 9 },
    { cx: 58, cz: 54, radio: 30, altura: 27, n: 8 },
    { cx: 92, cz: 44, radio: 18, altura: 21, n: 5 },
  ];
  const gaviotas = [];
  for (const bandada of bandadas) {
    for (let i = 0; i < bandada.n; i++) {
      gaviotas.push({
        ...bandada,
        radio: bandada.radio * (0.75 + rng() * 0.5),
        altura: bandada.altura + (rng() - 0.5) * 6,
        fase: rng() * Math.PI * 2,
        velocidad: (0.055 + rng() * 0.04) * (rng() < 0.5 ? 1 : -1),
        escala: 0.85 + rng() * 0.5,
      });
    }
  }
  const malla = new THREE.InstancedMesh(
    geo, materialVida({ side: THREE.DoubleSide, roughness: 0.9 }), gaviotas.length);
  malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malla.frustumCulled = false;
  escena.add(malla);
  return { gaviotas, malla };
}

function colocarGaviotas(bandada, tiempo) {
  bandada.gaviotas.forEach((g, i) => {
    const a = g.fase + tiempo * g.velocidad;
    const x = g.cx + Math.cos(a) * g.radio;
    const z = g.cz + Math.sin(a) * g.radio * 0.72;
    const y = g.altura + Math.sin(tiempo * 0.8 + g.fase * 4) * 1.1;
    const rumbo = Math.atan2(
      -Math.sin(a) * Math.sign(g.velocidad),
      Math.cos(a) * 0.72 * Math.sign(g.velocidad),
    );
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rumbo, Math.sin(tiempo * 6.5 + g.fase * 7) * 0.28);
    dummy.scale.setScalar(g.escala);
    dummy.updateMatrix();
    bandada.malla.setMatrixAt(i, dummy.matrix);
  });
  bandada.malla.instanceMatrix.needsUpdate = true;
}

// --- Faros y luces de navegación: un solo Points aditivo -------------------
// Dos faros cálidos y dos pilotos rojos por vehículo, luz de mástil en
// los barcos que navegan y en la goleta. La intensidad sigue el momento
// del día: casi nada de día, media al atardecer, plena de noche.
function crearLuces(escena, cuenta) {
  const posiciones = new Float32Array(cuenta * 3);
  const colores = new Float32Array(cuenta * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posiciones, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uIntensidad: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 color;
      varying vec3 vColor;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(150.0 * uPixelRatio / -mv.z, 1.5, 17.0 * uPixelRatio);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      uniform float uIntensidad;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float halo = pow(max(1.0 - d, 0.0), 2.2);
        float nucleo = smoothstep(0.4, 0.05, d);
        gl_FragColor = vec4(vColor * (halo * 0.5 + nucleo) * uIntensidad, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const puntos = new THREE.Points(geo, material);
  puntos.frustumCulled = false;
  escena.add(puntos);
  return { puntos, material, posiciones, colores };
}

function colocarLuces(luces, trafico, flota) {
  const { posiciones, colores } = luces;
  let i = 0;
  const poner = (x, y, z, r, g, b) => {
    posiciones.set([x, y, z], i * 3);
    colores.set([r, g, b], i * 3);
    i++;
  };
  for (const v of trafico.vehiculos) {
    const sen = Math.sin(v.angulo);
    const cos = Math.cos(v.angulo);
    const frente = v.largo / 2 + 0.06;
    const lado = 0.36 * v.escala[0];
    for (const s of [-1, 1]) {
      poner(v.x + sen * frente + cos * lado * s, 0.55 * v.escala[1],
        v.z + cos * frente - sen * lado * s, 1.0, 0.86, 0.58);
      poner(v.x - sen * frente + cos * lado * s, 0.58 * v.escala[1],
        v.z - cos * frente - sen * lado * s, 0.95, 0.16, 0.12);
    }
  }
  for (const b of flota.barcos) {
    if (b.tipo !== 'navegando') continue;
    poner(b.x, 3.3 * b.escala, b.z, 1.0, 0.92, 0.75);
  }
  poner(flota.goletaX || 0, 4.5, flota.goletaZ || 0, 1.0, 0.9, 0.7);
  luces.puntos.geometry.attributes.position.needsUpdate = true;
  luces.puntos.geometry.attributes.color.needsUpdate = true;
}

// --- Entrada del módulo ------------------------------------------------------
export function crearVida(escena, { reducido = false } = {}) {
  const rng = mulberry32(20261231 + 5);
  const sombrillas = crearSombrillas(escena, rng);
  const trafico = crearTrafico(escena, rng);
  const peatones = crearPeatones(escena, rng, sombrillas);
  const flota = crearBarcos(escena, rng);
  const gaviotas = crearGaviotas(escena, rng);
  const navegando = flota.barcos.filter((b) => b.tipo === 'navegando').length;
  const luces = crearLuces(escena, trafico.vehiculos.length * 4 + navegando + 1);

  let tiempo = 0;
  // Colocación inicial completa: con movimiento reducido la escena se
  // queda así, quieta pero con toda la vida presente.
  colocarVehiculos(trafico, 0, 0);
  colocarPeatones(peatones, 0, 0);
  colocarBarcos(flota, 0);
  colocarGaviotas(gaviotas, 0);
  colocarLuces(luces, trafico, flota);

  return {
    // dt en segundos (ya recortado por main.js) y luces 0..1 del momento
    // del día. Con movimiento reducido solo cambia la intensidad.
    actualizar(dt, intensidadLuces = 0) {
      luces.material.uniforms.uIntensidad.value = 0.1 + intensidadLuces * 0.95;
      if (reducido || dt <= 0) return;
      tiempo += dt;
      colocarVehiculos(trafico, dt, tiempo);
      colocarPeatones(peatones, dt, tiempo);
      colocarBarcos(flota, tiempo);
      colocarGaviotas(gaviotas, tiempo);
      colocarLuces(luces, trafico, flota);
    },
    redimensionar(pixelRatio) {
      luces.material.uniforms.uPixelRatio.value = pixelRatio;
    },
    // Para verificación en Node: estado vivo sin necesidad de WebGL.
    depurar() {
      return {
        tiempo,
        vehiculos: trafico.vehiculos,
        peatones: peatones.gente,
        barcos: flota.barcos,
        goleta: { x: flota.goletaX, z: flota.goletaZ },
        sombrillas: sombrillas.length,
        gaviotas: gaviotas.gaviotas.length,
        luces,
        rutas: trafico.definiciones.map((d) => d.ruta),
      };
    },
  };
}

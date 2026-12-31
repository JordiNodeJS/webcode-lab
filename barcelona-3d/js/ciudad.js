// Base del diorama y ciudad de relleno (fase 3: fachadas procedurales por
// variante, suelo a color con marcas viales; composición intacta).
// Coordenadas: x+ hacia el Besòs (Glòries), x- hacia el Llobregat (Montjuïc),
// z+ hacia el mar, z- hacia el interior (Tibidabo). Diorama comprimido:
// posiciones relativas reales, distancias acortadas.
import * as THREE from 'three';
import { MAT, FACHADA_EIXAMPLE, FACHADA_VELLA, desplazamientoVariante, Piezas, mulberry32, distanciaSegmento } from './materiales.js';

export const ANCHO = 250;
export const FONDO = 180;

// Línea de costa (de oeste a este): el mar queda al sureste, en diagonal.
const COSTA = [
  [-125, 42], [-92, 56], [-55, 61], [-10, 58], [30, 52], [70, 44], [105, 37], [125, 33],
];

// Suelo plano con planta poligonal, añadido al colector de piezas.
function sueloPieza(p, puntos, mat, y) {
  const shape = new THREE.Shape(puntos.map(([px, pz]) => new THREE.Vector2(px, -pz)));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  // UV a tamaño físico: una repetición de textura cada 4 unidades.
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  p.add(geo, mat, { y });
}

// Calle recta entre dos puntos, como franja plana sobre el suelo.
function callePieza(p, x1, z1, x2, z2, ancho, mat = MAT.calle, y = 0.07) {
  const largo = Math.hypot(x2 - x1, z2 - z1);
  p.caja(largo, 0.1, ancho, (x1 + x2) / 2, (z1 + z2) / 2, mat,
    { y: y - 0.05, ry: -Math.atan2(z2 - z1, x2 - x1) });
}

function base(p) {
  // Plataforma fina: la ciudad apoya encima, nada levita.
  p.caja(ANCHO, 3, FONDO, 0, 0, MAT.plataforma, { y: -3 });
  // Tierra: todo lo que queda al norte de la costa.
  sueloPieza(p, [[-125, -90], [125, -90], ...[...COSTA].reverse()], MAT.suelo, 0.03);
  // Mar: de la costa hacia el frente.
  sueloPieza(p, [...COSTA, [125, 90], [-125, 90]], MAT.mar, 0.05);
  // Dársena del puerto, recortada visualmente sobre la tierra.
  sueloPieza(p, [[-52, 40], [2, 44], [6, 60], [-30, 66], [-54, 58]], MAT.puerto, 0.06);
  // Playa y paseo marítimo siguiendo la costa (tramo de la Barceloneta al Besòs).
  for (let i = 3; i < COSTA.length - 1; i++) {
    const [x1, z1] = COSTA[i];
    const [x2, z2] = COSTA[i + 1];
    callePieza(p, x1, z1 + 2.2, x2, z2 + 2.2, 5.5, MAT.arena, 0.08);
    callePieza(p, x1, z1 - 2.4, x2, z2 - 2.4, 3.2, MAT.acera, 0.08);
  }
  // Muelles del puerto y espigón del Hotel W.
  p.caja(46, 0.7, 5, -28, 43, MAT.acera);
  p.caja(5, 0.7, 26, -46, 52, MAT.acera);
  p.caja(30, 0.7, 6, 8, 66, MAT.acera, { ry: 0.5 });
}

// Colina como semiesfera apoyada en el suelo: nunca sobresale bajo la plataforma.
function colina(p, r, x, z, mat, escala) {
  const geo = new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 6);
  p.add(geo, mat, { x, z, sx: escala[0], sy: escala[1], sz: escala[2] });
}

function colinas(p) {
  // Tibidabo al fondo, Montjuïc a un lado, dentro de la plataforma.
  colina(p, 48, -52, -70, MAT.colinaLejos, [1.25, 0.48, 0.42]);
  colina(p, 34, -84, -70, MAT.colinaLejos, [1, 0.42, 0.58]);
  colina(p, 32, -92, 30, MAT.colina, [1, 0.38, 0.85]);
  colina(p, 20, -68, 46, MAT.colina, [0.9, 0.3, 0.75]);
}

function calles(p) {
  // La Diagonal cruzando en diagonal de verdad, de Les Corts a Glòries.
  callePieza(p, -118, -58, 92, 18, 8, MAT.calleAncha);
  // Gran Via, de lado a lado.
  callePieza(p, -122, 4, 118, 4, 7.5, MAT.calleAncha);
  // Passeig de Gràcia, de la Diagonal a la plaza de Catalunya.
  callePieza(p, -25, -46, -25, 14, 8, MAT.calleAncha);
  // La Rambla, de Catalunya a Colón.
  callePieza(p, -18, 12, -24, 46, 6, MAT.calle);
  // Paseo del Arc de Triomf hacia la Ciutadella.
  callePieza(p, 38, 6, 38, 34, 6, MAT.acera);
  // Ronda litoral y Meridiana como ejes secundarios.
  callePieza(p, -70, 38, 112, 22, 5, MAT.calle);
  callePieza(p, 66, -70, 80, 16, 5.5, MAT.calle);
}

// Marcas viales: pasos de cebra, carriles bici y líneas discontinuas.
// Todo fusionado por material en el mismo colector de piezas.
function pasoCebra(p, x, z, ry, ancho = 7) {
  for (let i = -2; i <= 2; i++) {
    const dx = Math.cos(ry) * i * 1.35;
    const dz = -Math.sin(ry) * i * 1.35;
    p.caja(0.85, 0.06, ancho, x + dx, z + dz, MAT.marcaVial, { y: 0.13, ry });
  }
}

function lineaDiscontinua(p, x1, z1, x2, z2) {
  const largo = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.floor(largo / 6);
  const ry = -Math.atan2(z2 - z1, x2 - x1);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    p.caja(2.6, 0.06, 0.32, x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, MAT.marcaVial, { y: 0.13, ry });
  }
}

function marcas(p) {
  // Carriles bici pegados a la Diagonal y a la Gran Via.
  callePieza(p, -112, -53.5, 86, 21.5, 1.7, MAT.carrilBici, 0.13);
  callePieza(p, -118, 8.6, 112, 8.6, 1.7, MAT.carrilBici, 0.13);
  callePieza(p, -20.4, -42, -20.4, 12, 1.5, MAT.carrilBici, 0.13);
  // Líneas centrales discontinuas de los ejes principales.
  lineaDiscontinua(p, -114, -56.5, 88, 16.5);
  lineaDiscontinua(p, -120, 4, 116, 4);
  lineaDiscontinua(p, -25, -44, -25, 12);
  lineaDiscontinua(p, -68, 38, 110, 22);
  // Pasos de cebra en los cruces con más lectura.
  pasoCebra(p, -25, -14, 0, 7.5); // Passeig de Gràcia
  pasoCebra(p, -25, 10.5, 0, 7.5);
  pasoCebra(p, -31.5, 4, Math.PI / 2, 7); // Gran Via x Passeig
  pasoCebra(p, 38, 4, Math.PI / 2, 7); // Gran Via x paseo del Arc
  pasoCebra(p, 66, 4, Math.PI / 2, 7);
  pasoCebra(p, -21, 30, 0.1, 5.5); // Rambla
  pasoCebra(p, 52, 31, -0.16, 5); // ronda litoral
  pasoCebra(p, -44, 36, -0.09, 5);
  pasoCebra(p, 24, -3.5, 0.36, 7.5); // Diagonal
  pasoCebra(p, -58, -30, 0.36, 7.5);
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
  // UV para el atlas de fachada: cada cara lateral enseña la fachada entera
  // (mitad izquierda del lienzo) y la tapa, la azotea (mitad derecha).
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(nor.getY(i)) > 0.5) {
      uv.setXY(i, 0.5 + ((pos.getX(i) + s) / (2 * s)) * 0.5, (pos.getZ(i) + s) / (2 * s));
    }
  }
  // Caras laterales: vienen en grupos de 6 vértices por arista.
  for (let cara = 36; cara < pos.count; cara += 6) {
    // u según la posición a lo largo de la arista, v según la altura.
    const xs = [];
    const zs = [];
    for (let k = 0; k < 6; k++) {
      xs.push(pos.getX(cara + k));
      zs.push(pos.getZ(cara + k));
    }
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const z0 = Math.min(...zs);
    const z1 = Math.max(...zs);
    for (let k = 0; k < 6; k++) {
      const t = (x1 - x0) > (z1 - z0)
        ? (pos.getX(cara + k) - x0) / Math.max(0.001, x1 - x0)
        : (pos.getZ(cara + k) - z0) / Math.max(0.001, z1 - z0);
      // El chaflán enseña solo el tramo central de la fachada, sin estrujarla.
      const arista = Math.hypot(x1 - x0, z1 - z0);
      const u = arista < 5 ? 0.15 + t * 0.2 : t * 0.5;
      uv.setXY(cara + k, u, pos.getY(cara + k));
    }
  }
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
  [42, -38, 17], // Sagrada Família, manzana despejada
  [80, -6, 13], // Torre Glòries
  [-36.4, -44, 13], // La Pedrera, manzana noroeste del Passeig de Gràcia
  [-15.7, -7, 9], // Casa Batlló, manzana este del Passeig de Gràcia
  [38, 18, 10], // Arc de Triomf
  [-4, 24, 12], // Catedral
  [25, 35, 11], // Santa Maria del Mar
  [14, 9, 12], // Palau de la Música, entorno despejado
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

  // Fachadas procedurales por variante: la planta del lienzo casa con la
  // altura de la manzana para que las ventanas no se estiren. Un solo
  // InstancedMesh; la variante va como desplazamiento UV por instancia.
  const varianteDe = (s) => {
    if (s.tono > 0.84) return 3; // bloque moderno ocasional
    if (s.h < 5.6) return 0;
    if (s.h < 7.4) return 1;
    return 2;
  };
  const geoManzana = geometriaManzana();
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const manzanas = new THREE.InstancedMesh(geoManzana, FACHADA_EIXAMPLE, sitios.length);
  const desplazamientos = new Float32Array(sitios.length * 2);
  sitios.forEach((s, i) => {
    dummy.position.set(s.x, 0, s.z);
    dummy.scale.set(1, s.h, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    manzanas.setMatrixAt(i, dummy.matrix);
    // Tinte cálido muy suave sobre la fachada, sin que ninguna grite.
    color.setHSL(0.09, 0.1 + s.tono * 0.08, 0.92 + s.tono * 0.08);
    manzanas.setColorAt(i, color);
    const [dx, dy] = desplazamientoVariante(varianteDe(s));
    desplazamientos[i * 2] = dx;
    desplazamientos[i * 2 + 1] = dy;
  });
  geoManzana.setAttribute('desplazamientoFachada',
    new THREE.InstancedBufferAttribute(desplazamientos, 2));
  manzanas.castShadow = true;
  manzanas.receiveShadow = true;
  escena.add(manzanas);
  const patios = new THREE.InstancedMesh(geometriaPatio(), MAT.patio, sitios.length);
  sitios.forEach((s, i) => {
    dummy.position.set(s.x, s.h + 0.04, s.z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    patios.setMatrixAt(i, dummy.matrix);
  });
  patios.receiveShadow = true;
  escena.add(patios);

  // Azoteas: cornisa de piedra, casetón revocado y chimeneas de ladrillo,
  // todo instanciado sobre la textura de azotea de cada manzana.
  const cornisas = new THREE.InstancedMesh(geometriaManzana(), MAT.piedraOscura, sitios.length);
  const casetones = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 1.5, 2.6), MAT.heroeClaro, sitios.length);
  const chimeneaGeo = new THREE.CylinderGeometry(0.32, 0.42, 1.7, 8);
  chimeneaGeo.translate(0, 0.85, 0);
  const chimeneas = new THREE.InstancedMesh(chimeneaGeo, MAT.ladrillo, sitios.length * 2);
  sitios.forEach((s, i) => {
    dummy.position.set(s.x, s.h - 0.22, s.z);
    dummy.scale.set(1.045, 0.3, 1.045);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    cornisas.setMatrixAt(i, dummy.matrix);
    const ang = s.tono * Math.PI * 2;
    dummy.position.set(s.x + Math.cos(ang) * 2.6, s.h + 0.75, s.z + Math.sin(ang) * 2.6);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, ang, 0);
    dummy.updateMatrix();
    casetones.setMatrixAt(i, dummy.matrix);
    for (let k = 0; k < 2; k++) {
      const a2 = ang + 2.2 + k * 2.6;
      dummy.position.set(s.x + Math.cos(a2) * 3.6, s.h, s.z + Math.sin(a2) * 3.6);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      chimeneas.setMatrixAt(i * 2 + k, dummy.matrix);
    }
  });
  // Casetones sin sombra propia (fase 6): detalle de azotea, la manzana
  // ya proyecta la suya.
  escena.add(cornisas, casetones, chimeneas);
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
      if (Math.hypot(jx - 58, jz - 45.5) < 10) continue; // pez de Gehry y paseo marítimo
      const sitio = {
        x: jx, z: jz,
        w: 4.6 + rng() * 2.2, d: 4.6 + rng() * 2.2,
        h: 3.6 + rng() * 3.6, ry: (rng() - 0.5) * 0.5, tono: rng(),
      };
      // La huella real (perímetro muestreado) no puede pisar las rutas de
      // la vida: ronda, Rambla, acera de la Gran Via y paseo marítimo.
      const rutas = [
        [-70, 38, 112, 22, 2.4], [-18, 12, -24, 46, 2],
        [-62, 10.3, 58, 10.3, 2], [28, 50.5, 102, 35.8, 2], [-8, 58.6, 28, 50.5, 2],
      ];
      let pisa = false;
      for (let k = 0; k < 16 && !pisa; k++) {
        const a = (k / 16) * Math.PI * 2;
        const lx = Math.cos(a) * sitio.w * 0.72;
        const lz = Math.sin(a) * sitio.d * 0.72;
        const px = jx + lx * Math.cos(sitio.ry) + lz * Math.sin(sitio.ry);
        const pz = jz - lx * Math.sin(sitio.ry) + lz * Math.cos(sitio.ry);
        if (rutas.some(([x1, z1, x2, z2, margen]) => distanciaSegmento(px, pz, x1, z1, x2, z2) < margen)) pisa = true;
        if (Math.hypot(px - 58, pz - 45.5) < 8.5) pisa = true; // plataforma del pez
      }
      if (!pisa) sitios.push(sitio);
    }
  }
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  // UV del atlas de fachada: laterales a la mitad izquierda, tapa a la derecha.
  const uv = geo.attributes.uv;
  const nor = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    if (nor.getY(i) > 0.5) uv.setX(i, 0.5 + uv.getX(i) * 0.5);
    else if (nor.getY(i) < -0.5) uv.setXY(i, 0.75, 0.5);
    else uv.setX(i, uv.getX(i) * 0.5);
  }
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const casas = new THREE.InstancedMesh(geo, FACHADA_VELLA, sitios.length);
  const desplazamientos = new Float32Array(sitios.length * 2);
  sitios.forEach((s, i) => {
    dummy.position.set(s.x, 0, s.z);
    dummy.scale.set(s.w, s.h, s.d);
    dummy.rotation.set(0, s.ry, 0);
    dummy.updateMatrix();
    casas.setMatrixAt(i, dummy.matrix);
    color.setHSL(0.08, 0.1 + s.tono * 0.08, 0.9 + s.tono * 0.1);
    casas.setColorAt(i, color);
    const v = s.tono > 0.88 ? 3 : s.h < 4.8 ? 1 : s.h > 6.2 ? 2 : 0;
    const [dx, dy] = desplazamientoVariante(v);
    desplazamientos[i * 2] = dx;
    desplazamientos[i * 2 + 1] = dy;
  });
  geo.setAttribute('desplazamientoFachada',
    new THREE.InstancedBufferAttribute(desplazamientos, 2));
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
  fila(38, 8, 38, 32, 6, 5.2); // paseo del Arc, sin tapar el vano
  fila(-100, -50, 80, 14, 11, 5.6); // Diagonal
  fila(34, 47, 112, 30, 9, 4.6); // paseo marítimo

  const copa = new THREE.IcosahedronGeometry(1.5, 1);
  copa.translate(0, 2.6, 0);
  const arbolado = new THREE.InstancedMesh(copa, MAT.arbol, sitios.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const rng = mulberry32(42);
  sitios.forEach(([x, z], i) => {
    const s = 0.8 + rng() * 0.5;
    dummy.position.set(x, 0, z);
    dummy.scale.set(s, s * 1.15, s);
    dummy.rotation.set(0, rng() * Math.PI, 0);
    dummy.updateMatrix();
    arbolado.setMatrixAt(i, dummy.matrix);
    color.setHSL(0.29 + rng() * 0.05, 0.32, 0.82 + rng() * 0.18);
    arbolado.setColorAt(i, color);
  });
  arbolado.castShadow = true;
  escena.add(arbolado);
  const troncoGeo = new THREE.CylinderGeometry(0.16, 0.26, 2.4, 7);
  troncoGeo.translate(0, 1.2, 0);
  const troncos = new THREE.InstancedMesh(troncoGeo, MAT.tronco, sitios.length);
  sitios.forEach(([x, z], i) => {
    dummy.position.set(x, 0, z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    troncos.setMatrixAt(i, dummy.matrix);
  });
  escena.add(troncos);
}

export function construirCiudad(escena) {
  // Base, colinas y calles fusionadas por material: unas pocas llamadas.
  const p = new Piezas();
  base(p);
  colinas(p);
  calles(p);
  marcas(p);
  p.construir(escena);
  eixample(escena);
  ciutatVella(escena);
  arboles(escena);
}

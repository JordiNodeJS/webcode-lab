// Fusión global de estáticos (fase 6: rendimiento).
// Los héroes ya venían fusionados por material dentro de cada grupo y la
// ciudad igual, pero el mismo material (piedra, hierro, hueco…) se dibujaba
// una vez por héroe: 94 meshes de héroes + 20 de ciudad. Aquí todo lo
// estático no instanciado se agrupa por material y sombra en un solo mesh
// por grupo, con la transformación horneada en la geometría. La escena se
// ve igual; lo que cambia es cuántas veces se pide dibujar.
//
// Cada hito conserva un proxy invisible con su geometría completa para que
// el toque (raycast) y la caja envolvente de su etiqueta sigan funcionando
// como antes. El renderer ignora los objetos invisibles, así que el proxy
// no cuesta llamadas; el raycaster sí los intersecta.
//
// No se fusiona: instanciados (ya son una llamada por familia), el cielo y
// el mar (shader propio), el material transparente del pez (orden de
// transparencia) ni la vida (se mueve).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const materialProxy = new THREE.MeshBasicMaterial();

function geometriaHornea(mesh) {
  mesh.updateWorldMatrix(true, false);
  const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  // Atributos homogéneos para poder fusionar: posición, normal y uv.
  for (const nombre of Object.keys(geo.attributes)) {
    if (!['position', 'normal', 'uv'].includes(nombre)) geo.deleteAttribute(nombre);
  }
  if (!geo.attributes.uv) {
    const n = geo.attributes.position.count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  geo.applyMatrix4(mesh.matrixWorld);
  return geo;
}

export function fusionarEstaticos(escena, hitos) {
  const grupos = new Map(); // clave -> { material, cast, receive, geos }
  const retirar = [];
  let fusionados = 0;

  const recoger = (mesh) => {
    if (mesh.isInstancedMesh || mesh.isPoints) return;
    const mat = mesh.material;
    if (Array.isArray(mat) || mat.isShaderMaterial || mat.transparent) return;
    const clave = `${mat.uuid}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}`;
    if (!grupos.has(clave)) {
      grupos.set(clave, {
        material: mat, cast: mesh.castShadow, receive: mesh.receiveShadow, geos: [],
      });
    }
    grupos.get(clave).geos.push(geometriaHornea(mesh));
    retirar.push(mesh);
    fusionados++;
  };

  // Ciudad: meshes sueltos colgando de la escena.
  for (const hijo of [...escena.children]) {
    if (hijo.isMesh) recoger(hijo);
  }
  // Héroes: meshes de cada grupo; el grupo queda con su proxy invisible.
  for (const hito of hitos) {
    const piezasProxy = [];
    for (const hijo of [...hito.grupo.children]) {
      if (!hijo.isMesh) continue;
      piezasProxy.push(geometriaHornea(hijo));
      recoger(hijo);
    }
    // Solo salen los fusionados: lo transparente (la malla del pez) se
    // queda en su grupo y se sigue dibujando como antes.
    for (const hijo of [...hito.grupo.children]) {
      if (retirar.includes(hijo)) hito.grupo.remove(hijo);
    }
    if (piezasProxy.length) {
      // El proxy vive dentro del grupo: su geometría va en coordenadas del
      // grupo, no del mundo, o el desplazamiento se aplicaría dos veces.
      hito.grupo.updateWorldMatrix(true, false);
      const inversa = new THREE.Matrix4().copy(hito.grupo.matrixWorld).invert();
      for (const geo of piezasProxy) geo.applyMatrix4(inversa);
      const proxy = new THREE.Mesh(mergeGeometries(piezasProxy, false), materialProxy);
      proxy.visible = false;
      proxy.castShadow = false;
      proxy.receiveShadow = false;
      proxy.matrixAutoUpdate = false;
      proxy.userData.hito = hito;
      hito.grupo.add(proxy);
      proxy.updateWorldMatrix(true, false);
    }
    hito.grupo.matrixAutoUpdate = false;
  }

  for (const mesh of retirar) mesh.parent?.remove(mesh);

  let creados = 0;
  for (const grupo of grupos.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(grupo.geos, false), grupo.material);
    mesh.castShadow = grupo.cast;
    mesh.receiveShadow = grupo.receive;
    // La geometría ya lleva la posición del mundo: ni matrices ni culling
    // por frustum (la caja envolvente abarca media ciudad de todos modos).
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    escena.add(mesh);
    mesh.updateWorldMatrix(true, false);
    creados++;
  }
  return { fusionados, creados };
}

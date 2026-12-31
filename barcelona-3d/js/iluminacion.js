// Iluminación y atmósfera (fase 4): tres momentos del día conmutables
// (día mediterráneo, atardecer cálido, noche con ventanas encendidas),
// cielo con shader de degradado, niebla, sombras que acompañan al sol,
// mar con shader propio y farolas baratas. Sin binarios: todo es código.
// La transición interpola luz, cielo, niebla, exposición y emisivos en
// ~1,6 s; con prefers-reduced-motion el cambio es instantáneo y el mar
// queda quieto.
import * as THREE from 'three';
import { MAT, FACHADA_EIXAMPLE, FACHADA_VELLA } from './materiales.js';

// Cada momento es un estado completo interpolable: colores, números y la
// posición de la luz principal (sol de día y atardecer, luna de noche).
const MOMENTOS = {
  dia: {
    solPos: [90, 135, 55], solColor: 0xfff1da, solInt: 2.6,
    hemiCielo: 0xdcebe4, hemiSuelo: 0xcbb894, hemiInt: 0.95,
    niebla: 0xe9dfca, nieblaCerca: 330, nieblaLejos: 640,
    exposicion: 1.02, entornoInt: 0.5,
    cieloCenit: 0x5f9fc4, cieloHorizonte: 0xe9dfca, cieloSol: 0xfff3d8,
    disco: 1, brilloSol: 0.55, estrellas: 0, lunaInt: 0,
    marProfundo: 0x14586a, marClaro: 0x2e8b96, marCielo: 0x9fc8d4,
    marBrillo: 1, marLuces: 0,
    ventanas: 0, farolas: 0, glories: 0, hueco: 0, vidriera: 0.55,
    focos: 0, cristalW: 0,
  },
  atardecer: {
    // Sol bajo desde el oeste, sobre Collserola: sombras largas hacia el mar.
    solPos: [-150, 36, -28], solColor: 0xff9a4d, solInt: 2.25,
    hemiCielo: 0xf2b183, hemiSuelo: 0x8a6a52, hemiInt: 0.55,
    niebla: 0xf0b98a, nieblaCerca: 300, nieblaLejos: 620,
    exposicion: 1.0, entornoInt: 0.45,
    cieloCenit: 0x4a6a9a, cieloHorizonte: 0xffb37a, cieloSol: 0xffa050,
    disco: 1, brilloSol: 1.15, estrellas: 0.08, lunaInt: 0.05,
    marProfundo: 0x1c4a5e, marClaro: 0x3d7d8a, marCielo: 0xf2b183,
    marBrillo: 1.5, marLuces: 0.25,
    ventanas: 0.55, farolas: 0.75, glories: 0.6, hueco: 0.16, vidriera: 0.95,
    focos: 0.45, cristalW: 0.14,
  },
  noche: {
    // La luz principal pasa a ser la luna: fría, tenue, con sombras suaves.
    solPos: [80, 130, 60], solColor: 0x8fb4e0, solInt: 0.38,
    hemiCielo: 0x2a3d5c, hemiSuelo: 0x1c1a24, hemiInt: 0.52,
    niebla: 0x16233a, nieblaCerca: 280, nieblaLejos: 600,
    exposicion: 0.94, entornoInt: 0.3,
    cieloCenit: 0x0a1428, cieloHorizonte: 0x24365a, cieloSol: 0xffa050,
    disco: 0, brilloSol: 0.12, estrellas: 1, lunaInt: 1,
    marProfundo: 0x0a2438, marClaro: 0x16394f, marCielo: 0x2a4468,
    marBrillo: 0.55, marLuces: 1,
    ventanas: 1.15, farolas: 1, glories: 1.05, hueco: 0.38, vidriera: 1.7,
    focos: 1, cristalW: 0.3,
  },
};

const CAMPOS_COLOR = [
  'solColor', 'hemiCielo', 'hemiSuelo', 'niebla', 'cieloCenit',
  'cieloHorizonte', 'cieloSol', 'marProfundo', 'marClaro', 'marCielo',
];
const CAMPOS_NUMERO = [
  'solInt', 'hemiInt', 'nieblaCerca', 'nieblaLejos', 'exposicion',
  'entornoInt', 'disco', 'brilloSol', 'estrellas', 'lunaInt', 'marBrillo',
  'marLuces', 'ventanas', 'farolas', 'glories', 'hueco', 'vidriera',
  'focos', 'cristalW',
];

function estadoDe(nombre) {
  const preset = MOMENTOS[nombre];
  const estado = { solPos: new THREE.Vector3(...preset.solPos) };
  for (const campo of CAMPOS_COLOR) estado[campo] = new THREE.Color(preset[campo]);
  for (const campo of CAMPOS_NUMERO) estado[campo] = preset[campo];
  return estado;
}

function interpolar(desde, hasta, t) {
  const estado = { solPos: desde.solPos.clone().lerp(hasta.solPos, t) };
  for (const campo of CAMPOS_COLOR) {
    estado[campo] = desde[campo].clone().lerp(hasta[campo], t);
  }
  for (const campo of CAMPOS_NUMERO) {
    estado[campo] = desde[campo] + (hasta[campo] - desde[campo]) * t;
  }
  return estado;
}

// --- Cielo: cúpula con degradado, disco de sol/luna y estrellas tenues ---
function materialCielo() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uCenit: { value: new THREE.Color() },
      uHorizonte: { value: new THREE.Color() },
      uSolColor: { value: new THREE.Color() },
      uSolDir: { value: new THREE.Vector3(0, 1, 0) },
      uLunaDir: { value: new THREE.Vector3(80, 130, 60).normalize() },
      uDisco: { value: 1 },
      uBrilloSol: { value: 0.55 },
      uEstrellas: { value: 0 },
      uLunaInt: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vMundo;
      void main() {
        vec4 mundo = modelMatrix * vec4(position, 1.0);
        vMundo = mundo.xyz;
        gl_Position = projectionMatrix * viewMatrix * mundo;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCenit;
      uniform vec3 uHorizonte;
      uniform vec3 uSolColor;
      uniform vec3 uSolDir;
      uniform vec3 uLunaDir;
      uniform float uDisco;
      uniform float uBrilloSol;
      uniform float uEstrellas;
      uniform float uLunaInt;
      varying vec3 vMundo;

      float hash(vec3 p) {
        return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
      }

      void main() {
        vec3 dir = normalize(vMundo - cameraPosition);
        float h = dir.y;
        float t = pow(smoothstep(-0.08, 0.65, h), 0.8);
        vec3 color = mix(uHorizonte, uCenit, t);
        // Bajo el horizonte la cúpula se apaga hacia el tono de la niebla.
        color = mix(color, uHorizonte * 0.82, smoothstep(0.0, -0.25, h));
        // Resplandor y disco del sol.
        float dSol = max(dot(dir, uSolDir), 0.0);
        float resplandor = pow(dSol, 6.0) * 0.32 + pow(dSol, 60.0) * 0.55;
        float disco = smoothstep(0.99925, 0.99965, dSol) * uDisco;
        color += uSolColor * (resplandor * uBrilloSol + disco * 1.6);
        // Luna: disco pequeño y pálido, con halo corto.
        float dLuna = max(dot(dir, uLunaDir), 0.0);
        float luna = smoothstep(0.99955, 0.9998, dLuna) * uLunaInt;
        color += vec3(0.82, 0.88, 0.98) * (luna * 1.15 + pow(dLuna, 180.0) * 0.16 * uLunaInt);
        // Estrellas tenues solo en la parte alta del cielo.
        if (uEstrellas > 0.001 && h > 0.04) {
          vec3 celda = floor(dir * 190.0);
          float estrella = step(0.9982, hash(celda));
          color += vec3(0.9, 0.94, 1.0) * estrella * uEstrellas
            * smoothstep(0.04, 0.4, h) * 0.55;
        }
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

// --- Mar: oleaje normal procedural, fresnel, brillo del astro, espuma en
// la orilla y, de noche, reflejo cálido de las luces de la ciudad. Un solo
// draw por lámina (mar y dársena comparten uniforms salvo espuma/oleaje).
function materialMar(compartidos, { espuma, oleaje }) {
  return new THREE.ShaderMaterial({
    fog: false, // la niebla se aplica a mano con los uniforms de la escena
    uniforms: {
      ...compartidos,
      uEspuma: { value: espuma },
      uOleaje: { value: oleaje },
      uNieblaColor: { value: new THREE.Color() },
      uNieblaCerca: { value: 330 },
      uNieblaLejos: { value: 640 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vMundo;
      varying float vProfundidad;
      void main() {
        vec4 mundo = modelMatrix * vec4(position, 1.0);
        vMundo = mundo.xyz;
        vec4 mv = viewMatrix * mundo;
        vProfundidad = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTiempo;
      uniform vec3 uProfundo;
      uniform vec3 uClaro;
      uniform vec3 uReflejoCielo;
      uniform vec3 uLuzColor;
      uniform vec3 uLuzDir;
      uniform float uBrillo;
      uniform float uLuces;
      uniform float uEspuma;
      uniform float uOleaje;
      uniform vec3 uNieblaColor;
      uniform float uNieblaCerca;
      uniform float uNieblaLejos;
      varying vec3 vMundo;
      varying float vProfundidad;

      // Línea de costa del diorama (z de la orilla según x), aproximada
      // por tramos suaves a partir de los puntos de ciudad.js.
      float costaZ(float x) {
        float z = 42.0;
        z = mix(z, 56.0, smoothstep(-125.0, -92.0, x));
        z = mix(z, 61.0, smoothstep(-92.0, -55.0, x));
        z = mix(z, 58.0, smoothstep(-55.0, -10.0, x));
        z = mix(z, 52.0, smoothstep(-10.0, 30.0, x));
        z = mix(z, 44.0, smoothstep(30.0, 70.0, x));
        z = mix(z, 37.0, smoothstep(70.0, 105.0, x));
        z = mix(z, 33.0, smoothstep(105.0, 125.0, x));
        return z;
      }

      // Gradiente de cuatro olas sinusoidales: la normal sale de aquí,
      // sin textura de normales.
      vec2 gradienteOlas(vec2 p, float t) {
        vec2 g = vec2(0.0);
        g += vec2(0.80, 0.60) * cos(dot(p, vec2(0.80, 0.60)) * 0.55 + t * 1.15) * 0.16;
        g += vec2(-0.45, 0.89) * cos(dot(p, vec2(-0.45, 0.89)) * 0.95 + t * 1.55) * 0.10;
        g += vec2(0.97, -0.24) * cos(dot(p, vec2(0.97, -0.24)) * 1.9 + t * 2.2) * 0.055;
        g += vec2(0.20, -0.98) * cos(dot(p, vec2(0.20, -0.98)) * 3.4 + t * 2.9) * 0.028;
        return g;
      }

      void main() {
        vec2 p = vMundo.xz;
        vec2 grad = gradienteOlas(p, uTiempo) * uOleaje;
        vec3 normal = normalize(vec3(-grad.x, 1.0, -grad.y));
        vec3 vista = normalize(cameraPosition - vMundo);
        float fresnel = pow(1.0 - max(dot(vista, normal), 0.0), 3.0);
        vec3 color = mix(uProfundo, uClaro, 0.25 + fresnel * 0.55);
        color = mix(color, uReflejoCielo, fresnel * 0.45);
        // Brillo del sol o de la luna: núcleo especular y destello ancho.
        vec3 mitad = normalize(vista + uLuzDir);
        float especular = pow(max(dot(normal, mitad), 0.0), 260.0);
        float destello = pow(max(dot(normal, mitad), 0.0), 48.0);
        color += uLuzColor * (especular * 1.5 + destello * 0.22) * uBrillo;
        // Distancia a la orilla: la playa tapa el mar hasta ~5 unidades,
        // así que la espuma vive justo donde el agua se hace visible.
        float distCosta = vMundo.z - costaZ(vMundo.x);
        // Reflejo de las luces de la ciudad de noche: vetas cálidas que
        // se apagan mar adentro, sin coste de luces reales.
        if (uLuces > 0.001) {
          float vetas = 0.5 + 0.5 * sin(p.x * 2.3 + sin(p.y * 0.9 + uTiempo * 0.7) * 2.4);
          vetas *= 0.5 + 0.5 * sin(p.x * 5.1 - uTiempo * 0.5 + sin(p.y * 1.7) * 1.8);
          float cerca = exp(-max(distCosta - 5.0, 0.0) * 0.055);
          color += vec3(1.0, 0.62, 0.30) * vetas * cerca * uLuces * (0.10 + fresnel * 0.22);
        }
        // Espuma suave en la orilla, en bandas que llegan y se retiran.
        if (uEspuma > 0.001) {
          float banda = exp(-abs(distCosta - 5.6) * 0.5);
          float ritmo = 0.55 + 0.45 * sin((distCosta - 5.6) * 2.1 - uTiempo * 1.7
            + sin(p.x * 0.32) * 1.6);
          float espuma = smoothstep(0.52, 0.95, banda * ritmo) * uEspuma;
          color = mix(color, vec3(0.94, 0.96, 0.94), espuma * 0.75);
        }
        // Niebla manual, la misma que tiñe el resto de la escena.
        float niebla = smoothstep(uNieblaCerca, uNieblaLejos, vProfundidad);
        color = mix(color, uNieblaColor, niebla);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

// --- Farolas: postes instanciados y un solo Points aditivo para los
// globos. Nada de PointLights en masa. -----------------------------------
function posicionesFarolas() {
  const sitios = [];
  const fila = (x1, z1, x2, z2, paso, desvio) => {
    const largo = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.floor(largo / paso));
    const px = (-(z2 - z1) / largo) * desvio;
    const pz = ((x2 - x1) / largo) * desvio;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      sitios.push([x1 + (x2 - x1) * t + px, z1 + (z2 - z1) * t + pz]);
      sitios.push([x1 + (x2 - x1) * t - px, z1 + (z2 - z1) * t - pz]);
    }
  };
  fila(-25, -44, -25, 12, 13, 4.6); // Passeig de Gràcia
  fila(-118, 4, 114, 4, 14, 4.4); // Gran Via
  fila(-110, -55, 86, 16, 15, 4.8); // Diagonal
  fila(-19, 14, -24, 44, 11, 3.4); // Rambla
  fila(38, 8, 38, 32, 8, 2.7); // paseo del Arc
  fila(-66, 37, 108, 23, 15, 3.6); // ronda litoral
  fila(34, 43, 110, 28, 13, 3.4); // paseo marítimo
  fila(67, -62, 79, 12, 15, 3.8); // Meridiana
  return sitios;
}

function crearFarolas() {
  const sitios = posicionesFarolas();
  const grupo = new THREE.Group();
  // Postes: un InstancedMesh, sin sombra (detalle fino).
  const posteGeo = new THREE.CylinderGeometry(0.09, 0.14, 4.6, 6);
  posteGeo.translate(0, 2.3, 0);
  const postes = new THREE.InstancedMesh(posteGeo, MAT.hierro, sitios.length);
  const dummy = new THREE.Object3D();
  const posiciones = new Float32Array(sitios.length * 3);
  sitios.forEach(([x, z], i) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postes.setMatrixAt(i, dummy.matrix);
    posiciones[i * 3] = x;
    posiciones[i * 3 + 1] = 4.75;
    posiciones[i * 3 + 2] = z;
  });
  grupo.add(postes);
  // Globos: un solo Points con halo en el fragment shader.
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uIntensidad: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uPixelRatio;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(340.0 * uPixelRatio / -mv.z, 2.0, 42.0 * uPixelRatio);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensidad;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float halo = pow(max(1.0 - d, 0.0), 2.4);
        float nucleo = smoothstep(0.34, 0.05, d);
        vec3 color = vec3(1.0, 0.66, 0.34) * halo * 0.55
          + vec3(1.0, 0.85, 0.60) * nucleo;
        gl_FragColor = vec4(color * uIntensidad, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const globos = new THREE.Points(geo, material);
  globos.frustumCulled = false;
  grupo.add(globos);
  return { grupo, material, cuenta: sitios.length };
}

// Focos cálidos sutiles sobre monumentos: emisivo bajo por material, sin
// luces extra. Factor = intensidad a focos = 1 (noche).
const FOCOS = [
  [MAT.piedraSagrada, 0.16],
  [MAT.heroe, 0.07],
  [MAT.ladrillo, 0.09],
  [MAT.piedraGotica, 0.08],
  [MAT.piedra, 0.08],
  [MAT.piedraClara, 0.07],
  [MAT.piedraPedrera, 0.05],
  [MAT.ceramica, 0.04],
];

export function crearIluminacion(escena, renderer, { reducido = false, esMovil = false } = {}) {
  escena.fog = new THREE.Fog(0xe9dfca, 330, 640);

  const hemisferio = new THREE.HemisphereLight(0xdcebe4, 0xcbb894, 0.95);
  escena.add(hemisferio);

  // Luz principal con sombras: mapa ajustado a la plataforma y resolución
  // según pantalla (1024 en móvil, 2048 en escritorio). De noche sigue
  // encendida como luna tenue: el pase de sombras ya se paga de día y las
  // sombras suaves nocturnas dan volumen sin coste extra.
  const sol = new THREE.DirectionalLight(0xfff1da, 2.6);
  sol.castShadow = true;
  // Criterio de móvil fiable (fase 6): lo decide main.js con ancho,
  // puntero grueso y memoria declarada; sin window (Node) se asume
  // escritorio salvo que se pase esMovil.
  const anchoPantalla = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const ladoMapa = (esMovil || anchoPantalla < 700) ? 1024 : 2048;
  sol.shadow.mapSize.set(ladoMapa, ladoMapa);
  sol.shadow.camera.left = -160;
  sol.shadow.camera.right = 160;
  sol.shadow.camera.top = 135;
  sol.shadow.camera.bottom = -135;
  sol.shadow.camera.near = 10;
  sol.shadow.camera.far = 480;
  sol.shadow.bias = -0.0002;
  sol.shadow.normalBias = 1.0;
  escena.add(sol);
  escena.add(sol.target);

  // Cúpula de cielo.
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 18), materialCielo());
  cielo.frustumCulled = false;
  escena.add(cielo);

  // Mar: uniforms compartidos entre la lámina del mar y la dársena.
  const marCompartidos = {
    uTiempo: { value: 0 },
    uProfundo: { value: new THREE.Color() },
    uClaro: { value: new THREE.Color() },
    uReflejoCielo: { value: new THREE.Color() },
    uLuzColor: { value: new THREE.Color() },
    uLuzDir: { value: new THREE.Vector3(0, 1, 0) },
    uBrillo: { value: 1 },
    uLuces: { value: 0 },
  };
  const marMaterial = materialMar(marCompartidos, { espuma: 1, oleaje: 1 });
  const puertoMaterial = materialMar(marCompartidos, { espuma: 0, oleaje: 0.35 });
  escena.traverse((objeto) => {
    if (!objeto.isMesh) return;
    if (objeto.material === MAT.mar) objeto.material = marMaterial;
    else if (objeto.material === MAT.puerto) objeto.material = puertoMaterial;
  });

  // Farolas.
  const farolas = crearFarolas();
  escena.add(farolas.grupo);

  // Emisivos que enciende la noche: Glòries con su degradado, cristal del
  // W, huecos de los héroes y focos sobre monumentos. Las ventanas del
  // relleno van en el mapa emisivo del atlas de fachadas (materiales.js).
  MAT.cristalGlories.emissive = new THREE.Color(0xffffff);
  MAT.cristalGlories.emissiveMap = MAT.cristalGlories.map;
  MAT.cristalGlories.emissiveIntensity = 0;
  MAT.cristalGlories.needsUpdate = true;
  MAT.cristalW.emissive = new THREE.Color(0xffc98a);
  MAT.cristalW.emissiveIntensity = 0;
  MAT.hueco.emissive = new THREE.Color(0xffb45c);
  MAT.hueco.emissiveIntensity = 0;
  for (const [mat] of FOCOS) {
    mat.emissive = new THREE.Color(0xffd9a8);
    mat.emissiveIntensity = 0;
  }

  // Entorno PMREM por momento, generado en código desde una cúpula de
  // degradado con el sol de cada preset (sin RoomEnvironment): el cristal
  // y el metal reflejan el cielo que toca y no quedan negros de noche.
  const entornos = {};
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    for (const nombre of Object.keys(MOMENTOS)) {
      const preset = estadoDe(nombre);
      const escenaEntorno = new THREE.Scene();
      const cupula = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 18), materialCielo());
      const u = cupula.material.uniforms;
      u.uCenit.value.copy(preset.cieloCenit);
      u.uHorizonte.value.copy(preset.cieloHorizonte);
      u.uSolColor.value.copy(preset.cieloSol);
      u.uSolDir.value.copy(preset.solPos).normalize();
      u.uDisco.value = preset.disco;
      u.uBrilloSol.value = preset.brilloSol;
      u.uEstrellas.value = 0;
      u.uLunaInt.value = preset.lunaInt;
      escenaEntorno.add(cupula);
      entornos[nombre] = pmrem.fromScene(escenaEntorno, 0.04).texture;
    }
    pmrem.dispose();
  } catch {
    // Sin WebGL (verificación en Node) no hay entorno; la escena se
    // construye igual y los presets se aplican sin reflejos PMREM.
  }
  if (entornos.dia) escena.environment = entornos.dia;

  let momento = 'dia';
  let estado = estadoDe('dia');
  let transicion = null;

  function aplicar(e) {
    sol.position.copy(e.solPos);
    sol.color.copy(e.solColor);
    sol.intensity = e.solInt;
    hemisferio.color.copy(e.hemiCielo);
    hemisferio.groundColor.copy(e.hemiSuelo);
    hemisferio.intensity = e.hemiInt;
    escena.fog.color.copy(e.niebla);
    escena.fog.near = e.nieblaCerca;
    escena.fog.far = e.nieblaLejos;
    renderer.toneMappingExposure = e.exposicion;
    escena.environmentIntensity = e.entornoInt;
    const u = cielo.material.uniforms;
    u.uCenit.value.copy(e.cieloCenit);
    u.uHorizonte.value.copy(e.cieloHorizonte);
    u.uSolColor.value.copy(e.cieloSol);
    u.uSolDir.value.copy(e.solPos).normalize();
    u.uDisco.value = e.disco;
    u.uBrilloSol.value = e.brilloSol;
    u.uEstrellas.value = e.estrellas;
    u.uLunaInt.value = e.lunaInt;
    marCompartidos.uProfundo.value.copy(e.marProfundo);
    marCompartidos.uClaro.value.copy(e.marClaro);
    marCompartidos.uReflejoCielo.value.copy(e.marCielo);
    marCompartidos.uLuzColor.value.copy(e.solColor);
    marCompartidos.uLuzDir.value.copy(e.solPos).normalize();
    marCompartidos.uBrillo.value = e.marBrillo;
    marCompartidos.uLuces.value = e.marLuces;
    for (const mat of [marMaterial, puertoMaterial]) {
      mat.uniforms.uNieblaColor.value.copy(e.niebla);
      mat.uniforms.uNieblaCerca.value = e.nieblaCerca;
      mat.uniforms.uNieblaLejos.value = e.nieblaLejos;
    }
    FACHADA_EIXAMPLE.emissiveIntensity = e.ventanas;
    FACHADA_VELLA.emissiveIntensity = e.ventanas;
    farolas.material.uniforms.uIntensidad.value = e.farolas;
    MAT.cristalGlories.emissiveIntensity = e.glories;
    MAT.cristalW.emissiveIntensity = e.cristalW;
    MAT.hueco.emissiveIntensity = e.hueco;
    MAT.vidriera.emissiveIntensity = e.vidriera;
    for (const [mat, factor] of FOCOS) mat.emissiveIntensity = e.focos * factor;
  }

  aplicar(estado);

  return {
    get momento() { return momento; },
    // Intensidad de las luces artificiales del momento vigente (0 de día,
    // ~0,75 al atardecer, 1 de noche): la vida de la fase 5 enciende
    // faros y luces de navegación al mismo ritmo que las farolas.
    get luces() { return estado.farolas; },
    farolas: farolas.cuenta,
    // Cambia de momento con transición suave (instantánea si el usuario
    // prefiere movimiento reducido). El entorno PMREM se intercambia a
    // mitad de camino, cuando la intensidad ya acompaña al nuevo cielo.
    cambiar(nombre, ahoraMs = performance.now()) {
      if (!MOMENTOS[nombre] || (nombre === momento && !transicion)) return;
      momento = nombre;
      const destino = estadoDe(nombre);
      if (reducido) {
        estado = destino;
        transicion = null;
        if (entornos[nombre]) escena.environment = entornos[nombre];
        aplicar(estado);
        return;
      }
      transicion = {
        desde: estado, hasta: destino, inicio: ahoraMs,
        duracion: 1600, entornoCambiado: false, destinoNombre: nombre,
      };
    },
    // Avanza la transición y el tiempo del mar. Con movimiento reducido
    // el mar queda quieto (tiempo fijo) y no hay transición que avanzar.
    actualizar(segundos, ahoraMs = performance.now()) {
      if (!reducido) marCompartidos.uTiempo.value = segundos;
      if (!transicion) return;
      const t = Math.min(1, (ahoraMs - transicion.inicio) / transicion.duracion);
      const suave = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      estado = interpolar(transicion.desde, transicion.hasta, suave);
      if (t >= 0.5 && !transicion.entornoCambiado) {
        transicion.entornoCambiado = true;
        if (entornos[transicion.destinoNombre]) {
          escena.environment = entornos[transicion.destinoNombre];
        }
      }
      aplicar(estado);
      if (t >= 1) transicion = null;
    },
    redimensionar(pixelRatio) {
      farolas.material.uniforms.uPixelRatio.value = pixelRatio;
    },
    // Para verificación en Node: estado y uniforms vigentes.
    depurar() {
      return {
        momento, estado, sol, hemisferio, cielo,
        marCompartidos, marMaterial, puertoMaterial, farolas,
        entornos: Object.keys(entornos),
      };
    },
  };
}

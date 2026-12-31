// Experimento 02 · Barcelona 3D — fase 3: texturas, ciudad a color de día.
// Escena, cámara orbital con límites, luz provisional, etiquetas y ficha.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { construirCiudad } from './ciudad.js';
import { construirHeroes } from './heroes.js';

const contenedor = document.getElementById('escena');
const cargando = document.getElementById('cargando');
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
contenedor.appendChild(renderer.domElement);

const escena = new THREE.Scene();
escena.fog = new THREE.Fog(0xe9dfca, 330, 640);
// Entorno neutro para que cristal y metal reflejen algo real (la luz de
// tres momentos con cielo propio es la fase 4).
const pmrem = new THREE.PMREMGenerator(renderer);
escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.5;

const camara = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 1200);
const VISTA_INICIAL = { pos: new THREE.Vector3(98, 76, 168), objetivo: new THREE.Vector3(-4, 7, -8) };
const VISTA_CENITAL = { pos: new THREE.Vector3(0, 268, 46), objetivo: new THREE.Vector3(0, 0, -4) };
camara.position.copy(VISTA_INICIAL.pos);

const controles = new OrbitControls(camara, renderer.domElement);
controles.target.copy(VISTA_INICIAL.objetivo);
controles.enableDamping = true;
controles.dampingFactor = 0.06;
controles.minDistance = 42;
controles.maxDistance = 335;
controles.maxPolarAngle = 1.45; // no atravesar el suelo
controles.minPolarAngle = 0.1;
controles.autoRotate = !reducido;
controles.autoRotateSpeed = 0.45;
controles.update();

// Luz de día provisional (la de tres momentos es la fase 4): sol con sombras suaves + relleno de cielo.
escena.add(new THREE.HemisphereLight(0xdcebe4, 0xcbb894, 0.95));
const sol = new THREE.DirectionalLight(0xfff1da, 2.6);
sol.position.set(90, 135, 55);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
sol.shadow.camera.left = -165;
sol.shadow.camera.right = 165;
sol.shadow.camera.top = 140;
sol.shadow.camera.bottom = -140;
sol.shadow.camera.near = 20;
sol.shadow.camera.far = 420;
sol.shadow.bias = -0.0006;
sol.shadow.normalBias = 0.6;
escena.add(sol);

construirCiudad(escena);
const hitos = construirHeroes(escena);

// Etiquetas HTML proyectadas sobre cada hito.
const capaEtiquetas = document.getElementById('etiquetas');
let etiquetasVisibles = true;
for (const hito of hitos) {
  const el = document.createElement('span');
  el.className = 'etiqueta';
  el.textContent = hito.nombre;
  capaEtiquetas.appendChild(el);
  hito.elemento = el;
}
const proyectado = new THREE.Vector3();
function actualizarEtiquetas() {
  for (const hito of hitos) {
    if (!etiquetasVisibles) {
      hito.elemento.style.display = 'none';
      continue;
    }
    proyectado.copy(hito.etiqueta).project(camara);
    const detras = proyectado.z > 1 || proyectado.z < -1;
    hito.elemento.style.display = detras ? 'none' : 'block';
    if (!detras) {
      hito.elemento.style.left = `${(proyectado.x * 0.5 + 0.5) * window.innerWidth}px`;
      hito.elemento.style.top = `${(-proyectado.y * 0.5 + 0.5) * window.innerHeight}px`;
    }
  }
}

// Ficha simple al tocar un hito (sin confundir el toque con el arrastre).
const ficha = document.getElementById('ficha');
const fichaNombre = document.getElementById('ficha-nombre');
const fichaDato = document.getElementById('ficha-dato');
document.getElementById('ficha-cerrar').addEventListener('click', () => { ficha.hidden = true; });

const raycaster = new THREE.Raycaster();
const puntero = new THREE.Vector2();
let inicioToque = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  inicioToque = [e.clientX, e.clientY];
  controles.autoRotate = false;
});
renderer.domElement.addEventListener('wheel', () => { controles.autoRotate = false; }, { passive: true });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!inicioToque) return;
  const movido = Math.hypot(e.clientX - inicioToque[0], e.clientY - inicioToque[1]);
  inicioToque = null;
  if (movido > 6) return; // era un arrastre, no un toque
  puntero.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(puntero, camara);
  const impactos = raycaster.intersectObjects(hitos.map((h) => h.grupo), true);
  const hito = impactos[0]?.object.userData.hito;
  if (hito) {
    fichaNombre.textContent = hito.nombre;
    fichaDato.textContent = hito.dato;
    ficha.hidden = false;
  } else {
    ficha.hidden = true;
  }
});

// Botones de vista y de etiquetas.
function irA(vista) {
  controles.autoRotate = false;
  camara.position.copy(vista.pos);
  controles.target.copy(vista.objetivo);
  controles.update();
}
document.getElementById('btn-inicial').addEventListener('click', () => irA(VISTA_INICIAL));
document.getElementById('btn-cenital').addEventListener('click', () => irA(VISTA_CENITAL));
const btnEtiquetas = document.getElementById('btn-etiquetas');
btnEtiquetas.addEventListener('click', () => {
  etiquetasVisibles = !etiquetasVisibles;
  btnEtiquetas.setAttribute('aria-pressed', String(etiquetasVisibles));
});

window.addEventListener('resize', () => {
  camara.aspect = window.innerWidth / window.innerHeight;
  camara.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let primerFotograma = true;
function animar() {
  requestAnimationFrame(animar);
  // El desplazamiento no puede perder la ciudad.
  controles.target.x = THREE.MathUtils.clamp(controles.target.x, -110, 110);
  controles.target.y = THREE.MathUtils.clamp(controles.target.y, 0, 45);
  controles.target.z = THREE.MathUtils.clamp(controles.target.z, -85, 80);
  controles.update();
  renderer.render(escena, camara);
  actualizarEtiquetas();
  if (primerFotograma) {
    primerFotograma = false;
    cargando.classList.add('oculto');
  }
}
animar();

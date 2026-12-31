// Experimento 02 · Barcelona 3D — experimento cerrado del laboratorio.
// Escena, cámara orbital con límites, tres momentos del día, etiquetas y
// ficha. Rendimiento: estáticos fusionados por material (fusion.js),
// pixelRatio con tope según dispositivo y ajuste dinámico si los FPS
// caen, pausa total con la pestaña oculta y etiquetas por transform.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { construirCiudad } from './ciudad.js';
import { construirHeroes } from './heroes.js';
import { crearIluminacion } from './iluminacion.js';
import { crearVida } from './vida.js';
import { fusionarEstaticos } from './fusion.js';

const contenedor = document.getElementById('escena');
const cargando = document.getElementById('cargando');
const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Móvil modesto: pantalla estrecha, puntero grueso o poca memoria
// declarada. Ahí el tope de píxeles baja a 1,5 (en un móvil con DPR 3 eso
// es la cuarta parte de píxeles que a resolución nativa).
const esMovil = window.innerWidth < 820
  || window.matchMedia('(pointer: coarse)').matches
  || (navigator.deviceMemory && navigator.deviceMemory <= 4);
const TOPE_PIXELES = esMovil ? 1.5 : 2;
// Escalones de resolución dinámica, de mejor a peor. Solo se baja si los
// FPS caen de verdad y se sube con histéresis para no oscilar.
const ESCALONES = [...new Set([Math.min(window.devicePixelRatio || 1, TOPE_PIXELES), 1.25, 1])]
  .sort((a, b) => b - a);
let escalon = 0;
const pixelRatio = () => ESCALONES[escalon];

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(pixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.domElement.tabIndex = 0;
renderer.domElement.setAttribute('aria-label',
  'Barcelona en miniatura en 3D. Arrastra o usa las flechas para girar, '
  + 'rueda o pellizco para acercar, toca un edificio para ver su nombre.');
contenedor.appendChild(renderer.domElement);

const escena = new THREE.Scene();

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

construirCiudad(escena);
const hitos = construirHeroes(escena);

// Iluminación de tres momentos (día al arrancar), cielo, mar con shader,
// farolas y emisivos nocturnos. Se crea tras la ciudad para sustituir el
// material del mar por su shader.
const iluminacion = crearIluminacion(escena, renderer, { reducido, esMovil });
iluminacion.redimensionar(pixelRatio());

// Fusión global de estáticos: ciudad y héroes pasan de ~114 meshes a un
// mesh por material y sombra. La vida se crea después y no se toca.
fusionarEstaticos(escena, hitos);

// Vida en miniatura: tráfico, peatones, barcos, sombrillas y gaviotas.
// Los faros siguen la intensidad de luces del momento del día.
const vida = crearVida(escena, { reducido });
vida.redimensionar(pixelRatio());

// Todo lo que no se mueve deja de recalcular su matriz cada frame. La
// goleta es el único mesh suelto que se desplaza; los instanciados de la
// vida mueven instancias, no el objeto.
escena.traverse((obj) => {
  if ((obj.isMesh || obj.isPoints || obj.isGroup) && !obj.userData.movil) {
    obj.matrixAutoUpdate = false;
  }
});
escena.updateMatrixWorld(true);

// Etiquetas HTML proyectadas sobre cada hito. Se colocan con transform
// (sin layout) y solo se recalculan cuando la cámara o la ventana cambian.
const capaEtiquetas = document.getElementById('etiquetas');
let etiquetasVisibles = true;
for (const hito of hitos) {
  const el = document.createElement('span');
  el.className = 'etiqueta';
  el.textContent = hito.nombre;
  capaEtiquetas.appendChild(el);
  hito.elemento = el;
  hito.colocada = { el, x: 0, y: 0, ancho: hito.nombre.length * 6.8 + 18 };
}
const proyectado = new THREE.Vector3();
const camaraAnterior = new THREE.Vector3(Infinity, 0, 0);
const giroAnterior = new THREE.Quaternion();
let anchoAnterior = 0;
let altoAnterior = 0;
let etiquetasSucias = true;
function actualizarEtiquetas() {
  const camaraQuieta = camara.position.equals(camaraAnterior)
    && camara.quaternion.equals(giroAnterior)
    && window.innerWidth === anchoAnterior && window.innerHeight === altoAnterior;
  if (camaraQuieta && !etiquetasSucias) return;
  etiquetasSucias = false;
  camaraAnterior.copy(camara.position);
  giroAnterior.copy(camara.quaternion);
  anchoAnterior = window.innerWidth;
  altoAnterior = window.innerHeight;
  // Cada etiqueta se ancla justo sobre su edificio (con tallo guía en CSS)
  // y un relajado en pantalla las separa si dos caen encima en esta vista.
  const colocadas = [];
  for (const hito of hitos) {
    if (!etiquetasVisibles) {
      hito.elemento.style.display = 'none';
      continue;
    }
    proyectado.copy(hito.etiqueta).project(camara);
    const detras = proyectado.z > 1 || proyectado.z < -1;
    hito.elemento.style.display = detras ? 'none' : 'block';
    if (!detras) {
      hito.colocada.x = (proyectado.x * 0.5 + 0.5) * window.innerWidth;
      hito.colocada.y = (-proyectado.y * 0.5 + 0.5) * window.innerHeight;
      colocadas.push(hito.colocada);
    }
  }
  for (let pasada = 0; pasada < 4; pasada++) {
    for (let i = 0; i < colocadas.length; i++) {
      for (let j = i + 1; j < colocadas.length; j++) {
        const a = colocadas[i];
        const b = colocadas[j];
        const solapaX = Math.abs(a.x - b.x) < (a.ancho + b.ancho) / 2;
        const dy = b.y - a.y;
        if (solapaX && Math.abs(dy) < 19) {
          const empuje = (19 - Math.abs(dy)) / 2 + 0.5;
          const signo = dy >= 0 ? 1 : -1;
          a.y -= empuje * signo;
          b.y += empuje * signo;
        }
      }
    }
  }
  for (const c of colocadas) {
    c.el.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0) translate(-50%, calc(-100% - 12px))`;
  }
}

// Ficha simple al tocar un hito (sin confundir el toque con el arrastre).
// El raycast va contra los proxies invisibles que deja fusion.js.
const ficha = document.getElementById('ficha');
const fichaNombre = document.getElementById('ficha-nombre');
const fichaDato = document.getElementById('ficha-dato');
document.getElementById('ficha-cerrar').addEventListener('click', () => { ficha.hidden = true; });

const raycaster = new THREE.Raycaster();
const puntero = new THREE.Vector2();
const proxies = hitos.map((h) => h.grupo);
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
  const impactos = raycaster.intersectObjects(proxies, true);
  const hito = impactos[0]?.object.userData.hito;
  if (hito) {
    fichaNombre.textContent = hito.nombre;
    fichaDato.textContent = hito.dato;
    ficha.hidden = false;
  } else {
    ficha.hidden = true;
  }
});

// Teclado: flechas giran alrededor del objetivo, +/- acercan y alejan.
renderer.domElement.addEventListener('keydown', (e) => {
  const paso = 0.12;
  const desplazamiento = new THREE.Vector3().subVectors(camara.position, controles.target);
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    desplazamiento.applyAxisAngle(new THREE.Vector3(0, 1, 0),
      e.key === 'ArrowLeft' ? paso : -paso);
  } else if (e.key === '+' || e.key === '=') {
    desplazamiento.multiplyScalar(0.88);
  } else if (e.key === '-') {
    desplazamiento.multiplyScalar(1.14);
  } else {
    return;
  }
  e.preventDefault();
  controles.autoRotate = false;
  camara.position.copy(controles.target).add(desplazamiento);
  controles.update();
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
  etiquetasSucias = true;
  btnEtiquetas.setAttribute('aria-pressed', String(etiquetasVisibles));
});

// Botones de momento del día: uno activo, con aria-pressed.
const botonesMomento = [...document.querySelectorAll('[data-momento]')];
for (const boton of botonesMomento) {
  boton.addEventListener('click', () => {
    iluminacion.cambiar(boton.dataset.momento);
    for (const otro of botonesMomento) {
      otro.setAttribute('aria-pressed', String(otro === boton));
    }
  });
}

function aplicarTamano() {
  camara.aspect = window.innerWidth / window.innerHeight;
  camara.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight);
  iluminacion.redimensionar(pixelRatio());
  vida.redimensionar(pixelRatio());
  etiquetasSucias = true;
}
window.addEventListener('resize', aplicarTamano);

// Resolución dinámica honesta: si la media de FPS se queda por debajo de
// 45 durante unos segundos, baja un escalón de píxeles; si sobra fluidez
// (>58) durante un buen rato, vuelve a subir. Enfriamiento entre cambios
// para que no oscile. Nunca se quitan héroes, vida ni momentos.
let fpsMedia = 60;
let ultimoCambioResolucion = performance.now();
function vigilarResolucion(ahora, dt) {
  if (dt <= 0 || dt > 0.25) return;
  fpsMedia += ((1 / dt) - fpsMedia) * 0.04;
  if (ahora - ultimoCambioResolucion < 4000) return;
  if (fpsMedia < 45 && escalon < ESCALONES.length - 1) {
    escalon++;
    ultimoCambioResolucion = ahora;
    aplicarTamano();
  } else if (fpsMedia > 58 && escalon > 0 && ahora - ultimoCambioResolucion > 12000) {
    escalon--;
    ultimoCambioResolucion = ahora;
    aplicarTamano();
  }
}

// Pausa total con la pestaña oculta o la escena fuera de pantalla: ni
// render ni simulación, y al volver el reloj arranca de cero (sin salto).
let enPantalla = true;
let animando = false;
let ultimoInstante = performance.now();
let primerFotograma = true;
function animar() {
  if (!enPantalla || document.hidden) {
    animando = false;
    return;
  }
  requestAnimationFrame(animar);
  // El desplazamiento no puede perder la ciudad.
  controles.target.x = THREE.MathUtils.clamp(controles.target.x, -110, 110);
  controles.target.y = THREE.MathUtils.clamp(controles.target.y, 0, 45);
  controles.target.z = THREE.MathUtils.clamp(controles.target.z, -85, 80);
  controles.update();
  const ahora = performance.now();
  const dt = Math.min(0.05, (ahora - ultimoInstante) / 1000);
  ultimoInstante = ahora;
  vigilarResolucion(ahora, dt);
  iluminacion.actualizar(ahora / 1000, ahora);
  vida.actualizar(dt, iluminacion.luces);
  renderer.render(escena, camara);
  actualizarEtiquetas();
  if (primerFotograma) {
    primerFotograma = false;
    cargando.classList.add('oculto');
  }
}
function arrancar() {
  if (animando || !enPantalla || document.hidden) return;
  animando = true;
  ultimoInstante = performance.now();
  fpsMedia = 60;
  requestAnimationFrame(animar);
}
document.addEventListener('visibilitychange', arrancar);
new IntersectionObserver((entradas) => {
  enPantalla = entradas[0].isIntersecting;
  arrancar();
}).observe(renderer.domElement);
arrancar();

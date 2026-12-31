// Experimento 02 · Barcelona 3D — fase 5: vida y detalle fino.
// Escena, cámara orbital con límites, tres momentos del día, etiquetas y ficha.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { construirCiudad } from './ciudad.js';
import { construirHeroes } from './heroes.js';
import { crearIluminacion } from './iluminacion.js';
import { crearVida } from './vida.js';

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
const iluminacion = crearIluminacion(escena, renderer, { reducido });
iluminacion.redimensionar(Math.min(window.devicePixelRatio, 2));

// Vida de la fase 5: tráfico, peatones, barcos, sombrillas y gaviotas.
// Los faros siguen la intensidad de luces del momento del día.
const vida = crearVida(escena, { reducido });
vida.redimensionar(Math.min(window.devicePixelRatio, 2));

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
      colocadas.push({
        el: hito.elemento,
        x: (proyectado.x * 0.5 + 0.5) * window.innerWidth,
        y: (-proyectado.y * 0.5 + 0.5) * window.innerHeight,
        ancho: hito.nombre.length * 6.8 + 18,
      });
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
    c.el.style.left = `${c.x}px`;
    c.el.style.top = `${c.y}px`;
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

window.addEventListener('resize', () => {
  camara.aspect = window.innerWidth / window.innerHeight;
  camara.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  iluminacion.redimensionar(Math.min(window.devicePixelRatio, 2));
  vida.redimensionar(Math.min(window.devicePixelRatio, 2));
});

let primerFotograma = true;
let ultimoInstante = performance.now();
function animar() {
  requestAnimationFrame(animar);
  // El desplazamiento no puede perder la ciudad.
  controles.target.x = THREE.MathUtils.clamp(controles.target.x, -110, 110);
  controles.target.y = THREE.MathUtils.clamp(controles.target.y, 0, 45);
  controles.target.z = THREE.MathUtils.clamp(controles.target.z, -85, 80);
  controles.update();
  const ahora = performance.now();
  // dt recortado: al volver de otra pestaña la vida no da un salto.
  const dt = Math.min(0.05, (ahora - ultimoInstante) / 1000);
  ultimoInstante = ahora;
  iluminacion.actualizar(ahora / 1000, ahora);
  vida.actualizar(dt, iluminacion.luces);
  renderer.render(escena, camara);
  actualizarEtiquetas();
  if (primerFotograma) {
    primerFotograma = false;
    cargando.classList.add('oculto');
  }
}
animar();

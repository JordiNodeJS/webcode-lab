// Texturas de la fase 3: materiales PBR generados (atlas en base64) y
// texturas procedurales dibujadas en canvas al cargar. Nada lleva sombras
// cocidas: la luz la pone la escena. Los mapas de color van en sRGB y los
// de datos (normal, rugosidad) en lineal, como pide Three.js.
import * as THREE from 'three';
import { ATLAS_COLOR, ATLAS_NORMAL, ATLAS_RUGOSIDAD } from './atlas.js';

const enNavegador = typeof document !== 'undefined';

// Aleatorio con semilla local (no importar de materiales.js: sería circular).
function rngDe(semilla) {
  let a = semilla >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function preparar(tex, { color = true, repetir = true } = {}) {
  tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (repetir) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = 8;
  return tex;
}

// En Node (verificación sin navegador) no hay canvas ni Image: se devuelve
// una textura de datos mínima con el mismo colorSpace para poder construir
// la escena y contar llamadas.
function texturaDatos(color, opciones) {
  const datos = new Uint8Array([200, 190, 170, 255]);
  const tex = new THREE.DataTexture(datos, 1, 1);
  tex.needsUpdate = true;
  return preparar(tex, opciones);
}

// --- Atlas generado: se recorta cada celda a su propio canvas para poder
// repetirla con RepeatWrapping sin sangrado de la celda vecina. -----------
const CELDAS = { sagrada: [0, 0], ladrillo: [1, 0], trencadis: [0, 1], pedrera: [1, 1] };
const COLOR_MEDIO = { sagrada: '#e3cda6', ladrillo: '#b85a3e', trencadis: '#7fb8ad', pedrera: '#e6dcc2' };
const imagenesAtlas = {};

function imagenAtlas(clave, fuente) {
  if (!imagenesAtlas[clave]) {
    const img = new Image();
    img.src = fuente;
    imagenesAtlas[clave] = img;
  }
  return imagenesAtlas[clave];
}

export function texturaGenerada(nombre, tipo = 'color') {
  const opciones = { color: tipo === 'color' };
  if (!enNavegador) return texturaDatos(nombre, opciones);
  const [cx, cy] = CELDAS[nombre];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  // Color medio mientras llega la imagen: nada de negro en el primer fotograma.
  ctx.fillStyle = tipo === 'color' ? COLOR_MEDIO[nombre] : tipo === 'normal' ? '#8080ff' : '#d9d9d9';
  ctx.fillRect(0, 0, 512, 512);
  const tex = preparar(new THREE.CanvasTexture(canvas), opciones);
  const fuente = tipo === 'color' ? ATLAS_COLOR : tipo === 'normal' ? ATLAS_NORMAL : ATLAS_RUGOSIDAD;
  const img = imagenAtlas(tipo, fuente);
  const pintar = () => {
    ctx.drawImage(img, cx * 512, cy * 512, 512, 512, 0, 0, 512, 512);
    tex.needsUpdate = true;
  };
  if (img.complete && img.naturalWidth) pintar();
  else img.addEventListener('load', pintar, { once: true });
  return tex;
}

// Juego PBR completo de un material generado.
export function pbrGenerado(nombre, { repeticion = 1 } = {}) {
  const map = texturaGenerada(nombre, 'color');
  const normalMap = texturaGenerada(nombre, 'normal');
  const roughnessMap = texturaGenerada(nombre, 'rugosidad');
  for (const tex of [map, normalMap, roughnessMap]) tex.repeat.set(repeticion, repeticion);
  return { map, normalMap, roughnessMap };
}

// --- Texturas procedurales -------------------------------------------------
// Se dibujan con envoltura: cada motivo se pinta también desplazado ±tamaño
// para que la repetición no tenga corte.
function lienzo(ancho, alto, dibujar, opciones = {}) {
  if (!enNavegador) return texturaDatos('procedural', opciones);
  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;
  dibujar(canvas.getContext('2d'), ancho, alto);
  return preparar(new THREE.CanvasTexture(canvas), opciones);
}

function grano(ctx, w, h, rng, n, colores, rMax = 2.2, alfa = 0.16) {
  for (let i = 0; i < n; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.6 + rng() * rMax;
    ctx.globalAlpha = alfa * (0.4 + rng() * 0.6);
    ctx.fillStyle = colores[Math.floor(rng() * colores.length)];
    for (const dx of [-w, 0, w]) {
      for (const dy of [-h, 0, h]) {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

const RECETAS = {
  asfalto(ctx, w, h) {
    const rng = rngDe(101);
    ctx.fillStyle = '#4c4a48';
    ctx.fillRect(0, 0, w, h);
    grano(ctx, w, h, rng, 2600, ['#5a5754', '#3f3d3b', '#68635c', '#2f2e2c'], 1.8, 0.5);
    grano(ctx, w, h, rng, 260, ['#7a746a', '#8a8174'], 1.2, 0.35);
  },
  panot(ctx, w, h) {
    const rng = rngDe(202);
    ctx.fillStyle = '#c9b797';
    ctx.fillRect(0, 0, w, h);
    const t = w / 4;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const x = i * t;
        const y = j * t;
        ctx.fillStyle = ['#d2bf9e', '#c4ae8a', '#cbb693'][(i + j) % 3];
        ctx.fillRect(x + 2, y + 2, t - 4, t - 4);
        // Flor de panot simplificada: cuatro pétalos y centro.
        ctx.strokeStyle = 'rgba(122,102,74,0.55)';
        ctx.lineWidth = 3;
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          ctx.beginPath();
          ctx.arc(x + t / 2 + dx * t * 0.2, y + t / 2 + dy * t * 0.2, t * 0.16, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x + t / 2, y + t / 2, t * 0.09, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    grano(ctx, w, h, rng, 700, ['#b39d76', '#e0cda6'], 1.6, 0.25);
  },
  arena(ctx, w, h) {
    const rng = rngDe(303);
    ctx.fillStyle = '#e8d29e';
    ctx.fillRect(0, 0, w, h);
    grano(ctx, w, h, rng, 3200, ['#f2e2b4', '#dcc084', '#cdb078', '#fff3cf'], 1.7, 0.55);
  },
  sueloUrbano(ctx, w, h) {
    const rng = rngDe(404);
    ctx.fillStyle = '#d9c8a8';
    ctx.fillRect(0, 0, w, h);
    const t = w / 2;
    ctx.strokeStyle = 'rgba(150,130,98,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * t, 0); ctx.lineTo(i * t, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * t); ctx.lineTo(w, i * t); ctx.stroke();
    }
    grano(ctx, w, h, rng, 1500, ['#c9b48c', '#e8dabd', '#bfa87e'], 2.4, 0.3);
  },
  hormigon(ctx, w, h) {
    const rng = rngDe(505);
    ctx.fillStyle = '#b7ab96';
    ctx.fillRect(0, 0, w, h);
    grano(ctx, w, h, rng, 1800, ['#c6bba4', '#a79a82', '#d2c7ae'], 2.2, 0.35);
    ctx.strokeStyle = 'rgba(110,98,78,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  },
  colina(ctx, w, h) {
    const rng = rngDe(606);
    ctx.fillStyle = '#6f8f57';
    ctx.fillRect(0, 0, w, h);
    grano(ctx, w, h, rng, 900, ['#7fa065', '#5d7f49', '#8fae6d', '#4f7040'], 9, 0.5);
    grano(ctx, w, h, rng, 2400, ['#86a868', '#597a45', '#9ab877'], 2.4, 0.55);
  },
  teja(ctx, w, h) {
    const rng = rngDe(707);
    ctx.fillStyle = '#a8542f';
    ctx.fillRect(0, 0, w, h);
    const filas = 8;
    const cols = 8;
    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < cols; c++) {
        const x = (c + (f % 2) * 0.5) * (w / cols);
        const y = f * (h / filas);
        ctx.fillStyle = ['#b85f36', '#9c4c2a', '#c06a3e', '#a8542f'][(f * 3 + c) % 4];
        for (const dx of [-w, 0]) {
          ctx.beginPath();
          ctx.arc(x + dx + w / cols / 2, y + h / filas, w / cols / 2 - 2, Math.PI, 0);
          ctx.fill();
        }
      }
    }
    grano(ctx, w, h, rng, 500, ['#8f4526', '#cf7c4c'], 1.8, 0.3);
  },
  escamasBatllo(ctx, w, h) {
    const rng = rngDe(808);
    ctx.fillStyle = '#7d5a86';
    ctx.fillRect(0, 0, w, h);
    const filas = 9;
    const cols = 9;
    const colores = ['#8a6a96', '#6f87a8', '#5f9a94', '#a87a8a', '#7a6aa8'];
    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < cols; c++) {
        const x = (c + (f % 2) * 0.5) * (w / cols);
        const y = f * (h / filas);
        ctx.fillStyle = colores[(f * 2 + c) % colores.length];
        for (const dx of [-w, 0]) {
          ctx.beginPath();
          ctx.arc(x + dx + w / cols / 2, y + h / filas, w / cols / 2 - 1.5, Math.PI, 0);
          ctx.fill();
        }
      }
    }
    grano(ctx, w, h, rng, 350, ['#ffffff', '#4a5a7a'], 1.4, 0.18);
  },
  piedraGotica(ctx, w, h) {
    const rng = rngDe(909);
    ctx.fillStyle = '#a68f6f';
    ctx.fillRect(0, 0, w, h);
    const filas = 6;
    for (let f = 0; f < filas; f++) {
      const y = f * (h / filas);
      let x = (f % 2) * -w / 6;
      while (x < w) {
        const ancho = w / 3 + rng() * w / 8;
        ctx.fillStyle = ['#b19876', '#9c8464', '#aa9270', '#8f7a5c'][Math.floor(rng() * 4)];
        ctx.fillRect(x + 2, y + 2, ancho - 4, h / filas - 4);
        x += ancho;
      }
    }
    grano(ctx, w, h, rng, 2200, ['#c2ab86', '#7d6a50', '#d0bc96'], 2, 0.4);
  },
  revoque(ctx, w, h) {
    const rng = rngDe(111);
    ctx.fillStyle = '#efe4cc';
    ctx.fillRect(0, 0, w, h);
    grano(ctx, w, h, rng, 1300, ['#e6d8ba', '#f7efdb', '#dcc9a4'], 3, 0.3);
  },
  patioVerde(ctx, w, h) {
    const rng = rngDe(212);
    ctx.fillStyle = '#7d9a63';
    ctx.fillRect(0, 0, w, h);
    grano(ctx, w, h, rng, 500, ['#8cab70', '#6b8a54', '#9ab877'], 7, 0.5);
    grano(ctx, w, h, rng, 1200, ['#86a868', '#5f7f4a'], 2.2, 0.5);
  },
  ceramicaPalau(ctx, w, h) {
    const rng = rngDe(313);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(0, 0, w, h);
    const colores = ['#c8552e', '#e3a72f', '#2e7d6b', '#31588f', '#a83a5a', '#f2e2b4'];
    for (let i = 0; i < 420; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 7 + rng() * 15;
      ctx.fillStyle = colores[Math.floor(rng() * colores.length)];
      for (const dx of [-w, 0, w]) {
        for (const dy of [-h, 0, h]) {
          ctx.beginPath();
          ctx.moveTo(x + dx, y + dy - r);
          ctx.lineTo(x + dx + r * 0.8, y + dy + r * 0.6);
          ctx.lineTo(x + dx - r * 0.8, y + dy + r * 0.6);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  },
  vidriera(ctx, w, h) {
    const rng = rngDe(414);
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(0, 0, w, h);
    const colores = ['#31588f', '#7a3a5a', '#c8952f', '#2e7d6b', '#5a7ab8', '#a83a3a'];
    const t = w / 6;
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = colores[Math.floor(rng() * colores.length)];
        ctx.globalAlpha = 0.75;
        ctx.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
      }
    }
    ctx.globalAlpha = 1;
  },
  bandera(ctx, w, h) {
    ctx.fillStyle = '#f2c230';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c02a2a';
    for (let i = 0; i < 4; i++) ctx.fillRect(0, h * (0.1 + i * 0.22), w, h * 0.11);
  },
};

export function texturaProcedural(nombre) {
  const receta = RECETAS[nombre];
  if (!receta) throw new Error(`Textura procedural desconocida: ${nombre}`);
  return lienzo(256, 256, receta);
}

// Cristal de la Torre Glòries: degradado azul abajo a rojo arriba con
// retícula de ventanas. La UV del lathe va de 0 a 1 en altura (escalada ×9
// en heroes.js, así que aquí el degradado se dibuja para repetir suave).
export function texturaGlories() {
  return lienzo(256, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#274b73');
    grad.addColorStop(0.38, '#2e7d8f');
    grad.addColorStop(0.68, '#7a5a7d');
    grad.addColorStop(1, '#a83a3a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const rng = rngDe(515);
    for (let f = 0; f < 36; f++) {
      for (let c = 0; c < 18; c++) {
        ctx.globalAlpha = 0.16 + rng() * 0.3;
        ctx.fillStyle = rng() > 0.5 ? '#dceef2' : '#16283d';
        ctx.fillRect(c * (w / 18) + 2, f * (h / 36) + 2, w / 18 - 4, h / 36 - 4);
      }
    }
    ctx.globalAlpha = 1;
  });
}

// --- Fachadas de relleno ---------------------------------------------------
// Lienzo 1024×512: mitad izquierda fachada completa (planta baja con tiendas
// + plantas), mitad derecha azotea. La geometría mapea cada cara lateral a la
// mitad izquierda y la tapa a la derecha, así un solo material por variante.
const PALETAS = {
  eixample: {
    paredes: ['#e8d3ac', '#dfc49c', '#e2b48e', '#d9b8a0', '#e6cfae'],
    persiana: '#5d7a5a',
    toldos: ['#c8552e', '#2e7d6b', '#e3a72f', '#31588f'],
    rotulos: ['CAFÈ', 'FORN', 'LLIBRES', 'FLORS', 'FARMÀCIA', 'QUEVIURES'],
  },
  vella: {
    paredes: ['#d9b48c', '#cfa87e', '#e0c096', '#c99a76'],
    persiana: '#6b5a44',
    toldos: ['#a83a3a', '#c8552e', '#5d7a5a'],
    rotulos: ['BAR', 'TALLER', 'MERCAT', 'CAFÈ', 'ARTESANIA'],
  },
  moderno: {
    paredes: ['#cfd4d2', '#bfc8c4', '#d8d2c4', '#b8c4cc'],
    persiana: '#4a5a62',
    toldos: ['#31588f', '#2e7d6b', '#5a5a5a'],
    rotulos: ['OFICINES', 'CLÍNICA', 'HOTEL', 'CAFÈ'],
  },
};

// Hash determinista para decidir qué ventanas se encienden de noche sin
// consumir el rng de la fachada: así el atlas emisivo repite la misma
// secuencia que el de color y cada luz cae en una ventana que existe.
function hashVentana(semilla, planta, hueco) {
  let n = (semilla * 374761393 + planta * 668265263 + hueco * 2246822519) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// ctxEmisivo opcional: lienzo gemelo donde solo se pintan las ventanas y
// escaparates encendidos (mapa emisivo nocturno, fase 4). La geometría es
// la misma que la del color, persiana incluida.
function dibujarFachada(ctx, estilo, plantas, semilla, ox = 0, oy = 0, ctxEmisivo = null) {
  const paleta = PALETAS[estilo];
  const w = 1024;
  const h = 512;
  ctx.save();
  ctx.translate(ox, oy);
  if (ctxEmisivo) {
    ctxEmisivo.save();
    ctxEmisivo.translate(ox, oy);
  }
  {
    const rng = rngDe(semilla);
    const fw = w / 2; // ancho de fachada
    const pared = paleta.paredes[Math.floor(rng() * paleta.paredes.length)];
    ctx.fillStyle = pared;
    ctx.fillRect(0, 0, fw, h);
    grano(ctx, fw, h, rng, 900, ['rgba(120,95,64,1)', 'rgba(255,246,224,1)'], 2.4, 0.10);

    const altoPlantaBaja = h * 0.2;
    const altoPlanta = (h - altoPlantaBaja - h * 0.045) / plantas;
    const huecos = estilo === 'moderno' ? 6 : 5;
    const pasoX = fw / huecos;

    // Plantas superiores: ventana con persiana, balcón y barandilla.
    for (let f = 0; f < plantas; f++) {
      const yBase = h - altoPlantaBaja - (f + 1) * altoPlanta;
      // Imposta entre plantas.
      ctx.fillStyle = 'rgba(255,250,236,0.65)';
      ctx.fillRect(0, yBase + altoPlanta - 5, fw, 5);
      for (let i = 0; i < huecos; i++) {
        const cx = pasoX * (i + 0.5);
        const vw = pasoX * (estilo === 'moderno' ? 0.62 : 0.44);
        const vh = altoPlanta * 0.62;
        const vx = cx - vw / 2;
        const vy = yBase + altoPlanta * 0.16;
        // Marco y cristal.
        ctx.fillStyle = '#f4ecd8';
        ctx.fillRect(vx - 4, vy - 4, vw + 8, vh + 8);
        const cristal = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
        cristal.addColorStop(0, '#7fa8b8');
        cristal.addColorStop(0.5, '#3d5a68');
        cristal.addColorStop(1, '#5d8296');
        ctx.fillStyle = cristal;
        ctx.fillRect(vx, vy, vw, vh);
        ctx.strokeStyle = 'rgba(244,236,216,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, vy); ctx.lineTo(cx, vy + vh);
        ctx.moveTo(vx, vy + vh * 0.42); ctx.lineTo(vx + vw, vy + vh * 0.42);
        ctx.stroke();
        // Persiana enrollable, a veces bajada.
        const bajada = rng();
        let persianaAlto = 0;
        if (bajada > 0.35) {
          ctx.fillStyle = paleta.persiana;
          const ph = vh * (0.18 + bajada * 0.5);
          persianaAlto = ph;
          ctx.fillRect(vx, vy, vw, ph);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          for (let l = 6; l < ph; l += 7) ctx.fillRect(vx, vy + l, vw, 2);
        }
        // Ventana encendida de noche: luz cálida (alguna fría) solo en el
        // cristal que la persiana deja ver.
        if (ctxEmisivo && hashVentana(semilla, f, i) > 0.42) {
          const ly = vy + persianaAlto;
          const lh = vh - persianaAlto;
          if (lh > 6) {
            const fria = hashVentana(semilla, i, f + 40) > 0.82;
            const luz = ctxEmisivo.createLinearGradient(vx, ly, vx, ly + lh);
            luz.addColorStop(0, fria ? '#cfe4f2' : '#ffd9a0');
            luz.addColorStop(1, fria ? '#8fb4cc' : '#f0a860');
            ctxEmisivo.fillStyle = luz;
            ctxEmisivo.fillRect(vx + 2, ly + 2, vw - 4, lh - 4);
            // Cruceta en sombra sobre la luz.
            ctxEmisivo.fillStyle = 'rgba(60,40,20,0.85)';
            ctxEmisivo.fillRect(cx - 1.5, ly, 3, lh);
            if (vy + vh * 0.42 > ly) {
              ctxEmisivo.fillRect(vx, vy + vh * 0.42 - 1.5, vw, 3);
            }
          }
        }
        if (estilo !== 'moderno') {
          // Balcón: losa y barandilla de hierro con macetas ocasionales.
          const by = vy + vh + 6;
          ctx.fillStyle = '#8a7a62';
          ctx.fillRect(cx - pasoX * 0.42, by, pasoX * 0.84, 7);
          ctx.strokeStyle = 'rgba(52,44,36,0.95)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(cx - pasoX * 0.42, by - altoPlanta * 0.3);
          ctx.lineTo(cx + pasoX * 0.42, by - altoPlanta * 0.3);
          for (let b = 0; b <= 8; b++) {
            const bx = cx - pasoX * 0.42 + (pasoX * 0.84 * b) / 8;
            ctx.moveTo(bx, by);
            ctx.lineTo(bx, by - altoPlanta * 0.3);
          }
          ctx.stroke();
          if (rng() > 0.55) {
            ctx.fillStyle = '#b05c38';
            ctx.fillRect(cx - 16, by - 13, 32, 13);
            ctx.fillStyle = '#5d8a4a';
            for (let m = 0; m < 7; m++) {
              ctx.beginPath();
              ctx.arc(cx - 13 + m * 4.5, by - 15 - rng() * 7, 4.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }

    // Cornisa superior.
    ctx.fillStyle = '#f0e4c8';
    ctx.fillRect(0, 0, fw, h * 0.045);
    ctx.fillStyle = 'rgba(120,95,64,0.55)';
    ctx.fillRect(0, h * 0.045, fw, 5);

    // Planta baja: zócalo de piedra, tiendas con toldo y rótulo genérico.
    const yb = h - altoPlantaBaja;
    ctx.fillStyle = '#9a8668';
    ctx.fillRect(0, yb, fw, 8);
    const tiendas = estilo === 'moderno' ? 3 : 2;
    for (let t = 0; t < tiendas; t++) {
      const tx = (fw / tiendas) * t + 14;
      const tw = fw / tiendas - 28;
      // Escaparate.
      const esc = ctx.createLinearGradient(tx, yb, tx + tw, h);
      esc.addColorStop(0, '#8fb8c4');
      esc.addColorStop(0.55, '#46626e');
      esc.addColorStop(1, '#6d96a4');
      ctx.fillStyle = esc;
      ctx.fillRect(tx, yb + altoPlantaBaja * 0.34, tw, altoPlantaBaja * 0.6);
      ctx.strokeStyle = '#4a4238';
      ctx.lineWidth = 5;
      ctx.strokeRect(tx, yb + altoPlantaBaja * 0.34, tw, altoPlantaBaja * 0.6);
      ctx.beginPath();
      ctx.moveTo(tx + tw / 2, yb + altoPlantaBaja * 0.34);
      ctx.lineTo(tx + tw / 2, h - altoPlantaBaja * 0.06);
      ctx.stroke();
      // Escaparate encendido de noche (casi todos) y rótulo con brillo.
      if (ctxEmisivo && hashVentana(semilla, 90 + t, plantas) > 0.18) {
        const luz = ctxEmisivo.createLinearGradient(tx, yb, tx, h);
        luz.addColorStop(0, '#ffe2b0');
        luz.addColorStop(1, '#e89a58');
        ctxEmisivo.fillStyle = luz;
        ctxEmisivo.fillRect(tx + 4, yb + altoPlantaBaja * 0.38, tw - 8, altoPlantaBaja * 0.54);
        ctxEmisivo.fillStyle = 'rgba(60,40,20,0.85)';
        ctxEmisivo.fillRect(tx + tw / 2 - 2, yb + altoPlantaBaja * 0.38, 4, altoPlantaBaja * 0.54);
        ctxEmisivo.fillStyle = 'rgba(255,214,150,0.5)';
        ctxEmisivo.fillRect(tx - 4, yb + 10, tw + 8, altoPlantaBaja * 0.24);
      }
      // Rótulo y toldo a rayas.
      ctx.fillStyle = '#2e4634';
      ctx.fillRect(tx - 4, yb + 10, tw + 8, altoPlantaBaja * 0.24);
      ctx.fillStyle = '#f7efdb';
      ctx.font = `bold ${Math.round(altoPlantaBaja * 0.17)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(paleta.rotulos[Math.floor(rng() * paleta.rotulos.length)], tx + tw / 2, yb + 10 + altoPlantaBaja * 0.125);
      const toldo = paleta.toldos[Math.floor(rng() * paleta.toldos.length)];
      for (let s = 0; s < 10; s++) {
        ctx.fillStyle = s % 2 ? '#f4ecd8' : toldo;
        const sx = tx + (tw * s) / 10;
        ctx.beginPath();
        ctx.moveTo(sx, yb + altoPlantaBaja * 0.34);
        ctx.lineTo(sx + tw / 10, yb + altoPlantaBaja * 0.34);
        ctx.lineTo(sx + tw / 10 + 7, yb + altoPlantaBaja * 0.5);
        ctx.lineTo(sx + 7, yb + altoPlantaBaja * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Mitad derecha: azotea plana con parapeto, casetón, tendal y macetas.
    const rx = fw;
    ctx.fillStyle = estilo === 'moderno' ? '#9aa39e' : '#c4a582';
    ctx.fillRect(rx, 0, fw, h);
    grano(ctx, fw, h, rng, 700, ['rgba(110,88,60,1)', 'rgba(255,244,220,1)'], 2.6, 0.12);
    ctx.strokeStyle = '#8a7558';
    ctx.lineWidth = 16;
    ctx.strokeRect(rx + 10, 10, fw - 20, h - 20);
    // Baldosas de azotea.
    ctx.strokeStyle = 'rgba(130,108,78,0.4)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(rx + (fw * i) / 6, 0); ctx.lineTo(rx + (fw * i) / 6, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx, (h * i) / 6); ctx.lineTo(rx + fw, (h * i) / 6); ctx.stroke();
    }
    // Casetón de escalera con puerta.
    ctx.fillStyle = pared;
    ctx.fillRect(rx + fw * 0.14, h * 0.16, fw * 0.3, h * 0.34);
    ctx.fillStyle = '#a8542f';
    ctx.fillRect(rx + fw * 0.12, h * 0.13, fw * 0.34, h * 0.05);
    ctx.fillStyle = '#4a4238';
    ctx.fillRect(rx + fw * 0.25, h * 0.3, fw * 0.08, h * 0.2);
    // Tendal con ropa.
    ctx.strokeStyle = 'rgba(70,60,48,0.8)';
    ctx.lineWidth = 2;
    for (let l = 0; l < 3; l++) {
      const ly = h * (0.62 + l * 0.09);
      ctx.beginPath();
      ctx.moveTo(rx + fw * 0.52, ly);
      ctx.lineTo(rx + fw * 0.9, ly + 8);
      ctx.stroke();
      for (let r = 0; r < 4; r++) {
        ctx.fillStyle = ['#f4ecd8', '#a8c4d8', '#e8b8a0', '#b8d0a8'][Math.floor(rng() * 4)];
        ctx.fillRect(rx + fw * (0.55 + r * 0.09), ly + 2, fw * 0.055, h * 0.055);
      }
    }
    // Macetas en el borde.
    for (let m = 0; m < 6; m++) {
      const mx = rx + 34 + m * (fw - 68) / 5;
      ctx.fillStyle = '#b05c38';
      ctx.fillRect(mx - 11, h - 42, 22, 18);
      ctx.fillStyle = '#5d8a4a';
      ctx.beginPath();
      ctx.arc(mx, h - 48, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (ctxEmisivo) ctxEmisivo.restore();
}

// Atlas 2x2 de variantes de fachada: un solo material y un solo
// InstancedMesh por barrio; cada instancia lleva su desplazamiento UV.
export function texturaAtlasFachadas(variantes) {
  return lienzo(2048, 1024, (ctx) => {
    variantes.forEach(([estilo, plantas, semilla], i) => {
      dibujarFachada(ctx, estilo, plantas, semilla, (i % 2) * 1024, Math.floor(i / 2) * 512);
    });
  }, { repetir: false });
}

// Atlas emisivo gemelo del de fachadas: negro salvo ventanas y
// escaparates encendidos, en las mismas celdas y con las mismas semillas.
// Se dibuja la fachada en un lienzo desechable para repetir su secuencia
// aleatoria exacta (persianas incluidas) y quedarse solo con la luz.
export function texturaAtlasFachadasEmisiva(variantes) {
  return lienzo(2048, 1024, (ctx) => {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 2048, 1024);
    variantes.forEach(([estilo, plantas, semilla], i) => {
      const desechable = document.createElement('canvas');
      desechable.width = 1024;
      desechable.height = 512;
      dibujarFachada(
        desechable.getContext('2d'), estilo, plantas, semilla,
        (i % 2) * 1024, Math.floor(i / 2) * 512, ctx,
      );
    });
  }, { repetir: false });
}

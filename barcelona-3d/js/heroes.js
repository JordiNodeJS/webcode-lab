// Hitos como siluetas grises reconocibles (fase 1).
// Cada uno devuelve su grupo, su nombre, un dato breve y el punto donde
// cuelga la etiqueta. El detalle pieza a pieza es la fase 2.
import * as THREE from 'three';
import { MAT, caja, cilindro, cono, esfera } from './materiales.js';

function grupo(escena, x, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  escena.add(g);
  return g;
}

// Fachada ondulada sugerida con una lámina desplazada por senos.
function fachadaOndulada(padre, ancho, alto, x, z, mat, amplitud = 0.55) {
  const geo = new THREE.PlaneGeometry(ancho, alto, 36, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setZ(i, Math.sin((pos.getX(i) / ancho) * Math.PI * 3.2) * amplitud);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, alto / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  padre.add(m);
  return m;
}

function sagrada(escena) {
  const g = grupo(escena, 42, -38, 0.12);
  caja(g, 19, 1, 19, 0, 0, MAT.acera); // plinto de la manzana
  caja(g, 15, 9, 10, 0, 0, MAT.piedra, { y: 1 }); // nave
  caja(g, 9, 10, 15, 0, 0, MAT.piedra, { y: 1 }); // crucero
  cono(g, 7.5, 5, 0, 0, MAT.heroe, { y: 11, lados: 4 }); // cimborio
  // Ocho torres de las fachadas con pináculo, y la central más alta.
  const torres = [
    [-7, -4.5, 24], [-7, 4.5, 24], [7, -4.5, 22], [7, 4.5, 22],
    [-3.5, -6.5, 20], [3.5, -6.5, 20], [-3.5, 6.5, 20], [3.5, 6.5, 20],
  ];
  for (const [x, z, h] of torres) {
    cilindro(g, 1.15, 1.7, h, x, z, MAT.piedra, { y: 1, lados: 12 });
    cono(g, 1.5, 4.5, x, z, MAT.heroe, { y: 1 + h, lados: 12 });
    esfera(g, 0.55, x, 1 + h + 4.8, z, MAT.dorado);
  }
  cilindro(g, 1.8, 2.6, 30, 0, 0, MAT.piedra, { y: 1, lados: 12 });
  cono(g, 2.2, 6, 0, 0, MAT.heroe, { y: 31, lados: 12 });
  esfera(g, 0.8, 0, 37.6, 0, MAT.dorado);
  return { nombre: 'Sagrada Família', dato: 'La obra de Gaudí y el perfil más alto de la ciudad; aquí manda en la jerarquía del diorama.', grupo: g, etiqueta: new THREE.Vector3(42, 40, -38) };
}

function glories(escena) {
  const g = grupo(escena, 80, -6);
  cilindro(g, 8.5, 9.5, 1, 0, 0, MAT.acera, { lados: 28 });
  const perfil = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    perfil.push(new THREE.Vector2(Math.max(0.01, 6.4 * Math.sin(Math.PI * (0.12 + 0.62 * t)) * (1 - t * t * 0.55)), t * 38));
  }
  const torre = new THREE.Mesh(new THREE.LatheGeometry(perfil, 28), MAT.cristalOscuro);
  torre.position.y = 1;
  torre.castShadow = true;
  torre.receiveShadow = true;
  g.add(torre);
  return { nombre: 'Torre Glòries', dato: 'La bala de cristal de Jean Nouvel junto a la Diagonal; de noche se ilumina de colores.', grupo: g, etiqueta: new THREE.Vector3(80, 42, -6) };
}

function hotelW(escena) {
  const g = grupo(escena, 8, 66, 0.5);
  caja(g, 20, 2.2, 13, 0, 0, MAT.acera); // podio sobre el muelle
  // Vela: perfil curvo extruido.
  const forma = new THREE.Shape();
  forma.moveTo(-6, 0);
  forma.quadraticCurveTo(-7.5, 16, -1, 27);
  forma.quadraticCurveTo(3.5, 18, 5.5, 0);
  forma.closePath();
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 5.5, bevelEnabled: false });
  const vela = new THREE.Mesh(geo, MAT.cristal);
  vela.position.set(0, 2.2, -2.75);
  vela.castShadow = true;
  vela.receiveShadow = true;
  g.add(vela);
  return { nombre: 'Hotel W', dato: 'La vela de cristal al final del espigón, sobre el mar.', grupo: g, etiqueta: new THREE.Vector3(8, 33, 66) };
}

function arc(escena) {
  const g = grupo(escena, 38, 18);
  caja(g, 15, 0.8, 9, 0, 0, MAT.acera);
  caja(g, 2.6, 11, 3.4, -4.6, 0, MAT.ladrillo, { y: 0.8 });
  caja(g, 2.6, 11, 3.4, 4.6, 0, MAT.ladrillo, { y: 0.8 });
  const arco = new THREE.Mesh(new THREE.TorusGeometry(4.6, 1.5, 10, 24, Math.PI), MAT.ladrillo);
  arco.position.y = 11.8;
  arco.castShadow = true;
  arco.receiveShadow = true;
  g.add(arco);
  caja(g, 13.5, 2.6, 3.8, 0, 0, MAT.ladrillo, { y: 13.2 });
  caja(g, 14.2, 0.7, 4.3, 0, 0, MAT.piedra, { y: 15.8 });
  return { nombre: 'Arc de Triomf', dato: 'Puerta de la Exposición Universal de 1888, de ladrillo visto, al final de su paseo.', grupo: g, etiqueta: new THREE.Vector3(38, 19, 18) };
}

function batllo(escena) {
  const g = grupo(escena, -20.5, -7, Math.PI / 2);
  caja(g, 8.5, 11, 7, 0, 0, MAT.heroeClaro);
  fachadaOndulada(g, 8.5, 11, 0, 3.55, MAT.cristal, 0.5);
  esfera(g, 4.6, 0, 11.2, 0, MAT.tejado, [1, 0.42, 0.82]); // tejado escamoso sugerido
  cilindro(g, 0.9, 1.1, 4.5, -3, 2.6, MAT.piedra, { y: 11 });
  cono(g, 1.15, 2, -3, 2.6, MAT.tejado, { y: 15.5 });
  caja(g, 0.28, 1.7, 0.28, -3, 2.6, MAT.dorado, { y: 17.3 });
  caja(g, 1.1, 0.28, 0.28, -3, 2.6, MAT.dorado, { y: 17.9 });
  return { nombre: 'Casa Batlló', dato: 'Gaudí en el Passeig de Gràcia: fachada ondulada de trencadís y tejado como lomo de dragón.', grupo: g, etiqueta: new THREE.Vector3(-20.5, 20, -7) };
}

function pedrera(escena) {
  const g = grupo(escena, -28, -27, Math.PI / 2);
  caja(g, 14, 10, 10, 0, 0, MAT.piedra);
  fachadaOndulada(g, 14, 10, 0, 5.05, MAT.piedra, 0.7);
  caja(g, 5, 0.5, 4, 0, 0, MAT.oscuro, { y: 10 }); // patio
  for (const [x, z] of [[-5, -3], [-2, 3.4], [1.5, -3.4], [4.5, 3], [5.5, -1]]) {
    cono(g, 0.95, 3.4, x, z, MAT.heroeClaro, { y: 10, lados: 10 }); // chimeneas
  }
  return { nombre: 'La Pedrera', dato: 'La Casa Milà de Gaudí: piedra ondulada y azotea de chimeneas helicoidales.', grupo: g, etiqueta: new THREE.Vector3(-28, 16, -27) };
}

function catedral(escena) {
  const g = grupo(escena, -4, 24, -0.25);
  caja(g, 15, 0.8, 16, 0, 0, MAT.acera);
  caja(g, 9, 11, 14, 0, 0, MAT.piedra, { y: 0.8 });
  const tejado = cono(g, 6.4, 4, 0, 0, MAT.tejado, { y: 11.8, lados: 4 });
  tejado.rotation.y = Math.PI / 4;
  tejado.scale.set(0.78, 1, 1.2);
  for (const x of [-4.2, 4.2]) {
    cilindro(g, 1.5, 1.9, 17, x, 6.5, MAT.piedra, { y: 0.8, lados: 8 });
    cono(g, 1.9, 5, x, 6.5, MAT.heroe, { y: 17.8, lados: 8 });
  }
  cilindro(g, 1.7, 2.2, 20, 0, 2, MAT.piedra, { y: 0.8, lados: 8 });
  cono(g, 2.1, 6.5, 0, 2, MAT.heroe, { y: 20.8, lados: 8 });
  return { nombre: 'Catedral', dato: 'La catedral gótica en el corazón de la Ciutat Vella.', grupo: g, etiqueta: new THREE.Vector3(-4, 30, 24) };
}

function santaMaria(escena) {
  const g = grupo(escena, 25, 35, 0.35);
  caja(g, 14, 0.8, 15, 0, 0, MAT.acera);
  caja(g, 10, 12, 13, 0, 0, MAT.piedra, { y: 0.8 });
  const tejado = cono(g, 7, 3.6, 0, 0, MAT.tejado, { y: 12.8, lados: 4 });
  tejado.rotation.y = Math.PI / 4;
  tejado.scale.set(0.82, 1, 1.05);
  cilindro(g, 2, 2.5, 21, -4.5, 5.5, MAT.piedra, { y: 0.8, lados: 8 });
  cilindro(g, 2.3, 2.3, 1.2, -4.5, 5.5, MAT.heroe, { y: 21.8, lados: 8 });
  cono(g, 1.1, 3, -4.5, 5.5, MAT.heroe, { y: 23, lados: 8 });
  const roseton = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), MAT.cristalOscuro);
  roseton.position.set(0, 9, 6.56);
  g.add(roseton);
  return { nombre: 'Santa Maria del Mar', dato: 'El gótico catalán del Born, con su campanario octogonal.', grupo: g, etiqueta: new THREE.Vector3(25, 29, 35) };
}

function palau(escena) {
  const g = grupo(escena, 14, 9, -0.3);
  caja(g, 10, 10, 9, 0, 0, MAT.ladrillo);
  caja(g, 10.6, 1.6, 9.6, 0, 0, MAT.tejado, { y: 10 });
  cilindro(g, 1.3, 1.5, 12.5, -5, 4.5, MAT.piedra, { lados: 14 }); // columna esquinera
  esfera(g, 1.5, -5, 13.2, 4.5, MAT.dorado, [1, 0.75, 1]);
  const cristalera = new THREE.Mesh(new THREE.CircleGeometry(3.1, 24, 0, Math.PI), MAT.cristal);
  cristalera.position.set(0.5, 6.4, 4.56);
  g.add(cristalera);
  caja(g, 6.2, 6.4, 0.25, 0.5, 4.5, MAT.cristal);
  return { nombre: 'Palau de la Música', dato: 'Domènech i Montaner: ladrillo, cerámica y la gran cristalera.', grupo: g, etiqueta: new THREE.Vector3(14, 16.5, 9) };
}

function tibidabo(escena) {
  const g = grupo(escena, -52, -70);
  g.position.y = 19; // cima de la colina
  caja(g, 11, 5, 8, 0, 0, MAT.piedra);
  cilindro(g, 1.6, 2.1, 13, 0, 0, MAT.piedra, { y: 5, lados: 8 });
  cono(g, 2, 5.5, 0, 0, MAT.heroe, { y: 18, lados: 8 });
  for (const x of [-4.6, 4.6]) {
    cilindro(g, 1.1, 1.4, 8, x, 2.8, MAT.piedra, { y: 5, lados: 8 });
    cono(g, 1.4, 3.6, x, 2.8, MAT.heroe, { y: 13, lados: 8 });
  }
  return { nombre: 'Tibidabo', dato: 'El templo expiatorio sobre la sierra de Collserola, al fondo del diorama.', grupo: g, etiqueta: new THREE.Vector3(-52, 46, -70) };
}

function collserola(escena) {
  const g = grupo(escena, -84, -70);
  g.position.y = 12;
  cilindro(g, 0.7, 2.4, 30, 0, 0, MAT.blanco, { lados: 14 });
  cilindro(g, 3.4, 3.4, 1.6, 0, 0, MAT.blanco, { y: 21, lados: 18 });
  cilindro(g, 0.16, 0.16, 7, 0, 0, MAT.oscuro, { y: 30, lados: 6 });
  return { nombre: 'Torre de Collserola', dato: 'La torre de comunicaciones de Norman Foster, sobre la sierra.', grupo: g, etiqueta: new THREE.Vector3(-84, 52, -70) };
}

function montjuic(escena) {
  const g = grupo(escena, -92, 28);
  g.position.y = 11; // cima de la colina
  caja(g, 15, 3.2, 11, 0, 0, MAT.piedra);
  caja(g, 11, 2.4, 7.5, 0, 0, MAT.heroeClaro, { y: 3.2 });
  cilindro(g, 1.6, 1.9, 6, 5.5, -3.5, MAT.piedra, { y: 3.2, lados: 12 });
  cilindro(g, 0.12, 0.12, 6, -3, 0, MAT.oscuro, { y: 5.6, lados: 6 });
  const bandera = caja(g, 2.6, 1.5, 0.12, -1.6, 0, MAT.tejado, { y: 9.8 });
  bandera.castShadow = false;
  return { nombre: 'Castillo de Montjuïc', dato: 'La fortaleza sobre la colina, mirando al puerto.', grupo: g, etiqueta: new THREE.Vector3(-92, 25, 28) };
}

function colon(escena) {
  const g = grupo(escena, -24, 46);
  cilindro(g, 3.4, 4.2, 1.6, 0, 0, MAT.acera, { lados: 18 });
  cilindro(g, 0.85, 1.25, 15, 0, 0, MAT.piedra, { y: 1.6, lados: 14 });
  cilindro(g, 1.5, 1.5, 1, 0, 0, MAT.piedra, { y: 16.6, lados: 14 });
  caja(g, 1.1, 3.4, 1.1, 0, 0, MAT.dorado, { y: 17.6 });
  caja(g, 2.6, 0.5, 0.5, 1.2, 0, MAT.dorado, { y: 19.6 }); // brazo señalando al mar
  return { nombre: 'Colón', dato: 'El monumento al final de la Rambla, junto al puerto.', grupo: g, etiqueta: new THREE.Vector3(-24, 24, 46) };
}

function mapfreArts(escena) {
  const g = grupo(escena, 80, 38);
  caja(g, 8, 30, 8, -6, 0, MAT.cristalOscuro);
  caja(g, 8, 30, 8, 6, 0, MAT.blanco);
  caja(g, 9, 1, 9, -6, 0, MAT.oscuro, { y: 30 });
  caja(g, 9, 1, 9, 6, 0, MAT.oscuro, { y: 30 });
  return { nombre: 'Torres Mapfre y Arts', dato: 'Las dos torres de la Vila Olímpica, junto a la playa.', grupo: g, etiqueta: new THREE.Vector3(80, 35, 38) };
}

function pez(escena) {
  const g = grupo(escena, 50, 50, -0.4);
  caja(g, 16, 0.8, 9, 0, 0, MAT.acera);
  const cuerpo = new THREE.Mesh(new THREE.TorusGeometry(6.5, 1.7, 8, 22, Math.PI * 1.25), MAT.dorado);
  cuerpo.position.y = 9.5;
  cuerpo.rotation.z = 0.5;
  cuerpo.scale.set(1.25, 0.85, 0.55);
  cuerpo.castShadow = true;
  g.add(cuerpo);
  caja(g, 1.2, 7, 1.2, -4, 0, MAT.oscuro, { y: 0.8 });
  caja(g, 1.2, 6, 1.2, 4.5, 0, MAT.oscuro, { y: 0.8 });
  return { nombre: 'Pez de Gehry', dato: 'La escultura dorada del Port Olímpic, de Frank Gehry.', grupo: g, etiqueta: new THREE.Vector3(50, 19, 50) };
}

export function construirHeroes(escena) {
  const hitos = [
    sagrada(escena), glories(escena), hotelW(escena), arc(escena),
    batllo(escena), pedrera(escena), catedral(escena), santaMaria(escena),
    palau(escena), tibidabo(escena), collserola(escena), montjuic(escena),
    colon(escena), mapfreArts(escena), pez(escena),
  ];
  for (const hito of hitos) {
    hito.grupo.traverse((obj) => { obj.userData.hito = hito; });
  }
  return hitos;
}

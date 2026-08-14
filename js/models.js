/**
 * Laden und Ausrichten der GLB-Modelle (Tisch, Korb) inkl. Notfall-Geometrie,
 * falls eine Datei fehlt oder der Browser sie nicht laden darf.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

function loadGLB(url) {
  return new Promise((resolve, reject) => {
    loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
  });
}

/**
 * Skaliert das Objekt auf die gewünschte Breite, zentriert es in X/Z
 * und stellt es auf y = 0. Gibt die resultierende Größe zurück.
 */
export function fitAndGround(object, targetWidth) {
  object.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const scale = targetWidth / Math.max(size.x, 1e-6);
  object.scale.multiplyScalar(scale);

  object.updateWorldMatrix(true, true);
  const box2 = new THREE.Box3().setFromObject(object);
  const center = box2.getCenter(new THREE.Vector3());
  object.position.x -= center.x;
  object.position.z -= center.z;
  object.position.y -= box2.min.y;

  object.updateWorldMatrix(true, true);
  return new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
}

function enableShadows(object) {
  object.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = true;
      node.receiveShadow = true;
      if (node.material) node.material.side = THREE.FrontSide;
    }
  });
}

/* ------------------------------------------------------ Ersatz-Geometrie */

function fallbackTable() {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.75, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x7d5531, roughness: 0.8, metalness: 0.05 });

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 1.4), wood);
  top.position.y = 0.75;
  group.add(top);

  const legGeo = new THREE.BoxGeometry(0.12, 0.72, 0.12);
  [[-1.05, -0.55], [1.05, -0.55], [-1.05, 0.55], [1.05, 0.55]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(legGeo, dark);
    leg.position.set(x, 0.36, z);
    group.add(leg);
  });

  return group;
}

function fallbackBasket() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xc9a15e, roughness: 0.85, side: THREE.DoubleSide });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.36, 0.42, 32, 1, true), mat);
  body.position.y = 0.21;
  group.add(body);

  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32), mat);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = 0.01;
  group.add(bottom);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 12, 40), mat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.42;
  group.add(rim);

  return group;
}

/* --------------------------------------------------------------- Public */

export async function loadTable(targetWidth) {
  let model;
  try {
    model = await loadGLB('wood_table.glb');
  } catch (err) {
    console.warn('wood_table.glb konnte nicht geladen werden – Ersatzmodell wird benutzt.', err);
    model = fallbackTable();
  }

  // Der Tisch liegt mit seiner langen Seite auf Z – einmal quer drehen,
  // damit die breite Seite zur Kamera zeigt.
  model.updateWorldMatrix(true, true);
  const raw = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  if (raw.z > raw.x * 1.15) model.rotation.y = Math.PI / 2;

  const size = fitAndGround(model, targetWidth);
  enableShadows(model);
  return { model, size };
}

export async function loadBasket(targetWidth) {
  let model;
  try {
    model = await loadGLB('bamboo_basket.glb');
  } catch (err) {
    console.warn('bamboo_basket.glb konnte nicht geladen werden – Ersatzmodell wird benutzt.', err);
    model = fallbackBasket();
  }
  const size = fitAndGround(model, targetWidth);
  enableShadows(model);
  return { model, size };
}

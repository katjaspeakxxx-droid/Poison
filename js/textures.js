/**
 * Canvas-Texturen: Pflanzenkarten und Korb-Schilder.
 */
import * as THREE from 'three';

const CARD_W = 512;
const CARD_H = 760;
// Hochformat – passt zu den Pflanzenfotos (ca. 2:3 bis 1:1)
const PHOTO = { x: 26, y: 26, w: 460, h: 566, r: 20 };
const NAME_AREA = { top: PHOTO.y + PHOTO.h + 10, height: CARD_H - (PHOTO.y + PHOTO.h) - 36 };
const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp'];

/* ---------------------------------------------------------------- Helfer */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Foto der Pflanze laden: bevorzugt der in plants.js hinterlegte Dateiname,
 * sonst images/<slug>.<endung> der Reihe nach durchprobieren.
 */
async function findPhoto(plant) {
  if (plant.image) {
    const img = await loadImage(`images/${plant.image}`);
    if (img) return img;
    console.warn(`images/${plant.image} nicht gefunden – suche nach images/${plant.slug}.*`);
  }
  for (const ext of IMAGE_EXTENSIONS) {
    const img = await loadImage(`images/${plant.slug}.${ext}`);
    if (img) return img;
  }
  return null;
}

/** Stabiler Hash – damit jede Pflanze immer dieselbe Platzhalterfarbe bekommt. */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Bild formatfüllend in den Bereich zeichnen (object-fit: cover). */
function drawCover(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/**
 * Foto vollständig zeigen (object-fit: contain) und die freien Ränder mit einer
 * unscharfen Version desselben Bildes füllen – so wird nichts abgeschnitten und
 * die Karte wirkt trotzdem randlos gefüllt.
 */
function drawPhoto(ctx, img, x, y, w, h) {
  ctx.save();
  ctx.filter = 'blur(22px)';
  drawCover(ctx, img, x - 24, y - 24, w + 48, h + 48);
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, h);

  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/**
 * Platzhalter-Illustration, falls kein Foto vorhanden ist.
 * Die Farbe leitet sich aus dem Namen ab – NICHT aus giftig/ungiftig,
 * damit das Bild die Lösung nicht verrät.
 */
function drawPlaceholder(ctx, plant, x, y, w, h) {
  const seed = hash(plant.slug);
  const hue = 70 + (seed % 90);          // gelbgrün … blaugrün
  const cx = x + w / 2;
  const cy = y + h * 0.58;

  const bg = ctx.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, `hsl(${hue}, 30%, 92%)`);
  bg.addColorStop(1, `hsl(${hue}, 34%, 78%)`);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Blätterrosette
  const leaves = 5 + (seed % 4);
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * Math.PI * 2 + (seed % 10) * 0.1;
    const len = h * (0.3 + ((seed >> (i + 1)) % 12) / 100);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = `hsl(${hue + (i % 3) * 8}, ${45 + (i % 3) * 8}%, ${28 + (i % 4) * 6}%)`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -len * 0.34, 0, -len);
    ctx.quadraticCurveTo(-len * 0.45, -len * 0.34, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.08);
    ctx.lineTo(0, -len * 0.9);
    ctx.stroke();
    ctx.restore();
  }

  // Blütenkopf
  const petals = 5 + (seed % 3);
  const pr = h * 0.09;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    ctx.fillStyle = `hsl(${(hue + 180) % 360}, 55%, 72%)`;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * pr, cy - h * 0.28 + Math.sin(a) * pr, pr * 0.8, pr * 0.55, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = `hsl(${hue}, 60%, 45%)`;
  ctx.beginPath();
  ctx.arc(cx, cy - h * 0.28, pr * 0.65, 0, Math.PI * 2);
  ctx.fill();

  // dezenter Hinweis, dass hier ein Foto hingehört
  ctx.fillStyle = 'rgba(40,55,38,0.5)';
  ctx.font = '500 22px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Foto fehlt: images/${plant.slug}.png`, cx, y + h - 24);
}

/** Text umbrechen, passend skalieren und im Bereich vertikal zentrieren. */
function drawFittedText(ctx, text, cx, areaTop, areaHeight, maxWidth, maxLines = 2) {
  let size = 46;
  let lines = [];

  for (; size >= 24; size -= 2) {
    ctx.font = `700 ${size}px "Segoe UI", "Trebuchet MS", sans-serif`;
    lines = [];
    let line = '';
    for (const word of text.split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    lines.push(line);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxWidth)) break;
  }

  const lh = size * 1.16;
  const startY = areaTop + (areaHeight - lines.length * lh) / 2;
  lines.forEach((l, i) => ctx.fillText(l, cx, startY + i * lh));
}

/* -------------------------------------------------------- Pflanzenkarte */

export async function makeCardTexture(plant) {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');

  // Kartenkörper (abgerundet, transparente Ecken -> alphaTest im Material)
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#fdfcf7';
  roundRect(ctx, 6, 6, CARD_W - 12, CARD_H - 12, 34);
  ctx.fill();
  ctx.restore();

  // Fotofläche
  ctx.save();
  roundRect(ctx, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h, PHOTO.r);
  ctx.clip();
  const photo = await findPhoto(plant);
  if (photo) drawPhoto(ctx, photo, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
  else drawPlaceholder(ctx, plant, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h);
  ctx.restore();

  ctx.strokeStyle = 'rgba(35,48,31,0.14)';
  ctx.lineWidth = 2;
  roundRect(ctx, PHOTO.x, PHOTO.y, PHOTO.w, PHOTO.h, PHOTO.r);
  ctx.stroke();

  // Name
  ctx.fillStyle = '#23301f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  drawFittedText(ctx, plant.name, CARD_W / 2, NAME_AREA.top, NAME_AREA.height, PHOTO.w - 20, 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/* ------------------------------------------------------------- Schilder */

export function makeSignTexture(text, accent) {
  const w = 640;
  const h = 200;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, accent.top);
  grad.addColorStop(1, accent.bottom);
  ctx.fillStyle = grad;
  roundRect(ctx, 8, 8, w - 16, h - 16, 40);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 6;
  roundRect(ctx, 20, 20, w - 40, h - 40, 30);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 78px "Segoe UI", "Trebuchet MS", sans-serif';
  ctx.fillText(text, w / 2, h / 2 + 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

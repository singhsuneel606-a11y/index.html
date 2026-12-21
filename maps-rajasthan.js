// maps-rajasthan.js — MSAONU ARMY 3D (Updated v3 - Safe Dispose)
// Uses the global THREE (r128).
// Exports: RAJASTHAN_MAPS, makeLootSymbolTexture(code, bg, fg), buildPoiLandmarks(scene, mapCfg, getHeight)

export const RAJASTHAN_MAPS = [
  {
    id: 'marwar', name: 'Marwar Frontier', subtitle: 'Desert Forts, Sand Dunes & Highways', seed: 606,
    sky: 0xe3a857, fog: 0xdca362, fogDens: 0.00058, sun: 0xffdca0, groundTint: 0x8d6e47,
    riverCenter: 6000, riverHalfWidth: 920, zone: { x: 0, z: -9500, r: 12500 }, spawn: { x: -1200, z: -9500 },
    pois: [
      { name: 'Amer Fort Yard', x: -1200, z: -9500, type: 'fort' },
      { name: 'Hawa Mahal Chowk', x: 0, z: -9500, type: 'town' },
      { name: 'Jaisalmer Dunes', x: -13500, z: -7000, type: 'desert' },
      { name: 'Pushkar Ghat', x: -6200, z: 2200, type: 'river' },
      { name: 'Chambal Crossing', x: 11800, z: -5500, type: 'depot' },
      { name: 'Barmer Airfield', x: 13200, z: 10500, type: 'base' }
    ]
  },
  {
    id: 'aravalli', name: 'Aravalli Sector', subtitle: 'Hill Ridges, Lakes & Tactical Bridges', seed: 909,
    sky: 0x76b3d6, fog: 0xaec8d8, fogDens: 0.00052, sun: 0xfff3d6, groundTint: 0x4f6139,
    riverCenter: 4500, riverHalfWidth: 980, zone: { x: 1800, z: 2000, r: 13000 }, spawn: { x: -3200, z: 2000 },
    pois: [
      { name: 'Mehrangarh Ridge', x: -3200, z: 2000, type: 'fort' },
      { name: 'Udaipur Lakefront', x: 1800, z: 2000, type: 'lake' },
      { name: 'Bikaner Depot', x: -12500, z: -10200, type: 'depot' },
      { name: 'Kota Bridge', x: 1800, z: -10500, type: 'bridge' },
      { name: 'Mount Abu Outpost', x: 12800, z: 4500, type: 'ridge' },
      { name: 'Chittorgarh Camp', x: -7500, z: 12600, type: 'base' }
    ]
  }
];

export function makeLootSymbolTexture(code, bg = '#162012', fg = '#f4c430') {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = bg; c.beginPath(); c.arc(64, 64, 56, 0, Math.PI * 2); c.fill();
  c.lineWidth = 6; c.strokeStyle = fg; c.stroke();
  c.fillStyle = fg; c.strokeStyle = fg; c.lineWidth = 5;
  const ICON = {
    GUN: () => { c.fillRect(26, 58, 64, 12); c.fillRect(88, 60, 20, 6); c.fillRect(18, 56, 12, 22); c.fillRect(44, 70, 10, 20); c.fillRect(62, 70, 10, 18); },
    MED: () => { c.fillRect(54, 30, 20, 68); c.fillRect(30, 54, 68, 20); },
    ARM: () => { c.beginPath(); c.moveTo(64, 28); c.lineTo(96, 40); c.lineTo(96, 68); c.quadraticCurveTo(96, 92, 64, 104); c.quadraticCurveTo(32, 92, 32, 68); c.lineTo(32, 40); c.closePath(); c.fill(); },
    AMO: () => { [36, 57, 78].forEach((x) => { c.fillRect(x, 54, 14, 34); c.beginPath(); c.arc(x + 7, 54, 7, Math.PI, 0); c.fill(); }); },
    DROP: () => { c.beginPath(); c.arc(64, 58, 30, Math.PI, 0); c.fill(); c.beginPath(); c.moveTo(34, 58); c.lineTo(58, 90); c.moveTo(94, 58); c.lineTo(70, 90); c.stroke(); c.fillRect(54, 88, 20, 16); },
    HLM: () => { c.beginPath(); c.arc(64, 70, 32, Math.PI, 0); c.fill(); c.fillRect(30, 70, 68, 10); },
    VST: () => { c.beginPath(); c.moveTo(40, 34); c.lineTo(56, 34); c.lineTo(64, 48); c.lineTo(72, 34); c.lineTo(88, 34); c.lineTo(94, 64); c.lineTo(88, 98); c.lineTo(40, 98); c.lineTo(34, 64); c.closePath(); c.fill(); },
    BND: () => { c.fillRect(32, 50, 64, 28); c.fillStyle = bg; c.fillRect(60, 50, 8, 28); },
    SCP: () => { c.beginPath(); c.arc(64, 64, 26, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(26, 64); c.lineTo(102, 64); c.moveTo(64, 26); c.lineTo(64, 102); c.stroke(); },
    ATT: () => { c.fillRect(30, 56, 52, 16); c.fillRect(82, 52, 16, 24); },
    DFB: () => { c.beginPath(); c.moveTo(66, 28); c.lineTo(42, 68); c.lineTo(62, 68); c.lineTo(58, 100); c.lineTo(86, 58); c.lineTo(66, 58); c.closePath(); c.fill(); },
    FRG: () => { c.beginPath(); c.arc(64, 70, 24, 0, Math.PI * 2); c.fill(); c.fillRect(58, 34, 12, 14); },
    SMK: () => { c.beginPath(); c.arc(52, 72, 18, 0, Math.PI * 2); c.arc(76, 70, 20, 0, Math.PI * 2); c.arc(64, 52, 16, 0, Math.PI * 2); c.fill(); }
  };
  if (ICON[code]) ICON[code]();
  else { c.font = '900 32px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(code, 64, 66); }
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}

const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.9 }, o));
const B = (g, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
const CY = (g, rt, rb, h, m, x, y, z, s = 12) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m); o.position.set(x, y, z); g.add(o); return o; };
const CN = (g, r, h, m, x, y, z, s = 12, ry = 0) => { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, s), m); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
const DM = (g, r, m, x, y, z) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m); o.position.set(x, y, z); g.add(o); return o; };

function makeBrandTexture(text) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#16210f'; c.fillRect(0, 0, 512, 128);
  c.strokeStyle = '#f4c430'; c.lineWidth = 6; c.strokeRect(6, 6, 500, 116);
  c.fillStyle = '#f4c430'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let fs = 62;
  c.font = `900 ${fs}px system-ui, Arial, sans-serif`;
  while (c.measureText(text).width > 470 && fs > 20) { fs -= 2; c.font = `900 ${fs}px system-ui, Arial, sans-serif`; }
  c.fillText(text, 256, 56);
  c.font = '700 16px system-ui, Arial, sans-serif';
  c.fillText('\u2605  RAJASTHAN FRONTIER  \u2605', 256, 104);
  return new THREE.CanvasTexture(cv);
}
function makeWindowTexture() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 96;
  const c = cv.getContext('2d');
  c.fillStyle = '#e0958a'; c.fillRect(0, 0, 256, 96);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 10; k++) {
    const x = 8 + k * 24, y = 8 + r * 29;
    c.fillStyle = '#f3ead7'; c.fillRect(x, y, 16, 24);
    c.fillStyle = '#3a1f1a'; c.fillRect(x + 3, y + 8, 10, 14);
    c.beginPath(); c.arc(x + 8, y + 9, 5, Math.PI, 0); c.fill();
  }
  return new THREE.CanvasTexture(cv);
}
function sign(g, C, w, h, x, y, z) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), C.brandMat);
  o.position.set(x, y, z); g.add(o); return o;
}
function banner(g, C, x, y, z, h = 10) {
  CY(g, 0.2, 0.25, h, C.steelD, x, y + h / 2, z, 6);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), C.bannerMat);
  o.position.set(x + 3.6, y + h - 1.1, z); g.add(o);
}
function camel(g, C, x, z, ry) {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  B(c, 1.6, 1.8, 4.2, C.camel, 0, 3.7, 0);
  B(c, 0.7, 2.4, 0.7, C.camel, 0, 5.4, 2.3).rotation.x = 0.5;
  B(c, 0.6, 0.7, 1.3, C.camel, 0, 6.7, 3.2);
  B(c, 1.0, 1.1, 1.2, C.camel, 0, 4.9, -0.4);
  B(c, 1.7, 0.12, 1.5, C.red, 0, 4.62, 1.0);
  B(c, 0.2, 1.2, 0.2, C.camel, 0, 3.6, -2.3);
  [[-0.55, 1.4], [0.55, 1.4], [-0.55, -1.4], [0.55, -1.4]].forEach(([lx, lz]) => B(c, 0.4, 2.8, 0.4, C.camel, lx, 1.4, lz));
}
function container(g, C, x, y, z, ry, color) {
  const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; g.add(c);
  const cm = M(color);
  C._extraMats.push(cm);
  B(c, 12, 4.4, 4.4, cm, 0, 0, 0);
  sign(c, C, 8, 2, 0, 0, 2.22);
  const b = sign(c, C, 8, 2, 0, 0, -2.22); b.rotation.y = Math.PI;
}

const BUILD = {
  fort(g, C) {
    B(g, 94, 4, 26, C.sand, 0, -0.8, 0);
    B(g, 6, 18, 7, C.sand, -9, 10.2, 0); B(g, 6, 18, 7, C.sand, 9, 10.2, 0); B(g, 24, 5, 7, C.sand, 0, 21.7, 0);
    for (let i = -3; i <= 3; i++) B(g, 1.8, 1.8, 1.8, C.sand, i * 3, 25, 0);
    DM(g, 4, C.gold, -9, 19.2, 0); DM(g, 4, C.gold, 9, 19.2, 0);
    sign(g, C, 18, 4.5, 0, 21.7, 3.55);
    [-1, 1].forEach((s) => {
      B(g, 16, 11, 3, C.sand, s * 22, 6.7, 0);
      for (let i = 0; i < 5; i++) B(g, 1.6, 1.6, 1.6, C.sand, s * (15 + i * 3.4), 13, 0);
      CY(g, 6, 7, 22, C.sand, s * 38, 12.2, 0); DM(g, 6.5, C.gold, s * 38, 23.2, 0);
      banner(g, C, s * 38, 29.7, 0, 12);
    });
    banner(g, C, 0, 25.9, 0, 10);
    return [[-9, 0, 4.5], [9, 0, 4.5], [-18, 0, 4], [18, 0, 4], [-26, 0, 4], [26, 0, 4], [-38, 0, 7.5], [38, 0, 7.5]];
  },
  town(g, C) {
    B(g, 40, 4, 16, C.pink, 0, -0.8, 0);
    let y0 = 1.2;
    [[30, 8, 8], [26, 7, 7], [22, 6, 6], [18, 5, 5], [14, 4, 4]].forEach(([w, h, d]) => {
      B(g, w, h, d, C.pink, 0, y0 + h / 2, 0);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(w - 2, h - 1.5), C.winMat);
      win.position.set(0, y0 + h / 2, d / 2 + 0.05); g.add(win);
      y0 += h;
      B(g, w + 1, 0.6, d + 1, C.cream, 0, y0 + 0.3, 0);
    });
    [-5, 0, 5].forEach((x) => DM(g, 1.6, C.cream, x, y0 + 0.6, 0));
    banner(g, C, 0, y0 + 1.5, 0, 10);
    B(g, 5, 22, 5, C.pink, 24, 12.2, 0);
    CN(g, 4.2, 6, C.cream, 24, 2

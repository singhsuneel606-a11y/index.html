// maps-rajasthan.js — MSAONU ARMY 3D (Updated v3 - Safe Dispose)
// Uses the global THREE (r128).
// Exports: RAJASTHAN_MAPS, makeLootSymbolTexture(code, bg, fg), buildPoiLandmarks(scene, mapCfg, getHeight)

export const RAJASTHAN_MAPS = [
  {
    id: 'marwar', name: 'Marwar Frontier', subtitle: 'Desert Forts, Sand Dunes & Highways', seed: 606,
    sky: 0xe3a857, fog: 0xdca362, fogDens: 0.00058, sun: 0xffdca0, groundTint: 0x8d6e47,
    riverCenter: 0, riverHalfWidth: 920, zone: { x: 0, z: -9500, r: 12500 }, spawn: { x: -1200, z: -9500 },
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
    riverCenter: 1800, riverHalfWidth: 980, zone: { x: 1800, z: 2000, r: 13000 }, spawn: { x: -3200, z: 2000 },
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
    CN(g, 4.2, 6, C.cream, 24, 26.2, 0, 4, Math.PI / 4);
    return [[-9, 0, 6.5], [0, 0, 6.5], [9, 0, 6.5], [24, 0, 4]];
  },
  desert(g, C) {
    B(g, 56, 4, 34, C.golds, 0, -0.8, 0);
    B(g, 36, 14, 20, C.golds, 0, 8.2, 0);
    for (let i = -5; i <= 5; i++) B(g, 2, 2, 2, C.golds, i * 3.2, 16.2, 9);
    sign(g, C, 20, 5, 0, 8.2, 10.05);
    [[-20, 4], [20, 4], [0, -13]].forEach(([x, z]) => { CY(g, 5.5, 6.2, 22, C.golds, x, 12.2, z); CN(g, 6.8, 6, C.rust, x, 26.2, z); });
    banner(g, C, 0, 15.2, -4, 12);
    return [[-12, 0, 10], [0, 0, 10], [12, 0, 10], [-20, 4, 6.5], [20, 4, 6.5], [0, -13, 6.5]];
  },
  river(g, C) {
    B(g, 50, 3, 40, C.cream, 0, -0.5, -8);
    for (let i = 0; i < 4; i++) { const h = 0.9 * (i + 1); B(g, 40, h, 5, C.cream, 0, 1 + h / 2, 8 - i * 5); }
    B(g, 16, 3, 16, C.cream, 0, 2.5, -18);
    B(g, 9, 9, 9, C.white, 0, 8.5, -18);
    B(g, 7, 4, 7, C.white, 0, 15, -18); B(g, 5, 4, 5, C.white, 0, 19, -18); B(g, 3, 3, 3, C.white, 0, 22.5, -18);
    CN(g, 2, 4, C.white, 0, 26, -18, 8);
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), C.gold); k.position.set(0, 28.3, -18); g.add(k);
    banner(g, C, 0, 28.8, -18, 9);
    sign(g, C, 11, 2.75, 0, 2.5, -9.95);
    [-20, 20].forEach((x) => {
      [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]].forEach(([px, pz]) => CY(g, 0.6, 0.6, 7, C.cream, x + px, 4.5, -22 + pz, 8));
      DM(g, 4, C.cream, x, 8, -22);
    });
    return [[0, -18, 9], [-20, -22, 3.5], [20, -22, 3.5]];
  },
  depot(g, C) {
    B(g, 90, 3, 50, C.conc, 0, -0.5, -4);
    B(g, 30, 10, 16, C.steel, 0, 6.2, -16);
    B(g, 32, 0.5, 9, C.steelD, 0, 11.6, -20.2).rotation.x = -0.3;
    B(g, 32, 0.5, 9, C.steelD, 0, 11.6, -11.8).rotation.x = 0.3;
    sign(g, C, 16, 4, 0, 6.2, -7.95);
    banner(g, C, 0, 13, -16, 10);
    [[-24, 4], [24, 4]].forEach(([x, z], i) => {
      container(g, C, x - 2, 3.2, z, 0, i ? 0x1d4ed8 : 0xb91c1c);
      container(g, C, x + 2, 3.2, z + 5, 0, 0x4b5320);
      container(g, C, x, 7.6, z + 2, 0, i ? 0xb45309 : 0x0f766e);
    });
    [[36, -20], [36, -8]].forEach(([x, z]) => CY(g, 5, 5, 9, C.white, x, 5.5, z, 16));
    return [[-10, -16, 9], [0, -16, 9], [10, -16, 9], [-24, 6, 8], [24, 6, 8], [36, -20, 6], [36, -8, 6]];
  },
  base(g, C) {
    B(g, 70, 3, 60, C.conc, 0, -0.5, 0);
    B(g, 30, 9, 30, C.steel, -12, 5.5, -14);
    B(g, 32, 0.5, 16, C.steelD, -12, 11.3, -21.5).rotation.x = -0.3;
    B(g, 32, 0.5, 16, C.steelD, -12, 11.3, -6.5).rotation.x = 0.3;
    sign(g, C, 20, 5, -12, 5.5, 1.05);
    banner(g, C, -12, 12.5, -14, 10);
    B(g, 5, 20, 5, C.conc, 26, 11, -6); B(g, 9, 4, 9, C.glass, 26, 23, -6); B(g, 10, 0.6, 10, C.steel, 26, 25.3, -6);
    banner(g, C, 26, 25.6, -6, 10);
    CY(g, 0.15, 0.15, 9, C.steelD, 30, 5.5, 18, 6);
    CN(g, 1.2, 4, C.orange, 31.8, 9.5, 18, 8).rotation.z = -Math.PI / 2;
    return [[-22, -22, 9], [-12, -22, 9], [-2, -22, 9], [-22, -7, 9], [-12, -7, 9], [-2, -7, 9], [26, -6, 4]];
  }
};
const CAMELS = {
  desert: [[34, 14, 0.6], [40, 9, 0.2], [30, 19, 1.1]],
  town: [[-26, 14, -0.4], [-31, 10, 0.1]],
  river: [[30, 12, 0.5], [35, 8, 0.9]]
};
const ALIAS = { lake: 'river', bridge: 'depot', ridge: 'fort' };
function inferType(name) {
  const n = (name || '').toLowerCase();
  if (/fort|ridge|garh/.test(n)) return 'fort';
  if (/mahal|chowk|town/.test(n)) return 'town';
  if (/dune|desert|jaisalmer/.test(n)) return 'desert';
  if (/ghat|river|lake/.test(n)) return 'river';
  if (/air|base|camp|outpost/.test(n)) return 'base';
  return 'depot';
}

export function buildPoiLandmarks(scene, mapCfg, getHeight) {
  const group = new THREE.Group(), colliders = [];
  const brandTex = makeBrandTexture('MSAONU ARMY'), winTex = makeWindowTexture();
  const C = {
    sand: M(0xc58f55), golds: M(0xd9a757), pink: M(0xe0958a), cream: M(0xf3ead7), white: M(0xf6f2e8),
    gold: M(0xf4c430, { metalness: 0.5, roughness: 0.4 }), rust: M(0x8a4b22), red: M(0x9a3412), orange: M(0xea580c),
    steel: M(0x8b9096, { metalness: 0.4 }), steelD: M(0x5d6268, { metalness: 0.4 }), conc: M(0x8d9096),
    glass: M(0x2b4a63, { metalness: 0.8, roughness: 0.15 }), camel: M(0xc79a5b),
    brandMat: new THREE.MeshBasicMaterial({ map: brandTex }),
    bannerMat: new THREE.MeshBasicMaterial({ map: brandTex, side: THREE.DoubleSide }),
    winMat: new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.9 }),
    _extraMats: []
  };
  const sharedMats = new Set(Object.values(C).filter((v) => v && v.isMaterial));
  const labelCache = new Map();

  mapCfg.pois.forEach((poi, pi) => {
    const raw = poi.type || inferType(poi.name), type = ALIAS[raw] || raw;
    const ang = Math.PI / 4 + 0.4 * pi, R = 125;
    const ax = poi.x + Math.cos(ang) * R, az = poi.z + Math.sin(ang) * R;
    const ry = Math.atan2(poi.x - ax, poi.z - az);
    const lg = new THREE.Group();
    lg.position.set(ax, Math.max(1, getHeight(ax, az)), az);
    lg.rotation.y = ry;
    const cols = (BUILD[type] || BUILD.depot)(lg, C);
    const cs = Math.cos(ry), sn = Math.sin(ry);
    cols.forEach(([x, z, r]) => colliders.push({ x: ax + x * cs + z * sn, z: az - x * sn + z * cs, r }));
    (CAMELS[type] || []).forEach(([x, z, a]) => camel(lg, C, x, z, a));
    group.add(lg);

    if (!labelCache.has(poi.name)) {
      const cv = document.createElement('canvas');
      cv.width = 512; cv.height = 96;
      const c = cv.getContext('2d');
      c.fillStyle = 'rgba(15, 20, 12, 0.82)'; c.fillRect(0, 12, 512, 72);
      c.strokeStyle = '#f4c430'; c.lineWidth = 4; c.strokeRect(4, 12, 504, 72);
      c.fillStyle = '#fff4c2'; c.font = '800 34px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(poi.name.toUpperCase(), 256, 49);
      const tex = new THREE.CanvasTexture(cv);
      tex.needsUpdate = true;
      labelCache.set(poi.name, new THREE.SpriteMaterial({ map: tex, transparent: true }));
    }
    const sprite = new THREE.Sprite(labelCache.get(poi.name));
    sprite.position.set(poi.x, Math.max(1, getHeight(poi.x, poi.z)) + 48, poi.z);
    sprite.scale.set(140, 26, 1);
    group.add(sprite);
  });

  scene.add(group);
  return {
    group,
    colliders,
    dispose() {
      scene.remove(group);
      const disposedGeos = new Set();
      group.traverse((o) => {
        if (o.geometry && !disposedGeos.has(o.geometry)) {
          disposedGeos.add(o.geometry);
          o.geometry.dispose();
        }
      });
      sharedMats.forEach((m) => m.dispose());
      C._extraMats.forEach((m) => m.dispose());
      labelCache.forEach((mat) => { if (mat.map) mat.map.dispose(); mat.dispose(); });
      labelCache.clear();
      brandTex.dispose(); winTex.dispose();
    }
  };
}

export default RAJASTHAN_MAPS;

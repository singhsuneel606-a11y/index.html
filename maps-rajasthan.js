export const RAJASTHAN_MAPS = [
  {
    id: 'marwar',
    name: 'Marwar Frontier',
    subtitle: 'Desert Forts, Sand Dunes & Highways',
    seed: 606,
    sky: 0xe3a857,
    fog: 0xdca362,
    fogDens: 0.00058,
    sun: 0xffdca0,
    groundTint: 0x8d6e47,
    riverCenter: 0,
    riverHalfWidth: 920,
    zone: { x: 0, z: -9500, r: 12500 },
    spawn: { x: -1200, z: -9500 },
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
    id: 'aravalli',
    name: 'Aravalli Sector',
    subtitle: 'Hill Ridges, Lakes & Tactical Bridges',
    seed: 909,
    sky: 0x76b3d6,
    fog: 0xaec8d8,
    fogDens: 0.00052,
    sun: 0xfff3d6,
    groundTint: 0x4f6139,
    riverCenter: 1800,
    riverHalfWidth: 980,
    zone: { x: 1800, z: 2000, r: 13000 },
    spawn: { x: -3200, z: 2000 },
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

export function makeLootSymbolTexture(label, bg = '#162012', fg = '#f4c430') {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(64, 64, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = fg;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 64, 66);
  const tex = new THREE.CanvasTexture(cv);
  tex.needsUpdate = true;
  return tex;
}

export function buildPoiLandmarks(scene, mapCfg, getHeight) {
  const group = new THREE.Group();
  const labelMatCache = new Map();
  const fortMat = new THREE.MeshStandardMaterial({ color: 0xb97a45, roughness: 0.92 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.6 });

  for (const poi of mapCfg.pois) {
    const y = Math.max(1, getHeight(poi.x, poi.z));
    const arch = new THREE.Mesh(new THREE.BoxGeometry(36, 14, 10), fortMat);
    arch.position.set(poi.x, y + 7, poi.z - 42);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, 28, 8), fortMat);
    tower.position.set(poi.x + 34, y + 14, poi.z + 24);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(10, 3.5, 0.8), trimMat);
    flag.position.set(poi.x + 34, y + 29, poi.z + 24);

    if (!labelMatCache.has(poi.name)) {
      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 96;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = 'rgba(15, 20, 12, 0.82)';
      ctx.fillRect(0, 12, 512, 72);
      ctx.strokeStyle = '#f4c430';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 12, 504, 72);
      ctx.fillStyle = '#fff4c2';
      ctx.font = '800 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(poi.name.toUpperCase(), 256, 49);
      const tex = new THREE.CanvasTexture(cv);
      labelMatCache.set(poi.name, new THREE.SpriteMaterial({ map: tex, transparent: true }));
    }

    const sprite = new THREE.Sprite(labelMatCache.get(poi.name));
    sprite.position.set(poi.x, y + 48, poi.z);
    sprite.scale.set(140, 26, 1);

    group.add(arch, tower, flag, sprite);
  }

  scene.add(group);
  return {
    group,
    dispose() {
      scene.remove(group);
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material?.map) o.material.map.dispose();
        if (o.material) o.material.dispose();
      });
    }
  };
}

// terrain-50km.js — MSAONU ARMY 3D (Rajasthan terrain v4)
// Uses the global THREE (r128). Exports Terrain50kmSystem.
// Options: worldHalf, chunkSize, segments, viewRadius, maxCreatePerFrame, seed, waterLevel,
//          biome ('desert' | 'green'), river { center, halfWidth, depth, meander }, pois [{x, z}]
// API: getHeight(x,z), getHeightAt(x,z), isWater(x,z), update(playerPos, forceAll), dispose(),
//      chunks (Map), maxCreatePerFrame, checkBoatBridgeClearance().

export class Terrain50kmSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.worldHalf = options.worldHalf ?? 25000;
    this.chunkSize = options.chunkSize ?? 500;
    this.segments = options.segments ?? 18;
    this.viewRadius = options.viewRadius ?? 2;
    this.maxCreatePerFrame = options.maxCreatePerFrame ?? 4;
    this.seed = options.seed ?? 606;
    this.waterLevel = options.waterLevel ?? 0;
    this.biome = options.biome === 'green' ? 'green' : 'desert';

    const r = options.river || {};
    this.river = {
      center: r.center ?? 0,
      halfWidth: r.halfWidth ?? 300,
      depth: r.depth ?? -14,
      meander: r.meander ?? 180
    };
    this.bridges = [];
    this.chunks = new Map();
    this.props = [];
    this._lastChunkKey = '';
    this._t = 0;
    this._c1 = new THREE.Color();
    this._c2 = new THREE.Color();

    // Flat plateaus under every POI (landmarks, houses and loot sit on level ground)
    this.pois = (options.pois || []).map((p) => ({ x: p.x, z: p.z, h: 8 }));
    for (const p of this.pois) p.h = Math.max(5, Math.min(18, this._baseHeight(p.x, p.z)));

    this._buildMaterials();
    this._buildWater();
  }

  // ---------- math ----------
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  smoothStep(e0, e1, v) { const t = this.clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  isInsideWorld(x, z) { return Math.abs(x) <= this.worldHalf && Math.abs(z) <= this.worldHalf; }
  hash2(x, z) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(this.seed | 0, 982451653);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  vn(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    const a = this.hash2(ix, iz), b = this.hash2(ix + 1, iz), c = this.hash2(ix, iz + 1), d = this.hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  _baseHeight(x, z) {
    const green = this.biome === 'green';
    let h = 10;
    h += (this.vn(x / 2600, z / 2600) - 0.5) * 2 * (green ? 70 : 26);
    h += (this.vn(x / 900 + 31, z / 900 + 17) - 0.5) * 2 * (green ? 24 : 9);
    if (green) {
      const ridge = 1 - Math.abs(this.vn(x / 1700 + 9, z / 1700 + 4) * 2 - 1);
      h += ridge * ridge * ridge * 95;
    } else {
      // dune ridges stretched along the wind direction
      const u = x * 0.866 + z * 0.5, v = -x * 0.5 + z * 0.866;
      const dr = 1 - Math.abs(this.vn(u / 420 + 7, v / 950 + 3) * 2 - 1);
      h += dr * dr * 9;
    }
    h += (this.vn(x / 120 + 5, z / 120 + 9) - 0.5) * 3;
    if (h < 3) h = 3 + (h - 3) * 0.25;
    return h;
  }

  _riverX(z) {
    const r = this.river;
    return r.center + Math.sin(z / 1400 + this.seed * 0.01) * r.meander + Math.sin(z / 470) * r.meander * 0.3;
  }

  getHeight(x, z) {
    let h = this._baseHeight(x, z);
    const pois = this.pois;
    let dmin = 1e9;
    for (let i = 0; i < pois.length; i++) {
      const dx = x - pois[i].x, dz = z - pois[i].z, d = Math.sqrt(dx * dx + dz * dz);
      if (d < dmin) dmin = d;
    }
    // River (does not cut through POIs)
    const r = this.river, outer = r.halfWidth * 1.7, dr = Math.abs(x - this._riverX(z));
    if (dr < outer) {
      const t = this.smoothStep(0, outer, dr);
      const carved = r.depth + (h - r.depth) * t;
      h += (carved - h) * this.smoothStep(450, 900, dmin);
    }
    // POI plateaus
    for (let i = 0; i < pois.length; i++) {
      const p = pois[i], dx = x - p.x, dz = z - p.z, dSq = dx * dx + dz * dz;
      if (dSq < 520 * 520) h = p.h + (h - p.h) * this.smoothStep(240, 520, Math.sqrt(dSq));
    }
    return h;
  }
  getHeightAt(x, z) { return this.isInsideWorld(x, z) ? this.getHeight(x, z) : null; }
  isWater(x, z) { return this.getHeight(x, z) < this.waterLevel + 0.5; }
  checkBoatBridgeClearance() { return { allowed: true, reason: 'OK' }; }

  // ---------- materials / water ----------
  _noiseTexture(size, base, spread, streak) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const c = cv.getContext('2d');
    c.fillStyle = `rgb(${base},${base},${base})`;
    c.fillRect(0, 0, size, size);
    for (let i = 0; i < size * size * 0.5; i++) {
      const v = base + (Math.random() - 0.5) * spread;
      c.fillStyle = `rgba(${v | 0},${v | 0},${v | 0},0.55)`;
      c.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    if (streak) {
      c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const y = Math.random() * size; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(size * 0.3, y + 6, size * 0.6, y - 6, size, y + 2); c.stroke(); }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  _buildMaterials() {
    this.detailTex = this._noiseTexture(128, 232, 46, false);
    this.detailTex.repeat.set(28, 28);
    this.terrainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, map: this.detailTex, roughness: 0.96, metalness: 0 });
    this.waterTex = this._noiseTexture(128, 150, 60, true);
    this.waterTex.repeat.set(60, 60);
    this.waterMat = new THREE.MeshStandardMaterial({ color: 0x3a7d92, map: this.waterTex, roughness: 0.22, metalness: 0.2, transparent: true, opacity: 0.86, depthWrite: false });
  }

  _buildWater() {
    const geo = new THREE.PlaneGeometry(6000, 6000, 1, 1);
    geo.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(geo, this.waterMat);
    this.water.position.y = this.waterLevel;
    this.water.renderOrder = 1;
    this.water.frustumCulled = false;
    this.water.userData = { isWater: true, type: 'river' };
    this.scene.add(this.water);
    this.props.push(this.water);
  }

  // ---------- chunks ----------
  _colorAt(h, slope, wx, wz, out) {
    const n1 = this.vn(wx / 60 + 3, wz / 60 + 8), n2 = this.vn(wx / 17 + 1, wz / 17 + 4);
    const rockT = this.smoothStep(0.3, 0.75, slope), wetT = 1 - this.smoothStep(-1, 3.5, h - this.waterLevel);
    const c1 = this._c1, c2 = this._c2;
    if (this.biome === 'green') {
      c1.setHex(0x6f8a3d).lerp(c2.setHex(0x9a9a52), this.smoothStep(0.4, 0.8, n1));
      c1.lerp(c2.setHex(0x77736a), Math.max(rockT, this.smoothStep(120, 190, h)));
    } else {
      c1.setHex(0xd2ac68).lerp(c2.setHex(0xe2c283), this.smoothStep(0.35, 0.8, n1));
      c1.lerp(c2.setHex(0x9c8458), this.smoothStep(0.55, 0.85, n2) * 0.45);
      c1.lerp(c2.setHex(0x8a8a4a), this.smoothStep(0.62, 0.8, n1) * (1 - rockT) * 0.35);
      c1.lerp(c2.setHex(0x7d6446), rockT);
    }
    c1.lerp(c2.setHex(0x8f7a52), wetT);
    const k = 0.9 + n2 * 0.16;
    out[0] = c1.r * k; out[1] = c1.g * k; out[2] = c1.b * k;
  }

  createChunk(cx, cz) {
    const s = this.segments, d = this.chunkSize / s, half = this.chunkSize / 2;
    const ox = cx * this.chunkSize, oz = cz * this.chunkSize, n = s + 3;
    const H = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = this.getHeight(ox - half + (i - 1) * d, oz - half + (j - 1) * d);

    const geo = new THREE.PlaneGeometry(this.chunkSize, this.chunkSize, s, s);
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    const colors = new Float32Array(pos.count * 3), rgb = [0, 0, 0];
    for (let iy = 0; iy <= s; iy++) {
      for (let ix = 0; ix <= s; ix++) {
        const idx = iy * (s + 1) + ix, gi = (iy + 1) * n + (ix + 1), h = H[gi];
        const gx = (H[gi + 1] - H[gi - 1]) / (2 * d), gz = (H[gi + n] - H[gi - n]) / (2 * d);
        const il = 1 / Math.sqrt(gx * gx + 1 + gz * gz);
        pos.setXYZ(idx, -half + ix * d, h, -half + iy * d);
        nor.setXYZ(idx, -gx * il, il, -gz * il);
        this._colorAt(h, Math.sqrt(gx * gx + gz * gz), ox - half + ix * d, oz - half + iy * d, rgb);
        colors[idx * 3] = rgb[0]; colors[idx * 3 + 1] = rgb[1]; colors[idx * 3 + 2] = rgb[2];
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pos.needsUpdate = true; nor.needsUpdate = true;
    geo.computeBoundingSphere();

    const mesh = new THREE.Mesh(geo, this.terrainMat);
    mesh.position.set(ox, 0, oz);
    mesh.userData = { isTerrain: true, chunkX: cx, chunkZ: cz };
    return mesh;
  }

  update(playerPos, forceAll = false) {
    if (!playerPos) return;
    const px = this.clamp(playerPos.x, -this.worldHalf, this.worldHalf), pz = this.clamp(playerPos.z, -this.worldHalf, this.worldHalf);
    const cx = Math.floor(px / this.chunkSize + 0.5), cz = Math.floor(pz / this.chunkSize + 0.5), centerKey = cx + ',' + cz;
    const needed = new Set(), limit = forceAll ? Infinity : this.maxCreatePerFrame;
    let created = 0;

    // nearest chunks first so the ground under the player always exists
    const list = [];
    for (let dz = -this.viewRadius; dz <= this.viewRadius; dz++) for (let dx = -this.viewRadius; dx <= this.viewRadius; dx++) list.push([dx, dz, dx * dx + dz * dz]);
    list.sort((a, b) => a[2] - b[2]);
    for (const [dx, dz] of list) {
      const x = cx + dx, z = cz + dz, key = x + ',' + z;
      needed.add(key);
      if (!this.chunks.has(key) && created < limit) {
        const chunk = this.createChunk(x, z);
        this.scene.add(chunk);
        this.chunks.set(key, chunk);
        created++;
      }
    }
    if (centerKey !== this._lastChunkKey || this.chunks.size > needed.size + 4) {
      this._lastChunkKey = centerKey;
      for (const [key, chunk] of this.chunks.entries()) {
        if (!needed.has(key)) { this.scene.remove(chunk); chunk.geometry.dispose(); this.chunks.delete(key); }
      }
    }

    // water follows the player; its texture stays anchored to the world and drifts slowly
    this._t += 0.016;
    const rep = this.waterTex.repeat.x, W = 6000;
    this.water.position.set(px, this.waterLevel, pz);
    this.waterTex.offset.set((px / W) * rep - 0.5 * rep + this._t * 0.02, -(pz / W) * rep - 0.5 * rep);
  }

  dispose() {
    for (const chunk of this.chunks.values()) { this.scene.remove(chunk); chunk.geometry.dispose(); }
    this.chunks.clear();
    for (const obj of this.props) { this.scene.remove(obj); if (obj.geometry) obj.geometry.dispose(); }
    this.props = [];
    this.terrainMat.dispose(); this.waterMat.dispose();
    this.detailTex.dispose(); this.waterTex.dispose();
  }
}

export default Terrain50kmSystem;

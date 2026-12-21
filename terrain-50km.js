// terrain-50km.js — MSAONU ARMY 3D (Safe Chunk Streaming + Default Export)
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

    this.chunks = new Map();
    this.props = [];
    this._col = new THREE.Color();
    this._lastChunkKey = "";

    this.river = { axis: "z", center: 0, halfWidth: 950, bankWidth: 450, depth: -18 };

    this.bridges = [
      { id: "Sosnovka-North", x: 0, z: -9500, length: 2200, width: 48, deckY: 24, pillarRadius: 14, spanGap: 240 },
      { id: "Military-South", x: 0, z: 10500, length: 2200, width: 48, deckY: 26, pillarRadius: 14, spanGap: 260 }
    ];

    this.pois = [
      { name: "Georgopol Dock", x: -14000, z: -11000, type: "port" },
      { name: "Pochinki Ridge", x: -6500, z: 1500, type: "town" },
      { name: "Bridge Outpost", x: 0, z: -9500, type: "bridge" },
      { name: "Mylta Coast", x: 14500, z: -6000, type: "port" },
      { name: "Novorepnoye Yard", x: 13000, z: 12500, type: "depot" }
    ];

    this.terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.94,
      flatShading: false
    });

    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x1d4e63,
      roughness: 0.25,
      metalness: 0.15,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide
    });

    this.bridgeMat = new THREE.MeshStandardMaterial({ color: 0x6b7068, roughness: 0.82 });
    this.brandMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.5 });

    this.spawnWater();
    this.spawnBridges();
  }

  clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
  smoothStep(e0, e1, v) { const t = this.clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  isInsideWorld(x, z) { return Math.abs(x) <= this.worldHalf && Math.abs(z) <= this.worldHalf; }

  hash2(x, z) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(this.seed | 0, 982451653);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  valueNoise2D(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
    const a = this.hash2(ix, iz), b = this.hash2(ix + 1, iz);
    const c = this.hash2(ix, iz + 1), d = this.hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  getHeight(x, z) {
    let amp = 140, freq = 1 / 4200, h = 14;
    for (let i = 0; i < 4; i++) {
      h += (this.valueNoise2D(x * freq, z * freq) - 0.5) * 2 * amp;
      amp *= 0.45;
      freq *= 2.1;
    }

    const distRiver = Math.abs(x - this.river.center);
    const riverOuterWidth = this.river.halfWidth + this.river.bankWidth;
    if (distRiver < riverOuterWidth) {
      const t = this.smoothStep(0, riverOuterWidth, distRiver);
      h = this.river.depth + (h - this.river.depth) * t;
    }

    for (let i = 0; i < this.pois.length; i++) {
      const p = this.pois[i];
      const dx = x - p.x, dz = z - p.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < 850 * 850) {
        const blend = this.smoothStep(300, 850, Math.sqrt(dSq));
        h = 16 + (h - 16) * blend;
      }
    }
    return h;
  }

  getHeightAt(x, z) { return this.isInsideWorld(x, z) ? this.getHeight(x, z) : null; }
  isWater(x, z) { return this.getHeight(x, z) < this.waterLevel + 0.5; }

  spawnWater() {
    const geo = new THREE.PlaneGeometry(this.river.halfWidth * 2, this.worldHalf * 2, 1, 1);
    geo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(geo, this.waterMat);
    water.position.set(this.river.center, this.waterLevel, 0);
    water.userData = { isWater: true, type: "river" };
    this.scene.add(water);
    this.props.push(water);
  }

  getBridgePillars(bridge) {
    const halfCount = Math.max(1, Math.floor(bridge.length / (2 * bridge.spanGap)));
    const pillars = [];
    for (let i = -halfCount; i <= halfCount; i++) pillars.push(bridge.x + i * bridge.spanGap);
    return pillars;
  }

  spawnBridges() {
    for (const b of this.bridges) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(b.length, 4, b.width), this.bridgeMat);
      deck.position.set(b.x, b.deckY, b.z);
      deck.userData = { isBridgeDeck: true, bridgeId: b.id };
      this.scene.add(deck);
      this.props.push(deck);

      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(b.length * 0.9, 0.7, 0.6), this.brandMat);
        rail.position.set(b.x, b.deckY + 2.3, b.z + side * (b.width * 0.46));
        this.scene.add(rail);
        this.props.push(rail);
      }

      const pillars = this.getBridgePillars(b);
      const pillarH = b.deckY - this.river.depth;
      const pillarGeo = new THREE.CylinderGeometry(b.pillarRadius, b.pillarRadius * 1.15, pillarH, 10);
      for (const px of pillars) {
        const pillar = new THREE.Mesh(pillarGeo, this.bridgeMat);
        pillar.position.set(px, this.river.depth + pillarH / 2, b.z);
        pillar.userData = { isBridgePillar: true, bridgeId: b.id };
        this.scene.add(pillar);
        this.props.push(pillar);
      }
    }
  }

  checkBoatBridgeClearance(boatPos, boatHeight = 6, boatRadius = 5) {
    for (const b of this.bridges) {
      if (Math.abs(boatPos.z - b.z) > b.width * 0.65 || Math.abs(boatPos.x - b.x) > b.length * 0.5) continue;
      const pillars = this.getBridgePillars(b);
      for (const px of pillars) {
        if (Math.abs(boatPos.x - px) < b.pillarRadius + boatRadius) return { allowed: false, reason: "PILLAR_HIT" };
      }
      if (boatHeight > (b.deckY - 2) - this.waterLevel) return { allowed: false, reason: "LOW_DECK" };
    }
    return { allowed: true, reason: "OK" };
  }

  createChunk(cx, cz) {
    const geo = new THREE.PlaneGeometry(this.chunkSize, this.chunkSize, this.segments, this.segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const ox = cx * this.chunkSize, oz = cz * this.chunkSize;
    const col = this._col;

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox, wz = pos.getZ(i) + oz;
      const h = this.getHeight(wx, wz);
      pos.setY(i, h);

      if (h < this.waterLevel + 1.2) col.setHex(0x8c7a5b);
      else if (h < 35) col.setHex(0x3f542c);
      else if (h < 95) col.setHex(0x526137);
      else if (h < 150) col.setHex(0x74776b);
      else col.setHex(0x89877f);

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, this.terrainMat);
    mesh.position.set(ox, 0, oz);
    mesh.receiveShadow = false;
    mesh.userData = { isTerrain: true, chunkX: cx, chunkZ: cz };
    return mesh;
  }

  update(playerPos, forceAll = false) {
    if (!playerPos) return;
    const px = this.clamp(playerPos.x, -this.worldHalf, this.worldHalf);
    const pz = this.clamp(playerPos.z, -this.worldHalf, this.worldHalf);
    const cx = Math.floor(px / this.chunkSize + 0.5);
    const cz = Math.floor(pz / this.chunkSize + 0.5);
    const centerKey = `${cx},${cz}`;

    const needed = new Set();
    let created = 0;
    const limit = forceAll ? Infinity : this.maxCreatePerFrame;

    for (let dz = -this.viewRadius; dz <= this.viewRadius; dz++) {
      for (let dx = -this.viewRadius; dx <= this.viewRadius; dx++) {
        const x = cx + dx, z = cz + dz;
        const key = `${x},${z}`;
        needed.add(key);
        if (!this.chunks.has(key) && created < limit) {
          const chunk = this.createChunk(x, z);
          this.scene.add(chunk);
          this.chunks.set(key, chunk);
          created++;
        }
      }
    }

    if (centerKey !== this._lastChunkKey || this.chunks.size > needed.size + 4) {
      this._lastChunkKey = centerKey;
      for (const [key, chunk] of this.chunks.entries()) {
        if (!needed.has(key)) {
          this.scene.remove(chunk);
          chunk.geometry.dispose();
          this.chunks.delete(key);
        }
      }
    }
  }

  dispose() {
    for (const chunk of this.chunks.values()) {
      this.scene.remove(chunk);
      chunk.geometry.dispose();
    }
    this.chunks.clear();

    const disposedGeos = new Set();
    for (const obj of this.props) {
      this.scene.remove(obj);
      if (obj.geometry && !disposedGeos.has(obj.geometry)) {
        disposedGeos.add(obj.geometry);
        obj.geometry.dispose();
      }
    }
    this.props = [];

    this.terrainMat.dispose();
    this.waterMat.dispose();
    this.bridgeMat.dispose();
    this.brandMat.dispose();
  }
}

export default Terrain50kmSystem;

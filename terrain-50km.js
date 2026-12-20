export class Terrain50kmSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.worldHalf = options.worldHalf ?? 25000;
    this.chunkSize = options.chunkSize ?? 500;
    this.segments = options.segments ?? 14;
    this.viewRadius = options.viewRadius ?? 2;
    this.seed = options.seed ?? 606;
    this.waterLevel = options.waterLevel ?? 0;
    this.chunks = new Map();
    this.props = [];

    this.river = {
      axis: 'z',
      center: 0,
      halfWidth: 950,
      depth: -18
    };

    this.bridges = [
      {
        id: 'Sosnovka-North',
        x: 0,
        z: -9500,
        length: 2200,
        width: 48,
        deckY: 24,
        pillarRadius: 14,
        spanGap: 240
      },
      {
        id: 'Military-South',
        x: 0,
        z: 10500,
        length: 2200,
        width: 48,
        deckY: 26,
        pillarRadius: 14,
        spanGap: 260
      }
    ];

    this.pois = [
      { name: 'Georgopol Dock', x: -14000, z: -11000, type: 'port' },
      { name: 'Pochinki Ridge', x: -6500, z: 1500, type: 'town' },
      { name: 'Bridge Outpost', x: 0, z: -9500, type: 'bridge' },
      { name: 'Mylta Coast', x: 14500, z: -6000, type: 'port' },
      { name: 'Novorepnoye Yard', x: 13000, z: 12500, type: 'depot' }
    ];

    this.terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.94,
      flatShading: true
    });
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x1d4e63,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.85
    });
    this.bridgeMat = new THREE.MeshStandardMaterial({
      color: 0x6b7068,
      roughness: 0.82
    });
    this.brandMat = new THREE.MeshStandardMaterial({
      color: 0xf4c430,
      roughness: 0.5
    });

    this.spawnWater();
    this.spawnBridges();
  }

  hash2(x, z) {
    const n = Math.sin(x * 127.1 + z * 311.7 + this.seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  valueNoise2D(x, z) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uz = fz * fz * (3 - 2 * fz);
    const a = this.hash2(ix, iz);
    const b = this.hash2(ix + 1, iz);
    const c = this.hash2(ix, iz + 1);
    const d = this.hash2(ix + 1, iz + 1);
    return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
  }

  getHeight(x, z) {
    let amp = 140;
    let freq = 1 / 4200;
    let h = 14;

    for (let i = 0; i < 4; i++) {
      h += (this.valueNoise2D(x * freq, z * freq) - 0.5) * 2 * amp;
      amp *= 0.45;
      freq *= 2.1;
    }

    const distRiver = Math.abs(x - this.river.center);
    if (distRiver < this.river.halfWidth * 1.4) {
      const t = Math.min(1, distRiver / this.river.halfWidth);
      const smooth = t * t * (3 - 2 * t);
      h = this.river.depth + (h - this.river.depth) * smooth;
    }

    for (const poi of this.pois) {
      const d = Math.hypot(x - poi.x, z - poi.z);
      if (d < 850) {
        const t = Math.max(0, (d - 300) / 550);
        const s = t * t * (3 - 2 * t);
        h = 16 + (h - 16) * s;
      }
    }
    return h;
  }

  isWater(x, z) {
    return this.getHeight(x, z) < this.waterLevel + 0.5;
  }

  getBridgePillars(b) {
    const halfCount = Math.max(1, Math.floor(b.length / (2 * b.spanGap)));
    const pillars = [];
    for (let i = -halfCount; i <= halfCount; i++) {
      pillars.push(b.x + i * b.spanGap);
    }
    return pillars;
  }

  spawnWater() {
    const geo = new THREE.PlaneGeometry(this.worldHalf * 2, this.worldHalf * 2);
    geo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(geo, this.waterMat);
    water.position.set(0, this.waterLevel, 0);
    this.scene.add(water);
    this.props.push(water);
  }

  spawnBridges() {
    for (const b of this.bridges) {
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(b.length, 4, b.width),
        this.bridgeMat
      );
      deck.position.set(b.x, b.deckY, b.z);
      deck.userData = { isBridgeDeck: true, bridgeId: b.id };
      this.scene.add(deck);
      this.props.push(deck);

      // Subtle MSAONU ARMY bridge markers
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(b.length * 0.9, 0.7, 0.6),
          this.brandMat
        );
        rail.position.set(b.x, b.deckY + 2.3, b.z + side * (b.width * 0.46));
        this.scene.add(rail);
        this.props.push(rail);
      }

      const pillars = this.getBridgePillars(b);
      for (const px of pillars) {
        const pillarH = b.deckY - this.river.depth;
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(b.pillarRadius, b.pillarRadius * 1.15, pillarH, 10),
          this.bridgeMat
        );
        pillar.position.set(px, this.river.depth + pillarH / 2, b.z);
        pillar.userData = { isBridgePillar: true, bridgeId: b.id };
        this.scene.add(pillar);
        this.props.push(pillar);
      }
    }
  }

  checkBoatBridgeClearance(boatPos, boatHeight = 6, boatRadius = 5) {
    for (const b of this.bridges) {
      const inZ = Math.abs(boatPos.z - b.z) <= b.width * 0.65;
      const inX = Math.abs(boatPos.x - b.x) <= b.length * 0.5;
      if (!inX || !inZ) continue;

      const pillars = this.getBridgePillars(b);
      for (const px of pillars) {
        if (Math.abs(boatPos.x - px) < b.pillarRadius + boatRadius) {
          return { allowed: false, reason: 'PILLAR_HIT' };
        }
      }

      const clearance = (b.deckY - 2) - this.waterLevel;
      if (boatHeight > clearance) {
        return { allowed: false, reason: 'LOW_DECK' };
      }
    }
    return { allowed: true, reason: 'OK' };
  }

  createChunk(cx, cz) {
    const geo = new THREE.PlaneGeometry(this.chunkSize, this.chunkSize, this.segments, this.segments);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const ox = cx * this.chunkSize;
    const oz = cz * this.chunkSize;
    const col = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + ox;
      const wz = pos.getZ(i) + oz;
      const h = this.getHeight(wx, wz);
      pos.setY(i, h);

      if (h < this.waterLevel + 1.2) col.setHex(0x8c7a5b);
      else if (h < 35) col.setHex(0x3f542c);
      else if (h < 95) col.setHex(0x526137);
      else col.setHex(0x74776b);

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, this.terrainMat);
    mesh.position.set(ox, 0, oz);
    return mesh;
  }

  update(playerPos) {
    if (!playerPos) return;
    const px = THREE.MathUtils.clamp(playerPos.x, -this.worldHalf, this.worldHalf);
    const pz = THREE.MathUtils.clamp(playerPos.z, -this.worldHalf, this.worldHalf);
    const cx = Math.round(px / this.chunkSize);
    const cz = Math.round(pz / this.chunkSize);
    const needed = new Set();

    for (let dz = -this.viewRadius; dz <= this.viewRadius; dz++) {
      for (let dx = -this.viewRadius; dx <= this.viewRadius; dx++) {
        const x = cx + dx;
        const z = cz + dz;
        const key = `${x},${z}`;
        needed.add(key);
        if (!this.chunks.has(key)) {
          const chunk = this.createChunk(x, z);
          this.scene.add(chunk);
          this.chunks.set(key, chunk);
        }
      }
    }

    for (const [key, chunk] of this.chunks.entries()) {
      if (!needed.has(key)) {
        this.scene.remove(chunk);
        chunk.geometry.dispose();
        this.chunks.delete(key);
      }
    }
  }

  dispose() {
    for (const chunk of this.chunks.values()) {
      this.scene.remove(chunk);
      chunk.geometry.dispose();
    }
    this.chunks.clear();
    for (const obj of this.props) {
      this.scene.remove(obj);
      obj.geometry?.dispose();
    }
    this.props = [];
  }
}

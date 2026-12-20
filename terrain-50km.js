export class Terrain50kmSystem {
  constructor(scene, options = {}) {
    this.scene = scene;

    // 50 x 50 KM WORLD
    this.worldHalf = options.worldHalf ?? 25000;
    this.chunkSize = options.chunkSize ?? 500;
    this.segments = options.segments ?? 24;
    this.viewRadius = options.viewRadius ?? 2;
    this.seed = options.seed ?? 606;
    this.waterLevel = options.waterLevel ?? 0;

    this.chunks = new Map();
    this.props = [];

    // River runs from north to south along Z axis.
    this.river = {
      axis: "z",
      center: 0,
      halfWidth: 950,
      bankWidth: 450,
      depth: -18
    };

    this.bridges = [
      {
        id: "Sosnovka-North",
        x: 0,
        z: -9500,
        length: 2200,
        width: 48,
        deckY: 24,
        pillarRadius: 14,
        spanGap: 240
      },
      {
        id: "Military-South",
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

  // --------------------------------
  // BASIC WORLD HELPERS
  // --------------------------------

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  smoothStep(edge0, edge1, value) {
    const t = this.clamp((value - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  isInsideWorld(x, z) {
    return (
      Math.abs(x) <= this.worldHalf &&
      Math.abs(z) <= this.worldHalf
    );
  }

  // --------------------------------
  // PROCEDURAL TERRAIN NOISE
  // --------------------------------

  hash2(x, z) {
    const n =
      Math.sin(x * 127.1 + z * 311.7 + this.seed * 74.7) *
      43758.5453123;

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

    return (
      a +
      (b - a) * ux +
      (c - a) * uz +
      (a - b - c + d) * ux * uz
    );
  }

  // --------------------------------
  // TERRAIN HEIGHT
  // --------------------------------

  getHeight(x, z) {
    let amp = 140;
    let freq = 1 / 4200;
    let h = 14;

    // Multiple noise layers create hills and mountains.
    for (let i = 0; i < 5; i++) {
      h +=
        (this.valueNoise2D(x * freq, z * freq) - 0.5) *
        2 *
        amp;

      amp *= 0.45;
      freq *= 2.1;
    }

    // River valley and smooth river banks.
    const distRiver = Math.abs(x - this.river.center);
    const riverOuterWidth =
      this.river.halfWidth + this.river.bankWidth;

    if (distRiver < riverOuterWidth) {
      const t = this.smoothStep(
        0,
        riverOuterWidth,
        distRiver
      );

      h = this.river.depth + (h - this.river.depth) * t;
    }

    // Flatten important locations for future buildings.
    for (const poi of this.pois) {
      const d = Math.hypot(x - poi.x, z - poi.z);

      if (d < 850) {
        const blend = this.smoothStep(300, 850, d);
        h = 16 + (h - 16) * blend;
      }
    }

    return h;
  }

  // Useful for player and vehicle movement.
  getHeightAt(x, z) {
    if (!this.isInsideWorld(x, z)) {
      return null;
    }

    return this.getHeight(x, z);
  }

  isWater(x, z) {
    return this.getHeight(x, z) < this.waterLevel + 0.5;
  }

  // --------------------------------
  // RIVER WATER
  // --------------------------------

  spawnWater() {
    // Water is only created over the river,
    // not over the entire 50 KM map.
    const riverWidth = this.river.halfWidth * 2;

    const geo = new THREE.PlaneGeometry(
      riverWidth,
      this.worldHalf * 2,
      1,
      1
    );

    geo.rotateX(-Math.PI / 2);

    const water = new THREE.Mesh(geo, this.waterMat);

    water.position.set(
      this.river.center,
      this.waterLevel,
      0
    );

    water.userData = {
      isWater: true,
      type: "river"
    };

    this.scene.add(water);
    this.props.push(water);
  }

  // --------------------------------
  // BRIDGES
  // --------------------------------

  getBridgePillars(bridge) {
    const halfCount = Math.max(
      1,
      Math.floor(bridge.length / (2 * bridge.spanGap))
    );

    const pillars = [];

    for (let i = -halfCount; i <= halfCount; i++) {
      pillars.push(bridge.x + i * bridge.spanGap);
    }

    return pillars;
  }

  spawnBridges() {
    for (const b of this.bridges) {
      // Main bridge deck.
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(
          b.length,
          4,
          b.width
        ),
        this.bridgeMat
      );

      deck.position.set(
        b.x,
        b.deckY,
        b.z
      );

      deck.userData = {
        isBridgeDeck: true,
        bridgeId: b.id
      };

      this.scene.add(deck);
      this.props.push(deck);

      // Yellow MSAONU ARMY side markers.
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(
            b.length * 0.9,
            0.7,
            0.6
          ),
          this.brandMat
        );

        rail.position.set(
          b.x,
          b.deckY + 2.3,
          b.z + side * (b.width * 0.46)
        );

        this.scene.add(rail);
        this.props.push(rail);
      }

      // Bridge support pillars.
      const pillars = this.getBridgePillars(b);

      for (const px of pillars) {
        const pillarH = b.deckY - this.river.depth;

        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(
            b.pillarRadius,
            b.pillarRadius * 1.15,
            pillarH,
            12
          ),
          this.bridgeMat
        );

        pillar.position.set(
          px,
          this.river.depth + pillarH / 2,
          b.z
        );

        pillar.userData = {
          isBridgePillar: true,
          bridgeId: b.id
        };

        this.scene.add(pillar);
        this.props.push(pillar);
      }
    }
  }

  // Boat collision check near bridges.
  checkBoatBridgeClearance(
    boatPos,
    boatHeight = 6,
    boatRadius = 5
  ) {
    for (const b of this.bridges) {
      const inZ =
        Math.abs(boatPos.z - b.z) <= b.width * 0.65;

      const inX =
        Math.abs(boatPos.x - b.x) <= b.length * 0.5;

      if (!inX || !inZ) continue;

      const pillars = this.getBridgePillars(b);

      for (const px of pillars) {
        if (
          Math.abs(boatPos.x - px) <
          b.pillarRadius + boatRadius
        ) {
          return {
            allowed: false,
            reason: "PILLAR_HIT"
          };
        }
      }

      const clearance =
        (b.deckY - 2) - this.waterLevel;

      if (boatHeight > clearance) {
        return {
          allowed: false,
          reason: "LOW_DECK"
        };
      }
    }

    return {
      allowed: true,
      reason: "OK"
    };
  }

  // --------------------------------
  // TERRAIN CHUNK GENERATION
  // --------------------------------

  createChunk(cx, cz) {
    const geo = new THREE.PlaneGeometry(
      this.chunkSize,
      this.chunkSize,
      this.segments,
      this.segments
    );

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

      // Terrain color by elevation.
      if (h < this.waterLevel + 1.2) {
        col.setHex(0x8c7a5b);
      } else if (h < 35) {
        col.setHex(0x3f542c);
      } else if (h < 95) {
        col.setHex(0x526137);
      } else if (h < 150) {
        col.setHex(0x74776b);
      } else {
        col.setHex(0x89877f);
      }

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute(
      "color",
      new THREE.BufferAttribute(colors, 3)
    );

    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geo,
      this.terrainMat
    );

    mesh.position.set(ox, 0, oz);

    mesh.receiveShadow = true;

    mesh.userData = {
      isTerrain: true,
      chunkX: cx,
      chunkZ: cz
    };

    return mesh;
  }

  // --------------------------------
  // CHUNK STREAMING
  // --------------------------------

  update(playerPos) {
    if (!playerPos) return;

    const px = this.clamp(
      playerPos.x,
      -this.worldHalf,
      this.worldHalf
    );

    const pz = this.clamp(
      playerPos.z,
      -this.worldHalf,
      this.worldHalf
    );

    const cx = Math.floor(
      px / this.chunkSize + 0.5
    );

    const cz = Math.floor(
      pz / this.chunkSize + 0.5
    );

    const needed = new Set();

    // Load nearby chunks.
    for (
      let dz = -this.viewRadius;
      dz <= this.viewRadius;
      dz++
    ) {
      for (
        let dx = -this.viewRadius;
        dx <= this.viewRadius;
        dx++
      ) {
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

    // Remove chunks that are too far away.
    for (const [key, chunk] of this.chunks.entries()) {
      if (!needed.has(key)) {
        this.scene.remove(chunk);

        chunk.geometry.dispose();

        this.chunks.delete(key);
      }
    }
  }

  // --------------------------------
  // CLEANUP
  // --------------------------------

  dispose() {
    for (const chunk of this.chunks.values()) {
      this.scene.remove(chunk);
      chunk.geometry.dispose();
    }

    this.chunks.clear();

    for (const obj of this.props) {
      this.scene.remove(obj);

      if (obj.geometry) {
        obj.geometry.dispose();
      }
    }

    this.props = [];

    // Materials are shared by this terrain system.
    this.terrainMat.dispose();
    this.waterMat.dispose();
    this.bridgeMat.dispose();
    this.brandMat.dispose();
  }
}

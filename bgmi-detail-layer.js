// bgmi-detail-layer.js — MSAONU ARMY 3D (Fast Road Lookup + Safe Dispose)
export class BgmiDetailLayer {
  constructor(scene, terrainSystem, options = {}) {
    this.scene = scene;
    this.terrain = terrainSystem;
    this.seed = options.seed ?? 606;
    this.propCount = options.propCount ?? 1600;

    const bridgeDeckY = this.terrain?.bridges?.[0]?.deckY ?? 24;
    const h = (x, z) => (this.terrain?.getHeight ? this.terrain.getHeight(x, z) : 14);

    this.roadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-18000, h(-18000, -9500) + 0.8, -9500),
      new THREE.Vector3(-7500, h(-7500, -9500) + 0.8, -9500),
      new THREE.Vector3(0, bridgeDeckY + 2.2, -9500),
      new THREE.Vector3(8500, h(8500, -9200) + 0.8, -9200),
      new THREE.Vector3(18000, h(18000, -7000) + 0.8, -7000)
    ]);

    this._roadPts = this.roadCurve.getSpacedPoints(120);
    this._compoundMats = [];
    this.roadMesh = null;
    this.propInstances = null;
    this.compoundsGroup = null;

    this.buildRoadRibbon();
    this.buildCoverInstances(this.propCount);
    this.buildPoiCompounds();
  }

  seededRand(i) {
    const x = Math.sin(i * 12.9898 + this.seed * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  sampleRoadInfluence(x, z) {
    const pts = this._roadPts;
    const h = (px, pz) => (this.terrain?.getHeight ? this.terrain.getHeight(px, pz) : 14);
    let minDistSq = Infinity;
    let roadY = h(x, z);

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const dx = p.x - x;
      const dz = p.z - z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDistSq) {
        minDistSq = dSq;
        roadY = p.y;
      }
    }

    const dist = Math.sqrt(minDistSq);
    const roadWidth = 34;
    const blendWidth = 95;
    if (dist >= blendWidth) return { weight: 0, y: roadY };
    if (dist <= roadWidth) return { weight: 1, y: roadY };

    const t = 1 - (dist - roadWidth) / (blendWidth - roadWidth);
    return { weight: t * t * (3 - 2 * t), y: roadY };
  }

  buildRoadRibbon() {
    const pts = this.roadCurve.getSpacedPoints(180);
    const halfW = 16;
    const positions = [];
    const indices = [];

    for (let i = 0; i < pts.length; i++) {
      const curr = pts[i];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const prev = pts[Math.max(0, i - 1)];
      const tx = next.x - prev.x;
      const tz = next.z - prev.z;
      const tLen = Math.hypot(tx, tz) || 1;
      const sx = -tz / tLen;
      const sz = tx / tLen;

      positions.push(curr.x - sx * halfW, curr.y, curr.z - sz * halfW);
      positions.push(curr.x + sx * halfW, curr.y, curr.z + sz * halfW);

      if (i < pts.length - 1) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0x2b2e30,
      roughness: 0.9,
      metalness: 0.05
    });

    this.roadMesh = new THREE.Mesh(geo, mat);
    this.roadMesh.receiveShadow = false;
    this.scene.add(this.roadMesh);
  }

  buildCoverInstances(count) {
    const geo = new THREE.DodecahedronGeometry(4.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const span = (this.terrain?.worldHalf || 25000) * 0.85;
    const waterY = (this.terrain?.waterLevel ?? 0) + 1.5;

    let placed = 0;
    for (let i = 0; i < count * 2.5 && placed < count; i++) {
      const rx = (this.seededRand(i * 2 + 1) * 2 - 1) * span;
      const rz = (this.seededRand(i * 2 + 2) * 2 - 1) * span;
      const h = this.terrain?.getHeight ? this.terrain.getHeight(rx, rz) : 14;

      if (h < waterY) continue;
      if (this.sampleRoadInfluence(rx, rz).weight > 0.2) continue;

      dummy.position.set(rx, h + 1.4, rz);
      dummy.rotation.set(0, this.seededRand(i * 3) * Math.PI * 2, 0);
      const s = 0.65 + this.seededRand(i * 5) * 1.45;
      dummy.scale.set(s, s * 0.78, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);

      color.setHex(placed % 3 === 0 ? 0x5c6452 : placed % 3 === 1 ? 0x76786a : 0x4b583b);
      mesh.setColorAt(placed, color);
      placed++;
    }

    mesh.count = placed;
    mesh.receiveShadow = false;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.propInstances = mesh;
    this.scene.add(mesh);
  }

  buildPoiCompounds() {
    const pois = this.terrain?.pois || [];
    if (!pois.length) return;

    const group = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x8f826b, roughness: 0.9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3b4828, roughness: 0.85 });
    this._compoundMats.push(wallMat, roofMat);

    const offsets = [
      [-45, -35, 28, 12, 20],
      [52, -22, 22, 10, 24],
      [0, 58, 34, 8, 18]
    ];
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    this._compoundGeos = [unitBox];

    for (const poi of pois) {
      const y = Math.max(1, this.terrain?.getHeight ? this.terrain.getHeight(poi.x, poi.z) : 14);
      for (const [dx, dz, w, h, d] of offsets) {
        const wall = new THREE.Mesh(unitBox, wallMat);
        wall.scale.set(w, h, d);
        wall.position.set(poi.x + dx, y + h * 0.5, poi.z + dz);

        const roof = new THREE.Mesh(unitBox, roofMat);
        roof.scale.set(w + 2, 1.8, d + 2);
        roof.position.set(poi.x + dx, y + h + 0.9, poi.z + dz);

        group.add(wall, roof);
      }
    }

    this.compoundsGroup = group;
    this.scene.add(group);
  }

  dispose() {
    if (this.roadMesh) {
      this.scene.remove(this.roadMesh);
      this.roadMesh.geometry?.dispose();
      this.roadMesh.material?.dispose();
      this.roadMesh = null;
    }
    if (this.propInstances) {
      this.scene.remove(this.propInstances);
      this.propInstances.geometry?.dispose();
      this.propInstances.material?.dispose();
      this.propInstances = null;
    }
    if (this.compoundsGroup) {
      this.scene.remove(this.compoundsGroup);
      this.compoundsGroup = null;
    }
    if (this._compoundGeos) {
      this._compoundGeos.forEach((g) => g.dispose());
      this._compoundGeos = null;
    }
    if (this._compoundMats.length) {
      this._compoundMats.forEach((m) => m.dispose());
      this._compoundMats = [];
    }
  }
}

export default BgmiDetailLayer;

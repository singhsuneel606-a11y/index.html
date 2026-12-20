export class BgmiDetailLayer {
  constructor(scene, terrainSystem, options = {}) {
    this.scene = scene;
    this.terrain = terrainSystem;
    this.seed = options.seed ?? 606;

    this.roadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-22000, 16, -9500),
      new THREE.Vector3(-9000, 18, -9500),
      new THREE.Vector3(0, 24, -9500),
      new THREE.Vector3(10500, 19, -9200),
      new THREE.Vector3(22000, 16, -7000)
    ]);

    this.roadMesh = null;
    this.propInstances = null;
    this.buildRoadRibbon();
    this.buildCoverInstances(options.propCount ?? 4000);
  }

  sampleRoadInfluence(x, z) {
    const samples = 120;
    let minDistSq = Infinity;
    let roadY = this.terrain.getHeight(x, z);

    for (let i = 0; i <= samples; i++) {
      const p = this.roadCurve.getPoint(i / samples);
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
    const blendWidth = 90;
    if (dist >= blendWidth) return { weight: 0, y: roadY };
    if (dist <= roadWidth) return { weight: 1, y: roadY };

    const t = 1 - (dist - roadWidth) / (blendWidth - roadWidth);
    return { weight: t * t * (3 - 2 * t), y: roadY };
  }

  buildRoadRibbon() {
    const pts = this.roadCurve.getSpacedPoints(260);
    const halfW = 16;
    const positions = [];
    const indices = [];

    for (let i = 0; i < pts.length; i++) {
      const curr = pts[i];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const prev = pts[Math.max(0, i - 1)];
      const tangent = new THREE.Vector3().subVectors(next, prev).setY(0).normalize();
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x);

      const left = curr.clone().addScaledVector(side, -halfW);
      const right = curr.clone().addScaledVector(side, halfW);
      const yOffset = 0.6;

      positions.push(left.x, left.y + yOffset, left.z);
      positions.push(right.x, right.y + yOffset, right.z);

      if (i < pts.length - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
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
    this.scene.add(this.roadMesh);
  }

  buildCoverInstances(count) {
    const geo = new THREE.DodecahedronGeometry(4.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x6f7368, roughness: 0.95 });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();

    let placed = 0;
    for (let i = 0; i < count * 2 && placed < count; i++) {
      const rx = (Math.sin(i * 91.7 + this.seed) * 0.5) * this.terrain.worldHalf * 1.6;
      const rz = (Math.cos(i * 47.3 + this.seed) * 0.5) * this.terrain.worldHalf * 1.6;
      const h = this.terrain.getHeight(rx, rz);

      if (h < this.terrain.waterLevel + 1.5) continue;
      if (this.sampleRoadInfluence(rx, rz).weight > 0.2) continue;

      dummy.position.set(rx, h + 1.5, rz);
      dummy.rotation.set(0, (i * 1.37) % (Math.PI * 2), 0);
      const s = 0.7 + ((i * 19) % 10) * 0.18;
      dummy.scale.set(s, s * 0.8, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(placed++, dummy.matrix);
    }

    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    this.propInstances = mesh;
    this.scene.add(mesh);
  }
}

export class CombatVehiclesWorldSystem {
  constructor(scene, terrain, options = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.brandText = options.brandText ?? 'MSAONU ARMY';
    this.tracers = [];
    this.sparks = [];
    this.worldProps = [];
    this.brandTexture = this.makeBrandTexture(this.brandText);

    this.brandMat = new THREE.MeshStandardMaterial({ map: this.brandTexture, roughness: 0.55 });
    this.tireMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.9 });
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x7cb8d4, transparent: true, opacity: 0.72 });
    this.tracerGeo = new THREE.CylinderGeometry(0.11, 0.11, 24, 6);
    this.tracerGeo.rotateX(Math.PI / 2);
    this.sparkGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  }

  makeBrandTexture(label) {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#1d2916';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#f4c430';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#f4c430';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 66);
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  populateRealWorldProps(centerX = 0, centerZ = -9500) {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a4046, metalness: 0.6, roughness: 0.4 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff1c2 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x55633b, roughness: 0.85 });
    const poleGeo = new THREE.CylinderGeometry(0.35, 0.45, 16, 8);
    const bulbGeo = new THREE.SphereGeometry(0.9, 8, 8);
    const boardGeo = new THREE.BoxGeometry(26, 7, 1.2);
    const crateGeo = new THREE.BoxGeometry(6, 4.5, 6);

    for (let i = -8; i <= 8; i++) {
      const x = centerX + i * 160;
      const z = centerZ - 42;
      const h = this.terrain?.getHeight ? this.terrain.getHeight(x, z) : 14;
      if (h < 1) continue;

      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(x, h + 8, z);
      const bulb = new THREE.Mesh(bulbGeo, lampMat);
      bulb.position.set(x, h + 16, z);
      this.scene.add(pole, bulb);
      this.worldProps.push(pole, bulb);

      if (Math.abs(i) % 4 === 0) {
        const board = new THREE.Mesh(boardGeo, this.brandMat);
        board.position.set(x, h + 19, z - 8);
        this.scene.add(board);
        this.worldProps.push(board);
      }
    }

    for (let c = 0; c < 18; c++) {
      const cx = centerX + ((c % 6) - 2.5) * 90;
      const cz = centerZ + 120 + Math.floor(c / 6) * 85;
      const ch = this.terrain?.getHeight ? this.terrain.getHeight(cx, cz) : 14;
      if (ch < 1) continue;
      const crate = new THREE.Mesh(crateGeo, crateMat);
      crate.position.set(cx, ch + 2.25, cz);
      this.scene.add(crate);
      this.worldProps.push(crate);
    }
  }

  createBrandedVehicleMesh(type) {
    const g = new THREE.Group();
    const addWheel = (x, y, z, r = 0.9, w = 0.65) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 12), this.tireMat);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(x, y, z);
      g.add(wh);
    };

    let plateZ = 3.45;
    if (type === 'car') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.35, 6.8), this.brandMat);
      body.position.y = 1.25;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.1, 3.2), this.glassMat);
      cabin.position.set(0, 2.35, -0.3);
      g.add(body, cabin);
      addWheel(-1.85, 0.85, -2.2); addWheel(1.85, 0.85, -2.2);
      addWheel(-1.85, 0.85, 2.2);  addWheel(1.85, 0.85, 2.2);
    } else if (type === 'buggy') {
      const cage = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 5.4), this.brandMat);
      cage.position.y = 1.2;
      const rollbar = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.2, 2.4), this.tireMat);
      rollbar.position.set(0, 2.2, -0.4);
      g.add(cage, rollbar);
      addWheel(-1.95, 1.05, -1.9, 1.05, 0.9); addWheel(1.95, 1.05, -1.9, 1.05, 0.9);
      addWheel(-1.95, 1.05, 1.9, 1.05, 0.9);  addWheel(1.95, 1.05, 1.9, 1.05, 0.9);
      plateZ = 2.75;
    } else if (type === 'bike') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 3.8), this.brandMat);
      frame.position.y = 1.25;
      g.add(frame);
      addWheel(0, 0.8, -1.45, 0.8, 0.45);
      addWheel(0, 0.8, 1.45, 0.8, 0.45);
      plateZ = 1.95;
    } else if (type === 'scooter') {
      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 2.7), this.brandMat);
      shield.position.y = 1.15;
      const floor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 2.2), this.tireMat);
      floor.position.y = 0.55;
      g.add(shield, floor);
      addWheel(0, 0.58, -0.95, 0.58, 0.38);
      addWheel(0, 0.58, 0.95, 0.58, 0.38);
      plateZ = 1.4;
    }

    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.48, 0.16), this.brandMat);
    plate.position.set(0, 1.25, plateZ);
    g.add(plate);
    return g;
  }

  spawnBulletTracer(origin, endPoint, color = 0xffe066) {
    if (this.tracers.length > 48) {
      const oldest = this.tracers.shift();
      this.scene.remove(oldest.mesh);
      oldest.mesh.material.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const mesh = new THREE.Mesh(this.tracerGeo, mat);
    mesh.position.copy(origin);
    mesh.lookAt(endPoint);
    this.scene.add(mesh);

    this.tracers.push({
      mesh,
      origin: origin.clone(),
      endPoint: endPoint.clone(),
      progress: 0,
      speed: 6.5
    });
  }

  spawnImpactSparks(pos, color = 0xffb703) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < 6; i++) {
      if (this.sparks.length > 80) {
        const oldest = this.sparks.shift();
        this.scene.remove(oldest.mesh);
      }
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      this.sparks.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 28,
        vy: Math.random() * 18 + 4,
        vz: (Math.random() - 0.5) * 28,
        life: 0.28
      });
    }
  }

  performPunch(attacker, targets, onHit) {
    const reach = 7.5;
    const yaw = attacker.aimYaw ?? attacker.rot ?? 0;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const hitPoint = new THREE.Vector3(attacker.x + fx * 3.2, attacker.y + 2.6, attacker.z + fz * 3.2);
    this.spawnImpactSparks(hitPoint, 0xf4c430);

    let hitAny = false;
    for (const t of targets) {
      if (!t.alive || t === attacker || t.team === attacker.team) continue;
      const dx = t.x - attacker.x;
      const dz = t.z - attacker.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= reach) {
        const dot = (dx * fx + dz * fz) / Math.max(0.001, dist);
        if (dot > 0.2) {
          hitAny = true;
          if (typeof onHit === 'function') onHit(t, 28);
          break;
        }
      }
    }
    return hitAny;
  }

  update(dt) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.progress += dt * tr.speed;
      tr.mesh.position.lerpVectors(tr.origin, tr.endPoint, Math.min(1, tr.progress));
      tr.mesh.material.opacity = Math.max(0, 1 - tr.progress);
      if (tr.progress >= 1) {
        this.scene.remove(tr.mesh);
        tr.mesh.material.dispose();
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.vy -= 45 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y += sp.vy * dt;
      sp.mesh.position.z += sp.vz * dt;
      if (sp.life <= 0) {
        this.scene.remove(sp.mesh);
        this.sparks.splice(i, 1);
      }
    }
  }

  dispose() {
    for (const tr of this.tracers) {
      this.scene.remove(tr.mesh);
      tr.mesh.material?.dispose();
    }
    this.tracers = [];
    for (const sp of this.sparks) {
      this.scene.remove(sp.mesh);
    }
    this.sparks = [];
    for (const obj of this.worldProps) {
      this.scene.remove(obj);
      obj.geometry?.dispose();
    }
    this.worldProps = [];
    this.tracerGeo.dispose();
    this.sparkGeo.dispose();
    this.brandMat.dispose();
    this.tireMat.dispose();
    this.glassMat.dispose();
    this.brandTexture.dispose();
  }
}

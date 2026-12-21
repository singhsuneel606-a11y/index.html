// combat-vehicles-world.js — MSAONU ARMY 3D (Updated v3 - Perf + Safe Dispose)
// Uses the global THREE (r128). Exports CombatVehiclesWorldSystem.
// API: brandTexture, createBrandedVehicleMesh, brandVehicle, makeBrandPlane,
// populateRealWorldProps, propColliders, spawnBulletTracer, spawnImpactSparks,
// spawnExplosion, spawnSmokeCloud, fireMissileEffect, performPunch, update, dispose.

const GOLD = '#f4c430';

function makeBrandCanvasTexture(text) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#16210f'; c.fillRect(0, 0, 512, 128);
  c.strokeStyle = GOLD; c.lineWidth = 6; c.strokeRect(6, 6, 500, 116);
  c.fillStyle = GOLD; c.textAlign = 'center'; c.textBaseline = 'middle';
  let fs = 62;
  c.font = `900 ${fs}px system-ui, Arial, sans-serif`;
  while (c.measureText(text).width > 470 && fs > 20) { fs -= 2; c.font = `900 ${fs}px system-ui, Arial, sans-serif`; }
  c.fillText(text, 256, 56);
  c.font = '700 16px system-ui, Arial, sans-serif';
  c.fillText('\u2605  RAJASTHAN FRONTIER  \u2605', 256, 104);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

export class CombatVehiclesWorldSystem {
  constructor(scene, terrain, opts = {}) {
    this.scene = scene;
    this.terrain = terrain || null;
    this.brandText = opts.brandText || 'MSAONU ARMY';
    this.brandTexture = makeBrandCanvasTexture(this.brandText);
    this.group = new THREE.Group();
    scene.add(this.group);
    this.propColliders = [];
    this.tracers = [];
    this.parts = [];
    this.smokeClouds = [];
    this.flags = [];
    this._punchCd = 0;
    this._missileCd = 0;
    this._time = 0;
    this._brandMat = new THREE.MeshBasicMaterial({ map: this.brandTexture, transparent: true });
    this._tracerMats = new Map();
    this._tracerGeo = new THREE.BoxGeometry(1, 1, 1);
    this._sparkGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    this._ballGeo = new THREE.SphereGeometry(1, 10, 8);
    this._ringGeo = new THREE.RingGeometry(0.82, 1, 24);
    this._brandPlaneGeo = new THREE.PlaneGeometry(1, 1);
    this._sparkMat = null;
    this._upVec = new THREE.Vector3(0, 0, 1);
    this._tmpDir = new THREE.Vector3();
    this._tmpMid = new THREE.Vector3();
    this._sharedGeos = new Set([
      this._tracerGeo, this._sparkGeo, this._ballGeo, this._ringGeo, this._brandPlaneGeo
    ]);
  }

  _gy(x, z) {
    return Math.max(0, this.terrain && this.terrain.getHeight ? this.terrain.getHeight(x, z) : 14);
  }

  // ---------- Branding ----------
  makeBrandPlane(w, h) {
    const m = new THREE.Mesh(this._brandPlaneGeo, this._brandMat);
    m.scale.set(w, h, 1);
    return m;
  }

  brandVehicle(g, type) {
    const C = {
      car: [2.18, 1.65, 0, 3.6, 0.9],
      buggy: [1.78, 1.85, 0, 3.0, 0.75],
      bike: [0.44, 2.5, 0.7, 1.4, 0.35],
      scooter: [0.44, 2.5, 0.7, 1.4, 0.35],
      jet: [0.98, 2.2, -0.5, 3.6, 0.9],
      heli: [1.82, 3.0, 0.3, 3.0, 0.75],
      boat: [2.03, 0.85, -0.5, 4.0, 1.0]
    }[type];
    if (!C) return g;
    const [x, y, z, w, h] = C;
    [1, -1].forEach((s) => {
      const d = this.makeBrandPlane(w, h);
      d.position.set(s * x, y, z);
      d.rotation.y = s * Math.PI / 2;
      g.add(d);
    });
    return g;
  }

  createBrandedVehicleMesh(type) {
    const g = new THREE.Group();
    const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.25 });
    const B = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    const tire = M(0x111315);
    const body = M(type === 'buggy' ? 0xb45309 : type === 'scooter' ? 0xf4c430 : type === 'bike' ? 0xb91c1c : 0x3d5a2a);
    const wheel = (x, y, z, r, w) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), tire); o.rotation.z = Math.PI / 2; o.position.set(x, y, z); g.add(o); };
    if (type === 'bike' || type === 'scooter') {
      wheel(0, 0.9, 2.1, 0.9, 0.45); wheel(0, 0.9, -2.1, 0.9, 0.45);
      B(0.5, 0.5, 3.6, body, 0, 1.9, 0); B(0.8, 0.75, 1.4, body, 0, 2.5, 0.7);
      B(0.7, 0.25, 1.7, M(0x1a1d20), 0, 2.55, -1); B(2, 0.14, 0.14, M(0x1a1d20), 0, 3, 1.6);
      if (type === 'scooter') g.scale.setScalar(0.85);
    } else {
      const r = type === 'buggy' ? 1.2 : 0.95;
      [[-2.2, 3], [2.2, 3], [-2.2, -3], [2.2, -3]].forEach(([x, z]) => wheel(x, r, z, r, 0.8));
      B(4.2, 1.2, 9.2, body, 0, 1.55, 0); B(3.7, 1.25, 4.3, M(0x0f1c2b), 0, 2.95, -0.9); B(3.5, 0.18, 4, body, 0, 3.62, -0.9);
    }
    return this.brandVehicle(g, type);
  }

  // ---------- Effects ----------
  _rmTracer(i) { const k = this.tracers[i]; this.group.remove(k.m); this.tracers.splice(i, 1); }
  _rmPart(i) { const p = this.parts[i]; this.group.remove(p.m); if (p.own) p.m.material.dispose(); this.parts.splice(i, 1); }
  _part(mesh, v, life, o = {}) {
    const p = Object.assign({ m: mesh, v, life, max: life, g: 0, grow: 0, shrink: false, fade: false, own: false }, o);
    if (p.fade) p.op0 = mesh.material.opacity;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    this.parts.push(p);
    if (this.parts.length > 180) this._rmPart(0);
  }
  _sparks(p, n, spread, up) {
    if (!this._sparkMat) this._sparkMat = new THREE.MeshBasicMaterial({ color: 0xffc14d, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this._sparkGeo, this._sparkMat);
      m.position.copy(p);
      this._part(m, new THREE.Vector3((Math.random() - 0.5) * spread, Math.random() * up, (Math.random() - 0.5) * spread), 0.35 + Math.random() * 0.25, { g: 30, shrink: true });
    }
  }

  spawnBulletTracer(from, to, color = 0xffe066, suppressed = false) {
    this._tmpDir.subVectors(to, from);
    const dist = this._tmpDir.length();
    if (dist < 0.5) return;
    const dir = this._tmpDir.clone().divideScalar(dist);
    const c = suppressed ? 0xa3e635 : color;
    let mat = this._tracerMats.get(c);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: suppressed ? 0.45 : 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      this._tracerMats.set(c, mat);
    }
    const m = new THREE.Mesh(this._tracerGeo, mat);
    m.frustumCulled = false;
    m.quaternion.setFromUnitVectors(this._upVec, dir);
    this.group.add(m);
    this.tracers.push({ m, from: from.clone(), dir, dist, t: 0, len: Math.min(suppressed ? 8 : 16, dist) });
    if (this.tracers.length > 50) this._rmTracer(0);
  }

  spawnImpactSparks(p) {
    this._sparks(p, 6, 14, 10);
    const dm = new THREE.MeshBasicMaterial({ color: 0xc9a46a, transparent: true, opacity: 0.45, depthWrite: false });
    const d = new THREE.Mesh(this._ballGeo, dm);
    d.position.copy(p); d.scale.setScalar(0.6);
    this._part(d, new THREE.Vector3(0, 1.5, 0), 0.5, { grow: 5, fade: true, own: true });
  }

  spawnExplosion(c, radius = 40) {
    const gy = this._gy(c.x, c.z);
    const mk = (color, op, add) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const fb = new THREE.Mesh(this._ballGeo, mk(0xff9a2e, 0.9, true));
    fb.position.copy(c); fb.scale.setScalar(2);
    this._part(fb, new THREE.Vector3(), 0.45, { grow: radius * 0.3 / 0.45, fade: true, own: true });
    const core = new THREE.Mesh(this._ballGeo, mk(0xfff1b0, 0.95, true));
    core.position.copy(c); core.scale.setScalar(1.2);
    this._part(core, new THREE.Vector3(), 0.25, { grow: radius * 0.15 / 0.25, fade: true, own: true });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(this._ballGeo, mk(0x3a3a3a, 0.55, false));
      s.position.set(c.x + (Math.random() - 0.5) * radius * 0.3, c.y + 1, c.z + (Math.random() - 0.5) * radius * 0.3);
      s.scale.setScalar(2 + Math.random() * 2);
      this._part(s, new THREE.Vector3((Math.random() - 0.5) * 6, 6 + Math.random() * 6, (Math.random() - 0.5) * 6), 1.5 + Math.random() * 0.8, { grow: 5, fade: true, own: true });
    }
    this._sparks(c, 14, 46, 34);
    const ring = new THREE.Mesh(this._ringGeo, mk(0xffe0a0, 0.8, true));
    ring.rotation.x = -Math.PI / 2; ring.position.set(c.x, gy + 0.4, c.z); ring.scale.setScalar(2);
    this._part(ring, new THREE.Vector3(), 0.5, { grow: radius / 0.5, fade: true, own: true });
    return true;
  }

  spawnSmokeCloud(x, z, life = 14, radius = 18) {
    const y = this._gy(x, z) + 5;
    const mat = new THREE.MeshBasicMaterial({ color: 0xd1d5db, transparent: true, opacity: 0.68, depthWrite: false });
    const m = new THREE.Mesh(this._ballGeo, mat);
    m.position.set(x, y, z);
    m.scale.setScalar(2);
    this.group.add(m);
    this.smokeClouds.push({ m, t: 0, life, radius });
    return m;
  }

  fireMissileEffect(from, to, onHit) {
    if (this._missileCd > 0) return false;
    this._missileCd = 1.4;
    this.spawnBulletTracer(from, to, 0xff595e, false);
    this.spawnExplosion(to, 52);
    if (onHit) onHit(to, 52, 145);
    return true;
  }

  performPunch(pl, ents, cb) {
    if (this._punchCd > 0) return false;
    this._punchCd = 0.45;
    const yaw = pl.aimYaw !== undefined ? pl.aimYaw : (pl.rot || 0);
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    let best = null, bd = 6.5;
    for (const e of ents) {
      if (!e.alive || e === pl || e.team === pl.team) continue;
      const dx = e.x - pl.x, dz = e.z - pl.z, d = Math.hypot(dx, dz);
      if (d < bd && (dx * fx + dz * fz) / (d || 1) > 0.25) { bd = d; best = e; }
    }
    if (best) {
      this._tmpMid.set(best.x, best.y + 2.6, best.z);
      this.spawnImpactSparks(this._tmpMid);
      cb(best, 24);
      return true;
    }
    return false;
  }

  // ---------- Props around each POI ----------
  populateRealWorldProps(cx, cz) {
    const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
    const sand = M(0xc2a878), wood = M(0x8b5a2b), dark = M(0x1f2937), pole = M(0xd1d5db);
    const bagGeo = new THREE.BoxGeometry(2.2, 0.9, 1.1), crateGeo = new THREE.BoxGeometry(2.2, 2.2, 2.2), drumGeo = new THREE.CylinderGeometry(0.65, 0.65, 1.5, 10);
    this._sharedGeos.add(bagGeo); this._sharedGeos.add(crateGeo); this._sharedGeos.add(drumGeo);
    const put = (o, x, z, y = 0, ry = 0) => { o.position.set(x, this._gy(x, z) + y, z); o.rotation.y = ry; this.group.add(o); return o; };
    const col = (x, z, r) => this.propColliders.push({ x, z, r });

    [[-34, 4, Math.PI / 2], [34, -6, Math.PI / 2], [8, -38, 0], [-10, 36, 0]].forEach(([dx, dz, ry]) => {
      const g = new THREE.Group();
      for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(bagGeo, sand); b.position.set((i - 1.5) * 2.2, 0.45, 0); g.add(b); }
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(bagGeo, sand); b.position.set((i - 1) * 2.2, 1.35, 0); g.add(b); }
      put(g, cx + dx, cz + dz, 0, ry);
      const ox = Math.cos(ry) * 2.2, oz = -Math.sin(ry) * 2.2;
      col(cx + dx + ox, cz + dz + oz, 2.3); col(cx + dx - ox, cz + dz - oz, 2.3);
    });

    [[-22, -24], [26, 22]].forEach(([dx, dz], k) => {
      const g = new THREE.Group();
      [[-1.2, 1.1, 0], [1.2, 1.1, 0], [0, 3.3, 0]].forEach(([x, y, z]) => {
        const c = new THREE.Mesh(crateGeo, wood); c.position.set(x, y, z); g.add(c);
        const d = this.makeBrandPlane(1.9, 0.475); d.position.set(x, y, z + 1.12); g.add(d);
      });
      put(g, cx + dx, cz + dz, 0, k * 0.9);
      col(cx + dx, cz + dz, 3.2);
    });

    [[18, -30], [-30, 22]].forEach(([dx, dz]) => {
      const cols = [0x1d4ed8, 0xb91c1c, 0x4b5320];
      for (let i = 0; i < 5; i++) {
        const d = new THREE.Mesh(drumGeo, M(cols[i % 3]));
        put(d, cx + dx + Math.cos(i * 1.26) * 2, cz + dz + Math.sin(i * 1.26) * 2, 0.75);
      }
      col(cx + dx, cz + dz, 3.4);
    });

    const bb = new THREE.Group();
    const bbPostGeo = new THREE.BoxGeometry(0.7, 12, 0.7), bbBoardGeo = new THREE.BoxGeometry(22, 5.8, 0.5);
    this._sharedGeos.add(bbPostGeo); this._sharedGeos.add(bbBoardGeo);
    [-9, 9].forEach((x) => { const p = new THREE.Mesh(bbPostGeo, dark); p.position.set(x, 6, 0); bb.add(p); });
    const board = new THREE.Mesh(bbBoardGeo, dark); board.position.set(0, 10.5, 0); bb.add(board);
    const f = this.makeBrandPlane(20.8, 5.2); f.position.set(0, 10.5, 0.27); bb.add(f);
    const b = this.makeBrandPlane(20.8, 5.2); b.position.set(0, 10.5, -0.27); b.rotation.y = Math.PI; bb.add(b);
    put(bb, cx, cz + 58, 0, Math.PI);
    col(cx - 9, cz + 58, 1.3); col(cx + 9, cz + 58, 1.3);

    const fx = cx + 12, fz = cz + 12;
    const fpGeo = new THREE.CylinderGeometry(0.25, 0.3, 16, 8);
    this._sharedGeos.add(fpGeo);
    const fp = new THREE.Mesh(fpGeo, pole);
    put(fp, fx, fz, 8);
    const fg = new THREE.Group();
    const ff = this.makeBrandPlane(8, 2); ff.position.x = 4; fg.add(ff);
    const fb = this.makeBrandPlane(8, 2); fb.position.x = 4; fb.rotation.y = Math.PI; fg.add(fb);
    put(fg, fx, fz, 15);
    this.flags.push(fg);
    col(fx, fz, 0.8);
  }

  // ---------- Per-frame ----------
  update(dt) {
    this._punchCd = Math.max(0, this._punchCd - dt);
    this._missileCd = Math.max(0, this._missileCd - dt);
    this._time += dt;

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const k = this.tracers[i];
      k.t += dt;
      const head = Math.min(k.dist, k.t * 700), tail = Math.max(0, k.t * 700 - k.len);
      if (tail >= k.dist) { this._rmTracer(i); continue; }
      const seg = Math.max(0.01, head - tail);
      k.m.scale.set(0.12, 0.12, seg);
      k.m.position.copy(k.from).addScaledVector(k.dir, (head + tail) / 2);
    }

    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life -= dt;
      if (p.life <= 0) { this._rmPart(i); continue; }
      p.m.position.addScaledVector(p.v, dt);
      p.v.y -= p.g * dt;
      if (p.grow) p.m.scale.addScalar(p.grow * dt);
      const k = p.life / p.max;
      if (p.shrink) p.m.scale.setScalar(Math.max(0.05, k));
      if (p.fade) p.m.material.opacity = p.op0 * k;
    }

    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      const s = this.smokeClouds[i];
      s.t += dt;
      const grow = Math.min(1, s.t / 1.8);
      s.m.scale.setScalar(2 + grow * (s.radius - 2));
      if (s.t > s.life - 2.5) s.m.material.opacity = Math.max(0, 0.68 * ((s.life - s.t) / 2.5));
      if (s.t >= s.life) {
        this.group.remove(s.m);
        s.m.material.dispose();
        this.smokeClouds.splice(i, 1);
      }
    }

    this.flags.forEach((f, i) => { f.rotation.y = Math.sin(this._time * 1.7 + i) * 0.18; });
  }

  dispose() {
    this.scene.remove(this.group);
    const disposedMats = new Set();
    this.group.traverse((o) => {
      if (o.geometry && !this._sharedGeos.has(o.geometry) && o.geometry.dispose) o.geometry.dispose();
      if (o.material && o.material !== this._brandMat && !disposedMats.has(o.material) && o.material.dispose) {
        disposedMats.add(o.material);
        o.material.dispose();
      }
    });
    this._sharedGeos.forEach((g) => g.dispose());
    this._sharedGeos.clear();
    this._brandMat.dispose();
    this.brandTexture.dispose();
    this._tracerMats.forEach((m) => m.dispose());
    this._tracerMats.clear();
    if (this._sparkMat) this._sparkMat.dispose();
    this.tracers = []; this.parts = []; this.smokeClouds = []; this.flags = []; this.propColliders = [];
  }
}

export default CombatVehiclesWorldSystem;

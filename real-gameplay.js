// real-gameplay.js — MSAONU ARMY 3D (Perf + Stance/Knock)
// Uses the global THREE (r128). Exports RealGameplaySystem.
// API: createArticulatedSoldier(A, ringColor), setWeaponVisual(entOrObj, weaponIdx),
// animateSoldier(ent, dt, speed, firing, opts), updateBot(bot, ents, dt, worldHalf, onShoot, opts), dispose().
// Soldier faces +Z. Feet are at y = 0, height is about 4.3 units.

// [bodyColor, woodColor|null, length, scope (0 none, 1 red dot, 2 sniper), mag (0 box, 1 drum, 2 pan, 3 none)]
const WEAPON_SPECS = [
  [0x2a2a2a, 0x7c4a1e, 2.0, 0, 0], // 0 AK-47
  [0x25272b, null, 1.9, 1, 0],     // 1 M416
  [0xb89b6a, null, 1.9, 1, 0],     // 2 SCAR-L
  [0x2a2d31, null, 1.3, 1, 0],     // 3 UMP45
  [0x2f3a2a, 0x7c4a1e, 2.2, 0, 2], // 4 DP-28
  [0x2a2a2a, null, 1.6, 0, 1],     // 5 S12K
  [0x4a3320, 0x7c4a1e, 2.6, 0, 3], // 6 Kar98K
  [0x3a4a30, null, 2.7, 2, 0],     // 7 AWM
  [0x2a2a2a, 0x3a2f20, 1.8, 1, 0]  // 8 Groza
];

const UNIFORMS = [0x4c5f32, 0x26292e, 0xc9a86b, 0xf2f0e6];
const SKINS = [0xf1c9a5, 0xd9a273, 0xb27a4d, 0x7a4a2b];

export class RealGameplaySystem {
  constructor(scene, terrain) {
    this.scene = scene;
    this.terrain = terrain || null;
    this._mats = new Map();
    this._geos = new Map();
    this._patchTex = this._makePatch('MSAONU ARMY');
    this._patchMat = new THREE.MeshBasicMaterial({ map: this._patchTex });
    this._flashMat = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  }

  // ---------- helpers ----------
  _makePatch(text) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = '#16210f'; c.fillRect(0, 0, 256, 64);
    c.strokeStyle = '#f4c430'; c.lineWidth = 4; c.strokeRect(3, 3, 250, 58);
    c.fillStyle = '#f4c430'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let fs = 34;
    c.font = `900 ${fs}px system-ui, Arial, sans-serif`;
    while (c.measureText(text).width > 232 && fs > 12) { fs -= 2; c.font = `900 ${fs}px system-ui, Arial, sans-serif`; }
    c.fillText(text, 128, 34);
    return new THREE.CanvasTexture(cv);
  }
  _m(c, o) {
    const key = o ? `${c}_${o.roughness ?? ''}_${o.metalness ?? ''}` : `${c}`;
    let m = this._mats.get(key);
    if (!m) { m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8, metalness: 0.1 }, o)); this._mats.set(key, m); }
    return m;
  }
  _g(key, make) {
    let g = this._geos.get(key);
    if (!g) { g = make(); this._geos.set(key, g); }
    return g;
  }
  _bx(w, h, d) { return this._g(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)); }
  _cy(r, h, s = 10) { return this._g(`c${r},${h},${s}`, () => new THREE.CylinderGeometry(r, r, h, s)); }
  _p(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  _gy(x, z) {
    return Math.max(0, this.terrain && this.terrain.getHeight ? this.terrain.getHeight(x, z) : 14);
  }

  // ---------- Soldier ----------
  createArticulatedSoldier(A = {}, ringColor = 0xf4c430) {
    const u = (A.u || 0) % 4, h = A.h === undefined ? 1 : A.h, a = A.a === undefined ? 1 : A.a, sk = (A.sk === undefined ? 1 : A.sk) % 4;
    const cu = UNIFORMS[u], cs = SKINS[sk];
    const mu = this._m(cu), ms = this._m(cs, { roughness: 0.7 });
    const mp = this._m(u === 3 ? 0xe8e4d6 : new THREE.Color(cu).multiplyScalar(0.8).getHex());
    const dark = this._m(0x15171a), boot = this._m(0x1b1410), black = this._m(0x0a0a0a);

    const g = new THREE.Group();
    const upper = new THREE.Group();
    g.add(upper);

    const mkLeg = (x) => {
      const lg = new THREE.Group(); lg.position.set(x, 1.75, 0);
      this._p(lg, this._bx(0.5, 1.4, 0.52), mp, 0, -0.7, 0);
      this._p(lg, this._bx(0.56, 0.4, 0.85), boot, 0, -1.55, 0.14);
      g.add(lg); return lg;
    };
    const legL = mkLeg(-0.35), legR = mkLeg(0.35);

    const th = u === 3 ? 1.9 : 1.5, ty = u === 3 ? 2.3 : 2.5;
    this._p(upper, this._bx(1.35, th, 0.8), mu, 0, ty, 0);
    this._p(upper, this._bx(1.38, 0.16, 0.84), dark, 0, 1.95, 0);
    let zf = u === 3 ? 0.445 : 0.405;
    if (u === 1) {
      this._p(upper, this._bx(1.45, 1.0, 0.95), dark, 0, 2.85, 0);
      [-0.4, 0, 0.4].forEach((x) => this._p(upper, this._bx(0.3, 0.3, 0.18), this._m(0x2d3138), x, 2.4, 0.5));
      zf = 0.485;
    }
    if (u === 3) this._p(upper, this._bx(1.5, 0.18, 0.95), this._m(0xe07b00), 0, 3.2, 0);
    this._p(upper, this._cy(0.2, 0.3, 8), ms, 0, 3.4, 0);

    const patch = new THREE.Mesh(this._g('patch', () => new THREE.PlaneGeometry(0.95, 0.24)), this._patchMat);
    patch.position.set(0, 2.78, zf); upper.add(patch);

    if (a === 1) {
      this._p(upper, this._bx(1.0, 1.3, 0.55), this._m(0x3b4a2a), 0, 2.6, -0.72);
      this._p(upper, this._bx(0.9, 0.3, 0.5), this._m(0x2f3b22), 0, 3.35, -0.72);
      const bp = new THREE.Mesh(this._g('bpatch', () => new THREE.PlaneGeometry(0.9, 0.225)), this._patchMat);
      bp.position.set(0, 2.6, -1.0); bp.rotation.y = Math.PI; upper.add(bp);
    } else {
      const bp = new THREE.Mesh(this._g('patch', () => new THREE.PlaneGeometry(0.95, 0.24)), this._patchMat);
      bp.position.set(0, 2.78, -zf); bp.rotation.y = Math.PI; upper.add(bp);
    }

    const mkArm = (x) => {
      const ar = new THREE.Group(); ar.position.set(x, 3.05, 0);
      this._p(ar, this._bx(0.42, 1.25, 0.44), mu, 0, -0.6, 0);
      this._p(ar, this._g('hand', () => new THREE.SphereGeometry(0.22, 8, 6)), ms, 0, -1.3, 0);
      upper.add(ar); return ar;
    };
    const armL = mkArm(-0.92), armR = mkArm(0.92);
    armR.rotation.set(-1.2, 0, -0.45);
    armL.rotation.set(-1.1, 0, 0.5);

    const head = new THREE.Group(); head.position.y = 3.7; upper.add(head);
    this._p(head, this._g('head', () => new THREE.SphereGeometry(0.48, 12, 10)), ms);
    [-0.17, 0.17].forEach((x) => this._p(head, this._bx(0.1, 0.08, 0.05), black, x, 0.06, 0.46));
    if (u >= 2) this._p(head, this._bx(0.5, 0.09, 0.1), black, 0, -0.12, 0.47);
    if (h === 1) {
      this._p(head, this._g('helm', () => new THREE.SphereGeometry(0.57, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), this._m(u === 1 ? 0x26292e : 0x3d4a2b), 0, 0.04, 0);
    } else if (h === 2) {
      this._p(head, this._g('turb', () => new THREE.SphereGeometry(0.6, 12, 8)), this._m(0xe07b00), 0, 0.28, 0).scale.set(1.05, 0.78, 1.05);
      this._p(head, this._g('band', () => new THREE.TorusGeometry(0.5, 0.13, 8, 16)), this._m(0xc2410c), 0, 0.2, 0, Math.PI / 2);
    } else if (h === 3) {
      this._p(head, this._g('cap', () => new THREE.SphereGeometry(0.52, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45)), mu, 0, 0.05, 0);
      this._p(head, this._bx(0.6, 0.05, 0.4), mu, 0, 0.12, 0.5);
    } else {
      this._p(head, this._g('hair', () => new THREE.SphereGeometry(0.5, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.42)), black, 0, 0.05, 0);
    }

    const mount = new THREE.Group(); mount.position.set(0.38, 2.62, 0.95); upper.add(mount);

    const ring = new THREE.Mesh(this._g('ring', () => new THREE.RingGeometry(1.0, 1.3, 16)), new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring);

    g.userData = { legL, legR, armL, armR, upper, mount, wIdx: -1, flash: null, ph: Math.random() * 6, rec: 0 };
    return g;
  }

  // ---------- Weapons ----------
  _buildWeapon(i) {
    const w = new THREE.Group();
    const dark = this._m(0x16181a), flashGeo = this._g('flash', () => new THREE.PlaneGeometry(0.7, 0.7));
    let muzzle;
    if (i === 9) {
      this._p(w, this._cy(0.14, 2.4, 10), this._m(0x4b5320), 0, 0, 0, Math.PI / 2);
      this._p(w, this._g('warhead', () => new THREE.ConeGeometry(0.24, 0.8, 10)), this._m(0x2f3a22), 0, 0, 1.5, Math.PI / 2);
      this._p(w, this._bx(0.12, 0.3, 0.14), dark, 0, -0.28, 0.1);
      this._p(w, this._bx(0.08, 0.16, 0.3), dark, 0, 0.2, 0.3);
      w.position.set(0, 0.45, -0.6);
      muzzle = -1.4;
    } else {
      const [bc, wc, len, scope, mag] = WEAPON_SPECS[i] || WEAPON_SPECS[1];
      const mb = this._m(bc, { metalness: 0.4, roughness: 0.5 }), mw = wc ? this._m(wc) : mb;
      this._p(w, this._bx(0.2, 0.3, len * 0.55), mb, 0, 0, 0);
      this._p(w, this._cy(0.05, len * 0.45, 8), dark, 0, 0.02, len * 0.5, Math.PI / 2);
      this._p(w, this._bx(0.24, 0.22, len * 0.3), mw, 0, -0.02, len * 0.28);
      this._p(w, this._bx(0.16, 0.34, len * 0.28), mw, 0, -0.05, -len * 0.4);
      this._p(w, this._bx(0.12, 0.3, 0.14), dark, 0, -0.28, -0.1);
      if (mag === 0) this._p(w, this._bx(0.14, 0.4, 0.2), dark, 0, -0.32, 0.12);
      else if (mag === 1) this._p(w, this._cy(0.22, 0.2, 12), dark, 0, -0.32, 0.12, 0, 0, Math.PI / 2);
      else if (mag === 2) this._p(w, this._cy(0.3, 0.1, 14), dark, 0, 0.26, 0.1);
      if (scope === 1) { this._p(w, this._bx(0.1, 0.14, 0.3), dark, 0, 0.24, 0.1); this._p(w, this._bx(0.06, 0.06, 0.02), this._m(0xff2020), 0, 0.28, 0.26); }
      else if (scope === 2) this._p(w, this._cy(0.09, 0.9, 10), dark, 0, 0.32, 0.1, Math.PI / 2);
      w.position.set(0, 0, 0.1);
      muzzle = len * 0.725 + 0.2;
    }
    const fl = new THREE.Group(); fl.position.z = muzzle; fl.visible = false;
    if (i === 9) fl.rotation.y = Math.PI;
    const f1 = new THREE.Mesh(flashGeo, this._flashMat), f2 = new THREE.Mesh(flashGeo, this._flashMat);
    f2.rotation.z = Math.PI / 2;
    const f3 = new THREE.Mesh(flashGeo, this._flashMat); f3.rotation.y = Math.PI / 2;
    fl.add(f1, f2, f3);
    w.add(fl);
    w.userData.flash = fl;
    return w;
  }

  setWeaponVisual(obj, idx) {
    const m = obj && obj.mesh;
    if (!m || !m.userData || !m.userData.mount || idx === undefined || m.userData.wIdx === idx) return;
    const u = m.userData;
    u.mount.clear();
    const w = this._buildWeapon(idx);
    u.mount.add(w);
    u.flash = w.userData.flash;
    u.wIdx = idx;
  }

  // ---------- Animation ----------
  animateSoldier(ent, dt, speed = 0, firing = false, opts = {}) {
    const m = ent && ent.mesh;
    if (!m || !m.userData || !m.userData.legL) return;
    const u = m.userData;
    const knocked = !!(ent.knocked || opts.knocked);
    const stance = opts.stance || ent.stance || 'stand';
    m.scale.y = knocked ? 0.32 : stance === 'prone' ? 0.4 : stance === 'crouch' ? 0.72 : 1.0;

    u.ph += dt * Math.min(15, speed * 0.3);
    const amp = knocked ? 0.2 : Math.min(1, speed / 28);
    const sw = Math.sin(u.ph) * 0.85 * amp;
    u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
    u.upper.position.y = Math.abs(Math.sin(u.ph)) * 0.1 * amp;
    u.rec = (!knocked && firing) ? 1 : Math.max(0, u.rec - dt * 9);
    u.armR.rotation.x = knocked ? -0.2 : (-1.2 + u.rec * 0.1);
    u.armL.rotation.x = knocked ? -0.2 : (-1.1 + u.rec * 0.08);
    u.mount.position.z = 0.95 - u.rec * 0.12;
    if (u.flash) u.flash.visible = !knocked && !!firing && Math.random() < 0.65;
  }

  // ---------- Bot AI (LOD + sq-dist culling) ----------
  updateBot(b, ents, dt, worldHalf = 25000, onShoot, opt = {}) {
    if (!b.alive) return;
    const ref = opt.focus || ents[0];
    if (ref) {
      const rdx = b.x - ref.x, rdz = b.z - ref.z;
      const rDistSq = rdx * rdx + rdz * rdz;
      if (b.mesh) b.mesh.visible = rDistSq <= 180 * 180;
      if (rDistSq > 260 * 260) return;
    }

    b.cd = (b.cd === undefined ? 1 : b.cd) - dt;
    let t = null, tdSq = 1e18;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (!e.alive || e === b || e.team === b.team) continue;
      const dx = e.x - b.x, dz = e.z - b.z, dSq = dx * dx + dz * dz;
      if (dSq < tdSq) { tdSq = dSq; t = e; }
    }
    const td = Math.sqrt(tdSq);
    let sp = 0, mx = 0, mz = 0, shot = false;
    if (t && td < 260) {
      const dx = t.x - b.x, dz = t.z - b.z;
      b.rot = Math.atan2(dx, dz);
      if (td > 110) { mx = dx; mz = dz; sp = 22; }
      else if (td < 40) { mx = -dx; mz = -dz; sp = 16; }
      else { const s = (b.strafe = b.strafe || (Math.random() < 0.5 ? 1 : -1)); mx = -dz * s; mz = dx * s; sp = 11; }
      if (b.cd <= 0 && td < 200 && !(!t.bot && opt.isPlayerProtected)) {
        b.cd = 0.4 + Math.random() * 0.5;
        if (Math.random() < Math.max(0.12, 0.65 - td / 380) && onShoot) onShoot(b, t);
        shot = true;
      }
    } else {
      b.wt = (b.wt || 0) - dt;
      if (b.wt <= 0) { b.wt = 3 + Math.random() * 5; b.wa = Math.random() * 6.283; }
      mx = Math.sin(b.wa || 0); mz = Math.cos(b.wa || 0); sp = 9; b.rot = b.wa || 0;
    }
    const l = Math.hypot(mx, mz) || 1;
    const nx = Math.max(-worldHalf + 80, Math.min(worldHalf - 80, b.x + mx / l * sp * dt));
    const nz = Math.max(-worldHalf + 80, Math.min(worldHalf - 80, b.z + mz / l * sp * dt));
    if (this.terrain && this.terrain.isWater && this.terrain.isWater(nx, nz)) b.wa = (b.wa || 0) + 2;
    else { b.x = nx; b.z = nz; }
    b.y = this._gy(b.x, b.z);
    if (b.mesh && b.mesh.visible) {
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.y = b.rot;
      this.animateSoldier(b, dt, sp, shot);
    }
  }

  dispose() {
    this._mats.forEach((m) => m.dispose());
    this._geos.forEach((g) => g.dispose());
    this._mats.clear(); this._geos.clear();
    this._patchMat.dispose(); this._patchTex.dispose(); this._flashMat.dispose();
  }
}

export default RealGameplaySystem;

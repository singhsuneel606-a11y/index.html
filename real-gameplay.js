export class RealGameplaySystem {
  constructor(scene, terrain, options = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.uniformColors = options.uniformColors ?? [0x4c5f32, 0x26292e, 0xc9a86b, 0xf2f0e6];
    this.skinColors = options.skinColors ?? [0xf1c9a5, 0xd9a273, 0xb27a4d, 0x7a4a2b];
    this.waterLevel = terrain?.waterLevel ?? 0;

    this.matVest = new THREE.MeshStandardMaterial({ color: 0x343d27, roughness: 0.9 });
    this.matBoot = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.8 });
    this.matGun = new THREE.MeshStandardMaterial({ color: 0x1f2429, metalness: 0.6, roughness: 0.35 });
    this.matPack = new THREE.MeshStandardMaterial({ color: 0x5c4d32, roughness: 0.9 });
    this.matHair = new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.9 });
    this.matHelm = new THREE.MeshStandardMaterial({ color: 0x3b4828, roughness: 0.7 });
    this.matTurb = new THREE.MeshStandardMaterial({ color: 0xd97724, roughness: 0.8 });
    this.matCap = new THREE.MeshStandardMaterial({ color: 0x2a3f5f, roughness: 0.8 });
    this.matFlash = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 });
    this.uniformMats = this.uniformColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }));
    this.skinMats = this.skinColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));

    this.weaponSpecs = [
      { sx: 1.0,  sy: 1.0,  sz: 1.0,  col: 0x2b2623, barrelZ: 1.15 }, // AK-47
      { sx: 0.95, sy: 0.95, sz: 1.04, col: 0x1f2429, barrelZ: 1.25 }, // M416
      { sx: 0.96, sy: 0.92, sz: 1.0,  col: 0x3b4236, barrelZ: 1.18 }, // SCAR-L
      { sx: 0.82, sy: 0.88, sz: 0.78, col: 0x202326, barrelZ: 0.82 }, // UMP45
      { sx: 1.15, sy: 1.1,  sz: 1.22, col: 0x3a2f25, barrelZ: 1.45 }, // DP-28
      { sx: 1.18, sy: 1.15, sz: 0.96, col: 0x25282c, barrelZ: 1.05 }, // S12K
      { sx: 1.02, sy: 0.92, sz: 1.38, col: 0x5c3a21, barrelZ: 1.65 }, // Kar98K
      { sx: 1.06, sy: 0.96, sz: 1.48, col: 0x1e3a2f, barrelZ: 1.78 }, // AWM
      { sx: 0.92, sy: 1.0,  sz: 0.88, col: 0x332219, barrelZ: 0.95 }, // Groza
      { sx: 0.65, sy: 0.75, sz: 0.52, col: 0x111315, barrelZ: 0.55 }  // Pistol
    ];
    this.weaponMats = this.weaponSpecs.map(
      (s) => new THREE.MeshStandardMaterial({ color: s.col, metalness: 0.6, roughness: 0.35 })
    );
  }

  getGroundY(x, z) {
    if (this.terrain && typeof this.terrain.getHeight === 'function') {
      return this.terrain.getHeight(x, z);
    }
    return 0;
  }

  createArticulatedSoldier(appearance = {}, teamColor = 0xf4c430) {
    const g = new THREE.Group();
    const uIdx = Math.abs(appearance.u ?? 0) % this.uniformMats.length;
    const sIdx = Math.abs(appearance.sk ?? 1) % this.skinMats.length;
    const matU = this.uniformMats[uIdx];
    const matSkin = this.skinMats[sIdx];

    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.45, 0.72), matU);
    pelvis.position.y = 1.65;
    g.add(pelvis);

    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 1.88, 0);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.48, 0.78), matU);
    torso.position.y = 0.74;
    torsoPivot.add(torso);

    const vest = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.12, 0.9), this.matVest);
    vest.position.y = 0.82;
    torsoPivot.add(vest);

    if (appearance.a) {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.15, 0.52), this.matPack);
      pack.position.set(0, 0.85, -0.62);
      torsoPivot.add(pack);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.62, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), matSkin);
    head.position.y = 0.32;
    headPivot.add(head);

    if ((appearance.hr ?? 0) < 2 && !(appearance.h ?? 0)) {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), this.matHair);
      hair.position.y = 0.4;
      headPivot.add(hair);
    }
    if (appearance.h === 1) {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), this.matHelm);
      helm.position.y = 0.42;
      headPivot.add(helm);
    } else if (appearance.h === 2) {
      const turb = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.21, 8, 16), this.matTurb);
      turb.rotation.x = Math.PI / 2;
      turb.position.y = 0.62;
      headPivot.add(turb);
    } else if (appearance.h === 3) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.24, 12), this.matCap);
      cap.position.y = 0.7;
      headPivot.add(cap);
    }
    torsoPivot.add(headPivot);

    const armLPivot = new THREE.Group();
    armLPivot.position.set(-0.84, 1.32, 0.05);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.15, 0.36), matU);
    armL.position.y = -0.52;
    armLPivot.add(armL);
    torsoPivot.add(armLPivot);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.84, 1.32, 0.05);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.15, 0.36), matU);
    armR.position.y = -0.52;
    armRPivot.add(armR);

    const gunGroup = new THREE.Group();
    gunGroup.position.set(-0.22, -0.78, 0.55);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.65), this.matGun);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), this.matGun);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, 1.15);
    const muzzleFlash = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 6), this.matFlash);
    muzzleFlash.rotation.x = Math.PI / 2;
    muzzleFlash.position.set(0, 0.04, 1.85);
    muzzleFlash.visible = false;
    gunGroup.add(receiver, barrel, muzzleFlash);
    armRPivot.add(gunGroup);
    torsoPivot.add(armRPivot);

    g.add(torsoPivot);

    const makeLeg = (xOff) => {
      const pivot = new THREE.Group();
      pivot.position.set(xOff, 1.55, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.25, 0.48), matU);
      leg.position.y = -0.62;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.72), this.matBoot);
      boot.position.set(0, -1.35, 0.12);
      pivot.add(leg, boot);
      g.add(pivot);
      return pivot;
    };
    const legL = makeLeg(-0.33);
    const legR = makeLeg(0.33);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.32, 20),
      new THREE.MeshBasicMaterial({ color: teamColor, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    g.userData = {
      torsoPivot, headPivot, armLPivot, armRPivot, gunGroup, receiver, barrel, muzzleFlash,
      legL, legR, recoil: 0, flashTimer: 0, weaponIdx: 0
    };
    this.setWeaponVisual({ mesh: g }, 0);
    return g;
  }

  setWeaponVisual(ent, weaponIdx = 0) {
    const u = ent?.mesh?.userData;
    if (!u?.gunGroup) return;
    const idx = Math.abs(weaponIdx) % this.weaponSpecs.length;
    if (u.weaponIdx === idx && u.receiver?.material === this.weaponMats[idx]) return;

    const spec = this.weaponSpecs[idx];
    const mat = this.weaponMats[idx];
    u.gunGroup.scale.set(spec.sx, spec.sy, spec.sz);
    if (u.receiver) u.receiver.material = mat;
    if (u.barrel) {
      u.barrel.material = mat;
      u.barrel.position.z = spec.barrelZ;
    }
    u.weaponIdx = idx;
  }

  animateSoldier(ent, dt, moveSpeed = 0, isFiring = false) {
    const u = ent.mesh?.userData;
    if (!u) return;

    ent.animPhase = (ent.animPhase ?? 0) + dt * (moveSpeed > 0.5 ? Math.min(18, moveSpeed * 0.55) : 1.8);
    const swing = moveSpeed > 0.5 ? Math.sin(ent.animPhase) * 0.65 : 0;

    u.legL.rotation.x = swing;
    u.legR.rotation.x = -swing;
    u.armLPivot.rotation.x = -0.65 - swing * 0.35;
    u.armRPivot.rotation.x = -0.95 + swing * 0.15;

    if (isFiring) {
      u.recoil = Math.min(0.35, u.recoil + 0.22);
      u.flashTimer = 0.055;
    }
    u.recoil = Math.max(0, u.recoil - dt * 1.4);
    u.gunGroup.position.z = 0.55 - u.recoil;
    u.gunGroup.rotation.x = -u.recoil * 0.35;

    if (u.flashTimer > 0) {
      u.flashTimer -= dt;
      u.muzzleFlash.visible = true;
      u.muzzleFlash.rotation.z += dt * 40;
    } else {
      u.muzzleFlash.visible = false;
    }
  }

  updateHelicopter(heli, input, dt, halfWorld) {
    if (!heli?.mesh) return;
    const gndY = Math.max(this.waterLevel, this.getGroundY(heli.x, heli.z));
    const throttleUp = !!(input.up || input.keys?.e);
    const throttleDown = !!(input.down || input.keys?.c);
    const forward = -input.iy;
    const turn = input.ix;

    heli.rpm = THREE.MathUtils.lerp(heli.rpm ?? 0.35, 1.0, dt * 1.6);
    const ud = heli.mesh.userData || {};
    if (ud.rotor) ud.rotor.rotation.y += dt * 28 * heli.rpm;
    if (ud.rotor2) ud.rotor2.rotation.y += dt * 28 * heli.rpm;

    let targetVy = 0;
    if (throttleUp) targetVy = 34;
    else if (throttleDown) targetVy = -26;
    heli.vy = THREE.MathUtils.lerp(heli.vy ?? 0, targetVy, dt * 3.5);

    heli.y = THREE.MathUtils.clamp(heli.y + heli.vy * dt, gndY + 0.4, 650);
    if (heli.y <= gndY + 0.4 && heli.vy < 0) heli.vy = 0;

    const airFactor = heli.y > gndY + 3 ? 1 : 0.25;
    if (Math.abs(turn) > 0.08) heli.rot -= turn * dt * 1.65 * (0.4 + 0.6 * airFactor);

    if (forward > 0.08) heli.speed = THREE.MathUtils.lerp(heli.speed ?? 0, forward * 82, dt * 1.3 * airFactor);
    else if (forward < -0.08) heli.speed = THREE.MathUtils.lerp(heli.speed ?? 0, forward * 24, dt * 1.2 * airFactor);
    else heli.speed = (heli.speed ?? 0) * Math.pow(0.45, dt);

    heli.x = THREE.MathUtils.clamp(heli.x + Math.sin(heli.rot) * heli.speed * dt, -halfWorld + 80, halfWorld - 80);
    heli.z = THREE.MathUtils.clamp(heli.z + Math.cos(heli.rot) * heli.speed * dt, -halfWorld + 80, halfWorld - 80);

    const targetPitch = THREE.MathUtils.clamp(-heli.speed * 0.0045, -0.28, 0.22);
    const targetRoll = THREE.MathUtils.clamp(turn * 0.26 * airFactor, -0.32, 0.32);
    heli.mesh.position.set(heli.x, heli.y, heli.z);
    heli.mesh.rotation.order = 'YXZ';
    heli.mesh.rotation.y = heli.rot;
    heli.mesh.rotation.x = THREE.MathUtils.lerp(heli.mesh.rotation.x, targetPitch, dt * 5);
    heli.mesh.rotation.z = THREE.MathUtils.lerp(heli.mesh.rotation.z, targetRoll, dt * 5);
  }

  updateBot(bot, allEnts, dt, halfWorld, onShoot, opts = {}) {
    if (!bot?.alive) return;
    bot.cd = (bot.cd ?? 1) - dt;
    bot.strafeTimer = (bot.strafeTimer ?? 0) - dt;
    bot.scanTimer = (bot.scanTimer ?? 0) - dt;
    if (bot.strafeTimer <= 0) {
      bot.strafeTimer = 1.6 + Math.random() * 2.2;
      bot.strafeDir = Math.random() < 0.5 ? -1 : 1;
    }

    if (bot.scanTimer <= 0 || !bot.target || !bot.target.alive) {
      bot.scanTimer = 0.3 + Math.random() * 0.25;
      let nearest = null;
      let bestDist = 380;
      for (let i = 0; i < allEnts.length; i++) {
        const o = allEnts[i];
        if (!o.alive || o === bot || o.team === bot.team) continue;
        const d = Math.hypot(o.x - bot.x, o.z - bot.z);
        if (d < bestDist) { bestDist = d; nearest = o; }
      }
      bot.target = nearest;
    }

    let speed = 0;
    let firing = false;
    const nearest = bot.target;
    if (nearest && nearest.alive) {
      const bestDist = Math.hypot(nearest.x - bot.x, nearest.z - bot.z);
      const yaw = Math.atan2(nearest.x - bot.x, nearest.z - bot.z);
      bot.rot = yaw;
      const moveAngle = bestDist > 65 ? yaw : yaw + (bot.strafeDir || 1) * 1.15;
      speed = bestDist > 26 ? 15 : 6;
      bot.x = THREE.MathUtils.clamp(bot.x + Math.sin(moveAngle) * speed * dt, -halfWorld + 60, halfWorld - 60);
      bot.z = THREE.MathUtils.clamp(bot.z + Math.cos(moveAngle) * speed * dt, -halfWorld + 60, halfWorld - 60);

      const protectedTarget = !nearest.bot && (opts.isPlayerProtected || nearest.protected);
      if (bestDist < 190 && bot.cd <= 0 && !protectedTarget) {
        bot.cd = 1.2 + Math.random() * 0.9;
        firing = true;
        if (typeof onShoot === 'function') onShoot(bot, nearest, bestDist);
      }
    } else {
      bot.wanderAngle = (bot.wanderAngle ?? Math.random() * Math.PI * 2) + (Math.random() - 0.5) * dt * 0.6;
      bot.rot = bot.wanderAngle;
      speed = 9;
      bot.x = THREE.MathUtils.clamp(bot.x + Math.sin(bot.rot) * speed * dt, -halfWorld + 80, halfWorld - 80);
      bot.z = THREE.MathUtils.clamp(bot.z + Math.cos(bot.rot) * speed * dt, -halfWorld + 80, halfWorld - 80);
    }

    const gnd = this.getGroundY(bot.x, bot.z);
    bot.y = gnd < this.waterLevel ? this.waterLevel - 0.7 : gnd;
    if (bot.mesh) {
      bot.mesh.position.set(bot.x, bot.y, bot.z);
      bot.mesh.rotation.y = bot.rot;
      this.animateSoldier(bot, dt, speed, firing);
    }
  }

  dispose() {
    const allMats = [
      this.matVest, this.matBoot, this.matGun, this.matPack, this.matHair,
      this.matHelm, this.matTurb, this.matCap, this.matFlash,
      ...this.uniformMats, ...this.skinMats, ...this.weaponMats
    ];
    for (const m of allMats) m?.dispose();
  }
}

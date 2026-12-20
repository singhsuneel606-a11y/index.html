export class RealGameplaySystem {
  constructor(scene, terrain, options = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.uniformColors = options.uniformColors ?? [0x4c5f32, 0x26292e, 0xc9a86b, 0xf2f0e6];
    this.skinColors = options.skinColors ?? [0xf1c9a5, 0xd9a273, 0xb27a4d, 0x7a4a2b];
    this.waterLevel = terrain?.waterLevel ?? 0;
  }

  getGroundY(x, z) {
    if (this.terrain && typeof this.terrain.getHeight === 'function') {
      return this.terrain.getHeight(x, z);
    }
    return 0;
  }

  // Detailed articulated soldier rig (replaces dummy box)
  createArticulatedSoldier(appearance = {}, teamColor = 0xf4c430) {
    const g = new THREE.Group();
    const uCol = this.uniformColors[appearance.u ?? 0];
    const sCol = this.skinColors[appearance.sk ?? 1];

    const matU = new THREE.MeshStandardMaterial({ color: uCol, roughness: 0.85 });
    const matVest = new THREE.MeshStandardMaterial({ color: 0x343d27, roughness: 0.9 });
    const matSkin = new THREE.MeshStandardMaterial({ color: sCol, roughness: 0.7 });
    const matBoot = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.8 });
    const matGun = new THREE.MeshStandardMaterial({ color: 0x1f2429, metalness: 0.6, roughness: 0.35 });

    // Pelvis & torso
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.45, 0.72), matU);
    pelvis.position.y = 1.65;
    g.add(pelvis);

    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 1.88, 0);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.48, 0.78), matU);
    torso.position.y = 0.74;
    torsoPivot.add(torso);

    const vest = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.12, 0.9), matVest);
    vest.position.y = 0.82;
    torsoPivot.add(vest);

    if (appearance.a) {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.15, 0.52), new THREE.MeshStandardMaterial({ color: 0x5c4d32, roughness: 0.9 }));
      pack.position.set(0, 0.85, -0.62);
      torsoPivot.add(pack);
    }

    // Head + hair + headgear
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.62, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), matSkin);
    head.position.y = 0.32;
    headPivot.add(head);

    if ((appearance.hr ?? 0) < 2 && !(appearance.h ?? 0)) {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.9 })
      );
      hair.position.y = 0.4;
      headPivot.add(hair);
    }
    if (appearance.h === 1) {
      const helm = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        new THREE.MeshStandardMaterial({ color: 0x3b4828, roughness: 0.7 })
      );
      helm.position.y = 0.42;
      headPivot.add(helm);
    } else if (appearance.h === 2) {
      const turb = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.21, 8, 16), new THREE.MeshStandardMaterial({ color: 0xd97724, roughness: 0.8 }));
      turb.rotation.x = Math.PI / 2;
      turb.position.y = 0.62;
      headPivot.add(turb);
    } else if (appearance.h === 3) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0x2a3f5f, roughness: 0.8 }));
      cap.position.y = 0.7;
      headPivot.add(cap);
    }
    torsoPivot.add(headPivot);

    // Arms & rifle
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
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.65), matGun);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), matGun);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, 1.15);
    const muzzleFlash = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.75, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 })
    );
    muzzleFlash.rotation.x = Math.PI / 2;
    muzzleFlash.position.set(0, 0.04, 1.85);
    muzzleFlash.visible = false;
    gunGroup.add(receiver, barrel, muzzleFlash);
    armRPivot.add(gunGroup);
    torsoPivot.add(armRPivot);

    g.add(torsoPivot);

    // Legs & boots
    const makeLeg = (xOff) => {
      const pivot = new THREE.Group();
      pivot.position.set(xOff, 1.55, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.25, 0.48), matU);
      leg.position.y = -0.62;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.72), matBoot);
      boot.position.set(0, -1.35, 0.12);
      pivot.add(leg, boot);
      g.add(pivot);
      return pivot;
    };
    const legL = makeLeg(-0.33);
    const legR = makeLeg(0.33);

    // Ground ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.32, 20),
      new THREE.MeshBasicMaterial({ color: teamColor, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    g.userData = {
      torsoPivot,
      headPivot,
      armLPivot,
      armRPivot,
      gunGroup,
      muzzleFlash,
      legL,
      legR,
      recoil: 0,
      flashTimer: 0
    };
    return g;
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

  // Real helicopter collective + cyclic + rotor physics
  updateHelicopter(heli, input, dt, halfWorld) {
    const gndY = Math.max(this.waterLevel, this.getGroundY(heli.x, heli.z));
    const throttleUp = !!(input.up || input.keys?.e);
    const throttleDown = !!(input.down || input.keys?.c);
    const forward = -input.iy; // -1..1
    const turn = input.ix;     // -1..1

    // Rotor RPM spin-up
    const targetRpm = 1.0;
    heli.rpm = THREE.MathUtils.lerp(heli.rpm ?? 0.35, targetRpm, dt * 1.6);
    if (heli.mesh.userData.rotor) {
      heli.mesh.userData.rotor.rotation.y += dt * 28 * heli.rpm;
      if (heli.mesh.userData.rotor2) heli.mesh.userData.rotor2.rotation.y += dt * 28 * heli.rpm;
    }

    // Collective vertical velocity
    let targetVy = 0;
    if (throttleUp) targetVy = 34;
    else if (throttleDown) targetVy = -26;
    heli.vy = THREE.MathUtils.lerp(heli.vy ?? 0, targetVy, dt * 3.5);

    heli.y += heli.vy * dt;
    if (heli.y < gndY + 0.4) {
      heli.y = gndY + 0.4;
      heli.vy = Math.max(0, heli.vy);
    }
    if (heli.y > 650) {
      heli.y = 650;
      heli.vy = 0;
    }

    // Yaw & forward speed (stronger lift authority once airborne)
    const airFactor = heli.y > gndY + 3 ? 1 : 0.25;
    if (Math.abs(turn) > 0.08) {
      heli.rot -= turn * dt * 1.65 * (0.4 + 0.6 * airFactor);
    }

    const maxSpeed = 82;
    if (forward > 0.08) {
      heli.speed = THREE.MathUtils.lerp(heli.speed ?? 0, forward * maxSpeed, dt * 1.3 * airFactor);
    } else if (forward < -0.08) {
      heli.speed = THREE.MathUtils.lerp(heli.speed ?? 0, forward * 24, dt * 1.2 * airFactor);
    } else {
      heli.speed = (heli.speed ?? 0) * Math.pow(0.45, dt);
    }

    const nx = THREE.MathUtils.clamp(heli.x + Math.sin(heli.rot) * heli.speed * dt, -halfWorld + 80, halfWorld - 80);
    const nz = THREE.MathUtils.clamp(heli.z + Math.cos(heli.rot) * heli.speed * dt, -halfWorld + 80, halfWorld - 80);
    heli.x = nx;
    heli.z = nz;

    // Realistic pitch & roll attitude
    const targetPitch = THREE.MathUtils.clamp(-heli.speed * 0.0045, -0.28, 0.22);
    const targetRoll = THREE.MathUtils.clamp(turn * 0.26 * airFactor, -0.32, 0.32);
    heli.mesh.position.set(heli.x, heli.y, heli.z);
    heli.mesh.rotation.order = 'YXZ';
    heli.mesh.rotation.y = heli.rot;
    heli.mesh.rotation.x = THREE.MathUtils.lerp(heli.mesh.rotation.x, targetPitch, dt * 5);
    heli.mesh.rotation.z = THREE.MathUtils.lerp(heli.mesh.rotation.z, targetRoll, dt * 5);
  }

  // Bot patrol + strafe + firing animation
  updateBot(bot, allEnts, dt, halfWorld, onShoot) {
    if (!bot.alive) return;
    bot.cd = (bot.cd ?? 1) - dt;
    bot.strafeTimer = (bot.strafeTimer ?? 0) - dt;
    if (bot.strafeTimer <= 0) {
      bot.strafeTimer = 1.6 + Math.random() * 2.2;
      bot.strafeDir = Math.random() < 0.5 ? -1 : 1;
    }

    let nearest = null;
    let bestDist = 380;
    for (let i = 0; i < allEnts.length; i++) {
      const o = allEnts[i];
      if (!o.alive || o === bot || o.team === bot.team) continue;
      const d = Math.hypot(o.x - bot.x, o.z - bot.z);
      if (d < bestDist) {
        bestDist = d;
        nearest = o;
      }
    }

    let speed = 0;
    let firing = false;
    if (nearest) {
      const yaw = Math.atan2(nearest.x - bot.x, nearest.z - bot.z);
      bot.rot = yaw;
      const moveAngle = bestDist > 65 ? yaw : yaw + (bot.strafeDir || 1) * 1.15;
      speed = bestDist > 26 ? 15 : 6;
      bot.x = THREE.MathUtils.clamp(bot.x + Math.sin(moveAngle) * speed * dt, -halfWorld + 60, halfWorld - 60);
      bot.z = THREE.MathUtils.clamp(bot.z + Math.cos(moveAngle) * speed * dt, -halfWorld + 60, halfWorld - 60);

      if (bestDist < 190 && bot.cd <= 0) {
        bot.cd = 0.85 + Math.random() * 0.75;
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
    bot.mesh.position.set(bot.x, bot.y, bot.z);
    bot.mesh.rotation.y = bot.rot;
    this.animateSoldier(bot, dt, speed, firing);
  }
}

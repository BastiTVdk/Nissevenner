// ============================================================================
// 🛷🎅 3D FULLSCREEN JULESPIL DX (Three.js)
// Spil 1: 3D Slæde-Jagt DX (Kæmpe verden, Dag/Nat-cyklus, Hop, Powerups & Onde Ånder!)
// Spil 2: Jule-Surfers 3D (Blødere start, Juleby, Togtage, Powerups & 3 Liv!)
// ============================================================================
import { playSound } from "./sound.js?v=34";
import { AVATAR_COLORS, getRelicBuffInfo } from "./snowman.js?v=34";

let cachedThree = null;

async function loadThree() {
  if (cachedThree) return cachedThree;
  cachedThree = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
  return cachedThree;
}

// ============================================================================
// SHARED 3D MESH BUILDERS
// ============================================================================
function createPresentMesh(THREE, isGold = false) {
  const group = new THREE.Group();
  const colors = [0xdc2626, 0x059669, 0x2563eb, 0x9333ea];
  const boxColor = isGold ? 0xfbbf24 : colors[Math.floor(Math.random() * colors.length)];
  const ribbonColor = isGold ? 0xffffff : 0xfde047;

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.5, 1.5),
    new THREE.MeshStandardMaterial({
      color: boxColor,
      roughness: 0.35,
      metalness: isGold ? 0.55 : 0.15,
      emissive: boxColor,
      emissiveIntensity: isGold ? 0.35 : 0.16
    })
  );
  group.add(box);

  const ribMat = new THREE.MeshStandardMaterial({ color: ribbonColor, emissive: ribbonColor, emissiveIntensity: 0.25 });
  group.add(
    new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.56, 0.28), ribMat),
    new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.56, 1.56), ribMat)
  );

  // Sky beacon beam
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.55, 18, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: isGold ? 0xfde047 : 0xfbbf24,
      transparent: true,
      opacity: isGold ? 0.28 : 0.14,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  beam.position.y = 9;
  group.add(beam);

  return group;
}

function createPineTreeMesh(THREE, decorated = false) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 2.3, 7),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 })
  );
  trunk.position.y = 1.15;
  group.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x0f5132, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });

  const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.3, 3.3, 8), leafMat);
  c1.position.y = 3.3;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.9, 8), leafMat);
  c2.position.y = 5.1;
  const c3 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.3, 8), snowMat);
  c3.position.y = 6.7;
  group.add(c1, c2, c3);

  if (decorated) {
    const baubleCols = [0xef4444, 0xfbbf24, 0x38bdf8];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 7, 7),
        new THREE.MeshBasicMaterial({ color: baubleCols[i % 3] })
      );
      b.position.set(Math.cos(a) * 1.45, 3.0 + (i % 2) * 1.5, Math.sin(a) * 1.45);
      group.add(b);
    }
  }
  return group;
}

function createCabinMesh(THREE) {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const walls = new THREE.Mesh(new THREE.BoxGeometry(6.5, 4.2, 5.5), wallMat);
  walls.position.y = 2.1;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 3.2, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.7;

  const w1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.15), winMat);
  w1.position.set(-1.5, 2.3, 2.78);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.15), winMat);
  w2.position.set(1.5, 2.3, 2.78);
  const w3 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.15), winMat);
  w3.position.set(-1.5, 2.3, -2.78);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 2.2, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x475569 })
  );
  chimney.position.set(1.8, 5.8, -1.0);

  g.add(walls, roof, w1, w2, w3, chimney);
  return g;
}

function createRockMesh(THREE) {
  const mesh = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.5, 0),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92, flatShading: true })
  );
  mesh.scale.set(1.25, 0.8, 1.05);
  mesh.position.y = 0.85;
  return mesh;
}

function createSnowmanMesh(THREE) {
  const group = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), snowMat);
  b1.position.y = 0.85;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 10), snowMat);
  b2.position.y = 2.05;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), snowMat);
  b3.position.y = 2.9;

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.5, 6),
    new THREE.MeshStandardMaterial({ color: 0xf97316 })
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.9, 0.55);

  const hat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.35, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b })
  );
  hat.position.y = 3.45;
  group.add(b1, b2, b3, nose, hat);
  return group;
}

// 👻 Evil Chasing Christmas Spirit!
function createEvilSpiritMesh(THREE) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x7e22ce,
    emissive: 0x9333ea,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.88
  });
  const body = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.9, 10), bodyMat);
  body.rotation.x = Math.PI;
  body.position.y = 1.8;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.82, 12, 10), bodyMat);
  head.position.y = 3.0;

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a55 });
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), eyeMat);
  e1.position.set(-0.3, 3.1, 0.68);
  const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), eyeMat);
  e2.position.set(0.3, 3.1, 0.68);

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.08, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.7 })
  );
  aura.rotation.x = Math.PI / 2;
  aura.position.y = 0.5;

  g.add(body, head, e1, e2, aura);
  return g;
}

// ⚡🧲🛡️❤️ Glowing 3D Powerup Mesh
function createPowerupMesh(THREE, type) {
  const colors = {
    turbo: 0xfacc15,  // Yellow lightning
    magnet: 0x38bdf8, // Ice blue magnet
    shield: 0x34d399, // Emerald shield
    heart: 0xf43f5e   // Red heart
  };
  const col = colors[type] || 0xfacc15;
  const g = new THREE.Group();

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.9, 0),
    new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.75, metalness: 0.35 })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.1, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
  );
  g.add(core, ring);
  return g;
}

function parseHexColor(hexStr, fallback = 0xdc2626) {
  if (!hexStr || typeof hexStr !== "string") return fallback;
  const clean = hexStr.replace("#", "").trim();
  const parsed = parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

// Builds a custom 3D character mesh matching the player's chosen figure & color!
function createCustomPlayer3DModel(THREE, avatarProfile, isSittingInSleigh = false) {
  const sm = avatarProfile || { avatarType: "snowman", colorIdx: 0 };
  const colMeta = AVATAR_COLORS[sm.colorIdx] || AVATAR_COLORS[0];
  const accentHex = parseHexColor(colMeta.accent1, 0xe11d48);
  const accentDarkHex = parseHexColor(colMeta.accent2, 0x9f1239);
  const snowHex = parseHexColor(colMeta.snowMid, 0xf1f5f9);

  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde6d2, roughness: 0.6 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.55, roughness: 0.25, emissive: 0xd97706, emissiveIntensity: 0.2 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.38 });
  const snowMat = new THREE.MeshStandardMaterial({ color: snowHex, roughness: 0.55 });

  let legL = null;
  let legR = null;

  if (sm.avatarType === "bauble") {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 16, 14),
      new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.55, roughness: 0.18, emissive: accentDarkHex, emissiveIntensity: 0.2 })
    );
    orb.position.y = isSittingInSleigh ? 1.55 : 1.35;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.26, 10), goldMat);
    cap.position.y = orb.position.y + 0.8;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 20), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = orb.position.y;
    group.add(orb, cap, band);
  } else if (sm.avatarType === "angel" || sm.avatarType === "god") {
    const isGod = sm.avatarType === "god";
    const robe = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 1.55, 12),
      new THREE.MeshStandardMaterial({ color: isGod ? 0xffffff : snowHex, roughness: 0.45 })
    );
    robe.position.y = isSittingInSleigh ? 1.5 : 1.15;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), skinMat);
    head.position.y = robe.position.y + 0.95;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 8, 20), goldMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = head.position.y + 0.52;
    const wingMat = new THREE.MeshStandardMaterial({ color: isGod ? 0xfef08a : 0xf8fafc, emissive: isGod ? 0xf59e0b : 0xbae6fd, emissiveIntensity: 0.3 });
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.12), wingMat);
    wL.position.set(-0.68, robe.position.y + 0.35, 0.22);
    wL.rotation.z = 0.35;
    const wR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.12), wingMat);
    wR.position.set(0.68, robe.position.y + 0.35, 0.22);
    wR.rotation.z = -0.35;
    group.add(robe, head, halo, wL, wR);
    if (isGod) {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.28, 6), goldMat);
      crown.position.y = head.position.y + 0.38;
      group.add(crown);
    }
  } else if (sm.avatarType === "santa") {
    const baseY = isSittingInSleigh ? 0.55 : 0;
    if (!isSittingInSleigh) {
      const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
      legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.78, 0.34), bootMat);
      legL.position.set(-0.24, 0.4, 0);
      legR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.78, 0.34), bootMat);
      legR.position.set(0.24, 0.4, 0);
      group.add(legL, legR);
    }
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.66, 12, 10), redMat);
    belly.scale.set(1.02, 1.05, 0.92);
    belly.position.y = baseY + 1.38;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 8, 16), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = baseY + 1.24;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.12), goldMat);
    buckle.position.set(0, baseY + 1.24, isSittingInSleigh ? -0.64 : 0.64);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), skinMat);
    head.position.y = baseY + 2.28;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.62, 10), whiteMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, baseY + 1.98, isSittingInSleigh ? -0.24 : 0.24);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.92, 10), redMat);
    hat.position.set(0, baseY + 2.86, 0.08);
    hat.rotation.x = 0.22;
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 8, 16), whiteMat);
    brim.rotation.x = Math.PI / 2;
    brim.position.y = baseY + 2.48;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), whiteMat);
    pom.position.set(0, baseY + 3.28, 0.2);
    group.add(belly, belt, buckle, head, beard, hat, brim, pom);
  } else if (sm.avatarType === "nisse" || sm.avatarType === "nissepige") {
    const isGirl = sm.avatarType === "nissepige";
    const coatMat = new THREE.MeshStandardMaterial({ color: isGirl ? 0xbe123c : 0x047857, roughness: 0.45 });
    const baseY = isSittingInSleigh ? 0.55 : 0;
    if (!isSittingInSleigh) {
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      legL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.8, 0.28), pantsMat);
      legL.position.set(-0.22, 0.42, 0);
      legR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.8, 0.28), pantsMat);
      legR.position.set(0.22, 0.42, 0);
      group.add(legL, legR);
    }
    const body = isGirl
      ? new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.25, 10), coatMat)
      : new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.1, 0.52), coatMat);
    body.position.y = baseY + 1.38;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.58), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    belt.position.y = baseY + 1.15;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), skinMat);
    head.position.y = baseY + 2.25;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.92, 10), redMat);
    hat.position.set(0, baseY + 2.82, 0.1);
    hat.rotation.x = 0.24;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), whiteMat);
    pom.position.set(0, baseY + 3.22, 0.22);
    group.add(body, belt, head, hat, pom);
    if (isGirl) {
      const hairMat = new THREE.MeshStandardMaterial({ color: 0xb45309 });
      const bL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.7, 6), hairMat);
      bL.position.set(-0.38, baseY + 1.95, 0.05);
      const bR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.7, 6), hairMat);
      bR.position.set(0.38, baseY + 1.95, 0.05);
      group.add(bL, bR);
    }
  } else {
    // Snowman (Default) in player's chosen color tint + scarf + carrot nose + Santa hat!
    const baseY = isSittingInSleigh ? 0.65 : 0.1;
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), snowMat);
    b1.position.y = baseY + 0.62;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), snowMat);
    b2.position.y = baseY + 1.44;
    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), snowMat);
    b3.position.y = baseY + 2.08;
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.08, 8, 16), accentMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = baseY + 1.78;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
    nose.rotation.x = isSittingInSleigh ? -Math.PI / 2 : Math.PI / 2;
    nose.position.set(0, baseY + 2.08, isSittingInSleigh ? -0.38 : 0.38);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.8, 10), redMat);
    hat.position.set(0, baseY + 2.62, 0.05);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), whiteMat);
    pom.position.set(0, baseY + 3.0, 0.08);
    group.add(b1, b2, b3, scarf, nose, hat, pom);
  }

  // Limited Edition Aura Ring in 3D if equipped!
  if (sm.limited_aura && sm.limited_aura !== "lim_none") {
    const ringCol =
      sm.limited_aura === "lim_dec13_lucia_gold" || sm.limited_aura === "lim_gold_storm"
        ? 0xfde047
        : sm.limited_aura === "lim_dec13_lucia"
        ? 0xffffff
        : sm.limited_aura === "lim_dec2_aurora"
        ? 0x38bdf8
        : 0xbae6fd;
    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.06, 8, 24),
      new THREE.MeshBasicMaterial({ color: ringCol, transparent: true, opacity: 0.78 })
    );
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = isSittingInSleigh ? 1.8 : 1.45;
    group.add(auraRing);
  }

  // Floating Calendar Relic Orb hovering beside the player in 3D!
  const relicMeta = getRelicBuffInfo(sm.relic);
  if (relicMeta) {
    const relicGroup = new THREE.Group();
    const orbCol = relicMeta.orbColor || 0x38bdf8;
    const orbCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 1),
      new THREE.MeshStandardMaterial({ color: orbCol, emissive: orbCol, emissiveIntensity: 0.75, roughness: 0.2, metalness: 0.3 })
    );
    const orbHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.035, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 })
    );
    orbHalo.rotation.x = Math.PI / 2.6;
    relicGroup.add(orbCore, orbHalo);
    relicGroup.position.set(-1.35, isSittingInSleigh ? 2.15 : 1.95, 0.05);
    relicGroup.name = "floatingRelicMesh";
    group.add(relicGroup);
  }

  if (isSittingInSleigh) {
    group.scale.setScalar(0.82);
    group.position.set(0, 0.12, 0.35);
  }

  return { group, legL, legR };
}

function createSleighMesh(THREE, avatarProfile = null) {
  const group = new THREE.Group();
  const runnerMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 });
  const rLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 3.6), runnerMat);
  rLeft.position.set(-0.9, 0.15, 0);
  const rRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 3.6), runnerMat);
  rRight.position.set(0.9, 0.15, 0);
  group.add(rLeft, rRight);

  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.75, 3.0), redMat);
  base.position.set(0, 0.75, 0);
  const backRest = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 0.3), redMat);
  backRest.position.set(0, 1.35, 1.35);
  group.add(base, backRest);

  const furMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.18, 3.12), furMat);
  trim.position.set(0, 1.15, 0);
  group.add(trim);

  // Player's own customized figure riding the sleigh!
  const { group: riderGroup } = createCustomPlayer3DModel(THREE, avatarProfile, true);
  group.add(riderGroup);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  lamp.position.set(0, 1.1, -1.55);

  const headlight = new THREE.PointLight(0xfef08a, 4.5, 26);
  headlight.position.set(0, 1.6, -2.4);

  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 18, 14),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.28,
      wireframe: true
    })
  );
  shieldBubble.position.y = 1.4;
  shieldBubble.visible = false;
  shieldBubble.name = "shieldBubble";

  group.add(lamp, headlight, shieldBubble);
  return { group, headlight, shieldBubble };
}

// ============================================================================
// 🛷 SPIL 1: 3D SLÆDE-JAGT DX (Kæmpe Verden, Dag/Nat, Hop, Powerups & Ånder!)
// ============================================================================
export async function start3DSleighWorldGame(stageEl, hud, onFinish, avatarProfile = null) {
  stageEl.innerHTML = `
    <div style="height:100%; display:flex; align-items:center; justify-content:center; color:#e8c26b; font-weight:800; font-size:1.1rem;">
      🛷 Indlæser stor 3D-vinterverden...
    </div>
  `;

  const THREE = await loadThree();

  stageEl.innerHTML = `
    <div id="threeWorldMount" style="position:relative; width:100%; height:100%; overflow:hidden;">
      <!-- Live Powerup & Spirit Toast Banner -->
      <div id="sleighPowerupBanner" style="position:absolute; top:16px; left:50%; transform:translateX(-50%); z-index:22; display:flex; gap:8px; flex-wrap:wrap; justify-content:center; pointer-events:none;"></div>

      <!-- Radar Minimap -->
      <canvas id="sleighRadarCanvas" class="sleigh-radar-canvas" width="144" height="144"></canvas>

      <div class="game-desktop-hint">
        <strong>WASD / Pile</strong> Styr &nbsp;•&nbsp; <strong>Mellemrum</strong> Hop! &nbsp;•&nbsp; <strong>P / Esc</strong> Pause &nbsp;•&nbsp; Saml 🎁 & Powerups (⚡🧲🛡️)
      </div>

      <!-- Touch Controls -->
      <div class="touch-controls-bar" id="sleighTouchBar">
        <button type="button" class="touch-pad-btn" data-touch="left">◀</button>
        <button type="button" class="touch-pad-btn" data-touch="jump">▲ HOP</button>
        <button type="button" class="touch-pad-btn" data-touch="up">⚡ GAS</button>
        <button type="button" class="touch-pad-btn" data-touch="right">▶</button>
      </div>
    </div>
  `;

  const mount = document.getElementById("threeWorldMount");
  const radarCanvas = document.getElementById("sleighRadarCanvas");
  const radarCtx = radarCanvas.getContext("2d");
  const powerupBanner = document.getElementById("sleighPowerupBanner");

  const scene = new THREE.Scene();
  const skyColor = new THREE.Color(0x071324);
  scene.background = skyColor;
  scene.fog = new THREE.FogExp2(0x071324, 0.0082);

  const camera = new THREE.PerspectiveCamera(64, mount.clientWidth / mount.clientHeight, 0.1, 340);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  mount.insertBefore(renderer.domElement, mount.firstChild);

  const ambientLight = new THREE.AmbientLight(0x93c5fd, 0.65);
  scene.add(ambientLight);
  const sunLight = new THREE.DirectionalLight(0xe0f2fe, 1.15);
  sunLight.position.set(60, 80, 40);
  scene.add(sunLight);

  // Huge Snowy Terrain (WORLD_RADIUS = 165!)
  const WORLD_RADIUS = 165;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(460, 460, 36, 36),
    new THREE.MeshStandardMaterial({ color: 0xe6f2fc, roughness: 0.9 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Distant Mountain Peaks Ring
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, flatShading: true });
  const peakSnowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dist = WORLD_RADIUS + 34 + (i % 3) * 14;
    const h = 38 + (i % 4) * 14;
    const mGroup = new THREE.Group();
    const baseCone = new THREE.Mesh(new THREE.ConeGeometry(28, h, 6), mountainMat);
    baseCone.position.y = h / 2;
    const topCap = new THREE.Mesh(new THREE.ConeGeometry(11, h * 0.38, 6), peakSnowMat);
    topCap.position.y = h * 0.81;
    mGroup.add(baseCone, topCap);
    mGroup.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
    scene.add(mGroup);
  }

  // Frozen Ice Lakes (Boosts speed when sliding over them!)
  const iceLakes = [];
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.82
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    const dist = 58 + (i % 2) * 42;
    const radius = 16 + (i % 2) * 5;
    const lx = Math.cos(a) * dist;
    const lz = Math.sin(a) * dist;
    const lakeMesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), iceMat);
    lakeMesh.rotation.x = -Math.PI / 2;
    lakeMesh.position.set(lx, 0.05, lz);
    scene.add(lakeMesh);
    iceLakes.push({ x: lx, z: lz, radius });
  }

  // Snow Jump Ramps!
  const ramps = [];
  const rampMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.4 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const dist = 35 + (i % 3) * 40;
    const rx = Math.cos(a) * dist;
    const rz = Math.sin(a) * dist;
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 5.2), rampMat);
    ramp.position.set(rx, 0.4, rz);
    ramp.rotation.x = 0.24;
    ramp.rotation.y = a;
    scene.add(ramp);
    ramps.push({ x: rx, z: rz, radius: 3.1 });
  }

  // Obstacles: Cabins, Trees, Rocks, Snowmen
  const obstacles = [];
  const addObstacle = (mesh, x, z, radius, jumpable = false) => {
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    obstacles.push({ mesh, x, z, radius, jumpable });
  };

  // 6 Christmas Cabins
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const dist = 85 + (i % 2) * 35;
    const cabin = createCabinMesh(THREE);
    cabin.rotation.y = a + Math.PI / 2;
    addObstacle(cabin, Math.cos(a) * dist, Math.sin(a) * dist, 4.4, false);
  }

  // 95 Trees, Rocks & Snowmen spread across the giant world
  for (let i = 0; i < 95; i++) {
    let x, z;
    let safe = false;
    for (let tries = 0; tries < 25; tries++) {
      x = (Math.random() - 0.5) * WORLD_RADIUS * 1.88;
      z = (Math.random() - 0.5) * WORLD_RADIUS * 1.88;
      if (
        Math.hypot(x, z) > 15 &&
        !iceLakes.some((l) => Math.hypot(l.x - x, l.z - z) < l.radius + 3) &&
        !obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < o.radius + 5.5)
      ) {
        safe = true;
        break;
      }
    }
    if (!safe) continue;

    const roll = Math.random();
    if (roll < 0.56) {
      const tree = createPineTreeMesh(THREE, Math.random() < 0.25);
      const sc = 0.85 + Math.random() * 0.75;
      tree.scale.setScalar(sc);
      addObstacle(tree, x, z, 1.55 * sc, false);
    } else if (roll < 0.84) {
      const rock = createRockMesh(THREE);
      const sc = 0.8 + Math.random() * 0.6;
      rock.scale.multiplyScalar(sc);
      addObstacle(rock, x, z, 1.5 * sc, true); // Jumpable!
    } else {
      const sm = createSnowmanMesh(THREE);
      addObstacle(sm, x, z, 1.25, true); // Jumpable!
    }
  }

  // 24 Glowing Presents
  const presents = [];
  function spawnPresent(isGold = false) {
    let x, z;
    for (let t = 0; t < 35; t++) {
      x = (Math.random() - 0.5) * WORLD_RADIUS * 1.75;
      z = (Math.random() - 0.5) * WORLD_RADIUS * 1.75;
      if (!obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < o.radius + 3.5)) break;
    }
    const mesh = createPresentMesh(THREE, isGold);
    mesh.position.set(x, 1.2, z);
    scene.add(mesh);
    presents.push({ mesh, x, z, isGold, pts: isGold ? 12 : 5, phase: Math.random() * Math.PI * 2 });
  }
  for (let i = 0; i < 24; i++) spawnPresent(i < 5);

  // Powerups on the Ground (Turbo, Magnet, Shield, Heart)
  const powerups = [];
  const POWERUP_TYPES = ["turbo", "magnet", "shield", "heart"];
  function spawnPowerup() {
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    const x = (Math.random() - 0.5) * WORLD_RADIUS * 1.55;
    const z = (Math.random() - 0.5) * WORLD_RADIUS * 1.55;
    const mesh = createPowerupMesh(THREE, type);
    mesh.position.set(x, 1.4, z);
    scene.add(mesh);
    powerups.push({ mesh, x, z, type, phase: Math.random() * 6 });
  }
  for (let i = 0; i < 9; i++) spawnPowerup();

  // 👻 Chasing Evil Spirits (Spawn more as the game progresses!)
  const spirits = [];
  function spawnEvilSpirit() {
    const a = Math.random() * Math.PI * 2;
    const dist = 42 + Math.random() * 25;
    const sx = Math.max(-WORLD_RADIUS + 10, Math.min(WORLD_RADIUS - 10, sleighX + Math.cos(a) * dist));
    const sz = Math.max(-WORLD_RADIUS + 10, Math.min(WORLD_RADIUS - 10, sleighZ + Math.sin(a) * dist));
    const mesh = createEvilSpiritMesh(THREE);
    mesh.position.set(sx, 0.4, sz);
    scene.add(mesh);
    spirits.push({ mesh, x: sx, z: sz, speed: 0.16 + Math.min(0.14, spirits.length * 0.025), phase: Math.random() * 6 });
  }

  // 3D Snowfall
  const snowCount = 550;
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 140;
    snowPositions[i * 3 + 1] = Math.random() * 36;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
  scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.44, transparent: true, opacity: 0.8 })));

  // Player Sleigh (with player's customized figure!)
  const { group: sleigh, headlight, shieldBubble } = createSleighMesh(THREE, avatarProfile);
  scene.add(sleigh);

  // Active Floating Calendar Relic Buffs in 3D Sleigh World!
  const activeRelic = getRelicBuffInfo(avatarProfile?.relic);
  const rBuff = activeRelic?.buff || {};

  let sleighX = 0;
  let sleighZ = 0;
  let sleighY = 0;
  let sleighVy = 0;
  let heading = 0;
  let speed = 0.28 * (rBuff.speedMult || 1);
  let score = 0;
  let lives = 3 + (rBuff.extraLives || 0);
  let timeLeft = 75;
  let elapsedSeconds = 0;
  let invulnTimer = 0;
  let shakeTime = 0;
  let turboTimer = 0;
  let magnetTimer = 0;
  let shieldTimer = rBuff.startBoostSec ? rBuff.startBoostSec * 60 : 0;
  let finished = false;
  let paused = false;
  let animId = null;
  let timerId = null;

  const keys = { left: false, right: false, up: false, down: false };

  function triggerSleighJump(power = 0.42) {
    if (paused || finished) return;
    if (sleighY <= 0.08) {
      sleighVy = power;
      playSound("jump");
    }
  }

  const onKeyDown = (e) => {
    if (paused) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.up = true;
    if (e.code === "ArrowDown" || e.code === "KeyS") keys.down = true;
    if (e.code === "Space" || e.code === "KeyE") triggerSleighJump(0.42);
  };
  const onKeyUp = (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.up = false;
    if (e.code === "ArrowDown" || e.code === "KeyS") keys.down = false;
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  document.getElementById("sleighTouchBar").querySelectorAll("[data-touch]").forEach((btn) => {
    const dir = btn.getAttribute("data-touch");
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (dir === "jump") triggerSleighJump(0.42);
      else keys[dir] = true;
    });
    btn.addEventListener("pointerup", () => { if (dir !== "jump") keys[dir] = false; });
    btn.addEventListener("pointerleave", () => { if (dir !== "jump") keys[dir] = false; });
    btn.addEventListener("pointercancel", () => { if (dir !== "jump") keys[dir] = false; });
  });

  // Touch-drag steering directly on the 3D screen (steer WITHOUT needing buttons!)
  let dragActive = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartTime = 0;
  let dragMoved = false;

  mount.style.touchAction = "none";
  mount.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button") || paused || finished) return;
    dragActive = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartTime = Date.now();
    dragMoved = false;
  });
  mount.addEventListener("pointermove", (e) => {
    if (!dragActive || paused || finished) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    if (Math.hypot(dx, dy) > 12) dragMoved = true;
    keys.left = dx < -18;
    keys.right = dx > 18;
    keys.up = dy < -24;
    keys.down = dy > 36;
  });
  const endCanvasDrag = () => {
    if (!dragActive) return;
    const dt = Date.now() - dragStartTime;
    if (!dragMoved && dt < 220) {
      triggerSleighJump(0.42); // Quick tap anywhere on screen = Jump!
    }
    dragActive = false;
    keys.left = keys.right = keys.up = keys.down = false;
  };
  mount.addEventListener("pointerup", endCanvasDrag);
  mount.addEventListener("pointercancel", endCanvasDrag);

  const onResize = () => {
    if (!mount || finished) return;
    camera.aspect = mount.clientWidth / mount.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(mount.clientWidth, mount.clientHeight);
  };
  window.addEventListener("resize", onResize);

  // Day/Night Sky Cycle Palettes
  const skyNight = new THREE.Color(0x071324);
  const skySunrise = new THREE.Color(0x883b5c);
  const skyDay = new THREE.Color(0x5fa8dc);
  const skySunset = new THREE.Color(0x9a4332);

  function getDayCycleInfo(t) {
    // 60-second full cycle: Night -> Sunrise -> Day -> Sunset -> Night
    const phase = (t % 60) / 60;
    const c = new THREE.Color();
    let label = "🌙 Nat";
    let sunIntensity = 0.9;
    let ambIntensity = 0.55;
    let lampPower = 5.5;

    if (phase < 0.22) {
      const k = phase / 0.22;
      c.copy(skyNight).lerp(skySunrise, k);
      label = k < 0.5 ? "🌙 Stjernenat" : "🌅 Solopgang";
      sunIntensity = 0.8 + k * 0.6;
      ambIntensity = 0.55 + k * 0.35;
      lampPower = 5.5 * (1 - k * 0.6);
    } else if (phase < 0.58) {
      const k = Math.min(1, (phase - 0.22) / 0.16);
      c.copy(skySunrise).lerp(skyDay, k);
      label = "☀️ Vinterdag";
      sunIntensity = 1.65;
      ambIntensity = 1.05;
      lampPower = 0.6;
    } else if (phase < 0.8) {
      const k = (phase - 0.58) / 0.22;
      c.copy(skyDay).lerp(skySunset, k);
      label = "🌇 Solnedgang";
      sunIntensity = 1.5 - k * 0.6;
      ambIntensity = 0.95 - k * 0.3;
      lampPower = 1.2 + k * 3.0;
    } else {
      const k = (phase - 0.8) / 0.2;
      c.copy(skySunset).lerp(skyNight, k);
      label = "🌙 Nat";
      sunIntensity = 0.9 - k * 0.1;
      ambIntensity = 0.65 - k * 0.1;
      lampPower = 4.2 + k * 1.3;
    }
    return { color: c, label, sunIntensity, ambIntensity, lampPower };
  }

  function updateHud(dayLabel = "🌙 Nat") {
    const estSne = score <= 0 ? 0 : Math.round(Math.max(5, Math.floor(score * 0.55)) * (rBuff.sneMult || 1));
    const estXp = score <= 0 ? 0 : Math.round(Math.max(10, Math.floor(score * 0.9)) * (rBuff.xpMult || 1));
    hud.setLeft(`🎁 ${score} pt`);
    hud.setCenter(`${"❤️".repeat(Math.max(0, lives))} • ${dayLabel}${spirits.length ? ` • 👻 ${spirits.length}` : ""}`);
    hud.setRight(`⏱️ ${timeLeft}s`);
    if (typeof hud.setReward === "function") hud.setReward(estSne, estXp);

    const activePills = [];
    if (activeRelic) activePills.push(`<span style="background:rgba(15,23,42,0.75); border:1px solid rgba(250,228,168,0.55); color:#fef08a; padding:4px 11px; border-radius:999px; font-size:0.74rem; font-weight:800;">${activeRelic.emoji} ${activeRelic.name}</span>`);
    if (turboTimer > 0) activePills.push(`<span style="background:rgba(250,204,21,0.28); border:1px solid #facc15; color:#fef08a; padding:4px 12px; border-radius:999px; font-size:0.78rem; font-weight:800;">⚡ TURBO ${Math.ceil(turboTimer / 60)}s</span>`);
    if (magnetTimer > 0) activePills.push(`<span style="background:rgba(56,189,248,0.28); border:1px solid #38bdf8; color:#bae6fd; padding:4px 12px; border-radius:999px; font-size:0.78rem; font-weight:800;">🧲 MAGNET ${Math.ceil(magnetTimer / 60)}s</span>`);
    if (shieldTimer > 0) activePills.push(`<span style="background:rgba(16,185,129,0.28); border:1px solid #34d399; color:#a7f3d0; padding:4px 12px; border-radius:999px; font-size:0.78rem; font-weight:800;">🛡️ SKJOLD ${Math.ceil(shieldTimer / 60)}s</span>`);
    powerupBanner.innerHTML = activePills.join("");
  }
  updateHud();

  function drawRadar() {
    radarCtx.clearRect(0, 0, 144, 144);
    const cx = 72;
    const cy = 72;
    const scale = 0.72;

    radarCtx.strokeStyle = "rgba(255,255,255,0.12)";
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, 42, 0, Math.PI * 2);
    radarCtx.stroke();

    const cosH = Math.cos(heading);
    const sinH = Math.sin(heading);

    // Presents (gold/red dots)
    for (const p of presents) {
      const dx = p.x - sleighX;
      const dz = p.z - sleighZ;
      const rx = dx * cosH - dz * sinH;
      const rz = dx * sinH + dz * cosH;
      const dist = Math.hypot(rx, rz);
      const s = dist * scale > 62 ? 62 / dist : scale;
      radarCtx.beginPath();
      radarCtx.arc(cx + rx * s, cy + rz * s, p.isGold ? 4 : 3, 0, Math.PI * 2);
      radarCtx.fillStyle = p.isGold ? "#fde047" : "#fb7185";
      radarCtx.fill();
    }

    // Powerups (cyan dots)
    for (const pw of powerups) {
      const dx = pw.x - sleighX;
      const dz = pw.z - sleighZ;
      const rx = dx * cosH - dz * sinH;
      const rz = dx * sinH + dz * cosH;
      if (Math.hypot(rx, rz) * scale < 62) {
        radarCtx.beginPath();
        radarCtx.arc(cx + rx * scale, cy + rz * scale, 3.2, 0, Math.PI * 2);
        radarCtx.fillStyle = "#38bdf8";
        radarCtx.fill();
      }
    }

    // Chasing Evil Spirits (pulsing purple dots!)
    for (const sp of spirits) {
      const dx = sp.x - sleighX;
      const dz = sp.z - sleighZ;
      const rx = dx * cosH - dz * sinH;
      const rz = dx * sinH + dz * cosH;
      const dist = Math.hypot(rx, rz);
      const s = dist * scale > 62 ? 62 / dist : scale;
      radarCtx.beginPath();
      radarCtx.arc(cx + rx * s, cy + rz * s, 4.8, 0, Math.PI * 2);
      radarCtx.fillStyle = "#c084fc";
      radarCtx.fill();
    }

    // Player arrow
    radarCtx.fillStyle = "#10b981";
    radarCtx.beginPath();
    radarCtx.moveTo(cx, cy - 6);
    radarCtx.lineTo(cx - 4.5, cy + 5);
    radarCtx.lineTo(cx + 4.5, cy + 5);
    radarCtx.closePath();
    radarCtx.fill();
  }

  let clockTime = 0;
  function animate() {
    if (finished) return;
    animId = requestAnimationFrame(animate);
    if (paused) {
      renderer.render(scene, camera);
      return;
    }
    clockTime += 0.016;

    // Update Night -> Day -> Night Cycle
    const cycle = getDayCycleInfo(clockTime);
    scene.background.copy(cycle.color);
    scene.fog.color.copy(cycle.color);
    sunLight.intensity = cycle.sunIntensity;
    ambientLight.intensity = cycle.ambIntensity;
    headlight.intensity = cycle.lampPower;

    // Powerup timers
    if (turboTimer > 0) turboTimer--;
    if (magnetTimer > 0) magnetTimer--;
    if (shieldTimer > 0) shieldTimer--;
    shieldBubble.visible = shieldTimer > 0;
    if (shieldBubble.visible) shieldBubble.rotation.y += 0.05;

    // Steering & Ice sliding
    const onIce = iceLakes.some((l) => Math.hypot(l.x - sleighX, l.z - sleighZ) < l.radius);
    const turnRate = onIce ? 0.032 : 0.045;
    let tilt = 0;
    if (keys.left) { heading += turnRate; tilt = 0.25; }
    if (keys.right) { heading -= turnRate; tilt = -0.25; }

    let baseTarget = keys.up ? 0.62 : keys.down ? -0.18 : 0.34;
    if (turboTimer > 0) baseTarget *= 1.48;
    if (onIce) baseTarget *= 1.25;
    speed += (baseTarget - speed) * (onIce ? 0.03 : 0.075);

    sleighX -= Math.sin(heading) * speed;
    sleighZ -= Math.cos(heading) * speed;

    // Jump physics & Snow Ramps
    for (const r of ramps) {
      if (sleighY < 0.3 && Math.hypot(r.x - sleighX, r.z - sleighZ) < r.radius) {
        triggerSleighJump(0.58);
      }
    }
    sleighY += sleighVy;
    if (sleighY > 0) sleighVy -= 0.022;
    else { sleighY = 0; sleighVy = 0; }

    const distCenter = Math.hypot(sleighX, sleighZ);
    if (distCenter > WORLD_RADIUS) {
      sleighX = (sleighX / distCenter) * WORLD_RADIUS;
      sleighZ = (sleighZ / distCenter) * WORLD_RADIUS;
    }

    sleigh.position.set(sleighX, sleighY, sleighZ);
    sleigh.rotation.y = heading;
    sleigh.rotation.z += (tilt - sleigh.rotation.z) * 0.14;
    sleigh.rotation.x = Math.max(-0.25, Math.min(0.35, sleighVy * 0.75));

    if (invulnTimer > 0) {
      invulnTimer--;
      sleigh.visible = Math.floor(invulnTimer / 4) % 2 === 0;
    } else {
      sleigh.visible = true;
    }

    // Obstacle collisions (Jumping clears jumpable rocks/snowmen, Shield smashes them!)
    for (const o of obstacles) {
      const d = Math.hypot(o.x - sleighX, o.z - sleighZ);
      if (d < o.radius + 1.05) {
        if (o.jumpable && sleighY > 1.45) continue; // Jumped cleanly over!

        const nx = (sleighX - o.x) / (d || 1);
        const nz = (sleighZ - o.z) / (d || 1);
        sleighX = o.x + nx * (o.radius + 1.5);
        sleighZ = o.z + nz * (o.radius + 1.5);

        if (shieldTimer > 0) {
          playSound("hit");
          shakeTime = 8;
        } else if (invulnTimer <= 0) {
          speed = -0.2;
          lives -= 1;
          invulnTimer = 65;
          shakeTime = 18;
          playSound("crash");
          updateHud(cycle.label);
          if (lives <= 0) {
            cleanup();
            onFinish(score);
            return;
          }
        }
      }
    }

    // Update & Chase Evil Spirits!
    const spiritSlow = rBuff.spiritSlowMult || 1;
    for (let i = spirits.length - 1; i >= 0; i--) {
      const sp = spirits[i];
      const dx = sleighX - sp.x;
      const dz = sleighZ - sp.z;
      const dist = Math.hypot(dx, dz) || 1;
      sp.x += (dx / dist) * sp.speed * spiritSlow;
      sp.z += (dz / dist) * sp.speed * spiritSlow;
      sp.mesh.position.set(sp.x, 0.6 + Math.sin(clockTime * 4 + sp.phase) * 0.55, sp.z);
      sp.mesh.lookAt(sleighX, 2.0, sleighZ);

      if (dist < 2.3 && sleighY < 2.1) {
        if (shieldTimer > 0) {
          // Smash evil spirit with Shield for +15 bonus points!
          score += Math.round(15 * (rBuff.scoreMult || 1));
          playSound("suspect");
          scene.remove(sp.mesh);
          spirits.splice(i, 1);
          updateHud(cycle.label);
          continue;
        } else if (invulnTimer <= 0) {
          lives -= 1;
          invulnTimer = Math.round(75 * (rBuff.invulnMult || 1));
          shakeTime = 20;
          playSound("crash");
          // Push spirit away after hitting player
          sp.x -= (dx / dist) * 28;
          sp.z -= (dz / dist) * 28;
          updateHud(cycle.label);
          if (lives <= 0) {
            cleanup();
            onFinish(score);
            return;
          }
        }
      }
    }

    // Powerups pickup
    for (let i = powerups.length - 1; i >= 0; i--) {
      const pw = powerups[i];
      pw.mesh.rotation.y += 0.05;
      pw.mesh.rotation.x += 0.025;
      pw.mesh.position.y = 1.45 + Math.sin(clockTime * 3.5 + pw.phase) * 0.3;

      if (Math.hypot(pw.x - sleighX, pw.z - sleighZ) < 2.6) {
        playSound("reveal");
        if (pw.type === "turbo") turboTimer = 360 + (rBuff.turboBonus || 0);
        else if (pw.type === "magnet") magnetTimer = 480;
        else if (pw.type === "shield") shieldTimer = 480;
        else if (pw.type === "heart") lives = Math.min(4 + (rBuff.extraLives || 0), lives + 1);
        scene.remove(pw.mesh);
        powerups.splice(i, 1);
        spawnPowerup();
        updateHud(cycle.label);
      }
    }

    // Presents pickup (with Magnet pull + Passive Relic Magnet!)
    for (let i = presents.length - 1; i >= 0; i--) {
      const p = presents[i];
      p.mesh.rotation.y += 0.04;
      p.mesh.position.y = 1.2 + Math.sin(clockTime * 3 + p.phase) * 0.28;

      const dist = Math.hypot(p.x - sleighX, p.z - sleighZ);
      const pullRadius = magnetTimer > 0 ? 24 : rBuff.passiveMagnet ? 13 : 0;
      if (pullRadius > 0 && dist < pullRadius) {
        const pullSpd = magnetTimer > 0 ? 0.65 : 0.36;
        p.x += ((sleighX - p.x) / (dist || 1)) * pullSpd;
        p.z += ((sleighZ - p.z) / (dist || 1)) * pullSpd;
        p.mesh.position.x = p.x;
        p.mesh.position.z = p.z;
      }

      if (dist < 2.6) {
        score += Math.round(p.pts * (rBuff.scoreMult || 1));
        playSound(p.isGold ? "suspect" : "coin");
        scene.remove(p.mesh);
        presents.splice(i, 1);
        spawnPresent(Math.random() < 0.25);
        updateHud(cycle.label);
      }
    }

    // Snow particles follow sleigh
    const posArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      posArr[i * 3 + 1] -= 0.14;
      if (posArr[i * 3 + 1] < 0) {
        posArr[i * 3 + 1] = 32;
        posArr[i * 3] = sleighX + (Math.random() - 0.5) * 95;
        posArr[i * 3 + 2] = sleighZ + (Math.random() - 0.5) * 95;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    // 3rd-person Smooth Follow Camera
    const camDist = turboTimer > 0 ? 11.2 : 9.8;
    const camX = sleighX + Math.sin(heading) * camDist;
    const camZ = sleighZ + Math.cos(heading) * camDist;
    camera.position.x += (camX - camera.position.x) * 0.12;
    camera.position.z += (camZ - camera.position.z) * 0.12;
    camera.position.y += (5.4 + sleighY * 0.65 - camera.position.y) * 0.12;

    if (shakeTime > 0) {
      shakeTime--;
      camera.position.x += (Math.random() - 0.5) * 0.6;
      camera.position.y += (Math.random() - 0.5) * 0.5;
    }
    camera.lookAt(sleighX - Math.sin(heading) * 6, 1.5 + sleighY * 0.4, sleighZ - Math.cos(heading) * 6);

    renderer.render(scene, camera);
    drawRadar();
  }

  animId = requestAnimationFrame(animate);
  timerId = setInterval(() => {
    if (paused || finished) return;
    timeLeft -= 1;
    elapsedSeconds += 1;

    // Spawn chasing evil spirits progressively! (At 10s, 24s, 40s, 55s)
    if ([10, 24, 40, 55].includes(elapsedSeconds) && spirits.length < 4) {
      spawnEvilSpirit();
      playSound("battle");
    }

    const cycle = getDayCycleInfo(clockTime);
    updateHud(cycle.label);
    if (timeLeft <= 0) {
      cleanup();
      onFinish(score);
    }
  }, 1000);

  function setPaused(nextPaused) {
    paused = Boolean(nextPaused);
    if (paused) {
      keys.left = keys.right = keys.up = keys.down = false;
    }
  }

  function cleanup() {
    finished = true;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("resize", onResize);
    if (animId) cancelAnimationFrame(animId);
    if (timerId) clearInterval(timerId);
    renderer.dispose();
  }
  return { cleanup, setPaused, isPaused: () => paused };
}

// ============================================================================
// 🎅 SPIL 2: JULE-SURFERS 3D DX (Blødere Start, Juleby, Togtage & Powerups!)
// ============================================================================
export async function startChristmasSurfersGame(stageEl, hud, onFinish, avatarProfile = null) {
  stageEl.innerHTML = `
    <div style="height:100%; display:flex; align-items:center; justify-content:center; color:#e8c26b; font-weight:800; font-size:1.1rem;">
      🎅 Indlæser 3D Jule-Surfers...
    </div>
  `;

  const THREE = await loadThree();

  stageEl.innerHTML = `
    <div id="surfersMount" style="position:relative; width:100%; height:100%; overflow:hidden; touch-action:none;">
      <div id="surfersPowerupBar" style="position:absolute; top:16px; left:50%; transform:translateX(-50%); z-index:22; display:flex; gap:8px; pointer-events:none;"></div>
      <div class="game-desktop-hint">
        <strong>← →</strong> Skift spor &nbsp;•&nbsp; <strong>↑ / Mellemrum</strong> Hop &nbsp;•&nbsp; <strong>↓</strong> Duk &nbsp;•&nbsp; <strong>P / Esc</strong> Pause
      </div>
      <div class="touch-controls-bar" id="surfersTouchBar">
        <button type="button" class="touch-pad-btn" data-act="left">◀</button>
        <button type="button" class="touch-pad-btn" data-act="jump">▲ HOP</button>
        <button type="button" class="touch-pad-btn" data-act="roll">▼ DUK</button>
        <button type="button" class="touch-pad-btn" data-act="right">▶</button>
      </div>
    </div>
  `;

  const mount = document.getElementById("surfersMount");
  const powerupBar = document.getElementById("surfersPowerupBar");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1f33);
  scene.fog = new THREE.Fog(0x0b1f33, 35, 130);

  const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 160);
  camera.position.set(0, 6.2, 9.6);
  camera.lookAt(0, 2.0, -16);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  mount.insertBefore(renderer.domElement, mount.firstChild);

  scene.add(new THREE.AmbientLight(0xdbeafe, 0.85));
  const dirLight = new THREE.DirectionalLight(0xfef08a, 1.35);
  dirLight.position.set(20, 42, 22);
  scene.add(dirLight);

  const LANE_X = [-3.6, 0, 3.6];

  // Snowy Ground + 3 Railway Tracks with wooden sleepers
  const snowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 290),
    new THREE.MeshStandardMaterial({ color: 0xe6f2fc, roughness: 0.9 })
  );
  snowFloor.rotation.x = -Math.PI / 2;
  snowFloor.position.z = -100;
  scene.add(snowFloor);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.3 });
  const trackBedMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 });

  for (const lx of LANE_X) {
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 260), trackBedMat);
    bed.rotation.x = -Math.PI / 2;
    bed.position.set(lx, 0.03, -100);
    scene.add(bed);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 260), railMat);
    r1.position.set(lx - 0.95, 0.08, -100);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 260), railMat);
    r2.position.set(lx + 0.95, 0.08, -100);
    scene.add(r1, r2);
  }

  // Rich Christmas Village Scenery (Cozy Cabins + Decorated Christmas Trees!)
  const sceneryProps = [];
  for (let i = 0; i < 20; i++) {
    const z = -i * 9;
    for (const side of [-1, 1]) {
      const prop = i % 3 === 0 ? createCabinMesh(THREE) : createPineTreeMesh(THREE, true);
      if (i % 3 === 0) {
        prop.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        prop.position.set(side * 10.5, 0, z);
      } else {
        prop.position.set(side * (7.8 + (i % 2) * 1.6), 0, z);
      }
      scene.add(prop);
      sceneryProps.push(prop);
    }
  }

  // Player's OWN Customized 3D Figure Running on the Tracks!
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const { group: player, legL, legR } = createCustomPlayer3DModel(THREE, avatarProfile, false);
  scene.add(player);

  const surferObstacles = [];
  const coins = [];
  const trackPowerups = [];
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  function spawnObstacleRow(zPos) {
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const numBlocks = Math.random() < 0.5 ? 2 : 1;

    for (let i = 0; i < numBlocks; i++) {
      const laneIdx = lanes[i];
      const lx = LANE_X[laneIdx];
      const roll = Math.random();

      if (roll < 0.44) {
        // 🚂 Detailed Christmas Express Train (with sloped snow ramp option to run on the ROOF!)
        const hasRamp = Math.random() < 0.48;
        const trainGroup = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(2.45, 2.9, 10.5),
          new THREE.MeshStandardMaterial({ color: laneIdx % 2 === 0 ? 0xb91c1c : 0x047857, roughness: 0.35 })
        );
        body.position.y = 1.5;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.25, 10.6), whiteMat);
        roof.position.y = 3.0;
        const frontLight = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), bulbMat);
        frontLight.position.set(0, 1.25, 5.28);

        // Glowing train side windows
        for (let w = -3; w <= 3; w += 2.2) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.85, 1.2), bulbMat);
          win.position.set(0, 1.9, w);
          trainGroup.add(win);
        }

        if (hasRamp) {
          // True sloped ramp rising cleanly from z_local = +9.4 (y=0) up to z_local = +5.2 (y=3.15)!
          const ramp = new THREE.Mesh(
            new THREE.BoxGeometry(2.38, 0.32, 5.25),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, emissive: 0xb45309, emissiveIntensity: 0.2 })
          );
          ramp.rotation.x = 0.64; // Matches atan2(3.15, 4.2) = 0.643 rad!
          ramp.position.set(0, 1.52, 7.3);
          trainGroup.add(ramp);
        }

        trainGroup.add(body, roof, frontLight);
        trainGroup.position.set(lx, 0, zPos);
        scene.add(trainGroup);
        surferObstacles.push({
          mesh: trainGroup,
          lane: laneIdx,
          type: "train",
          hasRamp,
          halfLen: 5.3,
          roofY: 3.15
        });

        // Put bonus coins ON TOP of the ramp train roof!
        if (hasRamp) {
          for (let c = -3; c <= 3; c += 2) {
            const coinMesh = new THREE.Mesh(
              new THREE.CylinderGeometry(0.45, 0.45, 0.14, 12),
              new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.4 })
            );
            coinMesh.rotation.x = Math.PI / 2;
            coinMesh.position.set(lx, 4.15, zPos + c);
            scene.add(coinMesh);
            coins.push({ mesh: coinMesh, lane: laneIdx, pts: 2 });
          }
        }
      } else if (roll < 0.74) {
        // ⛄ Low Candy-Cane Fence (JUMP OVER!)
        const fenceGroup = new THREE.Group();
        const bar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 0.5), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
        bar.position.y = 0.55;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.25, 0.54), whiteMat);
        stripe.position.y = 0.85;
        fenceGroup.add(bar, stripe);
        fenceGroup.position.set(lx, 0, zPos);
        scene.add(fenceGroup);
        surferObstacles.push({ mesh: fenceGroup, lane: laneIdx, type: "low", halfLen: 0.5 });
      } else {
        // ❄️ High Icicle Arch (ROLL / DUCK UNDER!)
        const gateGroup = new THREE.Group();
        const postMat = new THREE.MeshStandardMaterial({ color: 0x334155 });
        const pL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.35), postMat);
        pL.position.set(-1.15, 1.9, 0);
        const pR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.35), postMat);
        pR.position.set(1.15, 1.9, 0);
        const topSign = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 1.5, 0.45),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0284c7, emissiveIntensity: 0.28 })
        );
        topSign.position.y = 2.75;
        gateGroup.add(pL, pR, topSign);
        gateGroup.position.set(lx, 0, zPos);
        scene.add(gateGroup);
        surferObstacles.push({ mesh: gateGroup, lane: laneIdx, type: "high", halfLen: 0.5 });
      }
    }

    // Coin trail on open lane + occasional Magnet / Super-Jump powerup!
    const safeLane = lanes[2];
    const spawnPow = Math.random() < 0.16;
    if (spawnPow) {
      const pType = Math.random() < 0.55 ? "magnet" : "turbo";
      const pm = createPowerupMesh(THREE, pType);
      pm.scale.setScalar(0.75);
      pm.position.set(LANE_X[safeLane], 1.35, zPos);
      scene.add(pm);
      trackPowerups.push({ mesh: pm, type: pType });
    } else {
      for (let c = 0; c < 4; c++) {
        const isGift = c === 2 && Math.random() < 0.32;
        const coinMesh = isGift
          ? createPresentMesh(THREE, true)
          : new THREE.Mesh(
              new THREE.CylinderGeometry(0.45, 0.45, 0.14, 14),
              new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.6 })
            );
        if (!isGift) coinMesh.rotation.x = Math.PI / 2;
        else coinMesh.scale.setScalar(0.6);

        coinMesh.position.set(LANE_X[safeLane], 1.15, zPos - 3 + c * 2.5);
        scene.add(coinMesh);
        coins.push({ mesh: coinMesh, lane: safeLane, pts: isGift ? 5 : 1 });
      }
    }
  }

  for (let z = -42; z >= -150; z -= 27) {
    spawnObstacleRow(z);
  }

  // Active Floating Calendar Relic Buffs in Jule-Surfers 3D!
  const activeRelic = getRelicBuffInfo(avatarProfile?.relic);
  const rBuff = activeRelic?.buff || {};

  // MUCH SLOWER, SUPER SMOOTH START!
  let currentLane = 1;
  let playerX = 0;
  let playerY = 0;
  let playerVy = 0;
  let rollTimer = 0;
  let runSpeed = 0.27; // Gentle, fun starting pace!
  let distance = 0;
  let bonusPoints = 0;
  let lives = 3 + (rBuff.extraLives || 0); // 3+ hearts with Ferskenbær!
  let invulnFrames = 0;
  let magnetTimer = rBuff.startBoostSec ? rBuff.startBoostSec * 60 : 0;
  let superJumpTimer = 0;
  let finished = false;
  let paused = false;
  let animId = null;

  const totalScore = () => Math.floor(distance / 4) + bonusPoints;

  const updateHud = () => {
    const curScore = totalScore();
    const estSne = curScore <= 0 ? 0 : Math.round(Math.max(5, Math.floor(curScore * 0.35)) * (rBuff.sneMult || 1));
    const estXp = curScore <= 0 ? 0 : Math.round(Math.max(10, Math.floor(curScore * 0.6)) * (rBuff.xpMult || 1));
    hud.setLeft(`Score: ${curScore}`);
    hud.setCenter("❤️".repeat(Math.max(0, lives)));
    hud.setRight(`${Math.round(runSpeed * 110)} km/t`);
    if (typeof hud.setReward === "function") hud.setReward(estSne, estXp);

    const pills = [];
    if (activeRelic) pills.push(`<span style="background:rgba(15,23,42,0.75); border:1px solid rgba(250,228,168,0.55); color:#fef08a; padding:4px 11px; border-radius:999px; font-size:0.74rem; font-weight:800;">${activeRelic.emoji} ${activeRelic.name}</span>`);
    if (magnetTimer > 0) pills.push(`<span style="background:rgba(56,189,248,0.28); border:1px solid #38bdf8; color:#bae6fd; padding:4px 12px; border-radius:999px; font-size:0.78rem; font-weight:800;">🧲 MØNT-MAGNET ${Math.ceil(magnetTimer / 60)}s</span>`);
    if (superJumpTimer > 0) pills.push(`<span style="background:rgba(250,204,21,0.28); border:1px solid #facc15; color:#fef08a; padding:4px 12px; border-radius:999px; font-size:0.78rem; font-weight:800;">🦘 SUPER-HOP ${Math.ceil(superJumpTimer / 60)}s</span>`);
    powerupBar.innerHTML = pills.join("");
  };
  updateHud();

  function moveLeft() {
    if (!paused && !finished && currentLane > 0) { currentLane -= 1; playSound("slide"); }
  }
  function moveRight() {
    if (!paused && !finished && currentLane < 2) { currentLane += 1; playSound("slide"); }
  }
  function doJump() {
    if (paused || finished) return;
    if (playerVy === 0) {
      // Realistic jump height (~1.85u normal -> clears low fences, CANNOT jump onto trains without a ramp!)
      playerVy = superJumpTimer > 0 ? 0.37 : 0.30;
      rollTimer = 0;
      playSound("jump");
    }
  }
  function doRoll() {
    if (paused || finished) return;
    rollTimer = 38;
    if (playerY > 0.1) playerVy = -0.35;
    playSound("pop");
  }

  const onKeyDown = (e) => {
    if (paused) return;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "ArrowLeft" || e.code === "KeyA") moveLeft();
    if (e.code === "ArrowRight" || e.code === "KeyD") moveRight();
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") doJump();
    if (e.code === "ArrowDown" || e.code === "KeyS") doRoll();
  };
  window.addEventListener("keydown", onKeyDown);

  let touchStartX = 0;
  let touchStartY = 0;
  mount.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    touchStartX = e.clientX;
    touchStartY = e.clientY;
  });
  mount.addEventListener("pointerup", (e) => {
    if (e.target.closest("button")) return;
    const dx = e.clientX - touchStartX;
    const dy = e.clientY - touchStartY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) moveRight(); else moveLeft();
    } else {
      if (dy < 0) doJump(); else doRoll();
    }
  });

  document.getElementById("surfersTouchBar").querySelectorAll("[data-act]").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const act = btn.getAttribute("data-act");
      if (act === "left") moveLeft();
      if (act === "right") moveRight();
      if (act === "jump") doJump();
      if (act === "roll") doRoll();
    });
  });

  const onResize = () => {
    if (!mount || finished) return;
    camera.aspect = mount.clientWidth / mount.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(mount.clientWidth, mount.clientHeight);
  };
  window.addEventListener("resize", onResize);

  let runAnimT = 0;
  let spawnDistAccum = 0;

  function animate() {
    if (finished) return;
    animId = requestAnimationFrame(animate);
    if (paused) {
      renderer.render(scene, camera);
      return;
    }

    // Very smooth, gradual speed ramp from 0.27 -> 0.72!
    runSpeed = Math.min(0.72, runSpeed + 0.000085);
    distance += runSpeed;
    spawnDistAccum += runSpeed;
    runAnimT += runSpeed * 0.5;

    if (magnetTimer > 0) magnetTimer--;
    if (superJumpTimer > 0) superJumpTimer--;

    if (spawnDistAccum > 26) {
      spawnDistAccum = 0;
      spawnObstacleRow(-135);
    }

    const targetX = LANE_X[currentLane];
    playerX += (targetX - playerX) * 0.2;
    camera.position.x += (playerX * 0.38 - camera.position.x) * 0.1;

    // Check ground floor (normal = 0, Ramp climb = smooth 0 -> 3.15, or Train Roof = 3.15!)
    let floorY = 0;
    let onRampNow = false;
    for (const ob of surferObstacles) {
      if (ob.type === "train" && Math.abs(ob.mesh.position.x - playerX) < 1.38) {
        // Player is at z=0, so player's coordinate in train's local space is localZ = -ob.mesh.position.z
        const localZ = -ob.mesh.position.z;
        if (ob.hasRamp && localZ >= 5.0 && localZ <= 9.6) {
          const rampT = Math.max(0, Math.min(1, (9.5 - localZ) / (9.5 - 5.1)));
          const rampY = rampT * ob.roofY;
          floorY = Math.max(floorY, rampY);
          onRampNow = true;
        } else if (localZ >= -ob.halfLen - 0.35 && localZ <= ob.halfLen + 0.35 && playerY >= ob.roofY - 0.78) {
          floorY = Math.max(floorY, ob.roofY);
        }
      }
    }

    if (onRampNow && playerY < floorY) {
      // Smoothly climb ramp without ever clipping through!
      playerY = floorY;
      if (playerVy < 0) playerVy = 0;
    } else {
      playerY += playerVy;
      if (playerY > floorY) {
        playerVy -= 0.024;
      } else {
        playerY = floorY;
        playerVy = 0;
      }
    }

    camera.position.y += (6.2 + playerY * 0.55 - camera.position.y) * 0.12;

    if (rollTimer > 0) {
      rollTimer--;
      player.scale.y += (0.48 - player.scale.y) * 0.35;
    } else {
      player.scale.y += (1.0 - player.scale.y) * 0.25;
    }

    if (legL && legR) {
      legL.rotation.x = Math.sin(runAnimT) * 0.65;
      legR.rotation.x = -Math.sin(runAnimT) * 0.65;
    } else {
      // Gentle playful hop-bob for Snowman / Bauble / Angel / God!
      player.rotation.z = Math.sin(runAnimT * 0.7) * 0.06;
    }
    player.position.set(playerX, playerY, 0);

    if (invulnFrames > 0) {
      invulnFrames--;
      player.visible = Math.floor(invulnFrames / 3) % 2 === 0;
    } else {
      player.visible = true;
    }

    for (const p of sceneryProps) {
      p.position.z += runSpeed;
      if (p.position.z > 16) p.position.z -= 180;
    }

    // Track Powerups
    for (let i = trackPowerups.length - 1; i >= 0; i--) {
      const pw = trackPowerups[i];
      pw.mesh.position.z += runSpeed;
      pw.mesh.rotation.y += 0.06;
      if (Math.abs(pw.mesh.position.z) < 1.3 && Math.abs(pw.mesh.position.x - playerX) < 1.35) {
        playSound("reveal");
        if (pw.type === "magnet") magnetTimer = 480;
        else superJumpTimer = 480;
        scene.remove(pw.mesh);
        trackPowerups.splice(i, 1);
        updateHud();
        continue;
      }
      if (pw.mesh.position.z > 12) {
        scene.remove(pw.mesh);
        trackPowerups.splice(i, 1);
      }
    }

    // Coins (with 3-lane Magnet!)
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.mesh.position.z += runSpeed;
      c.mesh.rotation.y += 0.08;

      if (magnetTimer > 0 && c.mesh.position.z > -16 && c.mesh.position.z < 3) {
        c.mesh.position.x += (playerX - c.mesh.position.x) * 0.22;
        c.mesh.position.y += (playerY + 1.2 - c.mesh.position.y) * 0.22;
      } else if (rBuff.passiveMagnet && c.mesh.position.z > -9 && c.mesh.position.z < 2.5) {
        c.mesh.position.x += (playerX - c.mesh.position.x) * 0.12;
        c.mesh.position.y += (playerY + 1.2 - c.mesh.position.y) * 0.12;
      }

      if (
        Math.abs(c.mesh.position.z) < 1.2 &&
        Math.abs(c.mesh.position.x - playerX) < 1.2 &&
        Math.abs(c.mesh.position.y - (playerY + 1.15)) < 1.7
      ) {
        bonusPoints += Math.max(1, Math.round(c.pts * (rBuff.scoreMult || 1)));
        playSound(c.pts > 1 ? "suspect" : "coin");
        scene.remove(c.mesh);
        coins.splice(i, 1);
        updateHud();
        continue;
      }
      if (c.mesh.position.z > 12) {
        scene.remove(c.mesh);
        coins.splice(i, 1);
      }
    }

    // Obstacles Collision
    for (let i = surferObstacles.length - 1; i >= 0; i--) {
      const ob = surferObstacles[i];
      ob.mesh.position.z += runSpeed;

      const zHit = Math.abs(ob.mesh.position.z) < ob.halfLen + 0.4;
      const xHit = Math.abs(ob.mesh.position.x - playerX) < 1.05;

      if (zHit && xHit && invulnFrames <= 0) {
        let crashed = false;
        const localZ = -ob.mesh.position.z;
        if (ob.type === "train") {
          // Only crash into train body if NOT safely on roof and NOT climbing its front ramp!
          const climbingRamp = ob.hasRamp && localZ >= 4.8;
          if (!climbingRamp && playerY < ob.roofY - 0.78) {
            crashed = true;
          }
        } else if (ob.type === "low" && playerY < 0.95) {
          crashed = true;
        } else if (ob.type === "high" && rollTimer <= 0 && playerY < 3.2) {
          crashed = true;
        }

        if (crashed) {
          playSound("crash");
          lives -= 1;
          invulnFrames = Math.round(70 * (rBuff.invulnMult || 1));
          if (ob.type !== "train") {
            scene.remove(ob.mesh);
            surferObstacles.splice(i, 1);
          }
          updateHud();
          if (lives <= 0) {
            cleanup();
            onFinish(totalScore());
            return;
          }
          continue;
        }
      }

      if (ob.mesh.position.z > 18) {
        scene.remove(ob.mesh);
        surferObstacles.splice(i, 1);
      }
    }

    if (Math.floor(distance) % 4 === 0) updateHud();
    renderer.render(scene, camera);
  }

  animId = requestAnimationFrame(animate);

  function setPaused(nextPaused) {
    paused = Boolean(nextPaused);
  }

  function cleanup() {
    finished = true;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", onResize);
    if (animId) cancelAnimationFrame(animId);
    renderer.dispose();
  }
  return { cleanup, setPaused, isPaused: () => paused };
}

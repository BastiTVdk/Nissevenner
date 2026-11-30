// ============================================================================
// 🛷🎅 3D FULLSCREEN JULESPIL (Three.js)
// Spil 1: 3D Slæde-Jagt (Åben 3D-vinterverden med træer, sten & lysende pakker)
// Spil 2: Jule-Surfers (3D Subway Surfers 3-spors jule-runner)
// ============================================================================
import { playSound } from "./sound.js";

let cachedThree = null;

async function loadThree() {
  if (cachedThree) return cachedThree;
  cachedThree = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
  return cachedThree;
}

// Helper: Create a glowing 3D wrapped Christmas Present
function createPresentMesh(THREE, isGold = false) {
  const group = new THREE.Group();
  const colors = [0xe11d38, 0x10b981, 0x2563eb, 0x9333ea];
  const boxColor = isGold ? 0xfbbf24 : colors[Math.floor(Math.random() * colors.length)];
  const ribbonColor = isGold ? 0xffffff : 0xfde047;

  const boxGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness: 0.35,
    metalness: isGold ? 0.55 : 0.15,
    emissive: boxColor,
    emissiveIntensity: isGold ? 0.35 : 0.15
  });
  const box = new THREE.Mesh(boxGeo, boxMat);
  group.add(box);

  const ribMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    emissive: ribbonColor,
    emissiveIntensity: 0.3
  });
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(1.46, 1.46, 0.28), ribMat);
  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.46, 1.46), ribMat);
  group.add(rib1, rib2);

  // Tall glowing sky-beacon so players can spot presents across the 3D world!
  const beamGeo = new THREE.CylinderGeometry(0.18, 0.55, 16, 10, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: isGold ? 0xfde047 : 0xfbbf24,
    transparent: true,
    opacity: isGold ? 0.32 : 0.18,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 8;
  group.add(beam);

  return group;
}

// Helper: Create a 3D Snow-Capped Pine Tree
function createPineTreeMesh(THREE) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.45, 2.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 })
  );
  trunk.position.y = 1.1;
  group.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x0f5132, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });

  const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.2, 8), leafMat);
  c1.position.y = 3.2;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.8, 8), leafMat);
  c2.position.y = 5.0;
  const c3 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 8), snowMat);
  c3.position.y = 6.5;

  group.add(c1, c2, c3);
  return group;
}

// Helper: Create a 3D Winter Boulder / Rock
function createRockMesh(THREE) {
  const geo = new THREE.DodecahedronGeometry(1.45, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(1.2, 0.85, 1.0);
  mesh.position.y = 0.9;
  return mesh;
}

// Helper: Create a 3D Snowman
function createSnowmanMesh(THREE) {
  const group = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), snowMat);
  b1.position.y = 0.85;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), snowMat);
  b2.position.y = 2.05;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), snowMat);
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

// Helper: Create Santa's 3D Sleigh with Elf Driver
function createSleighMesh(THREE) {
  const group = new THREE.Group();

  // Golden runners
  const runnerMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 });
  const rLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 3.6), runnerMat);
  rLeft.position.set(-0.9, 0.15, 0);
  const rRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 3.6), runnerMat);
  rRight.position.set(0.9, 0.15, 0);
  group.add(rLeft, rRight);

  // Sleigh red body
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.75, 3.0), redMat);
  base.position.set(0, 0.75, 0);
  const backRest = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 0.3), redMat);
  backRest.position.set(0, 1.35, 1.35);
  group.add(base, backRest);

  // White fur trim
  const furMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.18, 3.12), furMat);
  trim.position.set(0, 1.15, 0);
  group.add(trim);

  // Little Nisse driver with Santa hat!
  const driverBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.45, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x15803d })
  );
  driverBody.position.set(0, 1.4, 0.35);
  const driverHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfde68a })
  );
  driverHead.position.set(0, 2.05, 0.35);
  const driverHat = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 8), redMat);
  driverHat.position.set(0, 2.55, 0.42);
  driverHat.rotation.x = -0.25;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), furMat);
  pom.position.set(0, 2.95, 0.52);

  // Front golden headlight
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lamp.position.set(0, 1.1, -1.55);

  const headlight = new THREE.PointLight(0xfef08a, 4.5, 22);
  headlight.position.set(0, 1.6, -2.2);

  group.add(driverBody, driverHead, driverHat, pom, lamp, headlight);
  return group;
}

// ============================================================================
// 🛷 SPIL 1: 3D SLÆDE-JAGT (Åben 3D-Vinterverden)
// ============================================================================
export async function start3DSleighWorldGame(stageEl, hud, onFinish) {
  stageEl.innerHTML = `
    <div style="height:100%; display:flex; align-items:center; justify-content:center; color:#fef08a; font-weight:800; font-size:1.1rem;">
      🛷 Indlæser 3D-vinterverden...
    </div>
  `;

  const THREE = await loadThree();

  stageEl.innerHTML = `
    <div id="threeWorldMount" style="position:relative; width:100%; height:100%; overflow:hidden;">
      <canvas id="sleighRadarCanvas" width="136" height="136"
        style="position:absolute; bottom:20px; left:20px; z-index:20; border-radius:50%; border:2px solid rgba(251,191,36,0.65); background:rgba(5,16,11,0.72); box-shadow:0 8px 25px rgba(0,0,0,0.5);">
      </canvas>
      <div style="position:absolute; bottom:22px; left:50%; transform:translateX(-50%); z-index:20; background:rgba(5,16,11,0.68); border:1px solid rgba(255,255,255,0.16); padding:7px 16px; border-radius:999px; font-size:0.8rem; color:#e2e8f0; pointer-events:none; white-space:nowrap;">
        Styr med <strong>WASD</strong> / <strong>Piletaster</strong> • Fang de lysende pakker 🎁 – undgå træer & sten!
      </div>
      <!-- Mobile Touch Steering Controls -->
      <div class="touch-controls-bar" id="sleighTouchBar">
        <button type="button" class="touch-pad-btn" data-touch="left">◀</button>
        <button type="button" class="touch-pad-btn" data-touch="up">⚡ GAS</button>
        <button type="button" class="touch-pad-btn" data-touch="right">▶</button>
      </div>
    </div>
  `;

  const mount = document.getElementById("threeWorldMount");
  const radarCanvas = document.getElementById("sleighRadarCanvas");
  const radarCtx = radarCanvas.getContext("2d");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x091a28);
  scene.fog = new THREE.FogExp2(0x0b2030, 0.0155);

  const camera = new THREE.PerspectiveCamera(62, mount.clientWidth / mount.clientHeight, 0.1, 220);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  mount.insertBefore(renderer.domElement, mount.firstChild);

  // Lighting (Moonlight + Ambient)
  scene.add(new THREE.AmbientLight(0x93c5fd, 0.72));
  const moonLight = new THREE.DirectionalLight(0xe0f2fe, 1.35);
  moonLight.position.set(45, 70, 30);
  scene.add(moonLight);

  // Snowy Ground Plane (180x180 arena)
  const WORLD_RADIUS = 82;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240, 28, 28),
    new THREE.MeshStandardMaterial({ color: 0xe2f0fb, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Glowing Boundary Ring of pine trees around world edge
  const obstacles = [];
  const addObstacle = (mesh, x, z, radius) => {
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    obstacles.push({ mesh, x, z, radius });
  };

  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2;
    const tree = createPineTreeMesh(THREE);
    tree.scale.setScalar(1.3);
    addObstacle(tree, Math.cos(a) * (WORLD_RADIUS + 4), Math.sin(a) * (WORLD_RADIUS + 4), 2.3);
  }

  // Random Trees, Rocks & Snowmen inside the 3D forest
  for (let i = 0; i < 42; i++) {
    let x, z;
    do {
      x = (Math.random() - 0.5) * WORLD_RADIUS * 1.85;
      z = (Math.random() - 0.5) * WORLD_RADIUS * 1.85;
    } while (Math.hypot(x, z) < 11);

    const roll = Math.random();
    if (roll < 0.58) {
      const tree = createPineTreeMesh(THREE);
      const sc = 0.85 + Math.random() * 0.65;
      tree.scale.setScalar(sc);
      addObstacle(tree, x, z, 1.55 * sc);
    } else if (roll < 0.86) {
      const rock = createRockMesh(THREE);
      const sc = 0.8 + Math.random() * 0.65;
      rock.scale.multiplyScalar(sc);
      addObstacle(rock, x, z, 1.55 * sc);
    } else {
      const sm = createSnowmanMesh(THREE);
      addObstacle(sm, x, z, 1.25);
    }
  }

  // Spawn 14 glowing 3D Presents around the world
  const presents = [];
  function spawnPresent(isGold = false) {
    let x, z;
    let tries = 0;
    do {
      x = (Math.random() - 0.5) * WORLD_RADIUS * 1.7;
      z = (Math.random() - 0.5) * WORLD_RADIUS * 1.7;
      tries++;
    } while (
      tries < 40 &&
      obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < o.radius + 3.2)
    );

    const mesh = createPresentMesh(THREE, isGold);
    mesh.position.set(x, 1.1, z);
    scene.add(mesh);
    presents.push({ mesh, x, z, isGold, pts: isGold ? 10 : 5, phase: Math.random() * Math.PI * 2 });
  }

  for (let i = 0; i < 14; i++) {
    spawnPresent(i < 3);
  }

  // 3D Falling Snow Particles
  const snowCount = 500;
  const snowPositions = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 140;
    snowPositions[i * 3 + 1] = Math.random() * 35;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.42, transparent: true, opacity: 0.8 })
  );
  scene.add(snowPoints);

  // Player Sleigh
  const sleigh = createSleighMesh(THREE);
  scene.add(sleigh);

  let sleighX = 0;
  let sleighZ = 0;
  let heading = 0; // radians, 0 = -Z
  let speed = 0.24;
  let score = 0;
  let lives = 3;
  let timeLeft = 55;
  let invulnTimer = 0;
  let shakeTime = 0;
  let finished = false;
  let animId = null;
  let timerId = null;

  const keys = { left: false, right: false, up: false, down: false };

  const onKeyDown = (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.up = true;
    if (e.code === "ArrowDown" || e.code === "KeyS") keys.down = true;
  };
  const onKeyUp = (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.up = false;
    if (e.code === "ArrowDown" || e.code === "KeyS") keys.down = false;
  };
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  // Touch buttons
  const touchBar = document.getElementById("sleighTouchBar");
  touchBar.querySelectorAll("[data-touch]").forEach((btn) => {
    const dir = btn.getAttribute("data-touch");
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); keys[dir] = true; });
    btn.addEventListener("pointerup", () => { keys[dir] = false; });
    btn.addEventListener("pointerleave", () => { keys[dir] = false; });
  });

  const onResize = () => {
    if (!mount || finished) return;
    camera.aspect = mount.clientWidth / mount.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(mount.clientWidth, mount.clientHeight);
  };
  window.addEventListener("resize", onResize);

  const updateHud = () => {
    hud.setLeft(`🎁 Point: ${score}`);
    hud.setCenter("❤️".repeat(Math.max(0, lives)));
    hud.setRight(`⏱️ ${timeLeft}s`);
  };
  updateHud();

  function drawRadar() {
    radarCtx.clearRect(0, 0, 136, 136);
    const cx = 68;
    const cy = 68;
    const scale = 1.15;

    // Crosshairs
    radarCtx.strokeStyle = "rgba(255,255,255,0.12)";
    radarCtx.beginPath();
    radarCtx.arc(cx, cy, 40, 0, Math.PI * 2);
    radarCtx.stroke();

    // Rotate points relative to sleigh heading so "up" on radar = forward!
    const cosH = Math.cos(heading);
    const sinH = Math.sin(heading);

    // Draw nearby obstacles
    radarCtx.fillStyle = "rgba(148, 163, 184, 0.45)";
    for (const o of obstacles) {
      const dx = o.x - sleighX;
      const dz = o.z - sleighZ;
      const rx = dx * cosH - dz * sinH;
      const rz = dx * sinH + dz * cosH;
      const px = cx + rx * scale;
      const py = cy + rz * scale;
      if (Math.hypot(px - cx, py - cy) < 62) {
        radarCtx.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
    }

    // Draw glowing presents
    for (const p of presents) {
      const dx = p.x - sleighX;
      const dz = p.z - sleighZ;
      const rx = dx * cosH - dz * sinH;
      const rz = dx * sinH + dz * cosH;
      const dist = Math.hypot(rx, rz);
      const clampedScale = dist * scale > 58 ? 58 / dist : scale;
      const px = cx + rx * clampedScale;
      const py = cy + rz * clampedScale;

      radarCtx.beginPath();
      radarCtx.arc(px, py, p.isGold ? 4.5 : 3.5, 0, Math.PI * 2);
      radarCtx.fillStyle = p.isGold ? "#fde047" : "#fb7185";
      radarCtx.fill();
    }

    // Player arrow in center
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
    clockTime += 0.016;

    // Steering & Smooth Sleigh Momentum
    const turnRate = 0.042;
    let tilt = 0;
    if (keys.left) {
      heading += turnRate;
      tilt = 0.24;
    }
    if (keys.right) {
      heading -= turnRate;
      tilt = -0.24;
    }

    const targetSpeed = keys.up ? 0.56 : keys.down ? -0.18 : 0.30;
    speed += (targetSpeed - speed) * 0.07;

    sleighX -= Math.sin(heading) * speed;
    sleighZ -= Math.cos(heading) * speed;

    // Keep inside world boundary
    const distFromCenter = Math.hypot(sleighX, sleighZ);
    if (distFromCenter > WORLD_RADIUS) {
      sleighX = (sleighX / distFromCenter) * WORLD_RADIUS;
      sleighZ = (sleighZ / distFromCenter) * WORLD_RADIUS;
    }

    sleigh.position.set(sleighX, 0, sleighZ);
    sleigh.rotation.y = heading;
    sleigh.rotation.z += (tilt - sleigh.rotation.z) * 0.14;

    if (invulnTimer > 0) {
      invulnTimer -= 1;
      sleigh.visible = Math.floor(invulnTimer / 4) % 2 === 0;
    } else {
      sleigh.visible = true;
    }

    // Obstacle collisions (Trees, Rocks, Snowmen)
    for (const o of obstacles) {
      const d = Math.hypot(o.x - sleighX, o.z - sleighZ);
      if (d < o.radius + 1.05) {
        // Push sleigh out of obstacle
        const nx = (sleighX - o.x) / (d || 1);
        const nz = (sleighZ - o.z) / (d || 1);
        sleighX = o.x + nx * (o.radius + 1.45);
        sleighZ = o.z + nz * (o.radius + 1.45);
        speed = -0.18;

        if (invulnTimer <= 0) {
          lives -= 1;
          invulnTimer = 65;
          shakeTime = 18;
          playSound("crash");
          updateHud();
          if (lives <= 0) {
            cleanup();
            onFinish(score);
            return;
          }
        }
      }
    }

    // Present pickups
    for (let i = presents.length - 1; i >= 0; i--) {
      const p = presents[i];
      p.mesh.rotation.y += 0.035;
      p.mesh.position.y = 1.15 + Math.sin(clockTime * 3 + p.phase) * 0.28;

      if (Math.hypot(p.x - sleighX, p.z - sleighZ) < 2.4) {
        score += p.pts;
        playSound(p.isGold ? "suspect" : "coin");
        scene.remove(p.mesh);
        presents.splice(i, 1);
        spawnPresent(Math.random() < 0.25);
        updateHud();
      }
    }

    // Animate 3D snow
    const posArr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      posArr[i * 3 + 1] -= 0.14;
      if (posArr[i * 3 + 1] < 0) {
        posArr[i * 3 + 1] = 32;
        posArr[i * 3] = sleighX + (Math.random() - 0.5) * 90;
        posArr[i * 3 + 2] = sleighZ + (Math.random() - 0.5) * 90;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;

    // 3rd-person Smooth Follow Camera
    const camDist = 9.5;
    const camX = sleighX + Math.sin(heading) * camDist;
    const camZ = sleighZ + Math.cos(heading) * camDist;
    camera.position.x += (camX - camera.position.x) * 0.12;
    camera.position.z += (camZ - camera.position.z) * 0.12;
    camera.position.y += (5.2 - camera.position.y) * 0.12;

    if (shakeTime > 0) {
      shakeTime--;
      camera.position.x += (Math.random() - 0.5) * 0.55;
      camera.position.y += (Math.random() - 0.5) * 0.45;
    }
    camera.lookAt(sleighX - Math.sin(heading) * 6, 1.4, sleighZ - Math.cos(heading) * 6);

    renderer.render(scene, camera);
    drawRadar();
  }

  animId = requestAnimationFrame(animate);
  timerId = setInterval(() => {
    timeLeft -= 1;
    updateHud();
    if (timeLeft <= 0) {
      cleanup();
      onFinish(score);
    }
  }, 1000);

  function cleanup() {
    finished = true;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("resize", onResize);
    if (animId) cancelAnimationFrame(animId);
    if (timerId) clearInterval(timerId);
    renderer.dispose();
  }
  return cleanup;
}

// ============================================================================
// 🎅 SPIL 2: JULE-SURFERS (3D Subway Surfers Jule-Edition!)
// ============================================================================
export async function startChristmasSurfersGame(stageEl, hud, onFinish) {
  stageEl.innerHTML = `
    <div style="height:100%; display:flex; align-items:center; justify-content:center; color:#fef08a; font-weight:800; font-size:1.1rem;">
      🎅 Indlæser 3D Jule-Surfers...
    </div>
  `;

  const THREE = await loadThree();

  stageEl.innerHTML = `
    <div id="surfersMount" style="position:relative; width:100%; height:100%; overflow:hidden; touch-action:none;">
      <div style="position:absolute; bottom:22px; left:50%; transform:translateX(-50%); z-index:20; background:rgba(5,16,11,0.7); border:1px solid rgba(255,255,255,0.16); padding:7px 16px; border-radius:999px; font-size:0.8rem; color:#e2e8f0; pointer-events:none; white-space:nowrap;">
        <strong>← →</strong> Skift spor &nbsp;•&nbsp; <strong>↑ / Mellemrum</strong> Hop &nbsp;•&nbsp; <strong>↓</strong> Duk under bomme &nbsp;•&nbsp; (Swipe på mobil!)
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
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1d2e);
  scene.fog = new THREE.Fog(0x0b1d2e, 28, 108);

  const camera = new THREE.PerspectiveCamera(64, mount.clientWidth / mount.clientHeight, 0.1, 140);
  camera.position.set(0, 5.4, 8.8);
  camera.lookAt(0, 1.8, -14);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  mount.insertBefore(renderer.domElement, mount.firstChild);

  scene.add(new THREE.AmbientLight(0xdbeafe, 0.78));
  const dirLight = new THREE.DirectionalLight(0xfef08a, 1.35);
  dirLight.position.set(16, 35, 18);
  scene.add(dirLight);

  const LANE_X = [-3.4, 0, 3.4];

  // Snowy Ground + 3 Railway Tracks
  const snowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 260),
    new THREE.MeshStandardMaterial({ color: 0xe2f0fb, roughness: 0.9 })
  );
  snowFloor.rotation.x = -Math.PI / 2;
  snowFloor.position.z = -90;
  scene.add(snowFloor);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.35 });
  const trackBedMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 });

  for (const lx of LANE_X) {
    const bed = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 240), trackBedMat);
    bed.rotation.x = -Math.PI / 2;
    bed.position.set(lx, 0.03, -90);
    scene.add(bed);

    const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 240), railMat);
    r1.position.set(lx - 0.9, 0.08, -90);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 240), railMat);
    r2.position.set(lx + 0.9, 0.08, -90);
    scene.add(r1, r2);
  }

  // Scrolling side scenery (Pine Trees & Christmas Lamp Posts!)
  const sceneryProps = [];
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  for (let i = 0; i < 24; i++) {
    const z = -i * 6;
    for (const side of [-1, 1]) {
      const prop = i % 2 === 0 ? createPineTreeMesh(THREE) : (() => {
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 5.2, 6), postMat);
        pole.position.y = 2.6;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), bulbMat);
        lamp.position.y = 5.3;
        g.add(pole, lamp);
        return g;
      })();
      prop.position.set(side * (7.2 + Math.random() * 2.5), 0, z);
      scene.add(prop);
      sceneryProps.push(prop);
    }
  }

  // Player 3D Runner (Nisse with Santa Hat!)
  const player = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xe11d38, roughness: 0.4 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f5132, roughness: 0.7 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.15, 0.55), coatMat);
  torso.position.y = 1.45;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.6), new THREE.MeshStandardMaterial({ color: 0x111827 }));
  belt.position.y = 1.15;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfde68a }));
  head.position.y = 2.35;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 10), coatMat);
  hat.position.set(0, 2.95, 0.12);
  hat.rotation.x = 0.25;
  const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), whiteMat);
  hatPom.position.set(0, 3.38, 0.25);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.85, 0.3), pantsMat);
  legL.position.set(-0.24, 0.45, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.85, 0.3), pantsMat);
  legR.position.set(0.24, 0.45, 0);

  player.add(torso, belt, head, hat, hatPom, legL, legR);
  scene.add(player);

  // Obstacles & Coins arrays
  const surferObstacles = [];
  const coins = [];

  function spawnObstacleRow(zPos) {
    // Pick 1 or 2 lanes to block (always leave at least 1 passable lane!)
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const numBlocks = Math.random() < 0.58 ? 2 : 1;

    for (let i = 0; i < numBlocks; i++) {
      const laneIdx = lanes[i];
      const lx = LANE_X[laneIdx];
      const roll = Math.random();

      if (roll < 0.42) {
        // 🚂 Christmas Express Train (Cannot jump over — switch lanes!)
        const trainGroup = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(2.35, 3.1, 9.5),
          new THREE.MeshStandardMaterial({ color: laneIdx % 2 === 0 ? 0xb91c1c : 0x047857, roughness: 0.35 })
        );
        body.position.y = 1.65;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.25, 9.6), whiteMat);
        roof.position.y = 3.25;
        const frontLight = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), bulbMat);
        frontLight.position.set(0, 1.3, 4.78);
        trainGroup.add(body, roof, frontLight);
        trainGroup.position.set(lx, 0, zPos);
        scene.add(trainGroup);
        surferObstacles.push({ mesh: trainGroup, lane: laneIdx, type: "train", halfLen: 4.8 });
      } else if (roll < 0.72) {
        // ⛄ Low Candy-Cane Fence (JUMP over!)
        const fenceGroup = new THREE.Group();
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 1.15, 0.55),
          new THREE.MeshStandardMaterial({ color: 0xef4444 })
        );
        bar.position.y = 0.6;
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.28, 0.6), whiteMat);
        stripe.position.y = 0.9;
        fenceGroup.add(bar, stripe);
        fenceGroup.position.set(lx, 0, zPos);
        scene.add(fenceGroup);
        surferObstacles.push({ mesh: fenceGroup, lane: laneIdx, type: "low", halfLen: 0.5 });
      } else {
        // ❄️ High Icicle Gate (ROLL / DUCK under!)
        const gateGroup = new THREE.Group();
        const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.35), postMat);
        pillarL.position.set(-1.1, 1.8, 0);
        const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.35), postMat);
        pillarR.position.set(1.1, 1.8, 0);
        const topSign = new THREE.Mesh(
          new THREE.BoxGeometry(2.5, 1.45, 0.45),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0284c7, emissiveIntensity: 0.25 })
        );
        topSign.position.y = 2.65;
        gateGroup.add(pillarL, pillarR, topSign);
        gateGroup.position.set(lx, 0, zPos);
        scene.add(gateGroup);
        surferObstacles.push({ mesh: gateGroup, lane: laneIdx, type: "high", halfLen: 0.5 });
      }
    }

    // Spawn a trail of golden gingerbread coins on the open lane!
    const safeLane = lanes[2];
    const isPresent = Math.random() < 0.28;
    for (let c = 0; c < 4; c++) {
      const cz = zPos - 3 + c * 2.4;
      const coinMesh = isPresent && c === 1
        ? createPresentMesh(THREE, true)
        : new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.45, 0.14, 14),
            new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.6 })
          );
      if (!(isPresent && c === 1)) coinMesh.rotation.x = Math.PI / 2;
      else coinMesh.scale.setScalar(0.65);

      coinMesh.position.set(LANE_X[safeLane], 1.15, cz);
      scene.add(coinMesh);
      coins.push({ mesh: coinMesh, lane: safeLane, pts: isPresent && c === 1 ? 5 : 1 });
    }
  }

  for (let z = -34; z >= -124; z -= 22) {
    spawnObstacleRow(z);
  }

  let currentLane = 1; // 0, 1, 2
  let playerX = 0;
  let playerY = 0;
  let playerVy = 0;
  let rollTimer = 0;
  let runSpeed = 0.52;
  let distance = 0;
  let bonusPoints = 0;
  let shieldActive = true; // 1 extra Christmas Shield hit!
  let invulnFrames = 0;
  let finished = false;
  let animId = null;

  const totalScore = () => Math.floor(distance / 4) + bonusPoints;

  const updateHud = () => {
    hud.setLeft(`🎅 Score: ${totalScore()}`);
    hud.setCenter(shieldActive ? "🛡️ Jule-Skjold Klar" : "⚠️ Pas på!");
    hud.setRight(`⚡ Fart: ${(runSpeed * 100).toFixed(0)} km/t`);
  };
  updateHud();

  function moveLeft() {
    if (finished) return;
    if (currentLane > 0) {
      currentLane -= 1;
      playSound("slide");
    }
  }
  function moveRight() {
    if (finished) return;
    if (currentLane < 2) {
      currentLane += 1;
      playSound("slide");
    }
  }
  function doJump() {
    if (finished) return;
    if (playerY <= 0.05) {
      playerVy = 0.42;
      rollTimer = 0;
      playSound("jump");
    }
  }
  function doRoll() {
    if (finished) return;
    rollTimer = 34;
    if (playerY > 0.1) playerVy = -0.35; // Fast slam down
    playSound("pop");
  }

  const onKeyDown = (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "ArrowLeft" || e.code === "KeyA") moveLeft();
    if (e.code === "ArrowRight" || e.code === "KeyD") moveRight();
    if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "Space") doJump();
    if (e.code === "ArrowDown" || e.code === "KeyS") doRoll();
  };
  window.addEventListener("keydown", onKeyDown);

  // Swipe controls for mobile!
  let touchStartX = 0;
  let touchStartY = 0;
  const onPointerDown = (e) => {
    if (e.target.closest("button")) return;
    touchStartX = e.clientX;
    touchStartY = e.clientY;
  };
  const onPointerUp = (e) => {
    if (e.target.closest("button")) return;
    const dx = e.clientX - touchStartX;
    const dy = e.clientY - touchStartY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) moveRight();
      else moveLeft();
    } else {
      if (dy < 0) doJump();
      else doRoll();
    }
  };
  mount.addEventListener("pointerdown", onPointerDown);
  mount.addEventListener("pointerup", onPointerUp);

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

    runSpeed = Math.min(1.05, runSpeed + 0.00018);
    distance += runSpeed;
    spawnDistAccum += runSpeed;
    runAnimT += runSpeed * 0.45;

    if (spawnDistAccum > 21) {
      spawnDistAccum = 0;
      spawnObstacleRow(-115);
    }

    // Smooth lane transition & camera banking
    const targetX = LANE_X[currentLane];
    playerX += (targetX - playerX) * 0.22;
    camera.position.x += (playerX * 0.42 - camera.position.x) * 0.1;

    // Jump gravity
    playerY += playerVy;
    if (playerY > 0) {
      playerVy -= 0.024;
    } else {
      playerY = 0;
      playerVy = 0;
    }

    // Roll squash
    if (rollTimer > 0) {
      rollTimer--;
      player.scale.y += (0.48 - player.scale.y) * 0.35;
    } else {
      player.scale.y += (1.0 - player.scale.y) * 0.25;
    }

    // Running leg animation
    legL.rotation.x = Math.sin(runAnimT) * 0.7;
    legR.rotation.x = -Math.sin(runAnimT) * 0.7;

    player.position.set(playerX, playerY, 0);

    if (invulnFrames > 0) {
      invulnFrames--;
      player.visible = Math.floor(invulnFrames / 3) % 2 === 0;
    } else {
      player.visible = true;
    }

    // Scroll side scenery
    for (const p of sceneryProps) {
      p.position.z += runSpeed;
      if (p.position.z > 14) p.position.z -= 144;
    }

    // Scroll & check Coins
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.mesh.position.z += runSpeed;
      c.mesh.rotation.y += 0.08;

      if (
        Math.abs(c.mesh.position.z) < 1.1 &&
        Math.abs(c.mesh.position.x - playerX) < 1.15 &&
        Math.abs(c.mesh.position.y - (playerY + 1.1)) < 1.6
      ) {
        bonusPoints += c.pts;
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

    // Scroll & check Obstacles
    for (let i = surferObstacles.length - 1; i >= 0; i--) {
      const ob = surferObstacles[i];
      ob.mesh.position.z += runSpeed;

      const zHit = Math.abs(ob.mesh.position.z) < ob.halfLen + 0.45;
      const xHit = Math.abs(ob.mesh.position.x - playerX) < 1.1;

      if (zHit && xHit && invulnFrames <= 0) {
        let crashed = false;
        if (ob.type === "train") crashed = true;
        else if (ob.type === "low" && playerY < 1.05) crashed = true;
        else if (ob.type === "high" && rollTimer <= 0) crashed = true;

        if (crashed) {
          playSound("crash");
          if (shieldActive) {
            shieldActive = false;
            invulnFrames = 55;
            scene.remove(ob.mesh);
            surferObstacles.splice(i, 1);
            updateHud();
            continue;
          } else {
            cleanup();
            onFinish(totalScore());
            return;
          }
        }
      }

      if (ob.mesh.position.z > 16) {
        scene.remove(ob.mesh);
        surferObstacles.splice(i, 1);
      }
    }

    if (Math.floor(distance) % 4 === 0) updateHud();
    renderer.render(scene, camera);
  }

  animId = requestAnimationFrame(animate);

  function cleanup() {
    finished = true;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", onResize);
    if (animId) cancelAnimationFrame(animId);
    renderer.dispose();
  }
  return cleanup;
}

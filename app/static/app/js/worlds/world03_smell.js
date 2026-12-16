// World 03: The Smelling Butterfly
// A butterfly rests on a flower with its wings folded up. When the (simulated) MQ-2 gas sensor
// detects gas, a gas cloud drifts in, a red alarm light pulses and the butterfly flaps its wings
// (in the real model, a motor does the flapping and a buzzer sounds).
// Everything is built in code (no image files), so it loads fast.
function createSmellWorld(canvas) {
  if (!canvas || typeof THREE === "undefined") {
    console.error("createSmellWorld: canvas or THREE missing");
    return { update: function () {} };
  }

  const T = THREE;
  const R = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.setClearColor(0x07160e, 1);
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.3;

  const sc = new T.Scene();
  sc.fog = new T.Fog(0x07160e, 9, 26);
  const cam = new T.PerspectiveCamera(45, 1, 0.1, 60);

  // ---------- lights ----------
  sc.add(new T.HemisphereLight(0xcfe6d2, 0x14210f, 0.6));
  const sun = new T.DirectionalLight(0xfff0d0, 1.0);
  sun.position.set(4, 8, 5);
  sc.add(sun);
  const backLight = new T.DirectionalLight(0xa8d0b0, 0.3);
  backLight.position.set(-5, 4, -6);
  sc.add(backLight);
  const alarm = new T.PointLight(0xff3b30, 0, 10);          // red alarm glow, only on while gas is detected
  alarm.position.set(1.5, 2.2, 2.5);
  sc.add(alarm);

  // small deterministic random generator so the scene looks the same on every load
  let seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  // ---------- ground + contact shadow ----------
  const GROUND_Y = -1.7;
  function mossTexture() {
    const S = 128, c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d");
    g.fillStyle = "#0f2616";
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1200; i++) {
      const x = rnd() * S, y = rnd() * S, r = 0.4 + rnd() * 1.0, l = rnd();
      g.fillStyle = l < 0.5 ? "rgba(34,72,36,0.5)" : (l < 0.8 ? "rgba(5,16,9,0.6)" : "rgba(66,92,44,0.22)");
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        g.beginPath(); g.arc(x + dx * S, y + dy * S, r, 0, Math.PI * 2); g.fill();
      }
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(26, 26);
    return t;
  }
  const ground = new T.Mesh(
    new T.CircleGeometry(40, 64),
    new T.MeshStandardMaterial({ map: mossTexture(), color: 0xa5b4a5, roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND_Y;
  sc.add(ground);

  function softTexture(rgb, peak) {                          // round soft blob (shadow / gas puffs)
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, "rgba(" + rgb + "," + peak + ")");
    gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }
  const blob = new T.Mesh(
    new T.PlaneGeometry(2.2, 2.2),
    new T.MeshBasicMaterial({ map: softTexture("0,0,0", 0.7), transparent: true, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = GROUND_Y + 0.01;
  sc.add(blob);

  const plant = new T.Group();
  plant.position.y = GROUND_Y;
  sc.add(plant);

  // ---------- flower on a stem ----------
  const STEM_H = 1.5;
  const greenMat = new T.MeshStandardMaterial({ color: 0x2f5a24, roughness: 0.7 });
  const stem = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, STEM_H, 8), greenMat);
  stem.position.y = STEM_H / 2;
  plant.add(stem);

  function makeLeaf(L, W) {
    const geo = new T.PlaneGeometry(1, 1, 2, 10);
    const p = geo.attributes.position, cols = new Float32Array(p.count * 3);
    const cEdge = new T.Color(0x18400f), cMid = new T.Color(0x3b7a26), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, t = p.getY(i) + 0.5;
      const w = W * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.7);
      const arch = L * (0.7 * t - 0.8 * t * t);
      const fold = 0.08 * (1 - Math.abs(u)) * Math.sin(Math.PI * t);
      p.setXYZ(i, u * w, arch + fold, t * L);
      const m = 1 - Math.abs(u);
      c.copy(cEdge).lerp(cMid, m * m * 0.9);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new T.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.6 }));
  }
  [[0.35, 40, 1.15], [0.75, 205, 1.0], [0.15, 300, 1.3]].forEach(function (d) {
    const leaf = makeLeaf(d[2], 0.24);
    leaf.position.set(0, d[0], 0);
    leaf.rotation.y = d[1] * Math.PI / 180;
    plant.add(leaf);
  });
  // two more leaves lying on the ground
  [[110, 1.5], [250, 1.3]].forEach(function (d) {
    const leaf = makeLeaf(d[1], 0.3);
    leaf.position.set(0, 0.05, 0);
    leaf.rotation.y = d[0] * Math.PI / 180;
    plant.add(leaf);
  });

  const HEAD_Y = STEM_H + 0.05;
  const centre = new T.Mesh(new T.SphereGeometry(0.2, 16, 10), new T.MeshStandardMaterial({ color: 0xc88f1a, roughness: 0.8 }));
  centre.scale.y = 0.6;
  centre.position.y = HEAD_Y;
  plant.add(centre);
  const petalGeo = new T.SphereGeometry(1, 12, 8);
  const petalMats = [0xe8679b, 0xf08ab4].map(function (c) { return new T.MeshStandardMaterial({ color: c, roughness: 0.6 }); });
  for (let i = 0; i < 12; i++) {
    const pivot = new T.Group();
    pivot.position.y = HEAD_Y - 0.02;
    pivot.rotation.y = i * Math.PI * 2 / 12;
    const petal = new T.Mesh(petalGeo, petalMats[i % 2]);
    petal.scale.set(0.14, 0.035, 0.44);
    petal.position.z = 0.5;
    petal.rotation.x = 0.1;                                  // outer end droops slightly
    pivot.add(petal);
    plant.add(pivot);
  }

  // ---------- butterfly (faces +Z, wings flap around the body axis) ----------
  const bf = new T.Group();
  const BASE_Y = HEAD_Y + 0.2;
  bf.position.set(0, BASE_Y, 0);
  plant.add(bf);

  const bodyMat = new T.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.6 });
  const thorax = new T.Mesh(new T.SphereGeometry(0.13, 14, 10), bodyMat);
  thorax.scale.set(1, 1, 1.4); thorax.position.z = 0.05;
  const head = new T.Mesh(new T.SphereGeometry(0.09, 12, 10), bodyMat);
  head.position.set(0, 0.02, 0.3);
  const abdomen = new T.Mesh(new T.SphereGeometry(0.1, 12, 10), bodyMat);
  abdomen.scale.set(1, 1, 3.4); abdomen.position.set(0, -0.03, -0.45);
  bf.add(thorax, head, abdomen);
  [-1, 1].forEach(function (sd) {
    const curve = new T.QuadraticBezierCurve3(
      new T.Vector3(sd * 0.035, 0.07, 0.36),
      new T.Vector3(sd * 0.1, 0.32, 0.62),
      new T.Vector3(sd * 0.24, 0.42, 0.74));
    bf.add(new T.Mesh(new T.TubeGeometry(curve, 12, 0.011, 5, false), bodyMat));
    const club = new T.Mesh(new T.SphereGeometry(0.026, 8, 6), bodyMat);
    club.position.copy(curve.getPoint(1));
    bf.add(club);
  });

  // wing outlines (right wing, x = outward, y = toward the head)
  const foreShape = new T.Shape();
  foreShape.moveTo(0.05, 0.05);
  foreShape.bezierCurveTo(0.2, 0.9, 0.9, 1.5, 1.7, 1.25);
  foreShape.bezierCurveTo(1.98, 1.05, 1.78, 0.55, 1.2, 0.35);
  foreShape.bezierCurveTo(0.8, 0.2, 0.4, 0.05, 0.05, 0.05);
  const hindShape = new T.Shape();
  hindShape.moveTo(0.05, 0.0);
  hindShape.bezierCurveTo(0.7, 0.18, 1.35, -0.02, 1.32, -0.65);
  hindShape.bezierCurveTo(1.27, -1.15, 0.6, -1.12, 0.05, -0.2);
  hindShape.lineTo(0.05, 0.0);

  // monarch-style pattern painted on a canvas that is mapped onto the wing outline
  function makeWing(shape) {
    const pts = shape.getPoints(40);
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, cx = 0, cy = 0;
    pts.forEach(function (p) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      cx += p.x / pts.length; cy += p.y / pts.length;
    });
    const w = maxX - minX, h = maxY - minY, W = 256, H = 256;
    const toC = function (x, y) { return [(x - minX) / w * W, (1 - (y - minY) / h) * H]; };
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    g.fillStyle = "#120c08";                                  // black border colour
    g.fillRect(0, 0, W, H);
    function poly(k) {                                        // outline shrunk toward its centre
      g.beginPath();
      pts.forEach(function (p, i) {
        const q = toC(cx + (p.x - cx) * k, cy + (p.y - cy) * k);
        if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]);
      });
      g.closePath();
    }
    const hinge = toC(0.05, 0.05);
    g.save();
    poly(0.88); g.clip();
    const gr = g.createRadialGradient(hinge[0], hinge[1], 5, hinge[0], hinge[1], W * 0.95);
    gr.addColorStop(0, "#f7ad24");
    gr.addColorStop(1, "#d4560b");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(18,12,8,0.85)"; g.lineWidth = 2.2;   // veins
    for (let i = 4; i < pts.length - 2; i += 9) {
      const q = toC(pts[i].x, pts[i].y);
      g.beginPath(); g.moveTo(hinge[0], hinge[1]); g.lineTo(q[0], q[1]); g.stroke();
    }
    g.restore();
    g.fillStyle = "rgba(255,250,235,0.95)";                    // white dots along the border
    for (let i = 0; i < pts.length; i += 2) {
      const q = toC(cx + (pts[i].x - cx) * 0.95, cy + (pts[i].y - cy) * 0.95);
      g.beginPath(); g.arc(q[0], q[1], 3, 0, Math.PI * 2); g.fill();
    }
    const geo = new T.ShapeGeometry(shape, 24);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - minX) / w, (pos.getY(i) - minY) / h);
    uv.needsUpdate = true;
    return new T.Mesh(geo, new T.MeshStandardMaterial({ map: new T.CanvasTexture(c), side: T.DoubleSide, roughness: 0.7 }));
  }
  const foreMesh = makeWing(foreShape), hindMesh = makeWing(hindShape);

  // pivot (flaps) -> mirror (left/right) -> flat (lays the wing in the horizontal plane) -> meshes
  function makeWingSide(sign) {
    const pivot = new T.Group();
    pivot.position.set(sign * 0.07, 0.02, 0.02);
    const mirror = new T.Group();
    mirror.scale.set(sign * 0.8, 0.8, 0.8);
    const flat = new T.Group();
    flat.rotation.x = Math.PI / 2;
    flat.add(sign > 0 ? foreMesh : foreMesh.clone(), sign > 0 ? hindMesh : hindMesh.clone());
    mirror.add(flat);
    pivot.add(mirror);
    bf.add(pivot);
    return pivot;
  }
  const wingR = makeWingSide(1), wingL = makeWingSide(-1);

  // ---------- gas cloud ----------
  const N = 70;
  const gx = new Float32Array(N), gy = new Float32Array(N), gz = new Float32Array(N), gs = new Float32Array(N), gp = new Float32Array(N);
  const gasPos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    gx[i] = (rnd() - 0.5) * 5; gz[i] = (rnd() - 0.4) * 4; gy[i] = rnd() * 4;
    gs[i] = 0.25 + rnd() * 0.45; gp[i] = rnd() * 6.28;
  }
  const gasGeo = new T.BufferGeometry();
  gasGeo.setAttribute("position", new T.BufferAttribute(gasPos, 3));
  const gasMat = new T.PointsMaterial({
    map: softTexture("214,196,110", 0.9), size: 0.7, transparent: true, opacity: 0,
    depthWrite: false, color: 0xffffff
  });
  const gas = new T.Points(gasGeo, gasMat);
  gas.frustumCulled = false;
  plant.add(gas);

  // ---------- camera controls ----------
  let yaw = 0.35, pitch = 0.32, drag = false, lx, ly, dist = 5.8;
  canvas.addEventListener("pointerdown", e => {
    drag = true; lx = e.clientX; ly = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener("pointermove", e => {
    if (!drag) return;
    yaw -= (e.clientX - lx) * 0.008;
    pitch = Math.max(0.12, Math.min(1.25, pitch + (e.clientY - ly) * 0.005));
    lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener("pointerup", () => drag = false);
  canvas.addEventListener("pointercancel", () => drag = false);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h) {
      R.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      dist = 5.8 / Math.pow(Math.min(1, cam.aspect), 0.7);   // pull back on tall/narrow (phone) screens
    }
  }
  resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);

  const LOOK_Y = -0.1;
  const REST_ANGLE = 1.25;        // wings folded up (radians above horizontal)
  const FLAP_MID = 0.45, FLAP_AMP = 0.9;   // flapping sweeps from about -0.45 (down) to 1.35 (up)
  let act = 0, lvl = 0, phase = 0;         // act: 0 = resting, 1 = flapping

  return {
    update: function (s, t, dt) {
      dt = dt || 0.016;
      // Sensor: s.lotusOpen === true means "gas detected -> alarm on -> butterfly flaps"
      const on = s && s.lotusOpen ? 1 : 0;
      const level = Math.min(1, Math.max(0, (s && s.level) || 0));
      act += (on - act) * Math.min(1, dt * 5);
      lvl += (level - lvl) * Math.min(1, dt * 4);

      // flapping: stronger gas -> faster wing beats (about 3 to 8 beats per second)
      phase += dt * Math.PI * 2 * (3 + 5 * Math.min(1, lvl / 0.9));
      const flap = FLAP_MID + FLAP_AMP * Math.sin(phase);
      const rest = REST_ANGLE + Math.sin(t * 0.8) * 0.03;
      const ang = rest + (flap - rest) * act;
      wingR.rotation.z = ang;
      wingL.rotation.z = -ang;

      // body lifts a little and bobs with the wing beats
      bf.position.y = BASE_Y + act * (0.14 + 0.05 * Math.sin(phase + 1.3));
      bf.rotation.x = Math.sin(phase) * 0.05 * act;

      // gas cloud drifts upward and fades in/out
      const p = gasGeo.attributes.position.array;
      for (let i = 0; i < N; i++) {
        gy[i] += gs[i] * dt;
        if (gy[i] > 4.2) { gy[i] = 0; gx[i] = (rnd() - 0.5) * 5; gz[i] = (rnd() - 0.4) * 4; }
        p[i * 3] = gx[i] + Math.sin(t * 0.7 + gp[i]) * 0.35;
        p[i * 3 + 1] = gy[i];
        p[i * 3 + 2] = gz[i] + Math.cos(t * 0.5 + gp[i]) * 0.3;
      }
      gasGeo.attributes.position.needsUpdate = true;
      gasMat.opacity = 0.4 * act;

      // pulsing red alarm glow
      alarm.intensity = act * (0.9 + 0.8 * Math.sin(t * 9));

      plant.rotation.y = Math.sin(t * 0.3) * 0.03;
      if (!drag) yaw += dt * 0.05;
      cam.position.set(
        Math.sin(yaw) * dist * Math.cos(pitch),
        Math.sin(pitch) * dist + LOOK_Y,
        Math.cos(yaw) * dist * Math.cos(pitch)
      );
      cam.lookAt(0, LOOK_Y, 0);
      R.render(sc, cam);
    }
  };
}

window.createSmellWorld = createSmellWorld;

window.WORLD_STAGES = [
  { icon: "💨", name: "Gas", text: "Gas or smoke drifts in the air near the sensor." },
  { icon: "📡", name: "MQ-2 Sensor", text: "The sensor's heated element changes its resistance when gas is present." },
  { icon: "🧠", name: "Arduino", text: "Arduino reads the analog value on A0 and checks it against a limit." },
  { icon: "🔔", name: "Buzzer", text: "If the value is too high, the buzzer sounds the gas alarm." },
  { icon: "⚙️", name: "Motor + TIP120", text: "The transistor switches the 6V motor on (the 1N4007 diode protects it)." },
  { icon: "🦋", name: "Butterfly Flaps", text: "The motor flaps the butterfly's wings to show that gas was smelled." }
];
// World 02: Pitcher Plant (Nepenthes style) - realistic version
// Everything is built in code (no image files, so it loads fast):
//  - waxy pitcher body with mottled red/yellow-green skin and a darker inside wall
//  - ribbed red + cream "peristome" (the slippery rim) and a domed lid hinged at the back
//  - two front ribs, a curling tendril attached to the lid, a rosette of arching leaves
//  - digestive fluid inside (rises and turns murky when the plant "tastes" food)
//  - soft contact shadow, fog, and three-point lighting
function createTasteWorld(canvas) {
  if (!canvas || typeof THREE === "undefined") {
    console.error("createTasteWorld: canvas or THREE missing");
    return { update: function () {} };
  }

  const T = THREE;
  const R = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.setClearColor(0x07160e, 1);
  R.toneMapping = T.ACESFilmicToneMapping;      // softer, more natural highlights
  R.toneMappingExposure = 1.3;

  const sc = new T.Scene();
  sc.fog = new T.Fog(0x07160e, 9, 26);
  const cam = new T.PerspectiveCamera(45, 1, 0.1, 60);

  // ---------- lights ----------
  sc.add(new T.HemisphereLight(0xcfe6d2, 0x14210f, 0.55));
  const sun = new T.DirectionalLight(0xfff0d0, 1.0);
  sun.position.set(4, 8, 5);
  sc.add(sun);
  const backLight = new T.DirectionalLight(0xa8d0b0, 0.3);
  backLight.position.set(-5, 4, -6);
  sc.add(backLight);

  // small deterministic random generator so the plant looks the same on every load
  let seed = 7;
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
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {   // wrapped: tiles seamlessly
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

  function blobTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, "rgba(0,0,0,0.7)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }
  const blob = new T.Mesh(
    new T.PlaneGeometry(2.8, 2.8),
    new T.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = GROUND_Y + 0.01;
  sc.add(blob);

  const plant = new T.Group();
  plant.position.y = GROUND_Y;
  sc.add(plant);

  // ---------- pitcher body ----------
  // Smooth profile (radius, height): bulbous base -> narrow waist -> flared mouth
  const MOUTH_Y = 2.28, MOUTH_R = 0.5;
  const pts = new T.SplineCurve([
    new T.Vector2(0.001, 0.0),
    new T.Vector2(0.30, 0.02),
    new T.Vector2(0.52, 0.22),
    new T.Vector2(0.64, 0.58),
    new T.Vector2(0.62, 0.98),
    new T.Vector2(0.50, 1.38),
    new T.Vector2(0.42, 1.72),
    new T.Vector2(0.43, 2.02),
    new T.Vector2(MOUTH_R, MOUTH_Y)
  ]).getPoints(60).map(function (p) { return new T.Vector2(Math.max(p.x, 0.001), p.y); });

  function radiusAt(y) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (y >= a.y && y <= b.y) return a.x + (b.x - a.x) * ((y - a.y) / Math.max(1e-6, b.y - a.y));
    }
    return MOUTH_R;
  }

  // natural skin texture (canvas top = top of the pitcher)
  function soft(g, x, y, rx, ry, rot, rgb, alpha) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, "rgba(" + rgb + "," + alpha + ")");
    gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore();
  }
  function bodyTexture() {
    const W = 512, H = 512;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0.00, "#587a32");
    grad.addColorStop(0.30, "#8ea646");
    grad.addColorStop(0.70, "#9a9038");
    grad.addColorStop(1.00, "#6e5c26");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    for (let d = -1; d <= 1; d++) {                          // everything is drawn wrapped so the seam is invisible
      soft(g, W * 0.28 + d * W, H * 0.62, W * 0.26, H * 0.40, 0, "130,40,26", 0.8);    // red-brown "sun side" flush
      soft(g, W * 0.78 + d * W, H * 0.80, W * 0.18, H * 0.22, 0, "120,45,28", 0.30);
    }
    for (let i = 0; i < 90; i++) {                           // soft blotches
      const x = rnd() * W, y = H * (0.10 + 0.90 * Math.sqrt(rnd()));
      for (let d = -1; d <= 1; d++)
        soft(g, x + d * W, y, 6 + rnd() * 20, 4 + rnd() * 12, rnd() * 3, "128,36,28", (0.14 + rnd() * 0.22).toFixed(2));
    }
    for (let i = 0; i < 900; i++) {                          // fine speckles
      const x = rnd() * W, y = H * (0.05 + 0.95 * Math.sqrt(rnd())), r = 0.8 + rnd() * 1.8;
      g.fillStyle = "rgba(92,26,18," + (0.22 + rnd() * 0.3).toFixed(2) + ")";
      for (let d = -1; d <= 1; d++) { g.beginPath(); g.arc(x + d * W, y, r, 0, Math.PI * 2); g.fill(); }
    }
    return new T.CanvasTexture(c);
  }

  const bodyGeo = new T.LatheGeometry(pts, 48);
  const outerMat = new T.MeshStandardMaterial({
    map: bodyTexture(), roughness: 0.55, metalness: 0.0,
    emissive: 0x6a3d0c, emissiveIntensity: 0
  });
  const outer = new T.Mesh(bodyGeo, outerMat);
  plant.add(outer);

  // darker inner wall (seen through the mouth)
  const inner = new T.Mesh(bodyGeo, new T.MeshStandardMaterial({ color: 0x4a6622, side: T.BackSide, roughness: 0.7 }));
  inner.scale.set(0.94, 1, 0.94);
  plant.add(inner);

  // two front ribs ("wings")
  const ribMat = new T.MeshStandardMaterial({ color: 0x9aa545, roughness: 0.6 });
  function ribCurve(angle) {
    const v = [];
    for (let i = 0; i <= 14; i++) {
      const y = 0.18 + (MOUTH_Y - 0.45 - 0.18) * (i / 14);
      const r = radiusAt(y) - 0.004;
      v.push(new T.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r));
    }
    return new T.CatmullRomCurve3(v);
  }
  [-0.32, 0.32].forEach(function (a) {
    plant.add(new T.Mesh(new T.TubeGeometry(ribCurve(a), 40, 0.026, 6, false), ribMat));
  });

  // ---------- peristome: ribbed red/cream rim ----------
  const PER_R = MOUTH_R + 0.035, PER_T = 0.075, STRIPES = 40;
  const perGeo = new T.TorusGeometry(PER_R, PER_T, 10, STRIPES * 4);
  (function () {
    const p = perGeo.attributes.position, n = p.count, cols = new Float32Array(n * 3);
    const red = new T.Color(0x70171a), cream = new T.Color(0x8f8450), c = new T.Color();
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const u = Math.atan2(y, x);
      const cx = Math.cos(u) * PER_R, cy = Math.sin(u) * PER_R;
      const k = 1 + 0.10 * Math.cos(u * 80);                 // fine radial ribs
      p.setXYZ(i, cx + (x - cx) * k, cy + (y - cy) * k, z * 0.6);   // flattened tube
      c.copy(Math.floor(((u + Math.PI) / (2 * Math.PI)) * STRIPES) % 2 ? red : cream);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    perGeo.setAttribute("color", new T.BufferAttribute(cols, 3));
    perGeo.computeVertexNormals();
  })();
  const peristome = new T.Mesh(perGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }));
  peristome.rotation.x = Math.PI / 2;
  peristome.position.y = MOUTH_Y;
  plant.add(peristome);

  // ---------- lid (operculum) ----------
  // rotation.x = 0 -> lid lies on the rim (CLOSED); LID_OPEN -> propped up and back (OPEN).
  const LID_R = 0.58, LID_H = 0.12;
  const LID_OPEN = -1.75;                                   // radians, ~100 degrees
  const HINGE_Y = MOUTH_Y + 0.07;
  const lidRs = (LID_R * LID_R + LID_H * LID_H) / (2 * LID_H);
  const lidTheta = Math.asin(LID_R / lidRs);
  const lidGeo = new T.SphereGeometry(lidRs, 40, 6, 0, Math.PI * 2, 0, lidTheta);   // shallow dome
  lidGeo.translate(0, -lidRs * Math.cos(lidTheta), 0);                               // rim at y=0
  (function () {
    const p = lidGeo.attributes.position, cols = new Float32Array(p.count * 3);
    const mid = new T.Color(0x365c24), edge = new T.Color(0x66231a), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const d = Math.sqrt(p.getX(i) * p.getX(i) + p.getZ(i) * p.getZ(i)) / LID_R;
      const m = Math.min(1, Math.max(0, (d - 0.45) / 0.55));
      c.copy(mid).lerp(edge, m * m);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    lidGeo.setAttribute("color", new T.BufferAttribute(cols, 3));
  })();
  const lidGroup = new T.Group();                           // this group is the hinge
  lidGroup.position.set(0, HINGE_Y, -LID_R);
  plant.add(lidGroup);
  const lid = new T.Mesh(lidGeo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.65 }));
  lid.position.z = LID_R;                                   // lid centre over the mouth, hinge at its back edge
  lidGroup.add(lid);

  // ---------- digestive fluid ----------
  const FLUID_LOW = 1.35, FLUID_HIGH = 1.6;
  const clearC = new T.Color(0x9aa83c), murkyC = new T.Color(0x6a5a1e);
  const fluidMat = new T.MeshStandardMaterial({
    color: clearC, transparent: true, opacity: 0.92, roughness: 0.15, metalness: 0.05,
    emissive: 0x2a3408, emissiveIntensity: 0.15
  });
  const fluid = new T.Mesh(new T.CircleGeometry(1, 40), fluidMat);
  fluid.rotation.x = -Math.PI / 2;
  plant.add(fluid);

  // ---------- crown, tendril and leaves ----------
  const CROWN = new T.Vector3(0, 0, -1.15);
  const greenMat = new T.MeshStandardMaterial({ color: 0x2f5a24, roughness: 0.7 });

  const crown = new T.Mesh(new T.SphereGeometry(0.12, 14, 10), greenMat);
  crown.scale.y = 0.7;
  crown.position.set(CROWN.x, 0.1, CROWN.z);
  plant.add(crown);

  // tendril: rises from the crown, wiggles, and attaches to the lid hinge
  const tendril = new T.CatmullRomCurve3([
    new T.Vector3(0.00, 0.12, -1.12),
    new T.Vector3(0.10, 0.70, -1.02),
    new T.Vector3(-0.12, 1.25, -0.95),
    new T.Vector3(0.14, 1.80, -0.82),
    new T.Vector3(0.00, 2.25, -0.66),
    new T.Vector3(0.00, HINGE_Y, -LID_R)
  ]);
  plant.add(new T.Mesh(new T.TubeGeometry(tendril, 60, 0.028, 6, false), greenMat));
  const junction = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), greenMat);
  junction.position.set(0, HINGE_Y, -LID_R);
  plant.add(junction);

  function makeLeaf(L, W) {
    const geo = new T.PlaneGeometry(1, 1, 2, 12);
    const p = geo.attributes.position, cols = new Float32Array(p.count * 3);
    const cEdge = new T.Color(0x18400f), cMid = new T.Color(0x3b7a26), c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2;                              // -1 .. 1 across the blade
      const t = p.getY(i) + 0.5;                            // 0 .. 1 along the blade
      const w = W * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.7);
      const arch = L * (0.9 * t - 0.75 * t * t);
      const fold = 0.12 * (1 - Math.abs(u)) * Math.sin(Math.PI * t);   // V-shaped midrib
      p.setXYZ(i, u * w, 0.1 + arch + fold, t * L);
      const m = 1 - Math.abs(u);
      c.copy(cEdge).lerp(cMid, m * m * 0.9);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    geo.setAttribute("color", new T.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.6 }));
  }
  // leaves fan out to the sides and back so none of them pass through the pitcher
  [72, 108, 144, 180, 216, 252, 288].forEach(function (deg) {
    const leaf = makeLeaf(1.7 + rnd() * 0.6, 0.36 + rnd() * 0.1);
    leaf.position.set(CROWN.x, 0.06, CROWN.z);
    leaf.rotation.y = (deg + (rnd() - 0.5) * 16) * Math.PI / 180;
    plant.add(leaf);
  });

  // ---------- camera controls ----------
  let yaw = 0.5, pitch = 0.3, drag = false, lx, ly, dist = 6.2;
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

  // Keep the renderer matched to the canvas (same approach as the lotus world)
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h) {
      R.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      dist = 6.2 / Math.pow(Math.min(1, cam.aspect), 0.7);     // pull back on tall/narrow (phone) screens
    }
  }
  resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);

  const LOOK_Y = 0.15;   // middle of the plant (ground -1.7 .. open lid top ~1.9)
  let closed = 0;        // 0 = fully open, 1 = fully closed

  return {
    update: function (s, t, dt) {
      dt = dt || 0.016;
      // Sensor quirk: in taste mode s.lotusOpen === true means "tasted something -> pitcher CLOSED"
      const target = s && s.lotusOpen ? 1 : 0;
      closed += (target - closed) * Math.min(1, dt * 2.5);

      // Lid: flat on the rim when closed, propped open (with a tiny flutter) when not
      lidGroup.rotation.x = LID_OPEN * (1 - closed) + Math.sin(t * 1.3) * 0.012 * (1 - closed);

      // Fluid rises and gets murky while digesting
      const lvl = FLUID_LOW + (FLUID_HIGH - FLUID_LOW) * closed;
      const fr = radiusAt(lvl) * 0.94 * 0.985;
      fluid.position.y = lvl + Math.sin(t * 2.2) * 0.004 * (0.3 + closed);
      fluid.scale.set(fr, fr, 1);
      fluidMat.color.copy(clearC).lerp(murkyC, closed);

      // Subtle glow of the body while digesting
      outerMat.emissiveIntensity = 0.22 * closed;

      // Idle sway
      plant.rotation.y = Math.sin(t * 0.3) * 0.04;

      if (!drag) yaw += dt * 0.06;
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

window.createTasteWorld = createTasteWorld;

window.WORLD_STAGES = [
  { icon: "🥤", name: "Liquid", text: "A liquid is placed near the pH probe." },
  { icon: "🧪", name: "pH Probe", text: "The probe turns chemistry into a voltage." },
  { icon: "📟", name: "pH Module", text: "The module amplifies the signal for the Arduino." },
  { icon: "🧠", name: "Arduino", text: "Arduino decides if the pH means 'food'." },
  { icon: "⚙️", name: "Servo + Buzzer", text: "Servo closes the lid and buzzer sounds." },
  { icon: "🪴", name: "Pitcher Closes", text: "The plant has tasted something and closed." }
];
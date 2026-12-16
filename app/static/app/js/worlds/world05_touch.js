// World 05: Touch Me Not (Sense of Touch) - Mimosa pudica, the real "touch-me-not" plant
// Two plants stand in a planter. Touch one (click it, or use the buttons) and:
//  - its feathery leaves fold up and droop, exactly like the real sensitive plant,
//  - its red rose spins (left plant clockwise, right plant anti-clockwise, seen from above).
// Everything is built in code (no image files), so it loads fast.
function createTouchWorld(canvas) {
  if (!canvas || typeof THREE === "undefined") {
    console.error("createTouchWorld: canvas or THREE missing");
    return { update: function () {} };
  }

  const T = THREE;
  const R = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.setClearColor(0x07140d, 1);
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.25;

  const sc = new T.Scene();
  sc.fog = new T.Fog(0x07140d, 10, 28);
  const cam = new T.PerspectiveCamera(42, 1, 0.1, 60);

  sc.add(new T.HemisphereLight(0xd6ecd8, 0x16240f, 0.65));
  const sun = new T.DirectionalLight(0xfff0d2, 1.05);
  sun.position.set(4, 8, 5);
  sc.add(sun);
  const rimLight = new T.DirectionalLight(0xa8d0b8, 0.35);
  rimLight.position.set(-5, 4, -6);
  sc.add(rimLight);
  // soft green light from below: real leaves are translucent, so their undersides are never black
  const bounce = new T.DirectionalLight(0x9fd88a, 0.75);
  bounce.position.set(-2, -6, 3);
  sc.add(bounce);

  // deterministic random numbers so the plants look the same on every load
  let seed = 23;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }

  // ---------- textures ----------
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
  function woodTexture() {
    const W = 256, H = 128, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const planks = 4, ph = H / planks;
    for (let p = 0; p < planks; p++) {
      const l = 36 + rnd() * 10;
      g.fillStyle = "hsl(27," + (38 + rnd() * 10) + "%," + l + "%)";
      g.fillRect(0, p * ph, W, ph);
      for (let i = 0; i < 26; i++) {                           // grain lines
        g.strokeStyle = "rgba(40,22,10," + (0.08 + rnd() * 0.18).toFixed(2) + ")";
        g.lineWidth = 0.6 + rnd() * 1.2;
        const y = p * ph + rnd() * ph;
        g.beginPath(); g.moveTo(0, y);
        g.bezierCurveTo(W * 0.3, y + (rnd() - 0.5) * 4, W * 0.6, y + (rnd() - 0.5) * 4, W, y + (rnd() - 0.5) * 3);
        g.stroke();
      }
      g.fillStyle = "rgba(20,10,4,0.75)";                      // seam between planks
      g.fillRect(0, p * ph, W, 1.5);
    }
    return new T.CanvasTexture(c);
  }
  function soilTexture() {
    const S = 128, c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d");
    g.fillStyle = "#2b1d12";
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1500; i++) {
      const x = rnd() * S, y = rnd() * S, l = rnd();
      g.fillStyle = l < 0.4 ? "rgba(70,48,30,0.6)" : (l < 0.8 ? "rgba(14,8,4,0.6)" : "rgba(104,80,54,0.5)");
      g.beginPath(); g.arc(x, y, 0.5 + rnd() * 1.4, 0, Math.PI * 2); g.fill();
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(5, 2);
    return t;
  }
  function softTexture(rgb, peak) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, "rgba(" + rgb + "," + peak + ")");
    gr.addColorStop(1, "rgba(" + rgb + ",0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }

  // ---------- ground + planter ----------
  const GROUND_Y = -1.6;
  const ground = new T.Mesh(new T.CircleGeometry(40, 64),
    new T.MeshStandardMaterial({ map: mossTexture(), color: 0xa5b4a5, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND_Y;
  sc.add(ground);

  const PW = 4.9, PD = 1.7, PH = 0.55;
  const planter = new T.Mesh(new T.BoxGeometry(PW, PH, PD),
    new T.MeshStandardMaterial({ map: woodTexture(), roughness: 0.85 }));
  planter.position.y = GROUND_Y + PH / 2;
  sc.add(planter);
  const SOIL_Y = GROUND_Y + PH - 0.04;
  const soil = new T.Mesh(new T.BoxGeometry(PW - 0.22, 0.12, PD - 0.22),
    new T.MeshStandardMaterial({ map: soilTexture(), roughness: 1 }));
  soil.position.y = SOIL_Y;
  sc.add(soil);
  const shadow = new T.Mesh(new T.PlaneGeometry(PW + 1.6, PD + 1.6),
    new T.MeshBasicMaterial({ map: softTexture("0,0,0", 0.6), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = GROUND_Y + 0.01;
  sc.add(shadow);
  const TOP_Y = SOIL_Y + 0.06;                                 // surface the plants grow from

  // tapered tube along a curve (used for stems, petioles and leaf rachises)
  function taperedTube(curve, segs, r0, r1, radial) {
    const fr = curve.computeFrenetFrames(segs, false);
    const pos = [], nor = [], uv = [], idx = [], P = new T.Vector3();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, r = r0 + (r1 - r0) * u;
      curve.getPointAt(u, P);
      const N = fr.normals[i], B = fr.binormals[i];
      for (let k = 0; k <= radial; k++) {
        const a = k / radial * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const nx = N.x * c + B.x * s, ny = N.y * c + B.y * s, nz = N.z * c + B.z * s;
        pos.push(P.x + nx * r, P.y + ny * r, P.z + nz * r);
        nor.push(nx, ny, nz); uv.push(k / radial, u);
      }
    }
    for (let i = 0; i < segs; i++) for (let k = 0; k < radial; k++) {
      const a = i * (radial + 1) + k, b = a + radial + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    return g;
  }

  // ---------- shared plant parts ----------
  const stemMat = new T.MeshStandardMaterial({ color: 0x66803a, roughness: 0.75, side: T.DoubleSide });
  const petMat = new T.MeshStandardMaterial({ color: 0x7a7a3a, roughness: 0.75, side: T.DoubleSide });
  const rachMat = new T.MeshStandardMaterial({ color: 0x5f8f3a, roughness: 0.7, side: T.DoubleSide });
  const calyxMat = new T.MeshStandardMaterial({ color: 0x4f7a2e, roughness: 0.8 });

  // one leaflet: a small narrow lens, lying flat (x = along the leaflet, normal = up)
  const LF = 0.15;
  const lfShape = new T.Shape();
  lfShape.moveTo(0, 0);
  lfShape.bezierCurveTo(0.03, 0.04, 0.11, 0.045, LF, 0);
  lfShape.bezierCurveTo(0.11, -0.045, 0.03, -0.04, 0, 0);
  const lfGeo = new T.ShapeGeometry(lfShape, 6);
  lfGeo.rotateX(-Math.PI / 2);
  const lfMat = new T.MeshStandardMaterial({ color: 0x69a443, roughness: 0.6, side: T.DoubleSide, emissive: 0x1d3d12, emissiveIntensity: 0.6 });

  // one rose petal: a cupped fan shape with a rim that rolls outward (width 1, height 1, unit size)
  const petalGeo = (function () {
    const NU = 10, NV = 12, pos = [], col = [], idx = [];
    const base = new T.Color(0x3a050c), mid = new T.Color(0x940b24), tip = new T.Color(0xbb1f3b), c = new T.Color();
    for (let j = 0; j <= NV; j++) {
      const v = j / NV;
      const w = v < 0.72 ? (0.22 + 0.78 * Math.sin(v / 0.72 * Math.PI / 2))     // narrow base, widest near the top...
                         : Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.72) / 0.28, 2)));   // ...and a rounded top edge
      for (let i = 0; i <= NU; i++) {
        const u = i / NU * 2 - 1;
        let z = 0.16 * (1 - u * u) * (0.35 + v * 0.65);                          // cup: the middle bulges out, the sides wrap in
        z += 0.26 * Math.pow(Math.max(0, v - 0.6) / 0.4, 2) * (0.4 + 0.6 * Math.abs(u));   // the top rim rolls outward
        z += 0.012 * Math.sin(u * 6 + v * 4);                                    // tiny wave so it is not perfectly smooth
        pos.push(u * w * 0.5, v - 0.12 * Math.pow(Math.max(0, v - 0.7) / 0.3, 2) * Math.abs(u), z);
        c.copy(base).lerp(mid, smooth(v / 0.55)).lerp(tip, smooth((v - 0.65) / 0.35) * 0.7);   // dark at the base, brighter and lighter at the rim
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const a = j * (NU + 1) + i, b = a + NU + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  })();
  const petalMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.5, emissive: 0x2a040a, emissiveIntensity: 0.55 });

  // sepal: a thin pointed green leaf that curls down under the rose
  const sepShape = new T.Shape();
  sepShape.moveTo(0, 0);
  sepShape.bezierCurveTo(0.05, 0.05, 0.18, 0.04, 0.26, 0);
  sepShape.bezierCurveTo(0.18, -0.04, 0.05, -0.05, 0, 0);
  const sepalGeo = new T.ShapeGeometry(sepShape, 6);
  sepalGeo.rotateX(-Math.PI / 2);
  const sepMat = new T.MeshStandardMaterial({ color: 0x3f7a2a, side: T.DoubleSide, roughness: 0.7 });
  const thornMat = new T.MeshStandardMaterial({ color: 0x7a3a2a, roughness: 0.7 });
  const thornGeo = new T.ConeGeometry(0.02, 0.08, 5);

  // ---------- build one Mimosa plant ----------
  const plants = [];
  const leafletList = [];                                      // every leaflet of every plant (for the instanced mesh)

  function makePlant(x, dir, phase) {
    const g = new T.Group();
    g.position.set(x, TOP_Y, 0);
    sc.add(g);

    const stemCurve = new T.CatmullRomCurve3([
      new T.Vector3(0, -0.05, 0), new T.Vector3(0.05, 0.5, 0.03), new T.Vector3(-0.04, 1.0, -0.02),
      new T.Vector3(0.03, 1.5, 0.03), new T.Vector3(0, 1.88, 0)
    ]);
    g.add(new T.Mesh(taperedTube(stemCurve, 40, 0.045, 0.02, 8), stemMat));
    for (let k = 0; k < 9; k++) {                              // small curved thorns, like a rose stem
      const tp = stemCurve.getPoint(0.1 + k * 0.095);
      const piv = new T.Group();
      piv.position.copy(tp);
      piv.rotation.y = k * 2.1 + phase;
      const th = new T.Mesh(thornGeo, thornMat);
      th.position.x = 0.04;
      th.rotation.z = -2.0;
      piv.add(th);
      g.add(piv);
    }

    // leaves: eight compound leaves spiralling up the stem
    const leaves = [];
    const nodes = [0.17, 0.27, 0.37, 0.47, 0.57, 0.67, 0.78, 0.9];
    nodes.forEach(function (tn, i) {
      const k = 1.2 - 0.09 * i;                                // lower leaves are bigger
      const pivot = new T.Object3D();
      pivot.position.copy(stemCurve.getPoint(tn));
      pivot.rotation.y = i * 2.4 + phase;                      // spiral around the stem
      g.add(pivot);
      const pet = new T.Object3D();                            // petiole hinge (the leaf droops here)
      pivot.add(pet);
      const petLen = 0.5 * k;
      const petCurve = new T.CatmullRomCurve3([
        new T.Vector3(0, 0, 0), new T.Vector3(0, 0.025, petLen * 0.5), new T.Vector3(0, 0.0, petLen)]);
      pet.add(new T.Mesh(taperedTube(petCurve, 8, 0.02, 0.012, 6), petMat));
      const tip = new T.Object3D();
      tip.position.set(0, 0, petLen);
      pet.add(tip);

      const pinnae = [];
      [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(function (sm) {
        const side = sm[0], ring = sm[1];
        const pp = new T.Object3D();
        tip.add(pp);
        const len = (ring === 0 ? 0.68 : 0.56) * k, Np = ring === 0 ? 15 : 13;
        const rc = new T.CatmullRomCurve3([
          new T.Vector3(0, 0, 0), new T.Vector3(0, 0.012, len * 0.5), new T.Vector3(0, 0, len)]);
        pp.add(new T.Mesh(taperedTube(rc, 8, 0.0085, 0.0035, 5), rachMat));
        const pin = {
          pivot: pp, side: side,
          yawOpen: side * (ring === 0 ? 0.34 : 0.82), yawShut: side * (ring === 0 ? 0.07 : 0.17),
          items: []
        };
        for (let j = 0; j < Np; j++) {
          const z = len * (0.06 + 0.94 * (j / (Np - 0.4)));
          const s = k * (1 - 0.5 * Math.pow(j / (Np - 1), 1.5)) * (0.92 + rnd() * 0.16);
          const sweep = 0.55 + (rnd() - 0.5) * 0.12;
          const R2 = new T.Object3D(), L2 = new T.Object3D();
          [R2, L2].forEach(function (o) {
            o.position.set(0, 0, z);
            o.rotation.order = "ZYX";
            o.scale.setScalar(s);
            pp.add(o);
          });
          R2.rotation.y = -sweep;                              // right leaflet points out and forward
          L2.rotation.y = Math.PI + sweep;                     // left leaflet is its mirror image
          pin.items.push({ r: R2, l: L2, frac: j / Np });
          leafletList.push(R2, L2);
        }
        pinnae.push(pin);
      });
      leaves.push({ pivot: pivot, pet: pet, pinnae: pinnae, y: pivot.position.y, fold: 0, closeAt: 1e9, openAt: -1 });
    });

    // flower head: a red rose (a spiral of cupped petals), tilted a little toward the viewer
    const headPos = stemCurve.getPoint(1);
    const headRoot = new T.Group();
    headRoot.position.set(headPos.x, headPos.y + 0.06, headPos.z);
    headRoot.rotation.x = 0.3;
    g.add(headRoot);
    const hip = new T.Mesh(new T.SphereGeometry(0.075, 14, 10), calyxMat);   // green base of the rose
    hip.scale.y = 0.8;
    hip.position.y = -0.02;
    headRoot.add(hip);
    for (let k = 0; k < 5; k++) {                              // five sepals curl down under the bloom
      const piv = new T.Group();
      piv.rotation.y = k / 5 * Math.PI * 2 + 0.3;
      const sep = new T.Mesh(sepalGeo, sepMat);
      sep.position.y = 0.02;
      sep.rotation.z = -0.55 - (k % 2) * 0.15;
      piv.add(sep);
      headRoot.add(piv);
    }
    const head = new T.Group();                                // this group spins
    head.position.y = 0.03;
    headRoot.add(head);
    const NP = 40;
    const petals = new T.InstancedMesh(petalGeo, petalMat, NP);
    const pd = new T.Object3D(), pc = new T.Color();
    for (let i = 0; i < NP; i++) {                             // golden-angle spiral: tight bud in the middle, open petals outside
      const t = i / (NP - 1);
      const ang = i * 2.39996 + (rnd() - 0.5) * 0.15;
      const r = lerp(0.012, 0.07, t);
      const tilt = lerp(0.05, 1.3, Math.pow(t, 1.15)) + (rnd() - 0.5) * 0.08;
      const H = lerp(0.15, 0.34, Math.pow(t, 0.8)) * (0.94 + rnd() * 0.12);
      const Wd = lerp(0.12, 0.4, Math.pow(t, 0.75)) * (0.94 + rnd() * 0.12);
      pd.position.set(Math.sin(ang) * r, lerp(0.06, 0, t), Math.cos(ang) * r);
      pd.rotation.set(tilt, ang, 0, "YXZ");
      pd.scale.set(Wd, H, H * 0.8);
      pd.updateMatrix();
      petals.setMatrixAt(i, pd.matrix);
      const sh = lerp(0.72, 1, t) * (0.9 + rnd() * 0.1);        // inner petals sit in shadow
      pc.setRGB(sh, sh * (0.9 + rnd() * 0.1), sh * (0.9 + rnd() * 0.1));
      petals.setColorAt(i, pc);
    }
    petals.instanceColor.needsUpdate = true;
    head.add(petals);

    // arrow ring: shows which way the flower is turning while it spins
    const arrow = new T.Group();
    const arrMat = new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false });
    const ringR = 0.52;
    const arc = new T.Mesh(new T.TorusGeometry(ringR, 0.026, 6, 40, Math.PI * 1.5), arrMat);
    arc.rotation.x = Math.PI / 2;
    arrow.add(arc);
    const ah = new T.Mesh(new T.ConeGeometry(0.085, 0.2, 10), arrMat);
    ah.position.set(0.06, 0, -ringR);
    ah.rotation.z = -Math.PI / 2;
    arrow.add(ah);
    arrow.scale.x = dir < 0 ? 1 : -1;                          // clockwise arrow for dir -1, mirrored for dir +1
    head.add(arrow);

    // invisible touch target around the whole plant (so clicking anywhere on the plant counts)
    const hit = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 2.9, 12), new T.MeshBasicMaterial({ visible: false }));
    hit.position.y = 1.35;
    g.add(hit);

    const plant = { group: g, head: head, arrowMat: arrMat, leaves: leaves, hit: hit, dir: dir, phase: phase,
      spin: 0, angle: 0, boost: 0, holdUntil: 0 };
    plants.push(plant);
    return plant;
  }

  // Left = clockwise, right = anti-clockwise (seen from above). Positive rotation about +Y is anti-clockwise.
  const left = makePlant(-1.35, -1, 0.3);
  const right = makePlant(1.35, 1, 2.1);

  // all leaflets share one instanced mesh (one draw call)
  const inst = new T.InstancedMesh(lfGeo, lfMat, leafletList.length);
  inst.instanceMatrix.setUsage(T.DynamicDrawUsage);
  inst.frustumCulled = false;
  (function () {
    const c = new T.Color();
    for (let i = 0; i < leafletList.length; i++) {
      c.setHSL(0.27 + (rnd() - 0.5) * 0.04, 0.45 + rnd() * 0.2, 0.34 + rnd() * 0.1);
      inst.setColorAt(i, c);
    }
    inst.instanceColor.needsUpdate = true;
  })();
  sc.add(inst);

  // ---------- touching ----------
  let clock = 0;
  function touchPlant(p, y) {
    p.boost = 1;
    p.spin = Math.max(p.spin, 0.95);
    p.holdUntil = clock + 3.4;
    // the touched leaf closes first, the signal then travels along the stem to the others
    let near = 0, best = 1e9;
    p.leaves.forEach(function (lf, i) {
      const d = Math.abs(lf.y + TOP_Y - y);
      if (d < best) { best = d; near = i; }
    });
    p.leaves.forEach(function (lf, i) {
      lf.closeAt = clock + Math.abs(i - near) * 0.22;
      lf.openAt = p.holdUntil + Math.abs(i - near) * 0.35;
    });
    if (window.Sensor && Sensor.sim) { try { Sensor.sim(0.85, 2200); } catch (e) {} }
  }
  window.__touchFlower = function (which) {
    if (which === "both") { touchPlant(left, 1e3); touchPlant(right, 1e3); return; }
    touchPlant(which === "right" ? right : left, 1e3);          // y very high = start at the top leaf
  };

  const ray = new T.Raycaster(), mouse = new T.Vector2();
  function pick(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(mouse, cam);
    const hits = ray.intersectObjects([left.hit, right.hit], false);
    if (!hits.length) return;
    touchPlant(hits[0].object === left.hit ? left : right, hits[0].point.y);
  }

  // ---------- camera controls (a click without dragging = a touch) ----------
  let yaw = 0.3, pitch = 0.3, drag = false, lx = 0, ly = 0, sx = 0, sy = 0, dist = 6.5;
  canvas.addEventListener("pointerdown", function (e) {
    drag = true; lx = sx = e.clientX; ly = sy = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag) return;
    yaw -= (e.clientX - lx) * 0.007;
    pitch = Math.max(0.1, Math.min(1.2, pitch + (e.clientY - ly) * 0.005));
    lx = e.clientX; ly = e.clientY;
  });
  canvas.addEventListener("pointerup", function (e) {
    if (drag && Math.hypot(e.clientX - sx, e.clientY - sy) < 6) pick(e);
    drag = false;
  });
  canvas.addEventListener("pointercancel", function () { drag = false; });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h) {
      R.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      dist = 6.5 / Math.pow(Math.min(1, cam.aspect * 0.95), 0.75);   // pull back on tall/narrow (phone) screens
    }
  }
  resize();
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);

  const LOOK_Y = -0.1;
  const tmpC = new T.Color();

  return {
    update: function (s, t, dt) {
      dt = Math.min(dt || 0.016, 0.05);
      clock = t;

      plants.forEach(function (p) {
        // flower head: servo-style spin that eases up and down
        p.boost *= Math.exp(-dt * 1.7);
        p.spin += (p.boost * 4.6 - p.spin) * Math.min(1, dt * 3);
        p.angle += p.dir * p.spin * dt;
        p.head.rotation.y = p.angle;
        p.arrowMat.opacity = clamp01(p.spin / 1.8) * 0.95;
        p.group.rotation.z = Math.sin(t * 0.9 + p.phase) * 0.012;      // gentle sway

        p.leaves.forEach(function (lf, li) {
          // closing is fast, re-opening is slow (as in the real plant)
          const want = (t >= lf.closeAt && t < lf.openAt) ? 1 : 0;
          const rate = want > lf.fold ? 7 : 0.9;
          lf.fold += (want - lf.fold) * (1 - Math.exp(-rate * dt));
          const f = lf.fold, fe = smooth(f);
          lf.pet.rotation.x = lerp(-0.42, 0.98, fe);                       // leaf droops
          lf.pivot.rotation.z = Math.sin(t * 1.1 + li + p.phase) * 0.02 * (1 - f);
          lf.pinnae.forEach(function (pin) {
            pin.pivot.rotation.y = lerp(pin.yawOpen, pin.yawShut, fe);     // the four fingers come together
            pin.pivot.rotation.x = lerp(-0.08, -0.02, fe);
            pin.items.forEach(function (it) {
              const th = lerp(0.1, 1.42, smooth(f * 1.5 - it.frac * 0.5));  // leaflets fold in a ripple
              it.r.rotation.z = th;
              it.l.rotation.z = -th;
            });
          });
        });
      });

      // update every leaflet's matrix in the instanced mesh
      left.group.updateMatrixWorld(true);
      right.group.updateMatrixWorld(true);
      for (let i = 0; i < leafletList.length; i++) inst.setMatrixAt(i, leafletList[i].matrixWorld);
      inst.instanceMatrix.needsUpdate = true;

      if (!drag) yaw += dt * 0.04;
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

window.createTouchWorld = createTouchWorld;

window.WORLD_STAGES = [
  { icon: "✋", name: "Touch", text: "You touch a flower (click it or use the buttons). Touch is pressure and contact." },
  { icon: "📡", name: "Sensor", text: "A touch sensor (or the screen) turns contact into an electrical signal." },
  { icon: "🧠", name: "Arduino", text: "The board reads which flower was touched and decides what motion to run." },
  { icon: "⚙️", name: "Motor", text: "A servo gets a command: spin this flower clockwise, or the other one anti-clockwise." },
  { icon: "🌸", name: "Flower moves", text: "One flower spins clockwise; the other spins the opposite way, a clear reaction to touch." },
  { icon: "🌿", name: "Touch-me-not", text: "Like the real touch-me-not plant, whose leaves fold the moment they are touched." }
];
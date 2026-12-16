// World 04: Medusa's Gaze (Sense of Sight)
// A marble bust of Medusa. While nothing moves she sleeps: eyes closed, snakes drowsy.
// When the camera (or a button) reports motion, her eyes open and glow, and her snakes wake and writhe.
// The face is sculpted in code (a high-resolution mesh with a nose, brow, lips, cheekbones...),
// the snakes are scaled tubes that are rebuilt every frame so they really undulate.
// No image files are used, so it loads fast.
function createSightWorld(canvas) {
  if (!canvas || typeof THREE === "undefined") {
    console.error("createSightWorld: canvas or THREE missing");
    return { update: function () {} };
  }

  const T = THREE;
  const R = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.setClearColor(0x07080c, 1);
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.1;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;

  const sc = new T.Scene();
  sc.fog = new T.Fog(0x07080c, 9, 24);
  const cam = new T.PerspectiveCamera(36, 1, 0.1, 60);

  // deterministic random numbers so Medusa looks the same on every load
  let seed = 5;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp01(x) { return Math.max(0, Math.min(1, x)); }
  function ss(a, b, x) { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }   // smoothstep (a > b also works)

  // ---------- lights ----------
  sc.add(new T.HemisphereLight(0x8a93a8, 0x14141a, 0.32));
  const key = new T.SpotLight(0xffe2c4, 1.55, 30, 0.6, 0.6, 1);
  key.position.set(3.6, 3.4, 4.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  sc.add(key);
  const keyTarget = new T.Object3D();
  keyTarget.position.set(0, 0.4, 0);
  sc.add(keyTarget);
  key.target = keyTarget;
  const fill = new T.DirectionalLight(0x8fa8ff, 0.3);
  fill.position.set(-5, 1, 3);
  sc.add(fill);
  const rimL = new T.DirectionalLight(0x66ffb0, 0.55);
  rimL.position.set(0, 2, -5);
  sc.add(rimL);
  const eyeGlow = new T.PointLight(0xb6ff5a, 0, 5, 2);     // green-gold light from her eyes when she "sees" something
  eyeGlow.position.set(0, 0.45, 1.5);
  sc.add(eyeGlow);

  // ---------- textures ----------
  function marbleTexture() {
    const S = 512, c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d");
    g.fillStyle = "#e2dccf";
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 60; i++) {                          // soft cloudy tone changes
      const x = rnd() * S, y = rnd() * S, r = 40 + rnd() * 120;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(196,188,170,0.22)"); gr.addColorStop(1, "rgba(196,188,170,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 26; i++) {                          // veins
      let x = rnd() * S, y = rnd() * S;
      const pts = [[x, y]];
      for (let s = 0; s < 16; s++) { x += (rnd() - 0.5) * 90; y += (rnd() - 0.5) * 90; pts.push([x, y]); }
      [[5, 0.05], [0.6 + rnd() * 1.2, 0.16 + rnd() * 0.16]].forEach(function (w) {
        g.strokeStyle = rnd() > 0.35 ? "rgba(110,104,96," + w[1] + ")" : "rgba(160,138,90," + w[1] + ")";
        g.lineWidth = w[0]; g.beginPath();
        pts.forEach(function (p, k) { if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
        g.stroke();
      });
    }
    for (let i = 0; i < 1800; i++) {                        // fine speckle
      g.fillStyle = "rgba(110,100,88," + (0.05 + rnd() * 0.09).toFixed(2) + ")";
      g.fillRect(rnd() * S, rnd() * S, 1, 1);
    }
    return new T.CanvasTexture(c);
  }
  function snakeTexture() {                                  // u = around the body (belly in the middle), v = along it
    const W = 256, H = 512, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    for (let x = 0; x < W; x++) {                           // colour bands: dark back, lighter flanks, cream belly
      const dd = Math.min(x / W, 1 - x / W) * 2;            // 0 on the back, 1 on the belly
      const back = [62, 82, 38], flank = [128, 138, 60], belly = [222, 210, 160];
      const k1 = ss(0.0, 0.55, dd), k2 = ss(0.6, 0.85, dd), col = [];
      for (let q = 0; q < 3; q++) col.push(lerp(lerp(back[q], flank[q], k1), belly[q], k2));
      g.fillStyle = "rgb(" + col.map(Math.round).join(",") + ")";
      g.fillRect(x, 0, 1, H);
    }
    g.fillStyle = "rgba(24,30,12,0.55)";                    // dark diamonds along the back
    for (let y = 0; y < H; y += 64) for (let d = 0; d <= 1; d++) {
      const x0 = d ? W : 0;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 34, y + 32); g.lineTo(x0, y + 64); g.lineTo(x0 - 34, y + 32); g.closePath(); g.fill();
    }
    for (let y = 0; y < H; y += 9) for (let x = 0; x < W; x += 9) {   // overlapping scales
      const ox = ((y / 9) % 2) * 4.5;
      g.strokeStyle = "rgba(14,18,8,0.42)"; g.lineWidth = 1;
      g.beginPath(); g.arc(x + ox, y, 5.2, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      g.strokeStyle = "rgba(255,255,220,0.13)";
      g.beginPath(); g.arc(x + ox, y - 1.5, 4.2, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  function stoneTexture() {
    const S = 256, c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d");
    g.fillStyle = "#26262d"; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 2200; i++) {
      g.fillStyle = "rgba(" + (rnd() > 0.5 ? "70,70,80" : "10,10,14") + "," + (0.1 + rnd() * 0.25).toFixed(2) + ")";
      g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(8, 8);
    return t;
  }

  const marbleMat = new T.MeshStandardMaterial({ map: marbleTexture(), roughness: 0.42, metalness: 0.0 });

  // ---------- floor + plinth ----------
  const FLOOR_Y = -1.9;
  const floor = new T.Mesh(new T.CircleGeometry(30, 64), new T.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  floor.receiveShadow = true;
  sc.add(floor);
  const stoneMat = new T.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.75, color: 0xb8b8c4 });
  const plinth = new T.Mesh(new T.CylinderGeometry(1.15, 1.3, 0.75, 56), stoneMat);
  plinth.position.y = FLOOR_Y + 0.375;
  plinth.castShadow = true; plinth.receiveShadow = true;
  sc.add(plinth);
  const goldMat = new T.MeshStandardMaterial({ color: 0xb8923a, metalness: 0.4, roughness: 0.45 });
  const ring = new T.Mesh(new T.TorusGeometry(1.2, 0.035, 8, 64), goldMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = FLOOR_Y + 0.66;
  sc.add(ring);

  const medusa = new T.Group();
  sc.add(medusa);
  const HY = 0.55;                                           // height of the head centre
  const headG = new T.Group();
  headG.position.y = HY;
  medusa.add(headG);

  // ---------- bust: neck + shoulders ----------
  const neck = new T.Mesh(new T.CylinderGeometry(0.36, 0.46, 0.8, 40, 1, true), marbleMat);
  neck.position.set(0, HY - 0.78, 0.03);
  neck.castShadow = true; neck.receiveShadow = true;
  medusa.add(neck);
  const chestGeo = new T.SphereGeometry(1, 64, 40, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const cp = chestGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) {                       // broad shoulders, flat truncated base like a classical bust
    const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
    cp.setXYZ(i, x * 1.14, Math.max(y * 0.55, -0.3), z * 0.74);
  }
  chestGeo.computeVertexNormals();
  const chest = new T.Mesh(chestGeo, marbleMat);
  chest.position.set(0, HY - 1.4, 0);
  chest.castShadow = true; chest.receiveShadow = true;
  medusa.add(chest);

  // ---------- the sculpted head ----------
  const HR = { x: 0.7, y: 0.78, z: 0.74 };                    // head ellipsoid radii
  function bump(u, v, cx, cv, sx, sv, a) {
    const du = (u - cx) / sx, dv = (v - cv) / sv;
    return a * Math.exp(-0.5 * (du * du + dv * dv));
  }
  // surface displacement at a point (u, v) on the face; positive = outward
  function faceDisp(u, v) {
    const a = Math.abs(u);
    let d = 0;
    d += bump(a, v, 0.33, 0.07, 0.18, 0.1, -0.13);             // eye sockets
    d += bump(a, v, 0.31, 0.235, 0.21, 0.05, 0.095);           // brow ridge
    d += bump(u, v, 0, 0.2, 0.08, 0.07, 0.03);                 // between the brows
    d += bump(u, v, 0, 0.0, 0.06, 0.24, 0.1);                  // nose bridge
    d += bump(u, v, 0, -0.14, 0.085, 0.16, 0.12);              // nose body
    d += bump(u, v, 0, -0.285, 0.095, 0.075, 0.19);            // nose tip
    d += bump(a, v, 0.125, -0.31, 0.06, 0.055, 0.085);          // nostril wings
    d += bump(a, v, 0.056, -0.352, 0.03, 0.022, -0.05);        // nostrils
    d += bump(u, v, 0, -0.41, 0.1, 0.03, -0.025);              // under the nose
    d += bump(a, v, 0.46, -0.1, 0.17, 0.12, 0.075);            // cheekbones
    d += bump(a, v, 0.38, -0.4, 0.16, 0.14, -0.05);            // cheek hollows
    const mv = -0.55 + 0.12 * u * u;                           // mouth line (slightly upturned at the corners)
    d += bump(u, v, 0, mv + 0.06, 0.19, 0.04, 0.085);          // upper lip
    d += bump(u, v, 0, mv - 0.07, 0.2, 0.05, 0.1);             // lower lip
    d += bump(u, v, 0, 0, 0.21, 0.016, 0) + (-0.085) * Math.exp(-0.5 * (u / 0.25) * (u / 0.25)) * Math.exp(-0.5 * ((v - mv) / 0.014) * ((v - mv) / 0.014));   // mouth groove
    d += bump(u, v, 0, -0.45, 0.025, 0.045, -0.015);           // philtrum
    d += bump(u, v, 0, -0.69, 0.17, 0.028, -0.03);             // under the lip
    d += bump(u, v, 0, -0.81, 0.22, 0.12, 0.095);              // chin
    d += bump(u, v, 0, 0.55, 0.5, 0.3, 0.03);                  // forehead
    d += bump(a, v, 0.64, 0.33, 0.16, 0.2, -0.03);             // temples
    return d;
  }
  const headGeo = new T.SphereGeometry(1, 160, 120);
  headGeo.rotateY(-Math.PI / 2);                                // texture seam goes to the back of the head
  (function () {
    const p = headGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const r = 1 + faceDisp(x, y) * ss(-0.05, 0.45, z);        // only the front of the head is sculpted
      const jaw = 1 - 0.22 * ss(0.0, -0.95, y);                  // narrower lower face
      p.setXYZ(i, x * r * jaw * HR.x, y * r * HR.y, z * r * HR.z);
    }
    headGeo.computeVertexNormals();
  })();
  const head = new T.Mesh(headGeo, marbleMat);
  head.castShadow = true; head.receiveShadow = true;
  headG.add(head);

  // ears
  [-1, 1].forEach(function (s) {
    const ear = new T.Mesh(new T.SphereGeometry(0.14, 20, 14), marbleMat);
    ear.scale.set(0.3, 1.0, 0.6);
    ear.position.set(s * 0.6, -0.02, -0.02);
    headG.add(ear);
  });

  // ---------- eyes with eyelids ----------
  const EYE_R = 0.118;
  const eyeballMat = new T.MeshStandardMaterial({ color: 0xdcd6b8, roughness: 0.22, emissive: 0x000000, emissiveIntensity: 1 });
  const irisMat = new T.MeshStandardMaterial({ color: 0x86b02c, roughness: 0.25, emissive: 0x000000, emissiveIntensity: 1 });
  const pupilMat = new T.MeshBasicMaterial({ color: 0x050505 });
  const eyes = [];
  function makeEye(side) {
    const g = new T.Group();
    g.position.set(side * 0.23, 0.05, 0.54);
    headG.add(g);
    const ball = new T.Mesh(new T.SphereGeometry(EYE_R, 28, 20), eyeballMat);
    g.add(ball);
    const irisGeo = new T.SphereGeometry(EYE_R * 1.004, 24, 12, 0, Math.PI * 2, 0, 0.8);
    irisGeo.rotateX(Math.PI / 2);
    g.add(new T.Mesh(irisGeo, irisMat));
    const pupilGeo = new T.SphereGeometry(EYE_R * 1.008, 16, 10, 0, Math.PI * 2, 0, 0.36);
    pupilGeo.rotateX(Math.PI / 2);
    const pupil = new T.Mesh(pupilGeo, pupilMat);
    pupil.scale.set(0.28, 1, 1);                                // vertical snake-like slit
    g.add(pupil);
    const upGeo = new T.SphereGeometry(EYE_R * 1.1, 28, 14, Math.PI, Math.PI, 0, Math.PI / 2);   // upper eyelid (front quarter-shell)
    upGeo.rotateX(Math.PI / 2);
    const loGeo = new T.SphereGeometry(EYE_R * 1.1, 28, 14, 0, Math.PI, 0, Math.PI / 2);         // lower eyelid
    loGeo.rotateX(Math.PI / 2);
    const upper = new T.Group(), lower = new T.Group();
    const lidMat = marbleMat.clone(); lidMat.side = T.DoubleSide;
    upper.add(new T.Mesh(upGeo, lidMat)); lower.add(new T.Mesh(loGeo, lidMat));
    g.add(upper, lower);
    eyes.push({ g: g, upper: upper, lower: lower });
  }
  makeEye(-1); makeEye(1);

  // ---------- hair: a dark mass that the snakes grow out of ----------
  const hairGeo = new T.SphereGeometry(1, 96, 72);
  hairGeo.rotateY(-Math.PI / 2);
  (function () {
    const p = hairGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const hl = 0.52 - 0.95 * ss(0.55, -0.1, z);               // hairline: high on the forehead, low at the back
      const m = ss(hl - 0.1, hl + 0.06, y);                     // 1 above the hairline, 0 below
      const lock = 0.06 * Math.sin(9 * x + 4 * y) * Math.sin(7 * z + 3 * x) + 0.035 * Math.sin(15 * y + 6 * z);
      const r = lerp(0.78, 1.13 + lock, m);                      // below the hairline the hair sinks into the head
      p.setXYZ(i, x * r * HR.x, y * r * HR.y, z * r * HR.z);
    }
    hairGeo.computeVertexNormals();
  })();
  const hair = new T.Mesh(hairGeo, new T.MeshStandardMaterial({ color: 0x15100d, roughness: 0.6, metalness: 0.2 }));
  hair.castShadow = true; hair.receiveShadow = true;
  headG.add(hair);

  // ---------- snakes ----------
  const NS = 38, M = 44, RAD = 10;
  const skinTex = snakeTexture();
  const skinMats = [0xffffff, 0xe6e0b8, 0xdcc9a0, 0xc4d4a0].map(function (c) {
    return new T.MeshStandardMaterial({ map: skinTex, color: c, roughness: 0.42, metalness: 0.05, side: T.DoubleSide });
  });
  const snakeEyeMat = new T.MeshStandardMaterial({ color: 0xe0b020, roughness: 0.2, emissive: 0x000000, emissiveIntensity: 1 });
  const tongueMat = new T.MeshStandardMaterial({ color: 0xa8152a, roughness: 0.5 });
  const headSkin = new T.MeshStandardMaterial({ color: 0x5f6a30, roughness: 0.4, metalness: 0.05 });

  const tubeIdx = [];
  for (let i = 0; i < M; i++) for (let k = 0; k < RAD; k++) {
    const a = i * (RAD + 1) + k, b = a + RAD + 1;
    tubeIdx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const crGeo = new T.SphereGeometry(1, 14, 10), snGeo = new T.SphereGeometry(1, 12, 8), eyGeo = new T.SphereGeometry(1, 8, 6);
  const tgGeo = new T.CylinderGeometry(0.06, 0.03, 1, 5);
  tgGeo.rotateX(Math.PI / 2); tgGeo.translate(0, 0, 0.5);       // tongue prong: base at the origin, pointing +Z

  // pick root points on the scalp (above the hairline), evenly spread
  const cand = [];
  for (let i = 0; i < 700; i++) {
    const yy = 1 - (i + 0.5) / 700 * 2, rr = Math.sqrt(1 - yy * yy), th = i * 2.39996;
    const x = Math.cos(th) * rr, z = Math.sin(th) * rr;
    const hl = 0.52 - 0.95 * ss(0.55, -0.1, z);
    if (yy > hl + 0.12) cand.push([x, yy, z]);
  }
  const snakes = [];
  for (let s = 0; s < NS; s++) {
    const c = cand[Math.floor((s + 0.5) / NS * cand.length)];
    const dir = new T.Vector3(c[0], c[1], c[2]);
    const p0 = new T.Vector3(c[0] * HR.x * 0.96, c[1] * HR.y * 0.96, c[2] * HR.z * 0.96);
    const d0 = dir.clone().multiplyScalar(1.0).add(new T.Vector3(0, 0.28, 0)).normalize();
    const geo = new T.BufferGeometry();
    const pos = new Float32Array((M + 1) * (RAD + 1) * 3), nor = new Float32Array(pos.length), uv = new Float32Array((M + 1) * (RAD + 1) * 2);
    const L = 1.25 + rnd() * 0.95;
    for (let i = 0; i <= M; i++) for (let k = 0; k <= RAD; k++) {
      uv[(i * (RAD + 1) + k) * 2] = k / RAD;
      uv[(i * (RAD + 1) + k) * 2 + 1] = i / M * L * 2.6;
    }
    geo.setIndex(tubeIdx);
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    geo.setAttribute("normal", new T.BufferAttribute(nor, 3));
    geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
    const mesh = new T.Mesh(geo, skinMats[s % skinMats.length]);
    mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
    headG.add(mesh);

    const hg = new T.Group();                                    // the snake's head, placed at the end of the spine each frame
    hg.matrixAutoUpdate = false;
    const cr = new T.Mesh(crGeo, headSkin); cr.scale.set(1.25, 0.8, 2.2); cr.position.z = 1.2;
    const sn = new T.Mesh(snGeo, headSkin); sn.scale.set(0.85, 0.58, 1.3); sn.position.set(0, -0.04, 2.9);
    hg.add(cr, sn);
    [-1, 1].forEach(function (e) {
      const eye = new T.Mesh(eyGeo, snakeEyeMat);
      eye.scale.setScalar(0.3); eye.position.set(e * 0.98, 0.4, 1.7);
      hg.add(eye);
    });
    const tongue = new T.Group();
    tongue.position.set(0, -0.08, 3.9);
    [-1, 1].forEach(function (e) {
      const pr = new T.Mesh(tgGeo, tongueMat);
      pr.rotation.y = e * 0.32; pr.scale.set(1, 1, 1.2);
      tongue.add(pr);
    });
    hg.add(tongue);
    headG.add(hg);
    hg.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });

    const Ps = [], Ts = [], Ns = [], Bs = [];
    for (let i = 0; i <= M; i++) { Ps.push(new T.Vector3()); Ts.push(new T.Vector3()); Ns.push(new T.Vector3()); Bs.push(new T.Vector3()); }
    snakes.push({
      mesh: mesh, hg: hg, tongue: tongue, geo: geo, p0: p0,
      yaw0: Math.atan2(d0.x, d0.z), pitch0: Math.asin(d0.y),
      L: L, rad: 0.042 + rnd() * 0.026,
      curl: (rnd() < 0.5 ? -1 : 1) * (0.7 + rnd() * 1.7),
      droop: 1.0 + rnd() * 1.5,
      k: 1.1 + rnd() * 1.1, ph: rnd() * 6.283, sp: 0.8 + rnd() * 0.6,
      Ps: Ps, Ts: Ts, Ns: Ns, Bs: Bs
    });
  }

  // keep snakes out of the head, neck and shoulders
  function pushOut(p, cx, cy, cz, rx, ry, rz) {
    const qx = (p.x - cx) / rx, qy = (p.y - cy) / ry, qz = (p.z - cz) / rz;
    const l2 = qx * qx + qy * qy + qz * qz;
    if (l2 < 1 && l2 > 1e-6) {
      const k = 1 / Math.sqrt(l2);
      p.set(cx + qx * k * rx, cy + qy * k * ry, cz + qz * k * rz);
    }
  }
  const vq = new T.Quaternion(), vtmp = new T.Vector3(), vup = new T.Vector3(0, 1, 0);
  const basis = new T.Matrix4();

  function updateSnake(sn, time, act) {
    const A = lerp(0.2, 0.95, act), w = lerp(1.0, 4.2, act) * sn.sp, lift = lerp(-0.2, 0.75, act);
    const ds = sn.L / M, P = sn.Ps, Tn = sn.Ts, N = sn.Ns, B = sn.Bs;
    let pos = P[0].copy(sn.p0);
    for (let i = 0; i < M; i++) {
      const t = (i + 0.5) / M;
      const yaw = sn.yaw0 + sn.curl * t + A * Math.sin(sn.k * t * 6.283 - w * time + sn.ph) * (0.25 + 0.75 * t);
      const pit = sn.pitch0 + lift * t - sn.droop * t * t + A * 0.6 * Math.sin(sn.k * 1.3 * t * 6.283 - w * 1.2 * time + sn.ph * 1.7) * (0.2 + 0.8 * t);
      const cp2 = Math.cos(pit);
      P[i + 1].set(pos.x + cp2 * Math.sin(yaw) * ds, pos.y + Math.sin(pit) * ds, pos.z + cp2 * Math.cos(yaw) * ds);
      pos = P[i + 1];
      if (i > 4) {                                              // collisions: head, neck, shoulders
        pushOut(pos, 0, 0, 0, HR.x * 1.1 + 0.05, HR.y * 1.06 + 0.05, HR.z * 1.1 + 0.05);
        pushOut(pos, 0, -0.78, 0.03, 0.54, 0.62, 0.54);
        pushOut(pos, 0, -1.4, 0, 1.28, 0.66, 0.84);
      }
    }
    for (let i = 0; i <= M; i++) {                              // tangents
      const a = P[Math.max(0, i - 1)], b = P[Math.min(M, i + 1)];
      Tn[i].subVectors(b, a).normalize();
    }
    N[0].crossVectors(Tn[0], vup).normalize();
    if (N[0].lengthSq() < 0.5) N[0].set(1, 0, 0);
    B[0].crossVectors(Tn[0], N[0]);
    for (let i = 1; i <= M; i++) {                              // parallel-transport frames (no twisting)
      vq.setFromUnitVectors(Tn[i - 1], Tn[i]);
      N[i].copy(N[i - 1]).applyQuaternion(vq);
      B[i].crossVectors(Tn[i], N[i]);
    }
    const p = sn.geo.attributes.position.array, nr = sn.geo.attributes.normal.array;
    for (let i = 0; i <= M; i++) {
      const t = i / M;
      const r = sn.rad * (0.5 + 0.5 * ss(0, 0.5, t)) * (1 - 0.28 * ss(0.8, 1, t));   // thin tail, thick body, slim neck
      for (let k = 0; k <= RAD; k++) {
        const a = k / RAD * 6.2832, c = Math.cos(a), s = Math.sin(a);
        const dx = N[i].x * c + B[i].x * s, dy = N[i].y * c + B[i].y * s, dz = N[i].z * c + B[i].z * s;
        const o = (i * (RAD + 1) + k) * 3;
        p[o] = P[i].x + dx * r; p[o + 1] = P[i].y + dy * r; p[o + 2] = P[i].z + dz * r;
        nr[o] = dx; nr[o + 1] = dy; nr[o + 2] = dz;
      }
    }
    sn.geo.attributes.position.needsUpdate = true;
    sn.geo.attributes.normal.needsUpdate = true;
    // head at the end of the spine, pointing along it
    const hr = sn.rad * 0.95;
    basis.makeBasis(B[M], N[M], Tn[M]);
    basis.scale(vtmp.set(hr, hr, hr));
    basis.setPosition(P[M].x + Tn[M].x * hr * 0.2, P[M].y + Tn[M].y * hr * 0.2, P[M].z + Tn[M].z * hr * 0.2);
    sn.hg.matrix.copy(basis);
    sn.hg.matrixWorldNeedsUpdate = true;
  }

  // ---------- orbit camera ----------
  let yaw = 0.3, pitch = 0.1, drag = false, lx = 0, ly = 0, dist = 7.0;
  canvas.addEventListener("pointerdown", function (e) {
    drag = true; lx = e.clientX; ly = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag) return;
    yaw -= (e.clientX - lx) * 0.007;
    pitch = Math.max(-0.15, Math.min(0.9, pitch + (e.clientY - ly) * 0.005));
    lx = e.clientX; ly = e.clientY;
  });
  ["pointerup", "pointercancel"].forEach(function (ev) { canvas.addEventListener(ev, function () { drag = false; }); });
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h) {
      R.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      dist = 7.0 / Math.pow(Math.min(1, cam.aspect), 0.7);      // pull back on tall/narrow (phone) screens
    }
  }
  resize();
  let ro = null;
  if (typeof ResizeObserver !== "undefined") { ro = new ResizeObserver(resize); ro.observe(canvas); }
  else window.addEventListener("resize", resize);

  const LOOK_Y = 0.3;
  const greenGold = new T.Color(0xb6ff5a);
  let act = 0;                                                  // 0 = asleep, 1 = fully awake
  return {
    update: function (s, t, dt) {
      dt = Math.min(dt || 0.016, 0.05);
      const detected = !!(s && (s.speaking || s.lotusOpen || (s.level || 0) > 0.2));
      act += ((detected ? 1 : 0) - act) * Math.min(1, dt * (detected ? 3 : 1.2));

      snakes.forEach(function (sn) { updateSnake(sn, t, act); });
      const flick = act > 0.35;
      snakes.forEach(function (sn, i) {
        const f = flick ? (Math.sin(t * 11 + i * 1.7) > 0.55 ? 1 : 0.12) : 0.12;   // tongues flick when she is awake
        sn.tongue.scale.set(1, 1, f);
      });

      // eyes: lids open, glow switches on
      const open = ss(0.05, 0.6, act);
      eyes.forEach(function (e) {
        e.upper.rotation.x = lerp(0.0, -0.95, open);
        e.lower.rotation.x = lerp(0.0, 0.5, open);
      });
      eyeballMat.emissive.copy(greenGold).multiplyScalar(0.55);
      eyeballMat.emissiveIntensity = act * 1.1;
      irisMat.emissive.copy(greenGold);
      irisMat.emissiveIntensity = act * 2.6;
      snakeEyeMat.emissive.set(0xffc830);
      snakeEyeMat.emissiveIntensity = act * 1.4;
      eyeGlow.intensity = act * 2.4;

      // she barely breathes when asleep; sways and tilts a little when awake
      headG.rotation.y = Math.sin(t * 0.4) * 0.05 + act * Math.sin(t * 1.3) * 0.05;
      headG.rotation.x = Math.sin(t * 0.6) * 0.012 - act * 0.04;
      headG.rotation.z = act * Math.sin(t * 0.9) * 0.03;
      headG.position.y = HY + Math.sin(t * 0.8) * 0.01;

      if (!drag) yaw += dt * 0.045;
      cam.position.set(
        Math.sin(yaw) * dist * Math.cos(pitch),
        Math.sin(pitch) * dist + LOOK_Y,
        Math.cos(yaw) * dist * Math.cos(pitch)
      );
      cam.lookAt(0, LOOK_Y, 0);
      R.render(sc, cam);
    },
    dispose: function () { if (ro) ro.disconnect(); R.dispose(); }
  };
}

window.createSightWorld = createSightWorld;

window.WORLD_STAGES = [
  { icon: "👁", name: "Eyes", text: "Medusa's eyes watch the space in front of the camera. Stillness means safety." },
  { icon: "📷", name: "Camera", text: "The laptop camera captures frames many times per second. This is the 'eye' of the project." },
  { icon: "🧠", name: "Motion check", text: "The program compares frames. If enough pixels change, it decides: something moved nearby." },
  { icon: "⚡", name: "Detection", text: "When movement crosses the threshold, the system signals 'seen'." },
  { icon: "🐍", name: "Snakes", text: "Her eyes open and glow, and the snakes wake up, writhe and flick their tongues." },
  { icon: "🗿", name: "Medusa", text: "When motion stops, her eyes close and the snakes slowly calm again." }
];
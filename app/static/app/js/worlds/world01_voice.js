// World 01: Listening Lotus (Sense of Hearing)
function createVoiceWorld(canvas) {
  const T = THREE;
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));

  const sc = new T.Scene();
  const cam = new T.PerspectiveCamera(55, 1, 0.1, 100);
  sc.fog = new T.Fog(0x0b1220, 14, 40);

  sc.add(new T.AmbientLight(0x8899bb, 0.5));
  const pl = new T.PointLight(0x22d3ee, 1.5, 30);
  pl.position.set(0, 2, 0);
  sc.add(pl);

  const grid = new T.GridHelper(40, 40, 0x22d3ee, 0x1e3a5f);
  grid.position.y = -1.5;
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  sc.add(grid);

  const mat = c => new T.MeshStandardMaterial({
    color: c, emissive: c, emissiveIntensity: 0.4, roughness: 0.3, metalness: 0.3
  });

  const core = new T.Mesh(new T.IcosahedronGeometry(1.2, 3), mat(0x22d3ee));
  sc.add(core);

  const shell = new T.Mesh(
    new T.IcosahedronGeometry(1.9, 1),
    new T.MeshBasicMaterial({ color: 0x8b5cf6, wireframe: true, transparent: true, opacity: 0.35 })
  );
  sc.add(shell);

  // Lotus petals
  let amt = 0;
  const petals = [];
  [[8, 0.1, 0.75, 1.0, 0xf9a8d4], [8, 0.2, 1.1, 1.2, 0xf472b6], [10, 0.3, 1.5, 1.4, 0xfb7185]].forEach(([n, c, o, len, col], l) => {
    for (let i = 0; i < n; i++) {
      const g = new T.Group();
      g.position.y = -1.5;
      g.rotation.order = "YXZ";
      g.rotation.y = (i / n) * 6.283 + l * 0.3;
      const m = new T.Mesh(
        new T.SphereGeometry(1, 12, 8),
        new T.MeshStandardMaterial({
          color: col, emissive: col, emissiveIntensity: 0.25,
          transparent: true, opacity: 0.8, side: T.DoubleSide
        })
      );
      m.scale.set(0.42, len, 0.1);
      m.position.y = len;
      g.add(m);
      sc.add(g);
      petals.push({ g, c, o, l });
    }
  });

  // Equalizer bars
  const N = 48, bars = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.283;
    const b = new T.Mesh(new T.BoxGeometry(0.25, 1, 0.25), mat(0x8b5cf6));
    b.position.set(Math.cos(a) * 5, -1.5, Math.sin(a) * 5);
    b.userData.h = 0.2;
    sc.add(b);
    bars.push(b);
  }

  // Ripple rings
  const rings = [];
  for (let i = 0; i < 6; i++) {
    const m = new T.Mesh(
      new T.TorusGeometry(1, 0.03, 8, 64),
      new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0 })
    );
    m.rotation.x = Math.PI / 2;
    m.position.y = -1.4;
    m.visible = false;
    m.userData.age = -1;
    sc.add(m);
    rings.push(m);
  }

  // Particles
  const P = 300;
  const pp = new Float32Array(P * 3);
  for (let i = 0; i < P; i++) {
    pp[i * 3] = (Math.random() - 0.5) * 24;
    pp[i * 3 + 1] = Math.random() * 9 - 1;
    pp[i * 3 + 2] = (Math.random() - 0.5) * 24;
  }
  const pg = new T.BufferGeometry();
  pg.setAttribute("position", new T.BufferAttribute(pp, 3));
  const pts = new T.Points(pg, new T.PointsMaterial({ color: 0xa3e635, size: 0.08, transparent: true, opacity: 0.7 }));
  sc.add(pts);

  // Camera controls
  let yaw = 0, pitch = 0.35, drag = 0, lx, ly, lastRing = 0;
  canvas.addEventListener("pointerdown", e => {
    drag = 1; lx = e.clientX; ly = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (!drag) return;
    yaw -= (e.clientX - lx) * 0.006;
    pitch = Math.max(0.05, Math.min(1.2, pitch + (e.clientY - ly) * 0.004));
    lx = e.clientX; ly = e.clientY;
  });
  ["pointerup", "pointercancel"].forEach(n => canvas.addEventListener(n, () => (drag = 0)));

  new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h) {
      R.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
  }).observe(canvas);

  return {
    update(s, t, dt) {
      const L = s.level;

      core.scale.setScalar(1 + L * 1.1 + 0.04 * Math.sin(t * 2));
      core.rotation.y += dt * (0.3 + L * 3);
      shell.rotation.y -= dt * (0.2 + L * 2);
      shell.scale.setScalar(1 + L * 0.6);

      const hue = 0.52 + 0.22 * L;
      core.material.color.setHSL(hue, 0.9, 0.5 + 0.1 * L);
      core.material.emissive.setHSL(hue, 0.9, 0.5);
      core.material.emissiveIntensity = 0.3 + L * 1.6;
      pl.intensity = 1.2 + L * 5;
      pl.color.setHSL(hue, 0.9, 0.55);

      bars.forEach((b, i) => {
        const w = 0.5 + 0.5 * Math.abs(Math.sin(t * 3 + i * 0.7));
        const target = 0.2 + (s.speaking ? L : L * 0.4) * 7 * w + 0.15 * Math.sin(t + i);
        b.userData.h += (target - b.userData.h) * 0.25;
        b.scale.y = b.userData.h;
        b.position.y = -1.5 + b.userData.h / 2;
        b.material.color.setHSL(0.72 - 0.2 * L, 0.85, 0.55);
        b.material.emissive.setHSL(0.72 - 0.2 * L, 0.85, 0.5);
      });

      if (s.speaking && t - lastRing > 0.35) {
        const r = rings.find(x => x.userData.age < 0);
        if (r) {
          r.userData.age = 0;
          r.visible = true;
          lastRing = t;
        }
      }
      rings.forEach(r => {
        if (r.userData.age < 0) return;
        r.userData.age += dt;
        const a = r.userData.age;
        r.scale.setScalar(1 + a * 4.5);
        r.material.opacity = Math.max(0, 0.9 - a / 2);
        if (a > 2) {
          r.userData.age = -1;
          r.visible = false;
        }
      });

      amt += ((s.lotusOpen ? 1 : 0) - amt) * Math.min(1, dt * 2.5);
      petals.forEach(p => {
        p.g.rotation.x = p.c + (p.o - p.c) * Math.min(1, Math.max(0, amt * 1.2 - p.l * 0.1));
      });

      pts.rotation.y += dt * (0.03 + L * 0.5);

      if (!drag) yaw += dt * (0.12 + L * 0.4);
      cam.position.set(
        Math.sin(yaw) * 11 * Math.cos(pitch),
        Math.sin(pitch) * 11 + 1,
        Math.cos(yaw) * 11 * Math.cos(pitch)
      );
      cam.lookAt(0, 0.5, 0);
      R.render(sc, cam);
    }
  };
}
window.createVoiceWorld = createVoiceWorld;
// Follow the signal steps
window.WORLD_STAGES = [
  { icon: "🗣️", name: "Voice", text: "A person speaks near the lotus. Sound is just air vibrating, and louder sound means bigger vibrations." },
  { icon: "🎙️", name: "Sound sensor", text: "The sensor module acts like an ear. It turns the air vibrations into a small, changing voltage." },
  { icon: "🧠", name: "Arduino Uno", text: "The Arduino Uno reads that voltage thousands of times a second and works out how loud the sound is, from 0 to 1." },
  { icon: "⚖️", name: "Decision", text: "If the loudness crosses the threshold (the white line on the meter), the Arduino decides: someone is speaking." },
  { icon: "🪷", name: "Servo and lotus", text: "The servo turns and the petals open. After 3 seconds of silence it turns back and the lotus closes." }
];
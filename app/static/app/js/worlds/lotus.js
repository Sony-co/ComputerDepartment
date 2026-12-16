// The lotus for the voice world: layered petals that morph from a cupped bud to an open bloom, a seed pod,
// golden stamens, a stem and a lily pad. Written for three.js r128, the version project_detail.html loads.
//
//   const lotus = createLotus(THREE);   scene.add(lotus.group);
//   every frame: lotus.setBloom(0..1); lotus.update(dt);
//
// The outer ring of petals (and the green sepals) is already open at bloom 0. The middle and inner rings
// open as the bloom value rises, so the flower still goes from "closed" to "open" with the voice.
function createLotus(T, opts) {
  opts = opts || {};
  const SCALE = opts.scale || 2.3;                                  // model units -> world units
  const FLOOR = opts.floorY !== undefined ? opts.floorY : -1.46;    // top of the lily pad (the lab floor is at -1.5; a little clearance stops the grid lines poking through)

  // Procedural veined petal texture. The site renders without colour management, so the texture stays linear.
  function petalTexture(isSepal) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 512, 0, 0);
    if (isSepal) {
      g.addColorStop(0.0, '#7c9a58'); g.addColorStop(0.65, '#a8b884'); g.addColorStop(1.0, '#bd5a7c');
    } else {
      g.addColorStop(0.0, '#faf1ce');   // creamy ivory base
      g.addColorStop(0.35, '#fbe0ea');  // soft blush
      g.addColorStop(0.75, '#f08db4');  // rose body
      g.addColorStop(1.0, '#cf427a');   // deep rose tip
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = isSepal ? 'rgba(90,110,60,0.22)' : 'rgba(196,53,107,0.22)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 19; i++) {
      const s = (i / 18 - 0.5) * 2;
      ctx.beginPath();
      ctx.moveTo(128 + s * 22, 512);
      ctx.quadraticCurveTo(128 + s * 115, 256, 128 + s * 16, 10);
      ctx.stroke();
    }
    return new T.CanvasTexture(c);
  }

  // Cupped petal with a closed -> open morph target.
  function petalGeometry(o) {
    const length = o.length, width = o.width, closedInwardArch = 0.24, openOutwardReflex = 0.16;
    const uSegs = 14, vSegs = 22, count = (uSegs + 1) * (vSegs + 1);
    const closedPos = new Float32Array(count * 3), openPos = new Float32Array(count * 3), uvs = new Float32Array(count * 2);

    const evalPoint = (u, v, isOpen) => {
      const s = (u - 0.5) * 2;                                   // -1..1 across the petal
      const widthEnv = Math.sin(Math.PI * Math.pow(v, 0.72));
      const claw = 0.14 * (1 - v) * (1 - v);
      const halfW = width * 0.5 * Math.max(0.006, widthEnv + claw);
      const x = s * halfW;
      const cup = (isOpen ? 0.10 : 0.16) * Math.sin(Math.PI * Math.pow(v, 0.75));
      const spoonZ = -cup * (s * s - 0.32);
      const archZ = isOpen
        ? -0.05 * Math.sin(Math.PI * Math.min(1, v * 1.25)) + openOutwardReflex * Math.pow(Math.max(0, v - 0.35) / 0.65, 2)
        : -closedInwardArch * Math.pow(v, 1.85);
      const y = v * length * (isOpen ? 1 - 0.02 * v * v : 1 - 0.06 * v * v);
      return [x, y, spoonZ + archZ];
    };

    let p = 0, uv = 0;
    for (let iy = 0; iy <= vSegs; iy++) {
      const v = iy / vSegs;
      for (let ix = 0; ix <= uSegs; ix++) {
        const u = ix / uSegs;
        closedPos.set(evalPoint(u, v, false), p);
        openPos.set(evalPoint(u, v, true), p);
        uvs[uv++] = u; uvs[uv++] = v;
        p += 3;
      }
    }

    const indices = [], stride = uSegs + 1;
    for (let iy = 0; iy < vSegs; iy++) {
      for (let ix = 0; ix < uSegs; ix++) {
        const a = iy * stride + ix, b = a + 1, c = a + stride, d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    const normalsOf = (posArray) => {
      const tmp = new T.BufferGeometry();
      tmp.setAttribute('position', new T.BufferAttribute(posArray, 3));
      tmp.setIndex(indices);
      tmp.computeVertexNormals();
      const out = new Float32Array(tmp.getAttribute('normal').array);
      tmp.dispose();
      return out;
    };

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(closedPos, 3));
    geo.setAttribute('normal', new T.BufferAttribute(normalsOf(closedPos), 3));
    geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.morphAttributes.position = [new T.BufferAttribute(openPos, 3)];
    geo.morphAttributes.normal = [new T.BufferAttribute(normalsOf(openPos), 3)];
    return geo;
  }

  // Merge small parts into one geometry with per-part vertex colours (fewer draw calls on phones).
  function mergeParts(parts) {
    const pos = [], nor = [], col = [], idx = [];
    let off = 0;
    for (const part of parts) {
      const g = part.geo, c = new T.Color(part.color);
      const P = g.attributes.position, N = g.attributes.normal;
      for (let i = 0; i < P.count; i++) {
        pos.push(P.getX(i), P.getY(i), P.getZ(i));
        nor.push(N.getX(i), N.getY(i), N.getZ(i));
        col.push(c.r, c.g, c.b);
      }
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i++) idx.push(ix[i] + off);
      off += P.count;
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    out.setIndex(idx);
    return out;
  }

  const root = new T.Group();
  const head = new T.Group();
  root.add(head);

  // Seed pod and the seeds on its crown
  const pod = new T.Mesh(
    new T.CylinderGeometry(0.23, 0.08, 0.30, 28),
    new T.MeshStandardMaterial({ color: 0x9eb84a, roughness: 0.65 })
  );
  pod.position.y = 0.02;
  head.add(pod);

  const seedParts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r = i % 2 === 0 ? 0.14 : 0.07;
    seedParts.push({ geo: new T.SphereGeometry(0.02, 10, 8).translate(Math.cos(a) * r, 0.17, Math.sin(a) * r), color: 0x5b5e2c });
  }
  head.add(new T.Mesh(mergeParts(seedParts), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 })));

  // Ring of golden stamens (stalk + anther in one mesh each)
  const stamenGeo = mergeParts([
    { geo: new T.CylinderGeometry(0.005, 0.006, 0.30, 6).translate(0, 0.15, 0), color: 0xfae69c },
    { geo: new T.SphereGeometry(0.014, 8, 6).translate(0, 0.30, 0), color: 0xe59f24 },
  ]);
  const stamenMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });
  const stamens = [];
  for (let i = 0; i < 42; i++) {
    const angle = (i / 42) * Math.PI * 2, radius = 0.19 + (i % 2) * 0.025;
    const pivot = new T.Group();
    pivot.position.set(Math.sin(angle) * radius, 0.02, Math.cos(angle) * radius);
    pivot.rotation.order = 'YXZ';          // tilt outward in the stamen's own direction, not around world x
    pivot.rotation.y = angle;
    pivot.add(new T.Mesh(stamenGeo, stamenMat));
    head.add(pivot);
    stamens.push({ pivot, baseTilt: 0.16 + (i % 2) * 0.08 });
  }

  // Petals and sepals. Morph targets need the flags in r128.
  const petalTex = petalTexture(false), sepalTex = petalTexture(true);
  // The lab is lit in gamma space, so each petal also glows a little with its own texture. Inner rings glow a bit
  // more because they sit in the shade of the outer petals and would otherwise read as dark maroon.
  const glow = opts.petalGlow !== undefined ? opts.petalGlow : 0.16;
  const flowerMaterial = (tex, glowAmount, opacity, roughness) => new T.MeshStandardMaterial({
    map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: glowAmount,
    roughness, side: T.DoubleSide, transparent: true, opacity, depthWrite: false,
    morphTargets: true, morphNormals: true,
  });
  const sepalMat = flowerMaterial(sepalTex, glow * 0.7, 0.96, 0.55);
  const petalMat = flowerMaterial(petalTex, glow, 0.94, 0.45);
  const petalMidMat = flowerMaterial(petalTex, glow * 1.3, 0.94, 0.45);
  const petalInnerMat = flowerMaterial(petalTex, glow * 1.6, 0.94, 0.45);

  // rest = how open a whorl already is at silence (0 closed, 1 open). Outer whorls start open; the rest open with the voice.
  const whorls = [
    { count: 5, r: 0.26, y: -0.10, len: 0.78, wid: 0.42, cT: 0.22, oT: 1.54, rest: 1.0, b0: 0.0, b1: 0.65, mat: sepalMat, off: 0.1 },
    { count: 8, r: 0.30, y: -0.07, len: 1.06, wid: 0.55, cT: 0.15, oT: 1.32, rest: 1.0, b0: 0.02, b1: 0.74, mat: petalMat, off: 0.0 },
    { count: 8, r: 0.28, y: -0.04, len: 1.00, wid: 0.50, cT: 0.12, oT: 1.04, rest: 0.35, b0: 0.0, b1: 0.6, mat: petalMidMat, off: Math.PI / 8 },
    { count: 9, r: 0.27, y: -0.01, len: 0.92, wid: 0.45, cT: 0.10, oT: 0.75, rest: 0.0, b0: 0.12, b1: 0.8, mat: petalInnerMat, off: 0.22 },
    { count: 9, r: 0.25, y: 0.015, len: 0.82, wid: 0.40, cT: 0.08, oT: 0.44, rest: 0.0, b0: 0.26, b1: 1.0, mat: petalInnerMat, off: 0.55 },
  ];
  const petals = [];
  for (const w of whorls) {
    const geo = petalGeometry({ length: w.len, width: w.wid });
    for (let i = 0; i < w.count; i++) {
      const angle = (i / w.count) * Math.PI * 2 + w.off;
      const carrier = new T.Group();
      carrier.rotation.y = angle;
      carrier.position.y = w.y;
      const pivot = new T.Group();
      pivot.position.set(0, 0, w.r);
      const mesh = new T.Mesh(geo, w.mat);
      pivot.add(mesh);
      carrier.add(pivot);
      head.add(carrier);
      petals.push({ pivot, mesh, cT: w.cT, oT: w.oT, rest: w.rest, b0: w.b0, b1: w.b1 });
    }
  }

  // Stem and lily pad
  const stem = new T.Mesh(new T.CylinderGeometry(0.05, 0.055, 0.45, 14), new T.MeshStandardMaterial({ color: 0x4e7833, roughness: 0.65 }));
  stem.position.y = -0.25;
  head.add(stem);
  const pad = new T.Mesh(new T.CylinderGeometry(1.45, 1.45, 0.02, 48), new T.MeshStandardMaterial({ color: 0x244a2a, roughness: 0.55 }));
  pad.position.set(0.18, -0.36, -0.1);
  root.add(pad);

  root.scale.setScalar(SCALE);
  root.position.y = FLOOR + 0.35 * SCALE;   // pad top (-0.35 in model units) sits on the floor

  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  let targetBloom = 0, currentBloom = 0;

  // The flower is perfectly still apart from the slow open/close easing:
  // no bobbing, tilting, swaying or shimmering, and the voice level does not move it.
  return {
    group: root,
    setBloom(v) { targetBloom = Math.max(0, Math.min(1, v)); },
    setAudioLevel() {},   // accepted so existing callers keep working; intentionally ignored
    update(dt) {
      currentBloom += (targetBloom - currentBloom) * (1 - Math.exp(-3.2 * dt));

      for (const p of petals) {
        const localB = p.rest + (1 - p.rest) * smoothstep(p.b0, p.b1, currentBloom);
        p.pivot.rotation.x = T.MathUtils.lerp(p.cT, p.oT, localB);
        p.mesh.morphTargetInfluences[0] = localB;
      }

      const flare = T.MathUtils.lerp(-0.08, 0.22, smoothstep(0.25, 1.0, currentBloom));
      for (const st of stamens) {
        st.pivot.rotation.x = st.baseTilt + flare;
      }
    },
  };
}
// Игрок, руки, молот, управление и главный цикл
const cam = {
    x: 3.5,
    y: 19,
    z: 18,
    yaw: -0.05,
    pitch: -0.36,
    fov: 1,
    shake: 0,
    f: [0, 0, -1],
    r: [1, 0, 0],
    u: [0, 1, 0],
    bob: 0,
    base: 0,
  },
  G_ = { slow: false, run: false, tons: 0, hits: 0 };
const inp = { mx: 0, my: 0, keys: {} },
  $ = (i) => document.getElementById(i);
const EYE = 19;
let hand, sleeve;
const ham = {
  tool: 0,
  held: null,
  state: 'idle',
  t: 0,
  side: false,
  ch: 0,
  G: [0, 0, 0],
  q: [0, 0, 0, 1],
  tgt: null,
  from: null,
  to: null,
};

// ── модели: кувалда, кисть (поле расстояний → сетка), рукав ──
function lathe(pts, ax, t, sides, flat) {
  // нормали усредняются между кольцами, если излом меньше 40 градусов: шар и рукоять гладкие
  const sl = pts.slice(1).map((q, i) => {
      const dr = q[1] - pts[i][1],
        dh = q[0] - pts[i][0],
        l = Math.hypot(dr, dh) || 1;
      return [-dr / l, dh / l];
    }),
    jn = (a, b) =>
      a && b && a[0] * b[0] + a[1] * b[1] > 0.76
        ? ((l) => [(a[0] + b[0]) / l, (a[1] + b[1]) / l])(Math.hypot(a[0] + b[0], a[1] + b[1]) || 1)
        : null;
  const V = (h, R, g) => {
    const c = Math.cos(g),
      q = Math.sin(g);
    return ax ? [q * R, h, c * R] : [h, c * R, q * R];
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, r] = pts[i],
      [b, s] = pts[i + 1],
      na = jn(sl[i], sl[i - 1]) || sl[i],
      nb = jn(sl[i], sl[i + 1]) || sl[i];
    for (let k = 0; k < sides; k++) {
      const g0 = (k / sides) * 6.28319,
        g1 = ((k + 1) / sides) * 6.28319,
        A = V(a, r, g0),
        B = V(a, r, g1),
        C = V(b, s, g1),
        D = V(b, s, g0);
      if (flat === true && sides < 9) {
        quad(A, B, C, D, t);
        continue;
      }
      const g = ((k + 0.5) / sides) * 6.28319,
        f0 = flat && sides < 12 ? g : g0,
        f1 = flat && sides < 12 ? g : g1,
        N = (n, q) => V(n[0], n[1], q);
      for (const [p, n] of [
        [A, N(na, f0)],
        [B, N(na, f1)],
        [C, N(nb, f1)],
        [A, N(na, f0)],
        [C, N(nb, f1)],
        [D, N(nb, f0)],
      ])
        vert(...p, ...n, t);
    }
  }
}
const cap = (p, a, b, r, r2 = r) => {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    h = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / dot3(ab, ab), 0, 1);
  return Math.hypot(p[0] - a[0] - ab[0] * h, p[1] - a[1] - ab[1] * h, p[2] - a[2] - ab[2] * h) - r - (r2 - r) * h;
};
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
function handSDF(p) {
  let d = 9;
  const q = [Math.abs(p[0] + 0.2) - 0.36, Math.abs(p[1]) - 0.42, Math.abs(p[2] - 0.44) - 0.07];
  d = Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(0, Math.max(...q)) - 0.15;
  d = smin(d, cap(p, [-0.5, -0.05, 0.4], [-1.7, -0.14, 0.3], 0.36, 0.33), 0.35);
  d = smin(d, cap(p, [-0.35, 0.3, 0.46], [-0.75, 0.12, 0.36], 0.26), 0.25);
  for (let i = 0; i < 4; i++) {
    const y = -0.44 + i * 0.29,
      r = i ? 0.145 : 0.125,
      g = i ? 0 : -0.03,
      F = [
        [0.08, y, 0.53 + g],
        [0.46, y + 0.01, 0.27],
        [0.45, y, -0.24],
        [0.06, y - 0.02, -0.47],
      ];
    let f = Math.min(cap(p, F[0], F[1], r * 1.08, r * 1.04), cap(p, F[1], F[2], r * 1.05, r * 0.97));
    f = smin(f, cap(p, F[2], F[3], r * 0.97, r * 0.84), 0.05);
    const kn = Math.hypot(p[0] - F[1][0], p[1] - F[1][1], p[2] - F[1][2]) - r * 1.12;
    f = smin(f, kn, 0.06);
    d = smin(d, f, i ? 0.055 : 0.05);
  }
  let th = smin(
    cap(p, [-0.5, 0.3, 0.3], [-0.5, 0.66, -0.06], 0.19, 0.165),
    cap(p, [-0.5, 0.66, -0.06], [-0.12, 0.78, -0.42], 0.16, 0.125),
    0.05,
  );
  return smin(d, th, 0.12);
}
function sdfMesh(sdf, lo, hi, n, t) {
  const s = [0, 1, 2].map((i) => (hi[i] - lo[i]) / n),
    N = n + 1,
    D = new Float32Array(N ** 3),
    id = (x, y, z) => x + y * N + z * N * N;
  for (let z = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) D[id(x, y, z)] = sdf([lo[0] + x * s[0], lo[1] + y * s[1], lo[2] + z * s[2]]);
  const V = new Map(),
    E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ],
    vv = (x, y, z) => {
      const k = id(x, y, z);
      let v = V.get(k);
      if (v) return v;
      let c = 0,
        P = [0, 0, 0];
      for (const [a, b] of E) {
        const A = [a & 1, (a >> 1) & 1, a >> 2],
          B = [b & 1, (b >> 1) & 1, b >> 2],
          da = D[id(x + A[0], y + A[1], z + A[2])],
          db = D[id(x + B[0], y + B[1], z + B[2])];
        if (da < 0 !== db < 0) {
          const q = da / (da - db);
          for (let i = 0; i < 3; i++) P[i] += A[i] + (B[i] - A[i]) * q;
          c++;
        }
      }
      P = [0, 1, 2].map((i) => lo[i] + ([x, y, z][i] + P[i] / (c || 1)) * s[i]);
      const e = 0.012,
        g = nrm(
          [0, 1, 2].map((i) => {
            const a = P.slice(),
              b = P.slice();
            a[i] += e;
            b[i] -= e;
            return sdf(a) - sdf(b);
          }),
        );
      v = [...P, ...g];
      V.set(k, v);
      return v;
    };
  for (let z = 1; z < n; z++)
    for (let y = 1; y < n; y++)
      for (let x = 1; x < n; x++) {
        const d = D[id(x, y, z)] < 0;
        for (let a = 0; a < 3; a++) {
          const e = [0, 0, 0];
          e[a] = 1;
          if (d === D[id(x + e[0], y + e[1], z + e[2])] < 0) continue;
          const u = [0, 0, 0],
            w = [0, 0, 0];
          u[(a + 1) % 3] = 1;
          w[(a + 2) % 3] = 1;
          const q = [
            vv(x - u[0] - w[0], y - u[1] - w[1], z - u[2] - w[2]),
            vv(x - w[0], y - w[1], z - w[2]),
            vv(x, y, z),
            vv(x - u[0], y - u[1], z - u[2]),
          ];
          if (!d) q.reverse();
          for (const i of [0, 1, 2, 0, 2, 3]) vert(...q[i], t);
        }
      }
}
function setPart(p, pos, q) {
  const b = p.body;
  [b.px, b.py, b.pz] = pos;
  [b.qx, b.qy, b.qz, b.qw] = q;
  p.wx = pos[0];
  p.wy = pos[1];
  p.wz = pos[2];
  writeSlot(p);
}

// ── позы молота в осях камеры ──
const c2w = (v) => [0, 1, 2].map((i) => cam.r[i] * v[0] + cam.u[i] * v[1] - cam.f[i] * v[2]);
const slerp = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
    s = 1;
  if (d < 0) {
    d = -d;
    s = -1;
  }
  let x = 1 - t,
    y = t * s;
  if (d < 0.999) {
    const o = Math.acos(d),
      n = Math.sin(o);
    x = Math.sin(o * (1 - t)) / n;
    y = (Math.sin(o * t) / n) * s;
  }
  const r = [0, 1, 2, 3].map((i) => a[i] * x + b[i] * y),
    l = Math.hypot(...r);
  return r.map((v) => v / l);
};
const poseQ = (u, f) => {
  const Y = nrm(u);
  let X = f.map((v, i) => v - Y[i] * dot3(f, Y));
  X = nrm(X);
  return quat3(X, Y, cr3(X, Y));
};
// ── ходьба великана ──
let stride = 0,
  foot = 1;
const _w = [];
function stepPlayer(dt) {
  const k = inp.keys;
  let mx = inp.mx + (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0),
    my = inp.my + (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0);
  const l = Math.hypot(mx, my);
  if (l > 1) {
    mx /= l;
    my /= l;
  }
  const sp = 11 + (k.ShiftLeft ? 7 : 0),
    vx = (Math.cos(cam.yaw) * mx + Math.sin(cam.yaw) * my) * sp,
    vz = (Math.sin(cam.yaw) * mx - Math.cos(cam.yaw) * my) * sp;
  const free = (x, z) => {
    query(x - 1.7, 3, z - 1.7, x + 1.7, 9e2 / 9, z + 1.7, _w);
    for (const p of _w)
      if (
        p.wy + p.ey > 5.2 &&
        !p.keep &&
        p.mat !== 'glass' &&
        p.mat !== 'tree' &&
        !(p.mat === 'metal') &&
        (p.body.st || p.mass > 0.8)
      )
        return false;
    return true;
  };
  const nx = clamp(cam.x + vx * dt, -CITY.half, RV && RV.b > 400 ? RV.a + 46 : CITY.half),
    nz = clamp(cam.z + vz * dt, -CITY.half, CITY.half),
    stuck = !free(cam.x, cam.z);
  if (stuck || free(nx, cam.z)) cam.x = nx;
  if (stuck || free(cam.x, nz)) cam.z = nz;
  const v = Math.hypot(vx, vz);
  if (v > 0.5) {
    stride += v * dt;
    cam.bob += v * dt * 0.5;
    if (stride > 5.6) {
      stride = 0;
      foot = -foot;
      const x = cam.x + Math.cos(cam.yaw) * foot * 1.3,
        z = cam.z + Math.sin(cam.yaw) * foot * 1.3;
      play('step', x, 0, z, 0.9);
      if (groundH(x, z) > -0.5) {
        FX.dust(x, 0.2, z, 0.8, 5, null);
        FX.stain(x, z, 1.6, 0.1, 0.22);
      }
      cam.shake = Math.min(1, cam.shake + 0.1);
      wakeNear(x, 1, z, 3);
      const wet = groundH(x, z) < -1.4;
      if (wet) FX.splash(x, z, 0.7);
      const o = [];
      query(x - 1.3, 0, z - 1.3, x + 1.3, 2.6, z + 1.3, o);
      if (o.some((p) => p.mass > 0.1 && !p.keep && p.wy + p.ey < 4.4)) {
        const r = hammerHit([x, 0.7, z], [0, -1, 0], 1.25, 0.25);
        if (r.mats.metal) play('metal', x, 0, z, 0.8);
        if (r.mats.concrete || r.mats.brick) {
          play('rubble', x, 0, z, 0.8);
          FX.gravel(x, 0.5, z, 0.8, 0.2, 0.8, 'concrete', 10, [0, 1, 0]);
        }
      }
    }
  }
  query(cam.x - 1, 0, cam.z - 1, cam.x + 1, 5, cam.z + 1, _w);
  let h = 0;
  for (const p of _w) if (!p.body.st && p.wy + p.ey < 5 && p.mat !== 'tree') h = Math.max(h, p.wy + p.ey);
  const gy = groundH(cam.x, cam.z);
  let deck = gy;
  if (gy < -0.4) for (const p of _w) if (p.body.st && p.slab && p.wy > -1) deck = 0.1;
  cam.base += (deck + h * 0.8 - cam.base) * Math.min(1, dt * 4);
}
function updateCam(dt, t) {
  cam.shake *= Math.exp(-dt * 5.5);
  const s = cam.shake * 0.024,
    a = cam.yaw + Math.sin(t * 47) * s,
    b = clamp(cam.pitch + Math.sin(t * 39 + 1) * s, -1.45, 1.2),
    c = Math.sin(t * 33) * s * 0.8,
    cp = Math.cos(b),
    sp = Math.sin(b);
  cam.f = [Math.sin(a) * cp, sp, -Math.cos(a) * cp];
  const r0 = [Math.cos(a), 0, Math.sin(a)],
    u0 = cr3(r0, cam.f);
  cam.r = r0.map((v, i) => v * Math.cos(c) + u0[i] * Math.sin(c));
  cam.u = u0.map((v, i) => v * Math.cos(c) - r0[i] * Math.sin(c));
  const wantL = ham.state === 'strike' || ham.state === 'hit' ? ham.lean || 0 : 0;
  cam.lean = (cam.lean || 0) + (wantL - (cam.lean || 0)) * Math.min(1, dt * (wantL ? 14 : 4));
  cam.y = EYE - cam.lean + cam.base + Math.sin(cam.bob * 1.12) * 0.22 + Math.sin(t * 1.3) * 0.05;
  const asp = R_.w / R_.h;
  cam.fov = asp < 1 ? 1.28 : 1.02;
}

let cost = 0,
  acc = 0,
  T0 = 0,
  anT = 0;
const H60 = 1 / 60;
function tick(dt) {
  stream(dt);
  const s = G_.slow ? 0.22 : 1;
  T0 += dt;
  updateCam(dt, T0);
  if (G_.run) stepPlayer(dt);
  stepHammer(dt * (G_.slow ? 0.45 : 1));
  acc = Math.min(acc + dt * s, H60 * (cost > 11 ? 1.1 : 2.2));
  while (acc >= H60) {
    acc -= H60;
    holdStep();
    const q = performance.now();
    step(H60);
    cost += (performance.now() - q - cost) * 0.1;
    stepFX(H60);
  }
  anT += dt * s;
  if (anT > 0.12) {
    anT = 0;
    for (const B of buildings)
      if (B.dirty && (B.state === undefined || B.state === 2)) {
        analyse(B);
        break;
      }
  }
}
function resetWorld(C = CITY || CITIES[0]) {
  DRV.length = 0;
  pieces.clear();
  bodies.length = joints.length = buildings.length = 0;
  sgrid.clear();
  WORLD.pieces.length = 0;
  segReset();
  vU8.fill(0);
  folReset();
  slotFree.length = 0;
  for (let i = MAXP - 1; i >= 0; i--) slotFree.push(i);
  xf.fill(0);
  rowDirty.fill(1);
  stain.fill(0);
  stainDirty = true;
  FXS.gn = FXS.gi = 0;
  FXS.d.length = 0;
  loadCity(C);
  buildArm();
  ham.held = null;
  won.clear();
  selectTool(ham.tool);
  const s = (LV.want && startNear(LV.want)) || C.start;
  Object.assign(cam, { x: s[0], z: s[1], yaw: s[2], pitch: s[3], base: 0, shake: 0, lean: 0 });
  needNear(s[0], s[1], COARSE ? 34 : 46);
  spawnTraffic();
  for (const B of buildings)
    if (B.state === undefined) {
      let x = 0,
        z = 0,
        y = 0,
        n = 0;
      for (const p of B.set) {
        x += p.wx;
        z += p.wz;
        y = Math.max(y, p.wy);
        n++;
      }
      B.cen = [x / n, y, z / n];
    } else B.cen = [(B.rect[0] + B.rect[2]) / 2, B.top, (B.rect[1] + B.rect[3]) / 2];
  cityGL();
  G_.tons = G_.cars = G_.hits = 0;
  ham.state = 'idle';
  updateCam(0, 0);
  stepHammer(0);
}

// ── экран и управление ──
let scale = 1,
  slowF = 0,
  okF = 0,
  ao = true,
  avg = 16;
const coarse = matchMedia('(pointer:coarse)').matches;
function fit() {
  const d = Math.min(devicePixelRatio || 1, 2) * scale;
  resizeGL(Math.max(2, (innerWidth * d) | 0), Math.max(2, (innerHeight * d) | 0));
}
let whT = 0;
function bindInput() {
  TOOLS.forEach((t, i) => {
    const b = document.createElement('button');
    b.innerHTML = `<svg viewBox="0 0 24 24">${t.icon}</svg>`;
    b.setAttribute('aria-label', t.name);
    b.onclick = () => {
      selectTool(i);
      toast(t.name);
    };
    $('tools').append(b);
  });
  selectTool(ham.tool);
  $('time').onclick = () => {
    setEnv((envI + 1) % ENVS.length);
    toast(ENV.name);
  };
  const cv = $('c'),
    joy = $('joy'),
    kn = $('kn'),
    P = new Map();
  const down = (e) => {
    if (!G_.run) return;
    e.preventDefault();
    const left = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.38;
    if (left && ![...P.values()].some((p) => p.j)) {
      P.set(e.pointerId, { j: 1, x: e.clientX, y: e.clientY });
      joy.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`;
    } else P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType === 'mouse') {
      if (document.pointerLockElement !== cv)
        try {
          const q = cv.requestPointerLock && cv.requestPointerLock();
          q && q.catch && q.catch(() => {});
        } catch (_) {}
      press(e.button === 2);
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch (_) {}
  };
  const look = (dx, dy) => {
    cam.yaw += dx * 0.0042;
    cam.pitch = clamp(cam.pitch - dy * 0.0038, -1.4, 1);
  };
  addEventListener('pointermove', (e) => {
    if (document.pointerLockElement === cv) {
      look(e.movementX * 0.6, e.movementY * 0.6);
      return;
    }
    const p = P.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (p.j) {
      const l = Math.hypot(dx, dy),
        k = Math.min(1, 52 / (l || 1));
      kn.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      inp.mx = (dx * k) / 52;
      inp.my = (-dy * k) / 52;
    } else {
      look(dx, dy);
      p.x = e.clientX;
      p.y = e.clientY;
    }
  });
  const up = (e) => {
    const p = P.get(e.pointerId);
    if (!p) return;
    P.delete(e.pointerId);
    if (p.j) {
      inp.mx = inp.my = 0;
      joy.style.opacity = 0;
      kn.style.transform = '';
    }
    if (p.h || e.pointerType === 'mouse') release();
  };
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, up);
  cv.addEventListener('pointerdown', down);
  addEventListener('contextmenu', (e) => e.preventDefault());
  for (const [id, s] of [
    ['b1', false],
    ['b2', true],
  ])
    $(id).addEventListener('pointerdown', (e) => {
      e.preventDefault();
      P.set(e.pointerId, { x: e.clientX, y: e.clientY, h: 1 });
      press(s);
    });
  addEventListener('keydown', (e) => {
    inp.keys[e.code] = true;
    if (e.repeat || !G_.run) return;
    if (e.code === 'Space') {
      e.preventDefault();
      press(false);
    }
    if (e.code === 'KeyE') press(true);
    if (e.code === 'KeyQ') $('slow').click();
    if (e.code === 'KeyT') $('time').click();
    if (/^Digit[1-7]$/.test(e.code)) selectTool(+e.code[5] - 1);
  });
  addEventListener(
    'wheel',
    (e) => {
      if (G_.run && Math.abs(e.deltaY) > 4 && performance.now() - whT > 140) {
        whT = performance.now();
        selectTool((ham.tool + (e.deltaY > 0 ? 1 : TOOLS.length - 1)) % TOOLS.length);
      }
    },
    { passive: true },
  );
  addEventListener('keyup', (e) => {
    inp.keys[e.code] = false;
    if (e.code === 'Space' || e.code === 'KeyE') release();
  });
  addEventListener('blur', () => {
    inp.keys = {};
    release();
  });
  $('slow').onclick = () => {
    G_.slow = !G_.slow;
    $('slow').setAttribute('aria-pressed', G_.slow);
  };
  $('snd').onclick = () => {
    SND.on = !SND.on;
    $('snd').setAttribute('aria-pressed', SND.on);
    if (SND.master) SND.master.gain.value = SND.on ? 0.85 : 0;
  };
  $('new').onclick = () => (LV.def ? play_(LV.c, LV.i) : play_(LV.c, -1));
  $('home').onclick = () => showMenu();
  $('go').onclick = () => {
    initAudio();
    showMenu();
  };
  document.addEventListener(
    'touchmove',
    (e) => {
      if (!e.target.closest('.scr')) e.preventDefault();
    },
    { passive: false },
  );
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 300));
}
let last = 0,
  hudT = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const raw = t - last;
  last = t;
  if (document.hidden || raw <= 0) return;
  const dt = Math.min(raw / 1000, 0.05);
  avg += (Math.min(raw, 100) - avg) * 0.06;
  if (t > 4000 && raw < 200) {
    if (avg > 27) {
      if (++slowF > 50) {
        slowF = okF = 0;
        if (scale > 0.5) {
          scale = Math.max(0.5, scale - 0.1);
          fit();
        } else if (GRASSN) GRASSN = 0;
        else if (ao) ao = false;
        else MAXAWAKE = 240;
      }
    } else slowF = 0;
  }
  if (!G_.run) cam.yaw += dt * 0.035;
  tick(dt);
  levelTick(dt);
  packFX();
  renderFrame(cam, T0, ao);
  hudT += dt;
  if (hudT > 0.2) {
    hudT = 0;
    hud();
  }
  $('b1').style.setProperty('--c', !ham.side && ham.state === 'wind' ? ham.ch : 0);
  $('b2').style.setProperty('--c', ham.side && ham.state === 'wind' ? ham.ch : 0);
}
const won = new Set();
let toastT = 0;
function toast(t, ms = 1900) {
  const e = $('toast');
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => e.classList.remove('on'), ms);
}
async function boot() {
  try {
    initGL($('c'));
    await loadPhotos((k) => {
      $('go').textContent = `Загрузка ${Math.round(k * 100)}%`;
    });
    $('go').textContent = 'Строю город…';
    await new Promise((r) => setTimeout(r, 30));
    if (coarse) {
      scale = 0.8;
      MAXAWAKE = 380;
    }
    fit();
    resetWorld();
    bindInput();
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      $('msg').textContent = 'Видеопамять закончилась — перезагрузите страницу.';
      document.body.classList.remove('play');
    });
    $('go').disabled = false;
    $('go').textContent = 'Играть';
    buildMenu();
    if (!window.TEST) requestAnimationFrame(loop);
  } catch (e) {
    $('msg').textContent = 'Игра не запустилась: ' + e.message;
    $('go').hidden = true;
    console.error(e);
  }
}
setTimeout(boot, 30);

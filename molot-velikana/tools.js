// Предметы, которыми бьёт великан. Ось Y — рукоять, +X — бьющая сторона
const tool = (id, name, o) => ({
  id,
  name,
  grip: 5.2,
  front: 1.5,
  R: 1,
  push: 1,
  seeds: 1,
  crack: 1,
  brk: 1,
  deep: 1,
  time: 0.17,
  wind: 0.3,
  ...o,
});
const TOOLS = [
  tool('sledge', 'Кувалда', { deep: 2, icon: '<path d="M4 4h11v6H4zM9.500 10v11"/>' }),
  tool('pick', 'Кирка', {
    grip: 5.6,
    front: 2.5,
    R: 0.7,
    push: 0.55,
    seeds: 1.5,
    crack: 2.1,
    deep: 4,
    time: 0.15,
    icon: '<path d="M3 10c4-6 14-6 18 0M12 6v15"/>',
  }),
  tool('block', 'Арматура с бетоном', {
    grip: 5.4,
    front: 1.05,
    R: 1.22,
    push: 1.25,
    deep: 2,
    time: 0.19,
    icon: '<path d="M7 3l8-1 3 5-2 5-7 1-4-5zM11 13l-2 9"/>',
  }),
  tool('rail', 'Рельс', {
    grip: 7,
    front: 0.5,
    R: 0.95,
    push: 1.5,
    deep: 2,
    line: 3,
    time: 0.22,
    wind: 0.38,
    icon: '<path d="M18 2L5 19M21 4L8 21M18 2l3 2M5 19l3 2"/>',
  }),
  tool('ball', 'Шар на цепи', {
    grip: 5.3,
    front: 1.35,
    R: 1.55,
    push: 1.35,
    seeds: 1.3,
    deep: 3,
    time: 0.27,
    wind: 0.42,
    icon: '<path d="M4 3l3 3M9 7.500l1.500 1.500"/><circle cx="15.500" cy="15.500" r="5.500"/>',
  }),
  tool('pan', 'Сковорода', {
    grip: 5,
    front: 0.3,
    R: 1.5,
    push: 2.6,
    seeds: 0.7,
    brk: 0.55,
    time: 0.15,
    icon: '<circle cx="10" cy="9" r="6.500"/><path d="M14.500 14l6 7"/>',
  }),
  tool('hand', 'Рука', {
    grip: 0,
    front: 0.85,
    R: 0.85,
    push: 1.3,
    time: 0.12,
    wind: 0.2,
    icon: '<path d="M8 12V6a1.500 1.500 0 013 0v5V4.500a1.500 1.500 0 013 0V11V6a1.500 1.500 0 013 0v8c0 5-2 7-5.500 7S6 19 4.500 15.500L3.500 13c-.5-1.500 1.500-2.500 2.500-1z"/>',
  }),
].map((t) => ({ ...t, icon: t.icon.replace(/(\.\d)00/g, '$1') }));
let toolP = [],
  links = [],
  ballP;
const rope = [],
  RN = 8,
  SEG = 0.47;

function buildArm() {
  const mk = (f) =>
    makePiece({ rest: [0, 0, 0], half: [0.1, 0.1, 0.1], mass: 1, mat: 'metal', body: new Body(), keep: true, mesh: f });
  const wood = (top, r = 1) =>
      lathe(
        [
          [-1.4, 0.001],
          [-1.4, 0.28 * r],
          [-1.3, 0.33 * r],
          [-1.05, 0.345 * r],
          [-0.75, 0.29 * r],
          [0, 0.25 * r],
          [1.5, 0.235 * r],
          [3.4, 0.25 * r],
          [top, 0.215 * r],
          [top, 0.001],
        ],
        1,
        T.HWOOD,
        16,
      ),
    move = (s, x, y, z) => {
      for (let i = s; i < mbC; i++) {
        mbP[i * 3] += x;
        mbP[i * 3 + 1] += y;
        mbP[i * 3 + 2] += z;
      }
    };
  toolP = [
    mk(() => {
      wood(6.05);
      let s = mbC;
      lathe(
        [
          [-1.62, 0.001],
          [-1.62, 0.56],
          [-1.56, 0.66],
          [-1.44, 0.745],
          [-1.2, 0.77],
          [-0.92, 0.77],
          [-0.74, 0.7],
          [-0.6, 0.665],
          [0.6, 0.665],
          [0.74, 0.7],
          [0.92, 0.77],
          [1.2, 0.77],
          [1.44, 0.745],
          [1.56, 0.66],
          [1.62, 0.56],
          [1.62, 0.001],
        ],
        0,
        T.HSTEEL,
        24,
      );
      move(s, 0, 5.2, 0);
      gridBox(-0.17, 0.17, 5.98, 6.1, -0.05, 0.05, 1, 1, 1, T.HSTEEL);
      lathe(
        [
          [4.3, 0.262],
          [4.32, 0.285],
          [4.46, 0.285],
          [4.48, 0.262],
        ],
        1,
        T.HSTEEL,
        14,
      );
    }),
    mk(() => {
      wood(6.1);
      const S = [];
      for (let i = 0; i <= 20; i++) {
        const t = (i / 20) * 2 - 1,
          a = Math.abs(t),
          w = t > 0 ? 0.36 * (1 - a) + 0.035 : 0.3 * (1 - a) + 0.06,
          h = t > 0 ? 0.36 * (1 - a) + 0.035 : 0.32 * (1 - a) + 0.3 * a ** 3 + 0.04;
        S.push([[t * 2.55, 5.6 + 0.1 - 0.95 * t * t, 0], w, t > 0 ? h : h]);
      }
      const P = S.map(([c, w, h]) => {
        const o = [];
        for (let k = 0; k <= 10; k++) {
          const g = (k / 10) * 6.28319,
            q = Math.cos(g),
            r = Math.sin(g);
          o.push([c[0], c[1] + Math.sign(q) * Math.abs(q) ** 0.6 * w, c[2] + Math.sign(r) * Math.abs(r) ** 0.6 * h]);
        }
        return o;
      });
      smoothGrid(P, () => T.HSTEEL);
      lathe(
        [
          [5.1, 0.23],
          [5.12, 0.4],
          [6, 0.4],
          [6.02, 0.2],
        ],
        1,
        T.HSTEEL,
        14,
      );
    }),
    mk(() => {
      rod(
        [
          [0, -1.6, 0],
          [0.02, 0, 0],
          [-0.03, 2, 0.02],
          [0.03, 3.6, 0],
          [0, 4.8, 0],
        ],
        0.2,
        T.REBAR,
        9,
      );
      for (let y = -1.4; y < 4.6; y += 0.2)
        lathe(
          [
            [y, 0.2],
            [y + 0.03, 0.235],
            [y + 0.07, 0.235],
            [y + 0.1, 0.2],
          ],
          1,
          T.REBAR,
          9,
        );
      const R = 9,
        A = [];
      for (let i = 0; i <= 5; i++) {
        const o = [];
        for (let k = 0; k < R; k++) {
          const g = (k / R) * 6.2832,
            e = i === 0 || i === 5 ? 0.72 : 1.05,
            r = e * (0.82 + 0.3 * hash1(i * 13 + k * 3.1));
          o.push([Math.cos(g) * r, 4.5 + i * 0.37 + (hash1(i * 7 + k) - 0.5) * 0.22, Math.sin(g) * r * 0.92]);
        }
        A.push(o);
      }
      for (let i = 0; i < 5; i++)
        for (let k = 0; k < R; k++) {
          const j = (k + 1) % R;
          tri(A[i][k], A[i + 1][k], A[i + 1][j], T.FRACT);
          tri(A[i][k], A[i + 1][j], A[i][j], T.FRACT);
        }
      for (let k = 0; k < R; k++) {
        const j = (k + 1) % R;
        tri([0, 4.45, 0], A[0][k], A[0][j], T.FRACT);
        tri([0, 6.45, 0], A[5][j], A[5][k], T.FRACT);
      }
      for (const [x, z, a] of [
        [0.4, 0.2, 0.5],
        [-0.4, 0.3, -0.4],
        [0, -0.5, 0.2],
        [0.3, -0.3, 0.6],
      ])
        rod(
          [
            [x, 6.1, z],
            [x + a * 0.2, 6.8, z],
            [x + a, 7.2 + a * 0.4, z + a * 0.4],
          ],
          0.06,
          T.REBAR,
          5,
        );
    }),
    mk(() => {
      const g = (x0, x1, z) => gridBox(x0, x1, -2, 9, -z, z, 1, 14, 1, T.STEEL);
      g(-0.5, -0.38, 0.42);
      g(-0.38, 0.28, 0.08);
      gridBox(0.28, 0.52, -2, 9, -0.2, 0.2, 1, 14, 1, T.HSTEEL);
      for (const y of [7.7, 8.3]) gridBox(-0.18, 0.06, y, y + 0.22, -0.11, 0.11, 1, 1, 1, T.RUBBER);
      for (const y of [-0.9, -0.3, 0.3, 0.9]) gridBox(-0.55, 0.57, y - 0.2, y + 0.2, -0.46, 0.46, 1, 1, 1, T.CLOTH);
    }),
    mk(() => {
      wood(1.7);
      lathe(
        [
          [1.4, 0.3],
          [1.45, 0.34],
          [1.75, 0.34],
          [1.85, 0.2],
          [1.95, 0.12],
          [1.98, 0.01],
        ],
        1,
        T.HSTEEL,
        14,
      );
    }),
    mk(() => {
      gridBox(-0.1, 0.1, -1.5, 3.2, -0.27, 0.27, 1, 8, 2, T.IRON);
      lathe(
        [
          [-1.55, 0.01],
          [-1.52, 0.28],
          [-1.2, 0.34],
          [-1, 0.3],
        ],
        1,
        T.IRON,
        10,
      );
      const s = mbC;
      lathe(
        [
          [-0.55, 0.001],
          [-0.55, 1.62],
          [-0.5, 1.7],
          [0.02, 1.98],
          [0.1, 2],
          [0.1, 1.9],
          [0.02, 1.86],
          [-0.4, 1.6],
          [-0.42, 0.001],
        ]
          .map((q) => [-q[0], q[1]])
          .reverse(),
        0,
        T.IRON,
        30,
      );
      move(s, -0.25, 5, 0);
    }),
    mk(() => {
      lathe(
        [
          [-0.62, 0.001],
          [-0.6, 0.22],
          [-0.5, 0.33],
          [0.5, 0.33],
          [0.6, 0.22],
          [0.62, 0.001],
        ],
        1,
        T.SKIN,
        12,
      );
    }),
  ];
  links = [];
  for (let i = 0; i < RN; i++)
    links.push(
      mk(() => {
        const p = [];
        for (let k = 0; k <= 12; k++) {
          const g = (k / 12) * 6.2832;
          p.push([Math.cos(g) * 0.17, Math.sin(g) * 0.3, 0]);
        }
        rod(p, 0.06, T.HSTEEL, 6);
      }),
    );
  ballP = mk(() => {
    const p = [];
    for (let i = 0; i <= 14; i++) {
      const g = (i / 14) * 3.1416;
      p.push([-Math.cos(g) * 1.35, Math.max(0.001, Math.sin(g) * 1.35)]);
    }
    lathe(p, 1, T.HSTEEL, 26);
    lathe(
      [
        [1.25, 0.3],
        [1.55, 0.24],
        [1.62, 0.01],
      ],
      1,
      T.HSTEEL,
      10,
    );
  });
  hand = mk(() => sdfMesh(handSDF, [-1.95, -0.85, -0.8], [0.85, 1.1, 0.95], COARSE ? 38 : 44, T.SKIN));
  sleeve = mk(() => {
    const pts = [];
    for (let i = 0; i <= 46; i++) {
      const y = i / 46,
        w = 0.03 * Math.sin(i * 1.9) + 0.05 * Math.sin(i * 0.63 + 1);
      pts.push([y * 13, i === 0 ? 0.44 : i === 1 ? 0.56 : i < 4 ? 0.57 : 0.6 + y * 1.1 + w]);
    }
    lathe(pts, 1, T.CLOTH, 22);
  });
  rope.length = 0;
}
const HIDE = [0, -300, 0],
  Q0 = [0, 0, 0, 1];
function selectTool(i) {
  if (ham.held) drop(4);
  ham.tool = i;
  ham.state = 'idle';
  toolP.forEach((p, k) => k !== i && setPart(p, HIDE, Q0));
  if (TOOLS[i].id !== 'ball') {
    for (const l of links) setPart(l, HIDE, Q0);
    if (ballP) setPart(ballP, HIDE, Q0);
  }
  rope.length = 0;
  [...$('tools').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  labels();
}
function labels() {
  const h = TOOLS[ham.tool].id === 'hand';
  $('b1').textContent = h ? 'Кулак' : 'Сверху';
  $('b2').textContent = h ? (ham.held ? 'Бросить' : 'Взять') : 'Сбоку';
}

// ── позы ──
function pose(kind) {
  const id = TOOLS[ham.tool].id,
    k = clamp((Math.tan(cam.fov / 2) * R_.w) / R_.h / 0.72, 0.42, 1),
    wide = R_.w > R_.h,
    P = (g, u, f) => ({ G: c2w([g[0] * k, g[1], g[2]]).map((v, i) => v + [cam.x, cam.y, cam.z][i]), q: poseQ(c2w(u), c2w(f)) }),
    b = Math.sin(cam.bob) * 0.13;
  if (ham.held) return P([3.4, -3.6 + b, -7.6], [-0.55, 0.75, -0.2], [-0.2, 0.35, -1]);
  if (id === 'hand') {
    if (kind === 'idle') return P([4.6, -4.2 + b, -7.6], [-0.35, 0.9, -0.1], [-0.3, 0.2, -1]);
    return P(kind === 'top' ? [3.6, 0.4, -4.4] : [4.6, -2.6, -4], [-0.4, 0.9, 0.1], [-0.2, -0.1, -1]);
  }
  if (id === 'ball') {
    if (kind === 'idle') return P([4.2, -1.5 + b, -8.6], [-0.35, 0.9, -0.25], [-0.25, -0.3, -1]);
    return P(
      kind === 'top' ? [3, 1.2, -5.4] : [5, -0.6, -6],
      kind === 'top' ? [0.1, 0.8, 0.5] : [0.8, 0.6, 0.2],
      [-0.2, 0.2, -1],
    );
  }
  const low = id === 'rail' ? -1.2 : 0;
  if (kind === 'idle')
    return P(
      [wide ? 5.2 : 4.5, (wide ? -4.5 : -5.9) + low + b, -8.2],
      id === 'pan' ? [-0.12, 0.95, -0.3] : [-0.05, 0.9, -0.42],
      id === 'pan' ? [-0.75, 0.05, -0.7] : [-0.25, -0.3, -1],
    );
  if (kind === 'top') return P([3, 0.6, -5], [0.12, 0.72, 0.72], [0, 0.7, -0.7]);
  return P([4.9, -2.1, -6], [0.95, 0.42, 0.25], [-0.2, 0.1, -1]);
}
function strikePose(pt, n, side) {
  const t = TOOLS[ham.tool],
    sw = side ? c2w([-1, -0.05, -0.35]) : [cam.f[0] * 0.25, -1, cam.f[2] * 0.25],
    f = nrm([0, 1, 2].map((i) => -n[i] + sw[i] * (t.id === 'hand' ? 0.25 : 0.55))),
    g = c2w(side ? [3.2, -3.6, -3] : [2.2, -3.8, -3]).map((v, i) => v + [cam.x, cam.y, cam.z][i]);
  let u = nrm([0, 1, 2].map((i) => pt[i] - g[i]));
  if (!t.grip) u = [0, 1, 0];
  u[1] += side ? 0.1 : 0.35;
  u = [0, 1, 2].map((i) => u[i] - f[i] * dot3(u, f));
  if (Math.hypot(...u) < 0.15) u = [0, 1, 2].map((i) => cam.u[i] - f[i] * dot3(cam.u, f));
  u = nrm(u);
  const H = pt.map((v, i) => v - f[i] * t.front);
  return { G: H.map((v, i) => v - u[i] * t.grip), q: poseQ(u, f), f, u };
}
function press(side) {
  if (ham.state === 'idle' || ham.state === 'back') {
    ham.state = 'wind';
    ham.side = side;
    ham.ch = 0;
    ham.rel = false;
    ham.t = 0;
    ham.start = { G: ham.G.slice(), q: ham.q };
  }
}
function release() {
  if (ham.state === 'wind') ham.rel = true;
}
function stepHammer(dt) {
  const tl = TOOLS[ham.tool];
  ham.t += dt;
  const idle = pose('idle'),
    E = [cam.x, cam.y, cam.z];
  let P = idle;
  const lerp = (a, b, t) => ({ G: a.G.map((v, i) => v + (b.G[i] - v) * t), q: slerp(a.q, b.q, t) }),
    take = tl.id === 'hand' && ham.side;
  if (ham.state === 'wind') {
    const up = ham.held || !take ? pose(ham.side && tl.id !== 'hand' ? 'side' : 'top') : idle,
      t = Math.min(1, ham.t / tl.wind),
      s = t * t * (3 - 2 * t);
    ham.ch = clamp((ham.t - tl.wind * 0.7) / 0.8, 0, 1);
    P = lerp(ham.t < 0.15 && ham.start ? ham.start : idle, up, s * (0.85 + 0.15 * ham.ch));
    if (ham.ch > 0.9) {
      P.G[0] += rnd(-0.015, 0.015);
      P.G[1] += rnd(-0.015, 0.015);
    }
    if (ham.rel && ham.t > tl.wind * 0.8) {
      if (ham.held) {
        drop(15 + 24 * ham.ch);
        LV.swings++;
        ham.state = 'back';
        ham.from = P;
        ham.t = 0;
        play('whoosh', ...E, 0.9, 0.9);
        labels();
      } else {
        needNear(cam.x, cam.z, 27);
        const h = raycast(E, cam.f, 16.5 + (tl.grip > 6 ? 1.5 : 0) + 7 * Math.max(0, -cam.f[1]));
        let pt, n;
        if (h) {
          pt = h.pt;
          n = h.n;
        } else {
          pt = E.map((v, i) => v + cam.f[i] * 14);
          n = cam.f.map((v) => -v);
        }
        if (dot3(n, cam.f) > 0) n = n.map((v) => -v);
        ham.to = strikePose(pt, n, ham.side);
        ham.pt = pt;
        ham.air = !h;
        ham.hitP = h && h.p;
        ham.lean = h ? clamp((h.t - 12) * 0.55, 0, 5.5) : 0;
        ham.pow = 0.3 + 0.7 * ham.ch;
        ham.from = P;
        ham.state = 'strike';
        ham.t = 0;
        ham.take = take;
        if (!take) LV.swings++;
        if (rope.length) ham.ball0 = rope[RN].slice(0, 3);
        play('whoosh', ...pt, 0.5 + 0.5 * ham.pow, tl.grip > 6 || tl.id === 'ball' ? 0.65 : 0.85);
      }
    }
  } else if (ham.state === 'strike') {
    const t = Math.min(1, ham.t / tl.time),
      e = t ** 2.1;
    P = lerp(ham.from, ham.to, e);
    P.G[1] += ham.side ? 0 : Math.sin(e * 3.14) * 0.8;
    if (t >= 1) {
      ham.state = 'hit';
      ham.t = 0;
      ham.pass = 1;
      if (ham.take) grab();
      else if (!ham.air) smash(ham.pt, ham.to.f, ham.pow, 1);
    }
  } else if (ham.state === 'hit') {
    const d = ham.take ? 0 : ham.air ? 1.5 : ham.soft ? 1.7 * Math.max(1, tl.deep * 0.6) : 0.12,
      dur = 0.09 * Math.max(1, tl.deep - 1),
      t = Math.min(1, ham.t / dur),
      e = 1 - (1 - t) ** 2;
    P = { G: ham.to.G.map((v, i) => v + ham.to.f[i] * d * e), q: ham.to.q };
    if (ham.pass < tl.deep && ham.soft && !ham.air && !ham.take && t > ham.pass / tl.deep) {
      const k = ham.pass++;
      smash(
        ham.pt.map((v, i) => v + ham.to.f[i] * (tl.id === 'pick' ? 1.1 : 1.5) * k),
        ham.to.f,
        ham.pow * 0.82 ** k,
        k + 1,
      );
    }
    if (ham.t > dur + 0.11) {
      ham.state = 'back';
      ham.from = P;
      ham.t = 0;
    }
  } else if (ham.state === 'back') {
    const t = Math.min(1, ham.t / 0.42),
      s = t * t * (3 - 2 * t);
    P = lerp(ham.from, idle, s);
    if (t >= 1) ham.state = 'idle';
  }
  ham.G = P.G;
  ham.q = P.q;
  const T1 = toolP[ham.tool];
  setPart(T1, P.G, P.q);
  setPart(hand, P.G, P.q);
  const b = T1.body;
  b.rot();
  const R = b.R,
    w = [-1.5, -0.13, 0.31],
    W = [0, 1, 2].map((i) => P.G[i] + R[i * 3] * w[0] + R[i * 3 + 1] * w[1] + R[i * 3 + 2] * w[2]),
    S = c2w([4.4, -9.5, 2.5]).map((v, i) => v + E[i]),
    d = nrm(S.map((v, i) => v - W[i]));
  setPart(sleeve, W, poseQ(d, cam.f));
  if (tl.id === 'ball') stepRope(dt, P, R);
}

// цепь: верле, а во время удара шар ведёт рука
function stepRope(dt, P, R) {
  const tip = [0, 1, 2].map((i) => P.G[i] + R[i * 3 + 1] * 1.95);
  if (!rope.length) for (let i = 0; i <= RN; i++) rope.push([tip[0], tip[1] - i * SEG, tip[2], tip[0], tip[1] - i * SEG, tip[2]]);
  dt = Math.min(dt, 0.034);
  const forced = ham.state === 'strike' || ham.state === 'hit';
  for (const p of rope)
    for (let k = 0; k < 3; k++) {
      const v = clamp((p[k] - p[k + 3]) * 0.985, -1.1, 1.1);
      p[k + 3] = p[k];
      p[k] += v - (k === 1 ? 26 * dt * dt : 0);
    }
  if (forced) {
    const e = ham.state === 'strike' ? Math.min(1, ham.t / TOOLS[ham.tool].time) ** 1.8 : 1,
      H = [0, 1, 2].map((i) => P.G[i] + R[i * 3 + 1] * 5.3),
      a = ham.ball0 || H;
    for (let k = 0; k < 3; k++) rope[RN][k] = a[k] + (H[k] - a[k]) * e;
    rope[RN][1] += Math.sin(e * 3.14) * 2.2;
  }
  for (let it = 0; it < 14; it++) {
    for (let k = 0; k < 3; k++) rope[0][k] = tip[k];
    for (let i = 0; i < RN; i++) {
      const a = rope[i],
        q = rope[i + 1],
        dx = q[0] - a[0],
        dy = q[1] - a[1],
        dz = q[2] - a[2],
        l = Math.hypot(dx, dy, dz) || 1e-5,
        wa = i ? 1 : 0,
        wb = i === RN - 1 ? (forced ? 0 : 0.06) : 1,
        s = (l - SEG) / l / (wa + wb || 1);
      if (forced && l < SEG) continue;
      a[0] += dx * s * wa;
      a[1] += dy * s * wa;
      a[2] += dz * s * wa;
      q[0] -= dx * s * wb;
      q[1] -= dy * s * wb;
      q[2] -= dz * s * wb;
    }
  }
  for (let i = 0; i < RN; i++) {
    const a = rope[i],
      q = rope[i + 1],
      d = nrm([a[0] - q[0], a[1] - q[1], a[2] - q[2]]),
      s = i % 2 ? cam.f : cam.r;
    setPart(
      links[i],
      [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2, (a[2] + q[2]) / 2],
      poseQ(d, Math.abs(dot3(d, s)) > 0.95 ? cam.u : s),
    );
  }
  const e = rope[RN],
    d = nrm([rope[RN - 1][0] - e[0], rope[RN - 1][1] - e[1], rope[RN - 1][2] - e[2]]);
  setPart(
    ballP,
    [e[0] - d[0] * 1.3 * (forced ? 0 : 1), e[1] - d[1] * 1.3 * (forced ? 0 : 1), e[2] - d[2] * 1.3 * (forced ? 0 : 1)],
    poseQ(d, Math.abs(dot3(d, cam.f)) > 0.95 ? cam.r : cam.f),
  );
}

// ── взять и бросить ──
function grab() {
  if (ham.air || !ham.hitP || ham.hitP.gone) return;
  let p = ham.hitP;
  const pt = ham.pt;
  if (p.poly && (p.body.st || p.body.m > 20)) {
    const r = hammerHit(
      pt,
      cam.f.map((v) => -v),
      0.95,
      0.5,
      { push: 0.2 },
    );
    FX.dust(...pt, 1, 6, [0, 0.5, 0]);
    play('crack', ...pt, 0.8);
    let bd = 9;
    p = null;
    for (const b of bodies)
      if (!b.asleep && b.m < 8) {
        const d = Math.hypot(b.px - pt[0], b.py - pt[1], b.pz - pt[2]) - Math.min(1.5, b.m);
        if (d < bd && d < 3) {
          bd = d;
          p = b.pieces[0];
        }
      }
    if (!p) return;
  }
  let b = p.body;
  if (b.st || (b.pieces.length > 1 && b.m > 20)) {
    if (p.mass > 16) return;
    if (b.drv) crash(b);
    while (p.links.length) unlink(p.links[0]);
    const o = b;
    b = newBody([p], o);
    if (!o.st && !o.dead) splitBody(o);
    if (p.leafy) FX.leaves(p);
    play(p.leafy ? 'wood' : 'metal', ...pt, 0.8);
  }
  if (b.m > 20) {
    toast('Слишком тяжело');
    return;
  }
  if (b.drv) crash(b);
  wakeNear(b.px, b.py, b.pz, 3);
  wake(b);
  ham.held = b;
  ham.hs = Math.max(...b.pieces.map((q) => Math.min(3.4, q.size * 0.5)));
  labels();
}
function holdStep() {
  const b = ham.held;
  if (!b) return;
  if (b.dead || !b.pieces.length) {
    ham.held = null;
    labels();
    return;
  }
  b.asleep = false;
  b.t = b.sl = 0;
  const g = ham.G,
    o = Math.min(2.4, 0.7 + ham.hs * 0.45),
    t = [0, 1, 2].map((i) => g[i] + cam.f[i] * o * 0.75 + cam.u[i] * (o * 0.7) - cam.r[i] * o * 0.35),
    v = [t[0] - b.px, t[1] - b.py, t[2] - b.pz],
    l = Math.hypot(...v),
    s = Math.min(34, l * 13) / (l || 1);
  b.vx = v[0] * s;
  b.vy = v[1] * s + G / 60;
  b.vz = v[2] * s;
  b.wx *= 0.86;
  b.wy *= 0.86;
  b.wz *= 0.86;
  if (l > 26) {
    ham.held = null;
    labels();
  }
}
function drop(v) {
  const b = ham.held;
  ham.held = null;
  if (!b || b.dead) return;
  b.vx = cam.f[0] * v;
  b.vy = cam.f[1] * v + 3;
  b.vz = cam.f[2] * v;
  b.wx = rnd(-3, 3);
  b.wy = rnd(-2, 2);
  b.wz = rnd(-3, 3);
}

function smash(pt, dir, pow, pass) {
  const tl = TOOLS[ham.tool],
    [x, y, z] = pt,
    gy = groundH(x, z),
    R = (1.25 + 1.1 * pow) * (pass > 1 ? 0.85 : 1) * tl.R,
    ground = y < 0.5 + gy && gy > -0.3,
    bp = pow * tl.brk;
  if (y < WATER + 0.4 && gy < -1) {
    FX.splash(x, z, 1);
    cam.shake = Math.min(1, cam.shake + 0.3);
    ham.soft = false;
    hammerHit(pt, dir, R, bp, tl);
    return;
  }
  const r = hammerHit(pt, dir, R, bp, tl);
  for (let i = 1; i < (tl.line || 1); i++) {
    const q = pt.map((v, k) => v - ham.to.u[k] * 2 * i),
      e = hammerHit(q, dir, R, bp * 0.85, tl);
    r.n += e.n;
    r.broke += e.broke;
    Object.assign(r.mats, e.mats);
    if (e.n) FX.dust(...q, 1.2, 3, [0, 0.4, 0]);
  }
  ham.soft = r.n > 0 && r.broke > 0.05 && !ground;
  const m = r.mats,
    br = m.brick ? 1 : 0;
  if (r.n) {
    if (m.concrete || m.brick) {
      FX.dust(x, y, z, 1.3 + pow, (7 + 9 * pow) | 0, [-dir[0] * 2.4, 0.4, -dir[2] * 2.4], br * 0.8);
      FX.dust(x + dir[0] * 2, y + dir[1] * 2, z + dir[2] * 2, 1.2, 5, [dir[0] * 5, dir[1] * 3, dir[2] * 5], br * 0.8);
      FX.gravel(x, y, z, R * 0.6, R * 0.6, R * 0.6, br ? 'brick' : 'concrete', (26 + 40 * pow) | 0, [
        dir[0] * 3 - dir[0] * rnd(0, 6),
        2,
        dir[2] * 3,
      ]);
      play('boom', x, y, z, 0.6 + 0.5 * pow, tl.id === 'ball' ? 0.75 : 1);
      play('crack', x, y, z, 0.8);
      if (Math.random() < 0.5) FX.sparks(x, y, z, 6);
    }
    if (m.metal) {
      play('metal', x, y, z, 0.9);
      FX.sparks(x, y, z, 14);
    }
    if (m.wood || m.tree || m.timber) {
      play('wood', x, y, z, 0.9);
      FX.gravel(x, y, z, 0.5, 0.5, 0.5, 'wood', 12, [0, 2, 0]);
    }
  }
  if (tl.id === 'pan' && pass === 1) play('pan', x, y, z, 0.9);
  if (tl.id === 'rail' && pass === 1) play('metal', x, y, z, 0.7, 0.7);
  if (ground && pass === 1) {
    play('boom', x, y, z, 0.7 + 0.4 * pow, 0.85);
    FX.stain(x, z, 2.6 + 2.6 * pow, 0.35, 0.95);
    FX.dust(x, 0.3, z, 1 + pow, (8 + 8 * pow) | 0, null);
    FX.gravel(x, 0.3, z, 1, 0.2, 1, 'asphalt', (40 * pow + 15) | 0, [0, 4, 0]);
    for (let i = 0; i < 4 + 4 * pow; i++) {
      const a = rnd(6.283),
        d = rnd(0.5, 1.6),
        s = rnd(0.3, 0.7),
        n = 5,
        poly = [...Array(n)].map((_, k) => ({
          u: Math.cos((k / n) * 6.283) * s * rnd(0.7, 1.1),
          v: Math.sin((k / n) * 6.283) * s * rnd(0.7, 1.1),
          cut: true,
        })),
        b = new Body(),
        p = makePiece({
          rest: [x + Math.cos(a) * d, 0.35 + gy, z + Math.sin(a) * d],
          axis: 1,
          thick: 0.2,
          poly,
          ft: [T.ASPHALT, T.ASPHALT, T.ASPHALT, T.ASPHALT],
          mat: 'asphalt',
          body: b,
          dusty: 0,
        });
      if (!p) continue;
      b.remass();
      bodies.push(b);
      b.vx = Math.cos(a) * rnd(1, 4);
      b.vz = Math.sin(a) * rnd(1, 4);
      b.vy = rnd(2, 6) * (0.5 + pow);
      b.wx = rnd(-5, 5);
      b.wz = rnd(-5, 5);
    }
    for (const o of bodies) {
      const d = Math.hypot(o.px - x, o.pz - z);
      if (d < 9 && o.py < 3 && o.m < 30) {
        wake(o);
        o.vy += (1 - d / 9) * 3.4 * pow;
        o.wx += rnd(-1, 1);
        o.wz += rnd(-1, 1);
      }
    }
  }
  cam.shake = Math.min(1.2, cam.shake + (r.n || ground ? 0.28 + 0.45 * pow : 0));
  try {
    navigator.vibrate && navigator.vibrate((25 + 60 * pow) | 0);
  } catch (e) {}
  G_.hits++;
}

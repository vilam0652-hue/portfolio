// Модели: машины с гладким кузовом, деревья с листвой, кран, водонапорная башня, дворовая мелочь
Object.assign(T, {
  LEAF: 28,
  RIM: 29,
  LAMPW: 30,
  LAMPR: 31,
  CURT: 32,
  BIRCH: 33,
  NEEDLE: 34,
  CRANE: 35,
  TILE: 36,
  SIDING: 37,
  IRON: 38,
  SIGN: 39,
  CORR: 40,
  ROAD: 41,
  DOOR: 42,
  STUCCO: 43,
  STONE: 44,
  HULL: 45,
  CONT: 46,
  CLOCK: 47,
  FOREST: 48,
  STUCCO2: 49,
});
const curve = (k, x) => {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++)
    if (x <= k[i][0]) {
      const a = k[i - 1],
        b = k[i];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    }
  return k[k.length - 1][1];
};
const CARS = {
  sedan: {
    L: 2.16,
    belt: [
      [-2.16, 0.74],
      [-2.02, 0.93],
      [-1.3, 0.97],
      [0.85, 0.95],
      [1.85, 0.82],
      [2.16, 0.62],
    ],
    roof: [
      [-1.72, 0.9],
      [-1.02, 1.41],
      [0.05, 1.45],
      [0.98, 0.9],
    ],
    w: [
      [-2.16, 0.68],
      [-1.9, 0.82],
      [0, 0.87],
      [1.75, 0.82],
      [2.16, 0.64],
    ],
    ax: [-1.3, 1.33],
    r: 0.32,
    pil: [-0.38],
    m: 1.3,
  },
  hatch: {
    L: 1.95,
    belt: [
      [-1.95, 0.8],
      [-1.86, 0.98],
      [0.7, 0.97],
      [1.65, 0.84],
      [1.95, 0.62],
    ],
    roof: [
      [-1.88, 0.95],
      [-1.45, 1.46],
      [0.0, 1.5],
      [0.95, 0.92],
    ],
    w: [
      [-1.95, 0.72],
      [-1.7, 0.83],
      [0, 0.86],
      [1.6, 0.81],
      [1.95, 0.64],
    ],
    ax: [-1.22, 1.2],
    r: 0.31,
    pil: [-0.3, -1.25],
    m: 1.1,
  },
  suv: {
    L: 2.25,
    belt: [
      [-2.25, 0.9],
      [-2.18, 1.12],
      [0.8, 1.1],
      [1.95, 1.02],
      [2.25, 0.74],
    ],
    roof: [
      [-2.2, 1.05],
      [-1.95, 1.74],
      [0.1, 1.78],
      [0.85, 1.08],
    ],
    w: [
      [-2.25, 0.82],
      [-2, 0.92],
      [0, 0.95],
      [1.9, 0.91],
      [2.25, 0.8],
    ],
    ax: [-1.4, 1.42],
    r: 0.4,
    pil: [-0.4, -1.45],
    m: 2,
  },
  van: {
    L: 2.5,
    belt: [
      [-2.5, 1.05],
      [1.7, 1.12],
      [2.2, 1.0],
      [2.5, 0.8],
    ],
    roof: [
      [-2.5, 2.02],
      [-2.3, 2.12],
      [1.3, 2.12],
      [2.15, 1.1],
    ],
    w: [
      [-2.5, 0.9],
      [-2.2, 0.97],
      [1.9, 0.97],
      [2.5, 0.84],
    ],
    ax: [-1.45, 1.6],
    r: 0.37,
    pil: [0.35, -0.9, -1.9],
    m: 2.4,
  },
  bus: {
    L: 5.4,
    belt: [
      [-5.4, 1.25],
      [5.2, 1.25],
      [5.4, 1.1],
    ],
    roof: [
      [-5.4, 2.86],
      [-5.2, 3],
      [5.0, 3],
      [5.4, 2.7],
    ],
    w: [
      [-5.4, 1.12],
      [-5.1, 1.24],
      [5.1, 1.24],
      [5.4, 1.12],
    ],
    ax: [-3.2, 3.4],
    r: 0.48,
    pil: [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2],
    m: 9,
  },
};
function smoothGrid(P, typ) {
  const n = P.length,
    m = P[0].length,
    N = P.map((r, i) =>
      r.map((p, j) => {
        const a = P[Math.max(0, i - 1)][j],
          b = P[Math.min(n - 1, i + 1)][j],
          c = r[Math.max(0, j - 1)],
          d = r[Math.min(m - 1, j + 1)];
        return nrm(cr3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]));
      }),
    );
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < m - 1; j++) {
      const t = typ(i, j);
      if (t < 0) continue;
      for (const [a, b] of [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j],
        [i + 1, j + 1],
        [i, j + 1],
      ])
        vert(...P[a][b], ...N[a][b], t);
    }
}
function wheel(x, y, z, r, s) {
  const N = 9,
    h = 0.11;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.28319,
      b = ((i + 1) / N) * 6.28319,
      V = (g, R, o) => [x + Math.cos(g) * R, y + Math.sin(g) * R, z + o * s],
      q = (A, B, C, D, t) => (s > 0 ? quad(A, B, C, D, t) : quad(B, A, D, C, t));
    q(V(b, r, -h), V(a, r, -h), V(a, r, h * 0.8), V(b, r, h * 0.8), T.RUBBER);
    q(V(b, r, h * 0.8), V(a, r, h * 0.8), V(a, r * 0.66, h), V(b, r * 0.66, h), T.RUBBER);
    q(V(b, r * 0.66, h), V(a, r * 0.66, h), V(a, r * 0.2, h * 0.55), V(b, r * 0.2, h * 0.55), i % 2 ? T.RUBBER : T.RIM);
    q(V(b, r * 0.2, h * 0.55), V(a, r * 0.2, h * 0.55), V(a, 0.001, h * 0.9), V(b, 0.001, h * 0.9), T.RIM);
  }
}
function carBody(c, dy) {
  const { L, r } = c,
    xs = [];
  const n = Math.round(L > 3 ? L * 2.4 : L * 3.6);
  for (let i = 0; i <= n; i++) xs.push(-L + (2 * L * i) / n);
  for (const a of c.ax) for (const k of [-1.18, -0.7, 0.7, 1.18]) xs.push(a + k * r);
  for (const p of c.pil) xs.push(p - 0.06, p + 0.06);
  for (const k of c.roof) xs.push(k[0]);
  xs.sort((a, b) => a - b);
  const X = xs.filter((x, i) => x >= -L && x <= L && (!i || x - xs[i - 1] > 0.015));
  const info = X.map((x) => {
    const b = curve(c.belt, x),
      rf = x < c.roof[0][0] - 0.001 || x > c.roof[3][0] + 0.001 ? b : Math.max(b, curve(c.roof, x));
    return { b, rf, h: rf - b };
  });
  const P = X.map((x, i) => {
    const w = curve(c.w, x),
      { b, rf, h } = info[i];
    let s = 0.27;
    for (const a of c.ax) {
      const d = Math.abs(x - a),
        R = r * 1.2;
      if (d < R) s = Math.max(s, r + Math.sqrt(R * R - d * d));
    }
    s = Math.min(s, b - 0.16);
    const wr = w * (h > 0.02 ? 0.8 + 0.06 * (c.L > 3) : 0.93),
      k = Math.min(1, h / 0.3),
      H = [
        [w * 0.95, s],
        [w * 1.01, Math.max(s + 0.02, 0.55)],
        [w, b - 0.1],
        [w * 0.955, b],
        [w * 0.955 + (wr - w * 0.955) * k, b + h * 0.84 + 0.012 * (1 - k)],
        [wr * (0.93 - 0.1 * (1 - k)), b + h + 0.02],
        [wr * 0.5, rf + 0.045],
        [0, rf + 0.055],
      ],
      o = H.map((q) => [x, q[1] + dy, q[0]]);
    for (let j = H.length - 2; j >= 0; j--) o.push([x, H[j][1] + dy, -H[j][0]]);
    return o;
  });
  smoothGrid(P, (i, j) => {
    const J = j > 6 ? 13 - j : j,
      h = Math.min(info[i].h, info[i + 1].h),
      H = Math.max(info[i].h, info[i + 1].h),
      mx = (X[i] + X[i + 1]) / 2,
      sl = Math.abs((info[i + 1].rf - info[i].rf) / (X[i + 1] - X[i]));
    if (J === 3 && h > 0.2 && !c.pil.some((p) => Math.abs(p - mx) < 0.06) && !(c.L > 2.4 && c.L < 3 && mx < -0.95))
      return T.CARGLASS;
    if (J >= 5 && H > 0.1 && sl > 0.42) return T.CARGLASS;
    return T.PAINT;
  });
  for (const e of [0, P.length - 1]) {
    const R = P[e],
      cx = [X[e], 0.6 + dy, 0];
    for (let j = 0; j < R.length - 1; j++) e ? tri(cx, R[j + 1], R[j], T.PAINT) : tri(cx, R[j], R[j + 1], T.PAINT);
    e ? tri(cx, R[0], R[R.length - 1], T.PAINT) : tri(cx, R[R.length - 1], R[0], T.PAINT);
  }
  const w0 = curve(c.w, 0);
  quad(
    [-L * 0.96, 0.28 + dy, -w0 * 0.9],
    [L * 0.96, 0.28 + dy, -w0 * 0.9],
    [L * 0.96, 0.28 + dy, w0 * 0.9],
    [-L * 0.96, 0.28 + dy, w0 * 0.9],
    T.RUBBER,
  );
  const G = (a, b, y0, y1, z0, z1, t) => gridBox(a, b, y0 + dy, y1 + dy, z0, z1, 1, 1, 1, t),
    we = curve(c.w, L),
    wb = curve(c.w, -L),
    big = L > 3 ? 0.25 : 0;
  G(L - 0.1, L + 0.09, 0.3, 0.5, -we - 0.08, we + 0.08, T.RUBBER);
  G(-L - 0.09, -L + 0.1, 0.32, 0.52, -wb - 0.06, wb + 0.06, T.RUBBER);
  G(L - 0.02, L + 0.025, 0.52, 0.6 + big, -we * 0.55, we * 0.55, T.RUBBER);
  if (L > 3) {
    G(L - 0.05, L + 0.03, 1.3, 2.65, -1.02, 1.02, T.CARGLASS);
    G(-L - 0.03, -L + 0.05, 1.5, 2.6, -0.9, 0.9, T.CARGLASS);
  }
  for (const s of [-1, 1]) {
    G(L - 0.12, L + 0.035, 0.55 + big, 0.69 + big, s * we * 0.82 - 0.13, s * we * 0.82 + 0.13, T.LAMPW);
    G(-L - 0.03, -L + 0.1, 0.6 + big, 0.78 + big, s * wb * 0.84 - 0.11, s * wb * 0.84 + 0.11, T.LAMPR);
    const mx = c.roof[3][0] - 0.18,
      w = curve(c.w, mx),
      my = curve(c.belt, mx);
    G(mx - 0.05, mx + 0.07, my + 0.02, my + 0.17, s > 0 ? w : -w - 0.17, s > 0 ? w + 0.17 : -w, T.PAINT);
    for (const a of c.ax) wheel(a, r + dy, s * (curve(c.w, a) - 0.1), r, s);
  }
}
function vehicle(kind, x, z, yaw, tint) {
  const c = CARS[kind === 'truck' ? 'van' : kind],
    H = kind === 'bus' ? 1.5 : kind === 'van' ? 1.08 : kind === 'suv' ? 0.92 : 0.74,
    truck = kind === 'truck',
    y = truck ? 1.35 : H + 0.02;
  const p = makePiece({
    rest: [x, y + groundH(x, z), z],
    half: truck ? [3.7, 1.3, 1.1] : [c.L * 0.98, H * 0.95, curve(c.w, 0) * 0.98],
    mass: truck ? 6 : c.m,
    mat: 'metal',
    car: true,
    body: WORLD,
    tint,
    mesh: () => {
      if (truck) {
        const v = {
          L: 1.05,
          belt: [
            [-1.05, 1.2],
            [0.75, 1.2],
            [1.05, 0.95],
          ],
          roof: [
            [-1.05, 2.2],
            [-0.95, 2.28],
            [0.35, 2.28],
            [0.98, 1.25],
          ],
          w: [
            [-1.05, 1.05],
            [0.7, 1.05],
            [1.05, 0.96],
          ],
          ax: [0.2],
          r: 0.45,
          pil: [-0.9],
          m: 1,
        };
        const s = mbC;
        carBody(v, -1.35);
        for (let i = s; i < mbC; i++) mbP[i * 3] += 2.65;
        gridBox(-3.7, 1.45, -0.55, 1.45, -1.15, 1.15, 8, 4, 3, T.CORR);
        gridBox(-3.6, 1.6, -0.8, -0.55, -0.5, 0.5, 6, 1, 1, T.RUBBER);
        for (const a of [-2.7, -1.75]) for (const q of [-1, 1]) wheel(a, -0.9, q * 0.95, 0.45, q);
      } else carBody(c, -H - 0.02);
    },
  });
  if (!p) return;
  const b = newBody([p], WORLD);
  b.qy = Math.sin(yaw / 2);
  b.qw = Math.cos(yaw / 2);
  b.rot();
  aabb(p);
  writeSlot(p);
  b.asleep = true;
  gridAdd(p);
  return p;
}

// ── решётчатые конструкции ──
function lattice(ax, len, w, t, r = 0.07) {
  const M = (a, b, c) => (ax === 1 ? [b, a, c] : [a, b, c]),
    h = len / 2,
    q = w / 2;
  for (const s of [-q, q]) for (const u of [-q, q]) rod([M(-h, s, u), M(h, s, u)], r * 1.3, t, 4);
  const n = Math.max(1, Math.round(len / w));
  for (let i = 0; i < n; i++) {
    const a = -h + (len * i) / n,
      b = -h + (len * (i + 1)) / n,
      z = i % 2 ? -1 : 1;
    for (const s of [-q, q]) {
      rod([M(a, s, -q * z), M(b, s, q * z)], r * 0.7, t, 3);
      rod([M(a, -q * z, s), M(b, q * z, s)], r * 0.7, t, 3);
    }
  }
  for (const e of [-h, h]) {
    for (const s of [-q, q]) {
      rod([M(e, s, -q), M(e, s, q)], r * 0.8, t, 3);
      rod([M(e, -q, s), M(e, q, s)], r * 0.8, t, 3);
    }
  }
}
function crane({ cx, cz, segs, dir }) {
  const B = newB('Башенный кран', { floors: segs, floorH: 3, lim: 90 }),
    e = { mat: 'metal', body: WORLD, bld: B, tint: 0 };
  box(cx - 2.2, cx + 2.2, 0, 0.9, cz - 2.2, cz + 2.2, [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT], 'concrete', {
    bld: B,
    grounded: true,
    rebar: true,
  });
  for (let i = 0; i < segs; i++)
    makePiece({
      ...e,
      rest: [cx, 0.9 + 1.5 + i * 3, cz],
      half: [0.9, 1.5, 0.9],
      mass: 0.7,
      mesh: () => lattice(1, 3, 1.6, T.CRANE, 0.09),
    });
  const y = 0.9 + segs * 3;
  makePiece({
    ...e,
    rest: [cx, y + 0.7, cz],
    half: [1, 0.7, 1],
    mass: 1.2,
    mesh: () => {
      gridBox(-1, 1, -0.7, 0.1, -1, 1, 2, 2, 2, T.CRANE);
      lattice(1, 1.4, 1.5, T.CRANE, 0.1);
    },
  });
  makePiece({
    ...e,
    rest: [cx + dir * 0.2, y + 0.4, cz + 1.75],
    half: [0.8, 1, 0.7],
    mass: 0.4,
    mesh: () => {
      gridBox(-0.8, 0.8, -1, -0.1, -0.7, 0.7, 2, 1, 2, T.CRANE);
      gridBox(-0.76, 0.76, -0.1, 0.85, -0.66, 0.66, 2, 1, 2, T.CARGLASS);
      gridBox(-0.8, 0.8, 0.85, 1, -0.7, 0.7, 2, 1, 2, T.CRANE);
    },
  });
  makePiece({
    ...e,
    rest: [cx, y + 3.4, cz],
    half: [0.5, 2, 0.5],
    mass: 0.5,
    mesh: () => {
      for (const s of [-0.7, 0.7])
        for (const u of [-0.7, 0.7])
          rod(
            [
              [s, -2, u],
              [0, 2, 0],
            ],
            0.09,
            T.CRANE,
            4,
          );
    },
  });
  const N = 9;
  for (let i = 0; i < N; i++)
    makePiece({
      ...e,
      rest: [cx + dir * (1 + 1.6 + i * 3.2), y + 0.9, cz],
      half: [1.6, 0.55, 0.5],
      mass: 0.26,
      mesh: () => lattice(0, 3.2, 1.05, T.CRANE, 0.06),
    });
  for (let i = 0; i < 3; i++)
    makePiece({
      ...e,
      rest: [cx - dir * (1 + 1.5 + i * 3), y + 0.9, cz],
      half: [1.5, 0.55, 0.5],
      mass: 0.3,
      mesh: () => lattice(0, 3, 1.05, T.CRANE, 0.07),
    });
  let mj = 0;
  for (let i = 0; i < N; i++) mj += 0.26 * (2.6 + i * 3.2);
  mj -= 0.3 * (2.5 + 5.5 + 8.5);
  const cw = mj / 8.4,
    X = cx - dir * 8.4;
  box(X - 1, X + 1, y - 0.6, y + 0.36, cz - 0.85, cz + 0.85, [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT], 'concrete', {
    bld: B,
    rebar: true,
    setMass: cw,
  });
  const hx = cx + dir * 21;
  makePiece({
    ...e,
    rest: [hx, y - 3.6, cz],
    half: [0.3, 4.05, 0.3],
    mass: 0.15,
    mesh: () => {
      for (const s of [-0.15, 0.15])
        rod(
          [
            [s, -3.3, 0],
            [s, 4, 0],
          ],
          0.03,
          T.STEEL,
          3,
        );
      gridBox(-0.3, 0.3, -3.9, -3.2, -0.2, 0.2, 1, 1, 1, T.CRANE);
      rod(
        [
          [0, -3.9, 0],
          [0.02, -4.2, 0],
          [0.25, -4.4, 0],
          [0.3, -4.15, 0],
        ],
        0.06,
        T.STEEL,
        5,
      );
    },
  });
  linkBuilding(B);
}
function waterTower({ cx, cz }) {
  const B = newB('Водонапорная башня', { floors: 4, floorH: 3, lim: 40 }),
    e = { mat: 'metal', body: WORLD, bld: B, tint: 0.5 };
  for (let k = 0; k < 4; k++) {
    const w = 2.5 - k * 0.18,
      w2 = 2.5 - (k + 1) * 0.18;
    for (const s of [-1, 1])
      for (const u of [-1, 1])
        makePiece({
          ...e,
          grounded: k === 0,
          rest: [cx + (s * (w + w2)) / 2, 1.5 + k * 3, cz + (u * (w + w2)) / 2],
          half: [0.22, 1.5, 0.22],
          mass: 0.5,
          mesh: () =>
            rod(
              [
                [(s * (w - w2)) / 2, -1.5, (u * (w - w2)) / 2],
                [(-s * (w - w2)) / 2, 1.5, (-u * (w - w2)) / 2],
              ],
              0.16,
              T.STEEL,
              7,
            ),
        });
    makePiece({
      ...e,
      rest: [cx, 3 + k * 3 - 0.1, cz],
      half: [w, 0.12, w],
      mass: 0.4,
      mesh: () => {
        for (const s of [-w2, w2]) {
          gridBox(s - 0.07, s + 0.07, -0.09, 0.09, -w2, w2, 1, 1, 6, T.STEEL);
          gridBox(-w2, w2, -0.09, 0.09, s - 0.07, s + 0.07, 6, 1, 1, T.STEEL);
        }
      },
    });
  }
  makePiece({
    ...e,
    rest: [cx, 15, cz],
    half: [2.6, 3, 2.6],
    mass: 14,
    mesh: () => {
      lathe(
        [
          [-3, 0.3],
          [-2.9, 1.9],
          [-2.3, 2.75],
          [-1, 2.85],
          [0.4, 2.85],
          [1.9, 2.8],
          [2, 2.95],
          [2.9, 0.5],
          [3.2, 0.06],
        ],
        1,
        T.CORR,
        22,
      );
      for (let i = 0; i < 9; i++) gridBox(2.9, 2.96, -2.4 + i * 0.5, -2.35 + i * 0.5, -0.25, 0.25, 1, 1, 1, T.STEEL);
    },
  });
  linkBuilding(B);
}

// ── мелочь: каждый предмет отдельно лежащее тело ──
function prop(x, z, half, mass, mat, yaw, tint, mesh, ex) {
  const y = groundH(x, z) + half[1] + 0.01,
    p = makePiece({ rest: [x, y, z], half, mass, mat, body: WORLD, tint, mesh, ...ex });
  if (!p) return;
  const b = newBody([p], WORLD);
  b.qy = Math.sin(yaw / 2);
  b.qw = Math.cos(yaw / 2);
  b.rot();
  aabb(p);
  writeSlot(p);
  b.asleep = true;
  gridAdd(p);
  return p;
}
const bench = (x, z, a) =>
  prop(x, z, [0.9, 0.45, 0.3], 0.08, 'timber', a, 0.7, () => {
    for (let i = 0; i < 4; i++) gridBox(-0.9, 0.9, -0.04, 0.02, -0.26 + i * 0.14, -0.15 + i * 0.14, 3, 1, 1, T.FURN);
    for (let i = 0; i < 3; i++) gridBox(-0.9, 0.9, 0.1 + i * 0.13, 0.2 + i * 0.13, -0.32, -0.28, 3, 1, 1, T.FURN);
    for (const s of [-0.7, 0.7]) {
      gridBox(s - 0.04, s + 0.04, -0.45, -0.04, -0.3, 0.28, 1, 1, 1, T.RUBBER);
      gridBox(s - 0.03, s + 0.03, -0.04, 0.45, -0.36, -0.32, 1, 1, 1, T.RUBBER);
    }
  });
const bin = (x, z, a) =>
  prop(x, z, [0.75, 0.6, 0.5], 0.2, 'metal', a, 0.6, () => {
    gridBox(-0.75, 0.75, -0.5, 0.5, -0.5, 0.5, 3, 2, 2, T.PAINT);
    gridBox(-0.8, 0.8, 0.5, 0.6, -0.55, 0.55, 3, 1, 2, T.RUBBER);
    for (const s of [-0.6, 0.6]) gridBox(s - 0.08, s + 0.08, -0.6, -0.5, -0.4, 0.4, 1, 1, 1, T.RUBBER);
  });
const kiosk = (x, z, a, t) =>
  prop(x, z, [1.6, 1.45, 1.1], 0.9, 'metal', a, t, () => {
    gridBox(-1.6, 1.6, -1.45, -0.35, -1.1, 1.1, 5, 2, 4, T.PAINT);
    gridBox(-1.52, 1.52, -0.35, 0.75, -1.02, 1.02, 4, 2, 3, T.CARGLASS);
    for (const s of [-1.56, 1.56])
      for (const u of [-1.06, 1.06]) gridBox(s - 0.05, s + 0.05, -0.35, 0.75, u - 0.05, u + 0.05, 1, 2, 1, T.RIM);
    gridBox(-1.85, 1.85, 0.75, 1.25, -1.3, 1.35, 5, 1, 4, T.SIGN);
    gridBox(-1.75, 1.75, 1.25, 1.45, -1.2, 1.2, 5, 1, 4, T.CORR);
    gridBox(-0.9, 0.9, -0.5, -0.42, 1.1, 1.45, 2, 1, 1, T.RIM);
  });
const busStop = (x, z, a) =>
  prop(x, z, [2.1, 1.3, 0.8], 0.6, 'metal', a, 0.3, () => {
    gridBox(-2.1, 2.1, 1.15, 1.3, -0.8, 0.9, 6, 1, 2, T.PAINT);
    gridBox(-2, 2, -1, 1, -0.75, -0.7, 6, 3, 1, T.CARGLASS);
    for (const s of [-2, -0.7, 0.7, 2]) gridBox(s - 0.05, s + 0.05, -1.3, 1.15, -0.8, -0.7, 1, 3, 1, T.RIM);
    for (const s of [-1.95, 1.95]) gridBox(s - 0.03, s + 0.03, -1, 1, -0.7, 0.5, 1, 3, 2, T.CARGLASS);
    gridBox(-1.4, 1.4, -0.85, -0.78, -0.6, -0.15, 3, 1, 1, T.FURN);
    for (const s of [-1.2, 1.2]) gridBox(s - 0.04, s + 0.04, -1.3, -0.85, -0.55, -0.2, 1, 1, 1, T.RIM);
  });
const billboard = (x, z, a, t) =>
  prop(x, z, [3.1, 3.6, 0.3], 1.4, 'metal', a, t, () => {
    gridBox(-3.1, 3.1, 0.4, 3.6, -0.14, 0.14, 8, 4, 1, T.RIM);
    gridBox(-2.95, 2.95, 0.55, 3.45, 0.14, 0.2, 8, 4, 1, T.SIGN);
    rod(
      [
        [0, -3.6, 0],
        [0, 0.5, 0],
      ],
      0.22,
      T.STEEL,
      9,
    );
    gridBox(-0.9, 0.9, -3.6, -3.3, -0.6, 0.6, 1, 1, 1, T.SMOOTH);
  });
const swing = (x, z, a) =>
  prop(x, z, [1.6, 1.2, 0.8], 0.2, 'metal', a, 0.1, () => {
    for (const s of [-1.5, 1.5])
      for (const u of [-0.8, 0.8])
        rod(
          [
            [s, -1.2, u],
            [s, 1.2, 0],
          ],
          0.05,
          T.PAINT,
          5,
        );
    rod(
      [
        [-1.6, 1.2, 0],
        [1.6, 1.2, 0],
      ],
      0.055,
      T.PAINT,
      5,
    );
    for (const s of [-0.75, 0.75]) {
      for (const u of [-0.25, 0.25])
        rod(
          [
            [s + u, 1.2, 0],
            [s + u, -0.7, 0],
          ],
          0.014,
          T.RIM,
          3,
        );
      gridBox(s - 0.3, s + 0.3, -0.75, -0.7, -0.12, 0.12, 1, 1, 1, T.FURN);
    }
  });
const slide = (x, z, a) =>
  prop(x, z, [1.7, 1.1, 0.5], 0.3, 'metal', a, 0.4, () => {
    const Q = [
      [1.7, -0.95],
      [1.2, -0.85],
      [-0.5, 0.6],
      [-1.1, 0.65],
    ];
    for (let i = 0; i < 3; i++) {
      const [ax, ay] = Q[i],
        [bx, by] = Q[i + 1];
      quad([ax, ay, 0.4], [ax, ay, -0.4], [bx, by, -0.4], [bx, by, 0.4], T.RIM);
      quad([ax, ay - 0.04, -0.4], [ax, ay - 0.04, 0.4], [bx, by - 0.04, 0.4], [bx, by - 0.04, -0.4], T.PAINT);
      for (const s of [-0.42, 0.42])
        rod(
          [
            [ax, ay + 0.16, s],
            [bx, by + 0.16, s],
          ],
          0.04,
          T.PAINT,
          5,
        );
    }
    for (const s of [-0.42, 0.42]) {
      rod(
        [
          [-1.6, -1.1, s],
          [-1.1, 0.65, s],
          [-1.1, 1.1, s],
        ],
        0.05,
        T.PAINT,
        5,
      );
      rod(
        [
          [-0.5, -1.1, s],
          [-0.5, 1.1, s],
        ],
        0.045,
        T.PAINT,
        5,
      );
    }
    for (let i = 0; i < 6; i++)
      rod(
        [
          [-1.55 + i * 0.08, -0.85 + i * 0.27, -0.42],
          [-1.55 + i * 0.08, -0.85 + i * 0.27, 0.42],
        ],
        0.03,
        T.RIM,
        4,
      );
  });
const pump = (x, z) =>
  prop(x, z, [0.35, 0.8, 0.3], 0.3, 'metal', 0, 0.15, () => {
    gridBox(-0.35, 0.35, -0.8, 0.35, -0.28, 0.28, 2, 3, 2, T.PAINT);
    gridBox(-0.33, 0.33, 0.35, 0.8, -0.25, 0.25, 1, 1, 1, T.SIGN);
    rod(
      [
        [0.36, 0.2, 0],
        [0.55, -0.2, 0.1],
        [0.45, -0.5, 0.1],
        [0.38, -0.1, 0.1],
      ],
      0.035,
      T.RUBBER,
      5,
    );
  });
const pipe = (x, z, a) =>
  prop(x, z, [2, 0.5, 0.5], 1.4, 'concrete', a, 0, () => {
    const N = 14;
    for (let i = 0; i < N; i++) {
      const g = (i / N) * 6.2832,
        h = ((i + 1) / N) * 6.2832,
        V = (a, r, x) => [x, Math.cos(a) * r, Math.sin(a) * r];
      quad(V(g, 0.55, -2), V(h, 0.55, -2), V(h, 0.55, 2), V(g, 0.55, 2), T.SMOOTH);
      quad(V(h, 0.42, -2), V(g, 0.42, -2), V(g, 0.42, 2), V(h, 0.42, 2), T.SMOOTH);
      quad(V(g, 0.55, 2), V(h, 0.55, 2), V(h, 0.42, 2), V(g, 0.42, 2), T.FRACT);
      quad(V(h, 0.55, -2), V(g, 0.55, -2), V(g, 0.42, -2), V(h, 0.42, -2), T.FRACT);
    }
  });

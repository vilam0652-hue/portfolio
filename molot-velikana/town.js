// Город: панельки, кирпичный дом, башня, труба, гаражи, бетонный забор, железная дорога на бетонных шпалах
const BAY = 3.2,
  FH = 2.8;
function newB(name, extra) {
  if (CUR) return Object.assign(CUR, extra);
  const B = { name, set: new Set(), dirty: false, mass0: 0, mass: 0, floors: 0, ...extra };
  buildings.push(B);
  return B;
}
function house({ name, x0, z0, nx, nz, floors, tint, brick, swap, balc, skin, gable, porch = [], ac = 0.16, spire: sp, roofT }) {
  const B = newB(name, { floors, floorH: gable && floors < 3 ? 0 : FH }),
    S = nx * BAY,
    D = nz * BAY,
    W = 0.3,
    E = skin || (brick ? T.BRICK : T.EXT),
    C = brick ? T.BRICKFR : T.FRACT,
    mat = brick ? 'brick' : 'concrete';
  // s — вдоль дома, t — поперёк; swap меняет их местами
  const P = (s0, s1, y0, y1, t0, t1, ft, m, ex) => {
    const e = { bld: B, tint, grounded: y0 < 0.01, rebar: m === 'concrete', ...ex };
    return swap
      ? box(x0 + t0, x0 + t1, y0, y1, z0 + s0, z0 + s1, ft, m, e)
      : box(x0 + s0, x0 + s1, y0, y1, z0 + t0, z0 + t1, ft, m, e);
  };
  // у оси X при swap положительная сторона остаётся наружной для дальней грани — ориентация по знаку оси одинакова
  const side = brick ? T.BRICK : T.SMOOTH,
    out = (f) => (f ? [E, T.PAPER, side, C] : [T.PAPER, E, side, C]),
    E2 = E === T.STUCCO ? T.STUCCO2 : E,
    oute = (f) => (f ? [E2, T.PAPER, side, C] : [T.PAPER, E2, side, C]);
  for (let k = 0; k < floors; k++) {
    const y = k * FH;
    for (const f of [0, 1]) {
      const t0 = f ? D - W : 0,
        t1 = t0 + W;
      for (let i = 0; i < nx; i++) {
        const s = i * BAY,
          F = out(f);
        if (!k && f && porch.includes(i)) {
          P(s, s + 1, y, y + FH, t0, t1, F, mat);
          P(s + 2.2, s + BAY, y, y + FH, t0, t1, F, mat);
          P(s + 1, s + 2.2, y + 2.15, y + FH, t0, t1, F, mat);
          P(s + 1, s + 2.2, y + 0.005, y + 2.15, t0 + 0.1, t0 + 0.17, [T.DOOR, T.DOOR, T.DOOR, T.WOODFR], 'timber', {
            rebar: false,
            tint: 0.3,
          });
          if (gable) P(s + 0.6, s + 2.6, 0, 0.25, D, D + 1, [T.SMOOTH, T.SMOOTH, T.SMOOTH, C], 'concrete');
          else {
            P(s + 0.3, s + 2.9, 2.35, 2.5, D, D + 1.7, [T.ROOF, T.WHITE, T.SMOOTH, T.FRACT], 'concrete', { slab: true });
            for (const q of [0.4, 2.65])
              P(s + q, s + q + 0.15, 0, 2.35, D + 1.45, D + 1.6, [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT], 'concrete');
            P(s + 0.3, s + 2.9, 0, 0.16, D, D + 1.9, [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT], 'concrete');
          }
          continue;
        }
        P(s, s + 0.8, y, y + FH, t0, t1, F, mat);
        P(s + 2.4, s + BAY, y, y + FH, t0, t1, F, mat);
        P(s + 0.8, s + 2.4, y, y + 0.85, t0, t1, F, mat, { trim: [swap, f, hash1(i * 7.3 + k * 3.1 + x0) < (ac || 0) ? 1 : 0] });
        P(s + 0.8, s + 2.4, y + 2.35, y + FH, t0, t1, F, mat);
        const g = f ? t1 - 0.16 : t0 + 0.1;
        P(s + 0.8, s + 2.4, y + 0.85, y + 2.35, g, g + 0.06, [T.GLASS, T.GLASS, T.WHITE, T.GLASS], 'glass', { rebar: false });
        if (balc && k && (i + (f ? 1 : 0)) % 3 === 1) {
          const q0 = f ? D : -1.05,
            q1 = q0 + 1.05,
            o = f ? q1 - 0.07 : q0,
            bc = [T.BALC, T.BALC, T.BALC, T.FRACT],
            bt = tint + 0.5;
          P(s + 0.2, s + 3, y - 0.06, y + 0.08, q0, q1, [T.SMOOTH, T.SMOOTH, T.SMOOTH, C], 'concrete', { slab: true });
          P(s + 0.2, s + 3, y + 0.08, y + 1, o, o + 0.07, bc, 'concrete', { tint: bt });
          for (const e of [0.2, 2.93])
            P(s + e, s + e + 0.07, y + 0.08, y + 1, f ? D : q0 + 0.07, f ? q1 - 0.07 : 0, bc, 'concrete', { tint: bt });
        }
      }
    }
    for (const f of [0, 1])
      for (let j = 0; j < nz; j++)
        P(f ? S - W : 0, f ? S : W, y, y + FH, j ? j * BAY : W, j < nz - 1 ? (j + 1) * BAY : D - W, oute(f), mat);
    const iw = [T.PAPER, T.PAPER, T.SMOOTH, C];
    for (let i = 2; i < nx; i += 2) {
      P(i * BAY - 0.08, i * BAY + 0.08, y, y + 2.6, W, D / 2 - 0.08, iw, 'concrete');
      P(i * BAY - 0.08, i * BAY + 0.08, y, y + 2.6, D / 2 + 0.08, D - W, iw, 'concrete');
    }
    for (let i = 0; i < nx; i++)
      P(i ? i * BAY : W, i < nx - 1 ? (i + 1) * BAY : S - W, y, y + 2.6, D / 2 - 0.08, D / 2 + 0.08, iw, 'concrete');
    for (let i = 0; i < nx; i++)
      for (const j of [0, 1]) {
        const top = k === floors - 1;
        P(
          i ? i * BAY : W,
          i < nx - 1 ? (i + 1) * BAY : S - W,
          y + 2.6,
          y + FH,
          j ? D / 2 : W,
          j ? D - W : D / 2,
          [top ? T.ROOF : T.FLOOR, T.WHITE, T.SMOOTH, T.FRACT],
          'concrete',
          { slab: true },
        );
      }
    for (let i = 0; i < nx; i += 2)
      for (const j of [0, 1]) {
        const w = rnd(1.2, 2.1),
          h = rnd(0.6, 1.9),
          s = Math.min(i * BAY + rnd(0.5, 3.6), S - 0.4 - w),
          d = rnd(0.5, 0.8),
          F = [T.FURN, T.FURN, T.FURN, T.WOODFR];
        P(s, s + w, y + 0.005, y + h, j ? D / 2 + 0.1 : D / 2 - 0.1 - d, j ? D / 2 + 0.1 + d : D / 2 - 0.1, F, 'wood', {
          rebar: false,
          grounded: false,
          tint: rnd(0, 1),
          rebar: false,
        });
      }
  }
  const H = floors * FH;
  if (gable) {
    gableRoof(B, P, x0, z0, S, D, H, swap, tint, oute(1), roofT ?? tint);
    linkBuilding(B);
    return B;
  }
  const pf = [E, E, T.SMOOTH, C];
  for (let i = 0; i < nx; i++) for (const f of [0, 1]) P(i * BAY, (i + 1) * BAY, H, H + 0.55, f ? D - W : 0, f ? D : W, pf, mat);
  for (let j = 0; j < nz; j++)
    for (const f of [0, 1])
      P(f ? S - W : 0, f ? S : W, H, H + 0.55, j ? j * BAY : W, j < nz - 1 ? (j + 1) * BAY : D - W, pf, mat);
  for (let i = 1; i < nx; i += 3)
    P(i * BAY + 0.6, i * BAY + 1.9, H, H + 1.5, D / 2 - 0.5, D / 2 + 0.4, [T.BRICK, T.BRICK, T.BRICK, T.BRICKFR], 'brick', {
      rebar: false,
      tint: 3,
    });
  if (sp) {
    spire(x0 + S / 2, z0 + D / 2, H, S / 2, B);
    for (const f of [0, 1])
      makePiece({
        rest: [x0 + S / 2, H - 3.2, z0 + (f ? D + 0.08 : -0.08)],
        half: [1.3, 1.3, 0.07],
        mass: 0.3,
        mat: 'metal',
        body: WORLD,
        bld: B,
        tint: 0,
        mesh: () => {
          const s = mbC;
          lathe(
            [
              [-0.07, 0.001],
              [-0.07, 1.3],
              [0.07, 1.3],
              [0.07, 0.001],
            ],
            1,
            T.CLOCK,
            32,
          );
          lathe(
            [
              [-0.12, 1.28],
              [-0.12, 1.46],
              [0.12, 1.46],
              [0.12, 1.28],
            ],
            1,
            T.IRON,
            32,
          );
          for (let i = s; i < mbC; i++) {
            const y = mbP[i * 3 + 1],
              z = mbP[i * 3 + 2],
              ny = mbN[i * 3 + 1],
              nz = mbN[i * 3 + 2];
            mbP[i * 3 + 1] = -z;
            mbP[i * 3 + 2] = y;
            mbN[i * 3 + 1] = -nz;
            mbN[i * 3 + 2] = ny;
          }
          const bar = (g, r0, r1, w) => {
            const z = f ? 0.085 : -0.085,
              k = f ? 1 : -1,
              p = (r, s) => [k * (Math.sin(g) * r + Math.cos(g) * s), Math.cos(g) * r - Math.sin(g) * s, z];
            quad(p(r0, -w), p(r0, w), p(r1, w), p(r1, -w), T.RUBBER);
          };
          for (let i = 0; i < 12; i++) bar(i * 0.5236, i % 3 ? 1.02 : 0.92, 1.2, i % 3 ? 0.03 : 0.05);
          bar(1.92, -0.18, 0.68, 0.055);
          bar(5.24, -0.22, 1.05, 0.035);
        },
      });
    linkBuilding(B);
    return B;
  }
  for (let i = 0; i < 2; i++) {
    const ax = x0 + (swap ? D * 0.3 : S * (0.3 + i * 0.35)),
      az = z0 + (swap ? S * (0.3 + i * 0.35) : D * 0.3),
      ah = rnd(2.2, 3.4);
    makePiece({
      rest: [ax, H + ah / 2, az],
      half: [0.1, ah / 2, 0.1],
      mass: 0.05,
      mat: 'metal',
      body: WORLD,
      bld: B,
      tint: 0,
      mesh: () => {
        rod(
          [
            [0, -ah / 2, 0],
            [0, ah / 2, 0],
          ],
          0.035,
          T.STEEL,
          4,
        );
        for (let k = 0; k < 6; k++)
          rod(
            [
              [-0.5 + k * 0.05, ah / 2 - 0.1 - k * 0.16, 0],
              [0.5 - k * 0.05, ah / 2 - 0.1 - k * 0.16, 0],
            ],
            0.014,
            T.RIM,
            3,
          );
      },
    });
  }
  linkBuilding(B);
  return B;
}

// двускатная крыша: фронтоны из треугольников и скаты полосами
function gableRoof(B, P, x0, z0, S, D, H, swap, tint, F, rt) {
  const RH = D * 0.42,
    e = 0.55;
  for (const f of [0, 1]) {
    const c = f ? S - 0.15 : 0.15,
      r = swap ? [x0 + D / 2, H + RH / 3, z0 + c] : [x0 + c, H + RH / 3, z0 + D / 2],
      a = swap ? 2 : 0,
      hw = D / 2 - 0.05,
      lo = -RH / 3,
      hi = (RH * 2) / 3 - 0.1; // a=0: u=y,v=z; a=2: u=x,v=y
    makePiece({
      rest: r,
      axis: a,
      thick: 0.26,
      poly: a
        ? [
            { u: -hw, v: lo },
            { u: hw, v: lo },
            { u: 0, v: hi },
          ].map((q) => ({ ...q, cut: false }))
        : [
            { u: lo, v: -hw },
            { u: hi, v: 0 },
            { u: lo, v: hw },
          ].map((q) => ({ ...q, cut: false })),
      ft: [f ? F[0] : F[1], f ? F[1] : F[0], F[2], F[3]].map((v, i) =>
        i < 2 ? ((f ? F[0] : F[1]) === v && i === 0 ? v : v) : v,
      ),
      mat: 'brick',
      body: WORLD,
      bld: B,
      tint,
    });
  }
  const n = Math.round((S + 0.8) / 1.7),
    w = (S + 0.8) / n;
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1])
      for (const k of [0, 1]) {
        const run = (D / 2 + e) / 2,
          y1 = H + RH + 0.12,
          sl = (RH + 0.1) / (D / 2),
          t0 = k * run,
          t1 = t0 + run,
          ya = y1 - t0 * sl,
          yb = y1 - t1 * sl,
          c = -0.4 + (i + 0.5) * w,
          tm = D / 2 + (s * (t0 + t1)) / 2,
          ym = (ya + yb) / 2;
        makePiece({
          rest: swap ? [x0 + tm, ym, z0 + c] : [x0 + c, ym, z0 + tm],
          half: swap ? [run / 2, 0.32, w / 2] : [w / 2, 0.32, run / 2],
          mass: 0.22,
          mat: 'timber',
          body: WORLD,
          bld: B,
          tint: rnd(0.0, 0.12) + (rt % 3) * 0.3,
          mesh: () => {
            const V = (a, t, y) => (swap ? [s * t, y, a] : [a, y, s * t]),
              h = w / 2,
              r2 = run / 2,
              d = (ya - yb) / 2,
              fl = s > 0 !== !!swap,
              q = (A, B2, C, D2, tt) => (fl ? quad(A, B2, C, D2, tt) : quad(D2, C, B2, A, tt));
            q(V(-h, r2, -d), V(h, r2, -d), V(h, -r2, d), V(-h, -r2, d), T.TILE);
            q(V(-h, -r2, d - 0.13), V(h, -r2, d - 0.13), V(h, r2, -d - 0.13), V(-h, r2, -d - 0.13), T.WOODFR);
            q(V(-h, r2, -d - 0.13), V(h, r2, -d - 0.13), V(h, r2, -d), V(-h, r2, -d), T.WOODFR);
            for (const g of [-h, h]) {
              const A = [V(g, -r2, d), V(g, r2, -d), V(g, r2, -d - 0.13), V(g, -r2, d - 0.13)];
              quad(...A, T.WOODFR);
              quad(...A.reverse(), T.WOODFR);
            }
          },
        });
      }
  P(S * 0.3, S * 0.3 + 0.8, H + 0.1, H + RH + 0.9, D * 0.62, D * 0.62 + 0.6, [T.BRICK, T.BRICK, T.BRICK, T.BRICKFR], 'brick', {
    rebar: false,
    tint: 3,
  });
}

// монолитный каркас: колонны, плиты, ядро; со стеклом — офис, без стекла — стройка
function frame({ name, x0, z0, nx, nz, floors, glass, bare, FH2 = 3.4, gt = 0, crown }) {
  const B = newB(name, { floors, floorH: FH2, lim: 9 }),
    S = 6.4,
    e = { bld: B, tint: 0, rebar: true },
    c = 0.27,
    sm = [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT],
    X = nx * S,
    Z = nz * S;
  for (let k = 0; k < floors; k++) {
    const y = k * FH2,
      top = k === floors - 1,
      cut = bare && k >= floors - 2;
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        if (cut && i > nx - (k - floors + 3)) continue;
        const x = x0 + clamp(i * S, c + 0.1, X - c - 0.1),
          z = z0 + clamp(j * S, c + 0.1, Z - c - 0.1);
        box(x - c, x + c, y, y + FH2 - 0.24, z - c, z + c, sm, 'concrete', { ...e, grounded: !k });
      }
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        if ((cut && i >= nx - (k - floors + 3)) || (glass && !top && i === nx >> 1 && j === nz >> 1 && 0)) continue;
        box(
          x0 + i * S,
          x0 + (i + 1) * S,
          y + FH2 - 0.24,
          y + FH2,
          z0 + j * S,
          z0 + (j + 1) * S,
          [top && !bare ? T.ROOF : bare ? T.SMOOTH : T.FLOOR, bare ? T.SMOOTH : T.WHITE, T.SMOOTH, T.FRACT],
          'concrete',
          { ...e, slab: true },
        );
      }
    if (glass || !cut) {
      const i = nx >> 1,
        j = nz >> 1,
        a = x0 + i * S + 0.4,
        b = a + 3.6,
        q = z0 + j * S - 2.2,
        w = [T.PAPER, T.PAPER, T.SMOOTH, T.FRACT];
      for (const p of [q, q + 2]) box(a, b, y, y + FH2 - 0.24, p, p + 0.2, bare ? sm : w, 'concrete', { ...e, grounded: !k });
    }
    if (glass) {
      const G = (xa, xb, za, zb) =>
        box(xa, xb, y + 0.02, y + FH2 - 0.02, za, zb, [T.CURT, T.CURT, T.RIM, T.CURT], 'glass', { bld: B, tint: gt });
      for (let i = 0; i < nx * 2; i++)
        for (const f of [0, 1]) G(x0 + i * 3.2, x0 + (i + 1) * 3.2, f ? z0 + Z + 0.01 : z0 - 0.09, f ? z0 + Z + 0.09 : z0 - 0.01);
      for (let j = 0; j < nz * 2; j++)
        for (const f of [0, 1]) G(f ? x0 + X + 0.01 : x0 - 0.09, f ? x0 + X + 0.09 : x0 - 0.01, z0 + j * 3.2, z0 + (j + 1) * 3.2);
      if (!top)
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++)
            if ((i + j + k) % 2) {
              const a = x0 + i * S + rnd(1, 3),
                b = z0 + j * S + rnd(1, 3.6);
              box(a, a + 1.6, y + 0.005, y + 0.76, b, b + 0.75, [T.FURN, T.FURN, T.FURN, T.WOODFR], 'wood', {
                bld: B,
                tint: rnd(0.4, 1),
                grounded: !k,
              });
            }
    }
  }
  const H = floors * FH2;
  if (glass) {
    for (const f of [0, 1]) {
      for (let i = 0; i < nx; i++)
        box(x0 + i * S, x0 + (i + 1) * S, H, H + 0.8, f ? z0 + Z - 0.2 : z0, f ? z0 + Z : z0 + 0.2, sm, 'concrete', e);
    }
    for (let i = 0; i < 3; i++)
      makePiece({
        rest: [x0 + 5 + i * 6, H + 0.8, z0 + Z / 2],
        half: [1.3, 0.8, 1],
        mass: 0.8,
        mat: 'metal',
        body: WORLD,
        bld: B,
        tint: 0.1,
        mesh: () => {
          gridBox(-1.3, 1.3, -0.8, 0.7, -1, 1, 3, 2, 3, T.CORR);
          lathe(
            [
              [0.7, 0.75],
              [0.8, 0.75],
              [0.8, 0.6],
              [0.72, 0.1],
              [0.78, 0.01],
            ],
            1,
            T.RUBBER,
            14,
          );
        },
      });
  } else
    for (let i = 0; i <= nx - 2; i++)
      for (let j = 0; j <= nz; j++)
        makePiece({
          rest: [x0 + clamp(i * S, 0.37, X - 0.37), H + 0.45, z0 + clamp(j * S, 0.37, Z - 0.37)],
          half: [0.2, 0.45, 0.2],
          mass: 0.03,
          mat: 'metal',
          body: WORLD,
          bld: B,
          mesh: () => {
            for (const a of [-0.17, 0.17])
              for (const b of [-0.17, 0.17])
                rod(
                  [
                    [a, -0.45, b],
                    [a + rnd(-0.03, 0.03), 0.2, b],
                    [a + rnd(-0.12, 0.12), rnd(0.4, 0.7), b + rnd(-0.12, 0.12)],
                  ],
                  0.022,
                  T.REBAR,
                  3,
                );
          },
        });
  linkBuilding(B);
  return B;
}

function factory({ name, x0, z0, nb }) {
  const B = newB(name, { floors: 1, floorH: 8.4, lim: 14 }),
    S = 6.4,
    D = 12.8,
    e = { bld: B, tint: 0, rebar: true },
    sm = [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT],
    wl = [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT];
  for (let i = 0; i <= nb; i++) {
    const x = x0 + clamp(i * S, 0.3, nb * S - 0.3);
    for (const f of [0, 1])
      box(x - 0.25, x + 0.25, 0, 8.4, z0 + (f ? D - 0.55 : 0.05), z0 + (f ? D - 0.05 : 0.55), sm, 'concrete', {
        ...e,
        grounded: true,
      });
    box(x - 0.17, x + 0.17, 8.4, 9.2, z0 + 0.05, z0 + D - 0.05, sm, 'concrete', e);
  }
  for (let i = 0; i < nb; i++) {
    const a = x0 + i * S,
      b = a + S;
    for (const f of [0, 1]) {
      const q = f ? z0 + D : z0 - 0.25,
        r = q + 0.25;
      for (const [ya, yb] of [
        [0, 2.7],
        [6, 9.4],
      ])
        box(a, b, ya, yb, q, r, wl, 'concrete', { ...e, grounded: !ya });
      for (const h of [0, 3.2])
        box(a + h, a + h + 3.2, 2.7, 6, q + 0.09, q + 0.16, [T.CURT, T.CURT, T.RIM, T.CURT], 'glass', { bld: B, tint: 1 });
    }
    for (const j of [0, 1])
      box(a, b, 9.2, 9.42, z0 + j * S, z0 + (j + 1) * S, [T.ROOF, T.WHITE, T.SMOOTH, T.FRACT], 'concrete', { ...e, slab: true });
  }
  for (const f of [0, 1]) {
    const q = f ? x0 + nb * S : x0 - 0.25;
    for (const j of [0, 1])
      for (const [ya, yb] of [
        [0, 4.6],
        [4.6, 9.2],
      ]) {
        if (f && !ya && j) {
          makePiece({
            rest: [q + 0.1, 2.3, z0 + S * 1.5],
            half: [0.06, 2.3, 3.1],
            mass: 1,
            mat: 'metal',
            body: WORLD,
            bld: B,
            grounded: true,
            tint: 0.5,
            mesh: () => gridBox(-0.05, 0.05, -2.3, 2.3, -3.15, 3.15, 1, 6, 9, T.CORR),
          });
          continue;
        }
        box(q, q + 0.25, ya, yb, z0 + j * S, z0 + (j + 1) * S, wl, 'concrete', { ...e, grounded: !ya });
      }
  }
  for (let i = 0; i < nb; i++) {
    const x = x0 + i * S + 3.2;
    makePiece({
      rest: [x, 1.1, z0 + 4],
      half: [1.3, 1.1, 0.9],
      mass: 2.5,
      mat: 'metal',
      body: WORLD,
      bld: B,
      grounded: true,
      tint: rnd(),
      mesh: () => {
        gridBox(-1.3, 1.3, -1.1, 0.2, -0.9, 0.9, 4, 2, 3, T.PAINT);
        gridBox(-0.9, 0.1, 0.2, 1.1, -0.5, 0.5, 2, 2, 2, T.STEEL);
      },
    });
  }
  linkBuilding(B);
}

function bridge(B, z0, z1, top, road) {
  const e = { bld: B, tint: 0, rebar: true },
    sm = [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT],
    A = RV.a,
    Z = RV.b,
    np = Math.max(2, Math.round((Z - A) / 8)),
    P = [A - 0.3];
  for (let i = 1; i < np; i++) P.push(A + ((Z - A) * i) / np);
  P.push(Z + 0.3);
  P.forEach((x, i) => {
    const end = i === 0 || i === np,
      g = end ? -1.6 : -3.3;
    box(x - 0.45, x + 0.45, g, top - 1, z0 + 0.4, z1 - 0.4, sm, 'concrete', { ...e, grounded: true, gy: g });
  });
  const n = road ? 5 : 2;
  for (let i = 0; i < np; i++) {
    const a = i ? P[i] : A - 0.8,
      b = i < np - 1 ? P[i + 1] : Z + 0.8;
    for (let k = 0; k < n; k++) {
      const z = z0 + 0.9 + ((z1 - z0 - 1.8) * k) / (n - 1);
      box(a, b, top - 1, top - 0.3, z - 0.19, z + 0.19, sm, 'concrete', e);
    }
    const m = road ? 2 : 1,
      w = (z1 - z0) / m,
      c = (b - a) / 2;
    for (let j = 0; j < m; j++)
      for (const h of [0, 1])
        box(
          a + h * c,
          a + (h + 1) * c,
          top - 0.3,
          top,
          z0 + j * w,
          z0 + (j + 1) * w,
          [road && !CITY.style ? T.ROAD : T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT],
          'concrete',
          { ...e, slab: true, tint: (z0 + z1) / 2 },
        );
    if (road)
      for (const z of [z0 + 0.12, z1 - 0.12])
        for (const h of [0, 1])
          makePiece({
            rest: [a + (h + 0.5) * c, top + 0.55, z],
            half: [c / 2, 0.55, 0.06],
            mass: 0.15,
            mat: 'metal',
            body: WORLD,
            bld: B,
            tint: 0.45,
            mesh: () => {
              for (const y of [-0.1, 0.5]) gridBox(-c / 2, c / 2, y - 0.03, y + 0.03, -0.03, 0.03, 5, 1, 1, T.PAINT);
              for (let q = 0; q <= 8; q++) {
                const x = -c / 2 + 0.05 + ((c - 0.1) * q) / 8;
                gridBox(x - 0.025, x + 0.025, -0.55, 0.5, -0.025, 0.025, 1, 2, 1, T.PAINT);
              }
            },
          });
  }
}

function ring({
  name,
  cx,
  cz,
  rows = 16,
  h = 2.2,
  N = 12,
  R0 = (k) => 2.5 - k * 0.065,
  w = 0.42,
  ty = T.BRICK,
  tf = (k) => (k > 12 && k % 2 ? 4 : 3),
  lim,
}) {
  const con = ty !== T.BRICK,
    B = newB(name, { floors: rows, floorH: h, ...(lim ? { lim } : {}) });
  for (let k = 0; k < rows; k++) {
    const R = R0(k);
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * 6.2832,
        a1 = a0 + 6.2832 / N,
        am = (a0 + a1) / 2,
        rm = (R - w / 2) * 0.96,
        zc = Math.sin(am) * rm,
        xc = Math.cos(am) * rm; // u=z, v=x
      const pt = (r, a) => ({ u: Math.sin(a) * r - zc, v: Math.cos(a) * r - xc, cut: false });
      makePiece({
        rest: [cx + xc, k * h + h / 2, cz + zc],
        axis: 1,
        thick: h,
        poly: [pt(R, a1), pt(R, a0), pt(R - w, a0), pt(R - w, a1)],
        ft: con ? [T.SMOOTH, T.SMOOTH, ty, T.FRACT] : [T.BRICKFR, T.BRICKFR, T.BRICK, T.BRICKFR],
        mat: con ? 'concrete' : 'brick',
        rebar: con,
        body: WORLD,
        bld: B,
        tint: tf(k),
        grounded: k === 0,
        tap: { cx, cz, y0: k * h, h, d: R0(k + 1) - R },
      });
    }
  }
  linkBuilding(B);
}

function garages(x0, z0, n) {
  const B = newB('Гаражи');
  const W = 0.18,
    D = 5.6,
    H = 2.5,
    F = [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT],
    e = { bld: B, tint: 0, rebar: true };
  for (let i = 0; i <= n; i++)
    box(x0 + i * 3.4 - W / 2, x0 + i * 3.4 + W / 2, 0, H, z0, z0 + D, F, 'concrete', { ...e, grounded: true });
  for (let i = 0; i < n; i++) {
    const a = x0 + i * 3.4 + W / 2,
      b = a + 3.4 - W;
    box(a, b, 0, H, z0, z0 + W, F, 'concrete', { ...e, grounded: true });
    box(a - W / 2, b + W / 2, H, H + 0.2, z0 - 0.1, z0 + D + 0.15, [T.ROOF, T.WHITE, T.SMOOTH, T.FRACT], 'concrete', {
      ...e,
      slab: true,
    });
    const cx = (a + b) / 2;
    makePiece({
      rest: [cx, 1.2, z0 + D - 0.06],
      half: [1.5, 1.2, 0.05],
      mass: 0.5,
      mat: 'metal',
      body: WORLD,
      bld: B,
      tint: rnd(),
      grounded: true,
      mesh: () => {
        gridBox(-1.58, 1.58, -1.2, 1.25, -0.04, 0.04, 8, 6, 1, T.PAINT);
        gridBox(-0.03, 0.03, -1.2, 1.25, 0.04, 0.08, 1, 6, 1, T.RUBBER);
      },
    });
  }
  linkBuilding(B);
}

function rail(cx) {
  // рельсы на бетонных шпалах
  const B = newB('Железная дорога');
  if (RV) bridge(B, ZR - 2.3, ZR + 2.3, 0.33, false);
  for (let x = RAILX[0]; x < RAILX[1]; x += 0.8)
    box(x - 0.14, x + 0.14, 0.33, 0.54, ZR - 1.35, ZR + 1.35, [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT], 'concrete', {
      bld: B,
      grounded: !RV || x < RV.a - 1.5 || x > RV.b + 1.5,
      gy: 0.4,
      rebar: true,
      tint: rnd(0, 0.4),
    });
  for (let i = 0; i < (RAILX[1] - RAILX[0]) / 8; i++)
    for (const s of [-0.78, 0.78]) {
      const x = RAILX[0] + i * 8 + 4;
      makePiece({
        rail: true,
        rest: [x, 0.63, ZR + s],
        half: [3.95, 0.085, 0.07],
        mass: 0.55,
        mat: 'metal',
        dentK: 1.4,
        body: WORLD,
        bld: B,
        mesh: () => {
          gridBox(-3.98, 3.98, -0.09, -0.06, -0.07, 0.07, 7, 1, 1, T.STEEL);
          gridBox(-3.98, 3.98, -0.06, 0.05, -0.012, 0.012, 7, 1, 1, T.STEEL);
          gridBox(-3.98, 3.98, 0.05, 0.09, -0.037, 0.037, 7, 1, 1, T.HSTEEL);
        },
      });
    }
  B.capK = 1e6;
  linkBuilding(B);
}
function wagon(x, tint, kind) {
  const p = makePiece({
    rest: [x, 2.45, ZR],
    half: [6.4, 1.7, 1.4],
    mass: 14,
    mat: 'metal',
    body: WORLD,
    tint,
    mesh: () => {
      if (kind === 'flat') {
        gridBox(-6.5, 6.5, -1.15, -0.85, -1.35, 1.35, 8, 1, 2, T.STEEL);
        gridBox(-6.1, 6.1, -0.85, 1.6, -1.2, 1.2, 14, 4, 3, T.CONT);
        for (const c of [-4.6, -3, 3, 4.6])
          for (const s of [-0.85, 0.65]) gridBox(c - 0.4, c + 0.4, -1.7, -1.1, s, s + 0.2, 2, 2, 1, T.STEEL);
        return;
      }
      gridBox(-6.4, 6.4, -1.05, 1.55, -1.4, 1.4, 14, 5, 4, T.WAGON);
      gridBox(-6.5, 6.5, 1.55, 1.72, -1.2, 1.2, 14, 1, 3, T.STEEL);
      for (let i = -6; i <= 6; i++)
        for (const s of [-1.46, 1.4]) gridBox(i - 0.05, i + 0.05, -1.05, 1.55, s, s + 0.06, 1, 5, 1, T.WAGON);
      gridBox(-6.3, 6.3, -1.25, -1.05, -1.2, 1.2, 10, 1, 1, T.RUBBER);
      for (const c of [-4.6, -3, 3, 4.6])
        for (const s of [-0.85, 0.65]) {
          gridBox(c - 0.4, c + 0.4, -1.7, -1.1, s, s + 0.2, 2, 2, 1, T.STEEL);
        }
    },
  });
  const b = newBody([p], WORLD);
  b.asleep = true;
  gridAdd(p);
  return p;
}
function fence(x0, x1, z) {
  const B = newB('Забор');
  for (let x = x0; x < x1; x += 2.6) {
    box(x + 0.1, x + 2.6, 0.02, 2.3, z, z + 0.14, [T.FENCE, T.FENCE, T.SMOOTH, T.FRACT], 'concrete', {
      bld: B,
      grounded: true,
      rebar: true,
      tint: 0,
    });
    box(x - 0.1, x + 0.1, 0, 2.45, z - 0.05, z + 0.19, [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT], 'concrete', {
      bld: B,
      grounded: true,
      rebar: true,
      tint: 0,
    });
  }
  linkBuilding(B);
}

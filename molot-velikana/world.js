// Большая карта: далёкие дома стоят оболочками, а когда великан подходит, внутри собираются настоящие панели, перекрытия и мебель
const MAP = 640,
  LAMPS = [],
  CH = [],
  MARKS = [];
let strT = 0;
const NEAR_R = COARSE ? 50 : 72;
const distRect = (r, x, z) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]));
const RECT = {
  house: (p) => {
    const S = p.nx * 3.2,
      D = p.nz * 3.2;
    return p.swap ? [p.x0, p.z0, p.x0 + D, p.z0 + S] : [p.x0, p.z0, p.x0 + S, p.z0 + D];
  },
  frame: (p) => [p.x0, p.z0, p.x0 + p.nx * 6.4, p.z0 + p.nz * 6.4],
  factory: (p) => [p.x0, p.z0, p.x0 + p.nb * 6.4, p.z0 + 12.8],
  ring: (p) => {
    const R = (p.R0 || (() => 2.5))(0);
    return [p.cx - R, p.cz - R, p.cx + R, p.cz + R];
  },
  crane: (p) => [p.cx - 3, p.cz - 3, p.cx + 3, p.cz + 3],
  waterTower: (p) => [p.cx - 3, p.cz - 3, p.cx + 3, p.cz + 3],
};
const BUILD = { house, frame, factory, ring, crane, waterTower };
const topOf = (k, p) =>
  k === 'house'
    ? p.floors * 2.8 + (p.gable ? p.nz * 1.3 : 0.5)
    : k === 'frame'
      ? p.floors * (p.FH2 || 3.4)
      : k === 'factory'
        ? 9.4
        : k === 'ring'
          ? (p.rows || 16) * (p.h || 2.2)
          : k === 'crane'
            ? 36
            : 18;
// kind + параметры → здание; оболочка появляется сразу
function add(kind, p) {
  const B = newB(p.name, {});
  Object.assign(B, { kind, p, rect: RECT[kind](p), top: topOf(kind, p), state: 0, q: null });
  CH.push(B);
  mkShell(B);
  return B;
}
function mkShell(B) {
  const r = B.rect,
    c = [(r[0] + r[2]) / 2, B.top / 2, (r[1] + r[3]) / 2],
    p = makePieceNow({
      rest: c,
      half: [(r[2] - r[0]) / 2, B.top / 2, (r[3] - r[1]) / 2],
      mass: 1,
      mat: 'metal',
      body: WORLD,
      keep: true,
      tint: B.kind === 'frame' ? B.p.gt || 0 : B.kind === 'ring' ? 3 : B.p.tint || 0,
      mesh: () => SHELL[B.kind](B.p, c, B),
    });
  if (p) gridDel(p);
  B.shell = p;
}
// четырёхугольник, развёрнутый наружу
const face = (a, b, c, d, n, t) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
    x = cr3(u, v);
  dot3(x, n) > 0 ? quad(a, b, c, d, t) : quad(d, c, b, a, t);
};
const SHELL = {
  house(p, c) {
    const { x0, z0, nx, nz, floors, swap, balc, gable, porch = [] } = p,
      S = nx * 3.2,
      D = nz * 3.2,
      H = floors * 2.8,
      E = p.skin || (p.brick ? T.BRICK : T.EXT),
      M = (s, y, t) => (swap ? [x0 + t - c[0], y - c[1], z0 + s - c[2]] : [x0 + s - c[0], y - c[1], z0 + t - c[2]]),
      N = (s, y, t) => (swap ? [t, y, s] : [s, y, t]),
      top = gable ? H : H + 0.55;
    const E2 = E === T.STUCCO ? T.STUCCO2 : E,
      bx = (s0, s1, y0, y1, t0, t1, ty) => {
        const a = M(s0, y0, t0),
          b = M(s1, y1, t1);
        gridBox(
          Math.min(a[0], b[0]),
          Math.max(a[0], b[0]),
          y0 - c[1],
          y1 - c[1],
          Math.min(a[2], b[2]),
          Math.max(a[2], b[2]),
          1,
          1,
          1,
          ty,
        );
      };
    for (const f of [0, 1]) {
      const t = f ? D : 0,
        n = N(0, 0, f ? 1 : -1),
        W = (s0, s1, y0, y1, ty) => face(M(s0, y0, t), M(s1, y0, t), M(s1, y1, t), M(s0, y1, t), n, ty);
      W(0, S, 0, 0.85, E);
      for (let k = 0; k < floors; k++) {
        const y = k * 2.8;
        W(0, S, y + 2.35, k < floors - 1 ? y + 3.65 : top, E);
        for (let i = 0; i <= nx; i++) W(i ? i * 3.2 - 0.8 : 0, i < nx ? i * 3.2 + 0.8 : S, y + 0.85, y + 2.35, E);
        for (let i = 0; i < nx; i++) {
          W(i * 3.2 + 0.8, i * 3.2 + 2.4, y + 0.85, y + 2.35, !k && f && porch.includes(i) ? E : T.GLASS);
          if (balc && k && (i + (f ? 1 : 0)) % 3 === 1)
            bx(i * 3.2 + 0.2, i * 3.2 + 3, y - 0.06, y + 1, f ? D : -1.05, f ? D + 1.05 : 0, T.BALC);
        }
      }
      for (const i of porch) if (f && !gable) bx(i * 3.2 + 0.3, i * 3.2 + 2.9, 2.35, 2.5, D, D + 1.7, T.ROOF);
    }
    for (const f of [0, 1]) {
      const s = f ? S : 0;
      face(M(s, 0, 0), M(s, 0, D), M(s, top, D), M(s, top, 0), N(f ? 1 : -1, 0, 0), E2);
    }
    if (p.spire) {
      const s = mbC,
        R = S / 2;
      lathe(
        [
          [-5, R * 1.42],
          [-4.8, R * 1.45],
          [-3.2, R * 0.8],
          [-2.6, R * 0.7],
          [-2.5, R * 0.5],
          [-1, R * 0.5],
          [-0.9, R * 0.62],
          [4, 0.06],
          [7, 0.03],
        ],
        1,
        T.IRON,
        8,
        true,
      );
      for (let i = s; i < mbC; i++) mbP[i * 3 + 1] += H + 5 - c[1];
    } else if (gable) {
      const RH = D * 0.42,
        e = 0.55,
        y1 = H + RH + 0.12,
        sl = (RH + 0.1) / (D / 2),
        yb = y1 - (D / 2 + e) * sl;
      for (const s of [-1, 1]) {
        const a = M(-0.4, y1, D / 2),
          b = M(S + 0.4, y1, D / 2),
          d = M(S + 0.4, yb, D / 2 + s * (D / 2 + e)),
          q = M(-0.4, yb, D / 2 + s * (D / 2 + e));
        face(a, b, d, q, N(0, 1, s * 0.5), T.TILE);
        face(a, b, d, q, N(0, -1, -s * 0.5), T.WOODFR);
      }
      for (const f of [0, 1]) {
        const s = f ? S : 0,
          a = M(s, H, 0),
          b = M(s, H, D),
          q = M(s, H + RH, D / 2),
          n = N(f ? 1 : -1, 0, 0),
          x = cr3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [q[0] - a[0], q[1] - a[1], q[2] - a[2]]);
        dot3(x, n) > 0 ? tri(a, b, q, E2) : tri(b, a, q, E2);
      }
      bx(S * 0.3, S * 0.3 + 0.8, H + 0.1, H + RH + 0.9, D * 0.62, D * 0.62 + 0.6, T.SMOOTH);
    } else {
      face(M(0, H, 0), M(S, H, 0), M(S, H, D), M(0, H, D), [0, 1, 0], T.ROOF);
      for (const f of [0, 1]) {
        const n = N(0, 0, f ? -1 : 1),
          t = f ? D - 0.3 : 0.3;
        face(M(0, H, t), M(S, H, t), M(S, top, t), M(0, top, t), n, E);
        face(
          M(0, top, f ? D - 0.3 : 0),
          M(S, top, f ? D - 0.3 : 0),
          M(S, top, f ? D : 0.3),
          M(0, top, f ? D : 0.3),
          [0, 1, 0],
          T.SMOOTH,
        );
      }
      for (let i = 1; i < nx; i += 3) bx(i * 3.2 + 0.6, i * 3.2 + 1.9, H, H + 1.5, D / 2 - 0.5, D / 2 + 0.4, T.SMOOTH);
    }
  },
  frame(p, c) {
    const X = p.nx * 6.4,
      Z = p.nz * 6.4,
      H = p.floors * (p.FH2 || 3.4),
      x = X / 2 + 0.09,
      z = Z / 2 + 0.09,
      y = H / 2;
    if (p.bare) {
      for (let k = 1; k <= p.floors; k++) {
        const h = k * (p.FH2 || 3.4) - y,
          cut = k > p.floors - 2 ? 6.4 * (k - p.floors + 2) : 0;
        gridBox(-x, x - cut, h - 0.24, h, -z, z, 1, 1, 1, T.SMOOTH);
      }
      for (let i = 0; i <= p.nx; i++)
        for (let j = 0; j <= p.nz; j++) {
          const a = clamp(-x + i * 6.4, -x + 0.4, x - 0.4),
            b = clamp(-z + j * 6.4, -z + 0.4, z - 0.4),
            t = i > p.nx - 1 ? H - 2 * (p.FH2 || 3.4) : i > p.nx - 2 ? H - (p.FH2 || 3.4) : H;
          gridBox(a - 0.27, a + 0.27, -y, t - y, b - 0.27, b + 0.27, 1, 1, 1, T.SMOOTH);
        }
      return;
    }
    for (const s of [-1, 1]) {
      face([-x, -y, s * z], [x, -y, s * z], [x, y, s * z], [-x, y, s * z], [0, 0, s], T.CURT);
      face([s * x, -y, -z], [s * x, -y, z], [s * x, y, z], [s * x, y, -z], [s, 0, 0], T.CURT);
      gridBox(-x, x, y, y + 0.8, s > 0 ? z - 0.3 : -z, s > 0 ? z : -z + 0.3, 1, 1, 1, T.SMOOTH);
    }
    face([-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z], [0, 1, 0], T.ROOF);
    for (let i = 0; i < 3; i++) gridBox(-X / 2 + 3.7 + i * 6, -X / 2 + 6.3 + i * 6, y, y + 1.5, -1, 1, 1, 1, 1, T.CORR);
  },
  factory(p) {
    const x = p.nb * 3.2,
      z = 6.4;
    for (const s of [-1, 1]) {
      const q = s * (z + 0.25),
        F = (a, b, t) => face([-x, a - 4.7, q], [x, a - 4.7, q], [x, b - 4.7, q], [-x, b - 4.7, q], [0, 0, s], t);
      F(0, 2.7, T.SMOOTH);
      F(2.7, 6, T.CURT);
      F(6, 9.4, T.SMOOTH);
      const w = s * (x + 0.25);
      face([w, -4.7, -z], [w, -4.7, z], [w, 4.5, z], [w, 4.5, -z], [s, 0, 0], T.SMOOTH);
    }
    face([-x, 4.7, -z], [x, 4.7, -z], [x, 4.7, z], [-x, 4.7, z], [0, 1, 0], T.ROOF);
  },
  ring(p, c) {
    const n = p.rows || 16,
      h = p.h || 2.2,
      R0 = p.R0 || ((k) => 2.5 - k * 0.065),
      a = [];
    for (let k = 0; k < n; k++) {
      a.push([k * h - c[1], R0(k)]);
    }
    a.push([n * h - c[1], R0(n)]);
    lathe(a, 1, p.ty || T.BRICK, p.N || 12, true);
    const y = n * h - c[1],
      r = R0(n);
    lathe(
      [
        [y, r],
        [y - 0.01, r - (p.w || 0.42)],
        [y - 3, r - (p.w || 0.42)],
      ],
      1,
      p.ty || T.BRICK,
      p.N || 12,
      true,
    );
  },
  crane(p) {
    const y = 18,
      G = (a, b, c, d, e, f) => gridBox(a, b, c - y, d - y, e, f, 1, 1, 1, T.CRANE);
    G(-0.5, 0.5, 0, p.segs * 3 + 4, -0.5, 0.5);
    G(p.dir > 0 ? 0 : -30, p.dir > 0 ? 30 : 0, p.segs * 3 + 1.4, p.segs * 3 + 2.2, -0.3, 0.3);
    G(p.dir > 0 ? -10 : 0, p.dir > 0 ? 0 : 10, p.segs * 3 + 1.4, p.segs * 3 + 2.2, -0.3, 0.3);
  },
  waterTower() {
    lathe(
      [
        [3, 2.7],
        [8, 2.85],
        [9, 0.1],
      ],
      1,
      T.CORR,
      14,
    );
    for (const a of [-2, 2]) for (const b of [-2, 2]) gridBox(a - 0.15, a + 0.15, -9, 3, b - 0.15, b + 0.15, 1, 1, 1, T.STEEL);
  },
};
function shed(need) {
  let g = 12;
  while ((slotFree.length < need || (need > 8000 && !roomy())) && g--) {
    let far = null,
      fd = 45;
    for (const B of CH)
      if (B.state === 2 && !B.hurt) {
        const d = distRect(B.rect, cam.x, cam.z);
        if (d > fd) {
          fd = d;
          far = B;
        }
      }
    if (!far) return;
    mkShell(far);
    killSome(far, 1e9);
  }
}
const roomy = () => MAXV - vUsed > 170000;
function startBuild(B) {
  shed(3400);
  if (!roomy()) {
    shed(9000);
    if (!roomy()) reclaim(1500, 2.4);
  }
  B.state = 1;
  DQ = [];
  CUR = B;
  B.dirty = false;
  try {
    BUILD[B.kind](B.p);
  } finally {
    B.q = DQ;
    DQ = null;
    CUR = null;
    B.qi = 0;
  }
}
function runQ(B, ms) {
  const t = performance.now();
  while (B.qi < B.q.length) {
    B.q[B.qi++]();
    if (ms && !(B.qi & 7) && performance.now() - t > ms) return false;
  }
  B.q = null;
  B.state = 2;
  for (const p of [...B.set]) if (p.d > 1e8 && !p.grounded) killPiece(p);
  B.hurt = false;
  B.dirty = !!B.miss;
  B.miss = 0;
  if (B.shell) {
    killPiece(B.shell);
    B.shell = null;
  }
  return true;
}
function killSome(B, n) {
  for (const p of B.set) {
    if (!n--) return false;
    killPiece(p);
  }
  B.state = 0;
  B.dirty = false;
  return true;
}
function ensure(B) {
  if (B.state === undefined || B.state === 2) return;
  if (B.state === 3) {
    killSome(B, 1e9);
  }
  if (B.state === 0) startBuild(B);
  runQ(B);
}
function needNear(x, z, r) {
  for (const B of CH) if (B.state !== 2 && distRect(B.rect, x, z) < r) ensure(B);
}
// раз в несколько кадров решаем, кого собрать, а кого свернуть
function stream(dt) {
  let best = null,
    bd = 1e9;
  for (const B of CH)
    if (B.state === 1) {
      const d = distRect(B.rect, cam.x, cam.z);
      if (d < bd) {
        bd = d;
        best = B;
      }
    }
  if (best) runQ(best, bd < 30 ? 9 : COARSE ? 3 : 4.5);
  for (const B of CH)
    if (B.state === 3) {
      killSome(B, 60);
      break;
    }
  if ((strT += dt) < 0.12) return;
  strT = 0;
  let act = 0;
  for (const B of CH) if (B.state === 1) act++;
  let pick = null,
    pd = NEAR_R;
  for (const B of CH) {
    const d = distRect(B.rect, cam.x + cam.f[0] * 8, cam.z + cam.f[2] * 8);
    if (B.state === 0 && d < pd) {
      pd = d;
      pick = B;
    }
    if (B.state === 2 && !B.hurt && d > NEAR_R + 34 && (slotFree.length < 7000 || vUsed > MAXV * 0.6)) {
      B.state = 3;
      mkShell(B);
    }
  }
  if (pick && act < 2 && ((slotFree.length > 3400 && roomy()) || pd < 34)) startBuild(pick);
  for (const b of bodies) {
    if (b.asleep || b.drv) continue;
    const sp = Math.hypot(b.vx, b.vy, b.vz);
    if (sp < 4 && b.pieces.length < 20) continue;
    const R = Math.min(60, b.rad + 2 + sp * 0.35);
    if (b.m < 0.3) continue;
    for (const B of CH) if (B.state !== 2 && b.py - b.rad < B.top + 2 && distRect(B.rect, b.px, b.pz) < R) ensure(B);
  }
}

// ── дороги: {ax, c, w, a, b, sw: тротуар, mk: разметка, traffic} ──
const rrect = (r, m = 0) =>
  r.ax === 'x' ? [r.a, r.c - r.w / 2 - m, r.b, r.c + r.w / 2 + m] : [r.c - r.w / 2 - m, r.a, r.c + r.w / 2 + m, r.b];
const roadLanes = (r) =>
  r.w < 11
    ? [
        { c: r.c + ((r.ax === 'x' ? 1 : -1) * r.w) / 4, d: 1 },
        { c: r.c - ((r.ax === 'x' ? 1 : -1) * r.w) / 4, d: -1 },
      ]
    : [1, 3].flatMap((k) => [
        { c: r.c + (((r.ax === 'x' ? 1 : -1) * r.w) / 8) * k, d: 1, tram: r.tram && k === 1 },
        { c: r.c - (((r.ax === 'x' ? 1 : -1) * r.w) / 8) * k, d: -1, tram: r.tram && k === 1 },
      ]);
let NOGO = [];
const roadAt = (x, z, m = 1) => NOGO.some((r) => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m);
const rectHit = (q, m = 0) => NOGO.some((r) => q[0] - m < r[2] && q[2] + m > r[0] && q[1] - m < r[3] && q[3] + m > r[1]);
function cutSpans(r, off, pad) {
  // отрезки вдоль дороги без перекрёстков и реки
  const E = r.c + off,
    cut = [];
  for (const o of CITY.roads)
    if (o !== r && o.ax !== r.ax && o.a - 0.01 <= E && o.b + 0.01 >= E) cut.push([o.c - o.w / 2 - pad, o.c + o.w / 2 + pad]);
  if (RV && r.ax === 'x') cut.push([RV.a - 1, RV.b + 1]);
  if (ZR < 900 && r.ax === 'z') cut.push([ZR - 2.6, ZR + 2.6]);
  cut.sort((a, b) => a[0] - b[0]);
  const out = [];
  let p = r.a;
  for (const [a, b] of cut) {
    if (b < r.a || a > r.b) continue;
    if (a > p) out.push([p, a]);
    p = Math.max(p, b);
  }
  if (p < r.b) out.push([p, r.b]);
  return out;
}
function buildMarks() {
  MARKS.length = 0;
  const V = (r, s, o, y, k) => (r.ax === 'x' ? [s, y, r.c + o, k] : [r.c + o, y, s, k]),
    q = (r, s0, s1, o0, o1, y0, y1, k) => {
      const a = V(r, s0, o0, y0, k),
        b = V(r, s1, o0, y0, k),
        c = V(r, s1, o1, y1, k),
        d = V(r, s0, o1, y1, k);
      MARKS.push(...a, ...b, ...c, ...a, ...c, ...d);
    };
  for (const r of CITY.roads) {
    const h = r.w / 2;
    if (r.sw !== undefined)
      for (const s of [-1, 1])
        for (const [a, b] of cutSpans(r, s * h, 0)) {
          q(r, a, b, s * h, s * (h + 0.2), 0.13, 0.13, 1);
          q(r, a, b, s * h, s * h, 0, 0.13, 1);
        }
    if (!r.mk) continue;
    const pad = r.w >= 7 ? 5.4 : 1.5,
      sp = cutSpans(r, 0, pad);
    for (const [a, b] of sp) {
      if (r.w >= 11) {
        for (const o of [-0.17, 0.17]) q(r, a, b, o - 0.07, o + 0.07, 0, 0, 0);
        for (const s of [-1, 1])
          for (let x = a; x < b - 2; x += 5) q(r, x, x + 2.2, (s * r.w) / 4 - 0.07, (s * r.w) / 4 + 0.07, 0, 0, 0);
      } else for (let x = a; x < b - 3; x += 6) q(r, x, x + 3, -0.08, 0.08, 0, 0, 0);
      for (const s of [-1, 1]) q(r, a, b, s * (h - 0.35) - 0.06, s * (h - 0.35) + 0.06, 0, 0, 0);
    }
    if (r.tram)
      for (const [a, b] of cutSpans(r, 0, -90))
        for (const c of [-1, 1])
          for (const g of [-0.76, 0.76]) q(r, a, b, (c * r.w) / 8 + g - 0.05, (c * r.w) / 8 + g + 0.05, 0.005, 0.005, 2);
    if (r.w >= 7)
      for (const o of CITY.roads)
        if (o !== r && o.ax !== r.ax && o.w >= 6 && o.a < r.c && o.b > r.c && o.c > r.a && o.c < r.b)
          for (const s of [-1, 1]) {
            const e = o.c + s * (o.w / 2 + 1),
              e2 = e + s * 3;
            if (e2 < r.a || e2 > r.b || inRiv(e) || inRiv(e2)) continue;
            const n = Math.round((r.w - 1) / 0.95);
            for (let i = 0; i < n; i++) {
              const p = -r.w / 2 + 0.6 + (i * (r.w - 1.2)) / n;
              q(r, Math.min(e, e2), Math.max(e, e2), p, p + 0.5, 0, 0, 0);
            }
            q(
              r,
              Math.min(e2 + s * 0.7, e2 + s * 1.05),
              Math.max(e2 + s * 0.7, e2 + s * 1.05),
              s > 0 ? -h + 0.4 : 0,
              s > 0 ? 0 : h - 0.4,
              0,
              0,
              0,
            );
          }
  }
  for (const m of CITY.marks || []) MARKS.push(...m);
}
function paintGround() {
  const c = document.createElement('canvas'),
    W = (c.width = c.height = 2048),
    g = c.getContext('2d'),
    S = W / MAP,
    R = (r, col) => {
      g.fillStyle = col;
      g.fillRect((r[0] + MAP / 2) * S, (r[1] + MAP / 2) * S, (r[2] - r[0]) * S, (r[3] - r[1]) * S);
    };
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, W);
  const blob = (x, y, r) => {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, 'rgba(0,255,0,.8)');
    q.addColorStop(1, 'rgba(0,255,0,0)');
    g.fillStyle = q;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  g.globalAlpha = 0.5;
  for (let i = 0; i < 620; i++) blob(hash1(i) * W, hash1(i + 400) * W, 4 + hash1(i + 800) * 30);
  g.globalAlpha = 1;
  for (const [x, z, r] of CITY.dirt || []) for (let k = 0; k < 3; k++) blob((x + MAP / 2) * S, (z + MAP / 2) * S, r * S);
  const lim = (r) =>
    RV
      ? r[0] < RV.a && r[2] > RV.a
        ? [
            [r[0], r[1], RV.a, r[3]],
            [RV.b, r[1], Math.max(RV.b, r[2]), r[3]],
          ]
        : [r]
      : [r];
  for (const r of CITY.pave || []) lim(r).forEach((q) => R(q, '#f0f'));
  for (const B of CH)
    if (!B.p.nopad)
      R([B.rect[0] - 1.3, B.rect[1] - 1.3, B.rect[2] + 1.3, B.rect[3] + (B.p.porch && !B.p.swap ? 2.2 : 1.3)], '#f0f');
  for (const r of CITY.roads) if (r.sw) lim(rrect(r, r.sw)).forEach((q) => R(q, '#f0f'));
  for (const r of CITY.asphalt || []) lim(r).forEach((q) => R(q, '#f00'));
  for (const r of CITY.roads) lim(rrect(r)).forEach((q) => R(q, '#f00'));
  return c;
}

// ── общее наполнение ──
function hills() {
  const N = 90,
    p = makePieceNow({
      rest: [0, 0, 0],
      half: [1, 1, 1],
      mass: 1,
      mat: 'metal',
      body: WORLD,
      keep: true,
      tint: 0,
      mesh: () => {
        for (const [R, h0, h1] of [
          [610, 9, 9],
          [860, 20, 34],
        ])
          for (let i = 0; i < N * 2; i++) {
            const A = (k) => (k / (N * 2)) * 6.28319,
              H = (k) => {
                k %= N * 2;
                return h0 + h1 * (0.5 + 0.5 * Math.sin(k * 0.21 + R) * Math.sin(k * 0.083 + 1)) + 5 * hash1(k * 3.3 + R);
              },
              P = (k, y) => [Math.cos(A(k)) * R, y, Math.sin(A(k)) * R];
            quad(P(i + 1, -3), P(i, -3), P(i, H(i)), P(i + 1, H(i + 1)), T.FOREST);
          }
      },
    });
  gridDel(p);
}
function farBox(x, z, w, h, d, t) {
  const p = makePieceNow({
    rest: [x, h / 2, z],
    half: [w / 2, h / 2, d / 2],
    mass: 1,
    mat: 'metal',
    body: WORLD,
    tint: t,
    keep: true,
    mesh: () => {
      gridBox(-w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2, 1, 1, 1, T.FAR);
      gridBox(-w * 0.14, w * 0.14, h / 2, h / 2 + 2.4, -d * 0.22, d * 0.22, 1, 1, 1, T.SMOOTH);
    },
  });
  if (p) gridDel(p);
}
let SKYL = [];
function skyline(R0, R1, n, tall, tint, seed = 5) {
  let s = seed;
  const r = () => hash1((s += 1.37)),
    q = (v) => Math.round(v / 3.2) * 3.2,
    done = (SKYL = []);
  for (let g = 0; g < n * 5 && done.length < n; g++) {
    const a = r() * 6.283,
      R = R0 + (R1 - R0) * Math.sqrt(r()),
      x = q(Math.cos(a) * R),
      z = q(Math.sin(a) * R),
      hi = r() < tall[2],
      fl = Math.floor(hi ? tall[0] + r() * (tall[1] - tall[0]) : 3 + r() * 7),
      w = hi ? q(16 + r() * 12) : q(26 + r() * 40),
      d = hi ? q(13 + r() * 9) : 12.8,
      sw = r() > 0.5,
      bw = sw ? d : w,
      bd = sw ? w : d,
      k = [x - bw / 2 - 8, z - bd / 2 - 8, x + bw / 2 + 8, z + bd / 2 + 8];
    if (RV && k[2] > RV.a && k[0] < RV.b) continue;
    if (
      (Math.abs(x) < R0 && Math.abs(z) < R0) ||
      rectHit(k) ||
      done.some((o) => k[0] < o[2] && k[2] > o[0] && k[1] < o[3] && k[3] > o[1])
    )
      continue;
    done.push(k);
    farBox(x, z, bw, fl * 2.8, bd, tint[Math.floor(r() * tint.length)]);
  }
}
// кварталы: дома рядами, где не мешают дороги
function micro([x0, z0, x1, z1], opt, seed) {
  let s = seed;
  const r = () => hash1((s += 1.913)),
    q = (v) => Math.round(v / 3.2) * 3.2;
  for (let z = q(z0); z + 12 < z1; z += opt.dz || 28.8)
    for (let x = q(x0 + r() * 6); x + 24 < x1; ) {
      const nx = opt.nx[0] + Math.floor(r() * (opt.nx[1] - opt.nx[0] + 1)),
        nz = opt.nz || 3,
        fl = opt.fl[Math.floor(r() * opt.fl.length)],
        p = {
          name: opt.name || 'Жилой дом',
          x0: x,
          z0: z,
          nx,
          nz,
          floors: fl,
          tint: opt.tint[Math.floor(r() * opt.tint.length)],
          porch: [1, Math.max(3, nx - 3)],
          balc: r() > 0.25,
          ...opt.p,
        },
        R = RECT.house(p);
      if (R[2] <= x1 && !rectHit(R, 2.5)) {
        const B = add('house', p);
        B.minor = true;
        NOGO.push(R);
      }
      x = q(x + nx * 3.2 + 9.6 + r() * 5);
    }
}
function lampsAlong() {
  for (const r of CITY.roads) {
    if (!r.lamps) continue;
    const st = r.lamps,
      L = CITY.half + 12;
    let k = 0;
    for (let s = Math.max(r.a, -L) + 6; s < Math.min(r.b, L); s += st) {
      const sd = r.w > 10 ? (k++ % 2 ? 1 : -1) : -1,
        o = sd * (r.w / 2 + 0.75),
        x = r.ax === 'x' ? s : r.c + o,
        z = r.ax === 'x' ? r.c + o : s;
      if (inRiv(x) || Math.abs(z - ZR) < 4 || CITY.roads.some((q) => q !== r && distRect(rrect(q), x, z) < 1.2)) continue;
      const l = lamp(x, z, r.ax, -sd);
      LAMPS.push([x + (r.ax === 'x' ? 0 : -sd * 1.9), 8.2, z + (r.ax === 'x' ? -sd * 1.9 : 0), l]);
    }
  }
}
function lamp(x, z, ax, s) {
  const M = (o, y) => (ax === 'x' ? [0, y, o] : [o, y, 0]),
    old = CITY.oldLamps;
  return makePiece({
    rest: [x, old ? 2.6 : 4, z],
    half: [0.12, old ? 2.6 : 4, 0.12],
    mass: old ? 0.5 : 0.9,
    mat: 'metal',
    dentK: 1.6,
    body: WORLD,
    tint: 0,
    mesh: () => {
      if (old) {
        lathe(
          [
            [-2.6, 0.001],
            [-2.6, 0.3],
            [-2.2, 0.26],
            [-2, 0.12],
            [1.4, 0.07],
            [1.5, 0.16],
            [1.55, 0.05],
          ],
          1,
          T.IRON,
          8,
        );
        lathe(
          [
            [1.55, 0.12],
            [2.2, 0.26],
            [2.25, 0.01],
          ],
          1,
          T.LAMPW,
          6,
        );
        lathe(
          [
            [2.22, 0.32],
            [2.5, 0.1],
            [2.7, 0.01],
          ],
          1,
          T.IRON,
          6,
        );
        return;
      }
      rod(
        [
          [0, -4, 0],
          [0, 0, 0],
          [0, 4, 0],
        ],
        [0.13, 0.1, 0.075],
        T.SMOOTH,
        7,
      );
      rod([M(0, 3.8), M(s * 0.5, 4.3), M(s * 1.6, 4.45)], 0.04, T.STEEL, 5);
      const c = s * 1.9;
      ax === 'x'
        ? gridBox(-0.14, 0.14, 4.36, 4.5, c - 0.4, c + 0.4, 1, 1, 1, T.LAMPW)
        : gridBox(c - 0.4, c + 0.4, 4.36, 4.5, -0.14, 0.14, 1, 1, 1, T.LAMPW);
    },
  });
}
function clearAt(x, z, r) {
  if (inRiv(x + r) || inRiv(x - r) || Math.abs(z - ZR) < 5.5 + r * 0.3) return false;
  for (const B of CH) if (distRect(B.rect, x, z) < r) return false;
  query(x - r, 0.1, z - r, x + r, 9, z + r, _t);
  return !_t.some((p) => !p.keep);
}
function greenery(o) {
  let s = o.seed || 40;
  const r = () => hash1((s += 1.713)),
    L = CITY.half;
  let n = 0;
  const kind = () => {
      const k = r();
      let c = 0;
      for (const [a, b] of o.mix) {
        c += b;
        if (k < c) return a;
      }
      return o.mix[0][0];
    },
    N = COARSE ? (o.n * 0.7) | 0 : o.n; // уличные ряды
  for (const q of CITY.roads)
    if (q.trees)
      for (let t = Math.max(q.a, -L); t < Math.min(q.b, L) && n < N * 0.55; t += q.trees * (COARSE ? 1.5 : 1))
        for (const e of [-1, 1]) {
          const oo = e * (q.w / 2 + (q.sw || 0) + (q.sw > 3 ? -1.1 : 0.9)),
            x = q.ax === 'x' ? t : q.c + oo,
            z = q.ax === 'x' ? q.c + oo : t;
          if (CITY.roads.some((k) => k !== q && distRect(rrect(k, k.sw || 0), x, z) < 1.5) || !clearAt(x, z, 2)) continue;
          tree(x, z, (o.h || 7.5) + r() * 2.5, kind());
          n++;
        }
  for (let g = 0; g < 2600 && n < N; g++) {
    const near = g % 3 === 0,
      x = (r() - 0.5) * 2 * (near ? L * 0.5 : L * 1.25),
      z = (r() - 0.5) * 2 * (near ? L * 0.5 : L * 1.25);
    if (roadAt(x, z, 1) || !clearAt(x, z, 2.6)) continue;
    const k = kind();
    tree(x, z, k === 'fir' ? 8 + r() * 7 : (o.h || 7) + r() * 4, k);
    n++;
  }
  for (let g = 0, m = 0; g < 900 && m < (o.bush || 0) * (COARSE ? 0.4 : 1); g++) {
    const x = (r() - 0.5) * 1.3 * L,
      z = (r() - 0.5) * 1.3 * L;
    if (roadAt(x, z, 0.6) || !clearAt(x, z, 1)) continue;
    const c = 2 + Math.floor(r() * 5),
      dx = r() > 0.5;
    for (let i = 0; i < c; i++) {
      const X = x + (dx ? i * 1.05 : 0),
        Z = z + (dx ? 0 : i * 1.05);
      if (!roadAt(X, Z, 0.6) && clearAt(X, Z, 0.6)) {
        bush(X, Z, 0.9 + r() * 0.5);
        m++;
      }
    }
  }
}
function park(x, z, n, ax, seed = 1) {
  const K = ['sedan', 'hatch', 'suv', 'sedan', 'hatch', 'van'];
  for (let i = 0; i < n; i++) {
    const h = hash1(seed * 7.1 + i * 2.3);
    if (h < 0.2) continue;
    const px = ax === 'x' ? x + i * 5.6 : x,
      pz = ax === 'x' ? z : z + i * 5.6;
    vehicle(
      K[Math.floor(h * 97) % 6],
      px,
      pz,
      (ax === 'x' ? 0 : 1.571) + (h > 0.6 ? Math.PI : 0) + rnd(-0.03, 0.03),
      hash1(seed + i * 5.7),
    );
  }
}
function container(x, y, z, yaw, tint) {
  const p = makePiece({
    rest: [x, y, z],
    half: [3.03, 1.29, 1.21],
    mass: 3.2,
    mat: 'metal',
    body: WORLD,
    tint,
    mesh: () => {
      gridBox(-3.03, 3.03, -1.29, 1.29, -1.21, 1.21, 8, 4, 3, T.CONT);
      for (const a of [-3.04, 2.94]) for (const s of [-1.22, 1.12]) gridBox(a, a + 0.1, -1.3, 1.3, s, s + 0.1, 1, 1, 1, T.STEEL);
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

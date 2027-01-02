// Твёрдые тела, разлом Вороного и расчёт несущей способности.
// Ключевая идея: у каждого куска есть «исходное» место rest. Оси тела = оси исходного мира,
// поэтому откалывать, делить и склеивать можно без пересчёта поворотов.
const G = 9.81;
let ZR = 24,
  RV = null,
  ICE = false,
  RAILX = [-104, 120],
  CITY = null;
let MAXAWAKE = 520;
const bodies = [],
  joints = [],
  pieces = new Set(),
  buildings = [],
  debrisQ = [];
let nextRack = 0,
  simT = 0,
  qid = 1,
  contactN = 0,
  awakeShapes = 0;
const contacts = [],
  events = new Map();
const FX = { dust() {}, gravel() {}, sound() {}, glass() {}, sparks() {}, stain() {}, shake() {} };

const WATER = -1.1,
  inRiv = (x) => !!RV && x > RV.a && x < RV.b;
function riverH(x) {
  if (!inRiv(x)) return 0;
  const e = Math.min(x - RV.a, RV.b - x),
    w = RV.q ? 0.5 : 5;
  return e < w ? (-3.2 * e) / w : -3.2;
}
function groundH(x, z) {
  if (RV && x > RV.a - 1 && x < RV.b + 1) {
    const h = riverH(x);
    return ICE ? Math.max(h, -0.95) : h;
  }
  const d = Math.abs(z - ZR);
  return d > 2.6 || x < -200 || x > 200 ? 0 : d < 1.8 ? 0.35 : (0.35 * (2.6 - d)) / 0.8;
}

class Body {
  constructor(st) {
    this.st = !!st;
    this.px = this.py = this.pz = 0;
    this.qx = this.qy = this.qz = 0;
    this.qw = 1;
    this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0;
    this.R = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    this.im = 0;
    this.m = 0;
    this.i0 = this.i1 = this.i2 = 0;
    this.I = new Float64Array(6);
    this.pieces = [];
    this.cx = this.cy = this.cz = 0;
    this.t = 0;
    this.asleep = false;
    this.dead = false;
    this.sx = 0;
    this.sy = 0;
    this.sz = 0;
    this.moved = true;
  }
  rot() {
    const { qx: x, qy: y, qz: z, qw: w, R } = this;
    R[0] = 1 - 2 * (y * y + z * z);
    R[1] = 2 * (x * y - w * z);
    R[2] = 2 * (x * z + w * y);
    R[3] = 2 * (x * y + w * z);
    R[4] = 1 - 2 * (x * x + z * z);
    R[5] = 2 * (y * z - w * x);
    R[6] = 2 * (x * z - w * y);
    R[7] = 2 * (y * z + w * x);
    R[8] = 1 - 2 * (x * x + y * y);
    const a = this.i0,
      b = this.i1,
      c = this.i2,
      I = this.I;
    I[0] = R[0] * R[0] * a + R[1] * R[1] * b + R[2] * R[2] * c;
    I[1] = R[0] * R[3] * a + R[1] * R[4] * b + R[2] * R[5] * c;
    I[2] = R[0] * R[6] * a + R[1] * R[7] * b + R[2] * R[8] * c;
    I[3] = R[3] * R[3] * a + R[4] * R[4] * b + R[5] * R[5] * c;
    I[4] = R[3] * R[6] * a + R[4] * R[7] * b + R[5] * R[8] * c;
    I[5] = R[6] * R[6] * a + R[7] * R[7] * b + R[8] * R[8] * c;
  }
  toWorld(x, y, z) {
    const R = this.R;
    x -= this.cx;
    y -= this.cy;
    z -= this.cz;
    return [
      this.px + R[0] * x + R[1] * y + R[2] * z,
      this.py + R[3] * x + R[4] * y + R[5] * z,
      this.pz + R[6] * x + R[7] * y + R[8] * z,
    ];
  }
  toRest(x, y, z) {
    const R = this.R;
    x -= this.px;
    y -= this.py;
    z -= this.pz;
    return [
      this.cx + R[0] * x + R[3] * y + R[6] * z,
      this.cy + R[1] * x + R[4] * y + R[7] * z,
      this.cz + R[2] * x + R[5] * y + R[8] * z,
    ];
  }
  dirRest(x, y, z) {
    const R = this.R;
    return [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z];
  }
  velAt(x, y, z) {
    x -= this.px;
    y -= this.py;
    z -= this.pz;
    return [this.vx + this.wy * z - this.wz * y, this.vy + this.wz * x - this.wx * z, this.vz + this.wx * y - this.wy * x];
  }
  remass() {
    let m = 0,
      x = 0,
      y = 0,
      z = 0;
    for (const p of this.pieces) {
      m += p.mass;
      x += p.mass * p.rest[0];
      y += p.mass * p.rest[1];
      z += p.mass * p.rest[2];
    }
    x /= m;
    y /= m;
    z /= m;
    const n = this.toWorld(x, y, z),
      v = this.velAt(...n);
    this.px = n[0];
    this.py = n[1];
    this.pz = n[2];
    this.vx = v[0];
    this.vy = v[1];
    this.vz = v[2];
    this.cx = x;
    this.cy = y;
    this.cz = z;
    let a = 0,
      b = 0,
      c = 0;
    for (const p of this.pieces) {
      const X = (p.rest[0] - x) ** 2 + (p.hx * p.hx) / 3,
        Y = (p.rest[1] - y) ** 2 + (p.hy * p.hy) / 3,
        Z = (p.rest[2] - z) ** 2 + (p.hz * p.hz) / 3;
      a += p.mass * (Y + Z);
      b += p.mass * (X + Z);
      c += p.mass * (X + Y);
    }
    const mn = Math.max(a, b, c) * 0.12;
    this.m = m;
    this.im = 1 / m;
    this.rad = Math.sqrt(Math.max(a, b, c) / m) * 1.6 + 1;
    this.i0 = 1 / Math.max(a, mn);
    this.i1 = 1 / Math.max(b, mn);
    this.i2 = 1 / Math.max(c, mn);
    this.rot();
  }
  impulse(x, y, z, jx, jy, jz) {
    if (this.st) return;
    const rx = x - this.px,
      ry = y - this.py,
      rz = z - this.pz,
      I = this.I;
    this.vx += jx * this.im;
    this.vy += jy * this.im;
    this.vz += jz * this.im;
    const a = ry * jz - rz * jy,
      b = rz * jx - rx * jz,
      c = rx * jy - ry * jx;
    this.wx += I[0] * a + I[1] * b + I[2] * c;
    this.wy += I[1] * a + I[3] * b + I[4] * c;
    this.wz += I[2] * a + I[4] * b + I[5] * c;
  }
}
const WORLD = new Body(true);

// ── сетка неподвижного и уснувшего ──
const SC = 4,
  sgrid = new Map();
const sk = (x, y, z) => (x + 512) | ((z + 512) << 10) | ((y + 8) << 20);
function aabb(p) {
  const b = p.body,
    R = b.R;
  let x = p.rest[0] - b.cx,
    y = p.rest[1] - b.cy,
    z = p.rest[2] - b.cz;
  if (b.st) {
    p.wx = p.rest[0];
    p.wy = p.rest[1];
    p.wz = p.rest[2];
    p.ex = p.hx;
    p.ey = p.hy;
    p.ez = p.hz;
    return;
  }
  p.wx = b.px + R[0] * x + R[1] * y + R[2] * z;
  p.wy = b.py + R[3] * x + R[4] * y + R[5] * z;
  p.wz = b.pz + R[6] * x + R[7] * y + R[8] * z;
  p.ex = Math.abs(R[0]) * p.hx + Math.abs(R[1]) * p.hy + Math.abs(R[2]) * p.hz;
  p.ey = Math.abs(R[3]) * p.hx + Math.abs(R[4]) * p.hy + Math.abs(R[5]) * p.hz;
  p.ez = Math.abs(R[6]) * p.hx + Math.abs(R[7]) * p.hy + Math.abs(R[8]) * p.hz;
}
function gridAdd(p) {
  if (p.cells) return;
  p.cells = [];
  const f = Math.floor;
  for (let x = f((p.wx - p.ex) / SC); x <= f((p.wx + p.ex) / SC); x++)
    for (let y = Math.max(-8, f((p.wy - p.ey) / SC)); y <= f((p.wy + p.ey) / SC); y++)
      for (let z = f((p.wz - p.ez) / SC); z <= f((p.wz + p.ez) / SC); z++) {
        const k = sk(x, y, z);
        let c = sgrid.get(k);
        if (!c) sgrid.set(k, (c = []));
        c.push(p);
        p.cells.push(k);
      }
}
function gridDel(p) {
  if (!p.cells) return;
  for (const k of p.cells) {
    const c = sgrid.get(k),
      i = c.indexOf(p);
    if (i >= 0) {
      c[i] = c[c.length - 1];
      c.pop();
    }
  }
  p.cells = null;
}
function query(x0, y0, z0, x1, y1, z1, out) {
  out.length = 0;
  const f = Math.floor,
    id = ++qid;
  for (let x = f(x0 / SC); x <= f(x1 / SC); x++)
    for (let y = Math.max(-8, f(y0 / SC)); y <= f(y1 / SC); y++)
      for (let z = f(z0 / SC); z <= f(z1 / SC); z++) {
        const c = sgrid.get(sk(x, y, z));
        if (c)
          for (let i = 0; i < c.length; i++) {
            const p = c[i];
            if (p.q !== id) {
              p.q = id;
              if (
                p.wx - p.ex <= x1 &&
                p.wx + p.ex >= x0 &&
                p.wy - p.ey <= y1 &&
                p.wy + p.ey >= y0 &&
                p.wz - p.ez <= z1 &&
                p.wz + p.ez >= z0
              )
                out.push(p);
            }
          }
      }
  return out;
}

// ── куски ──
const DENS = { concrete: 2.4, brick: 1.8, glass: 2.4, wood: 0.45, metal: 1.1, tree: 0.5, timber: 0.5, asphalt: 2.2 };
const boxPoly = (hu, hv) => [
  { u: -hu, v: -hv, cut: false },
  { u: hu, v: -hv, cut: false },
  { u: hu, v: hv, cut: false },
  { u: -hu, v: hv, cut: false },
];
function polyArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const A = p[i],
      B = p[(i + 1) % p.length];
    a += A.u * B.v - B.u * A.v;
  }
  return a / 2;
}
// o: rest, axis, thick, poly, ft, mat, tint, body, mesh? (своя геометрия + half)
let DQ = null,
  CUR = null;
function makePiece(o) {
  if (DQ) {
    {
      const B = CUR;
      DQ.push(() => {
        if (!makePieceNow(o) && B) B.miss = (B.miss || 0) + 1;
      });
    }
    return o;
  }
  return makePieceNow(o);
}
function makePieceNow(o) {
  if (!slotFree.length) reclaim(120);
  if (!slotFree.length) return null;
  const p = Object.assign(
    {
      tint: 0,
      dusty: 0,
      ck: [0, 0, 0, 0],
      links: [],
      rebar: false,
      bld: null,
      grounded: false,
      q: 0,
      cells: null,
      born: simT,
      frac: 0,
      load: 0,
      cap: 1e9,
      d: 0,
    },
    o,
  );
  p.slot = slotFree.pop();
  mbReset();
  if (o.mesh) {
    o.mesh(p);
    [p.hx, p.hy, p.hz] = o.half;
    p.mass = o.mass;
    p.area = 1;
    p.size = Math.max(...o.half) * 2;
  } else {
    p.area = polyArea(p.poly);
    const a = p.axis,
      u = (a + 1) % 3,
      v = (a + 2) % 3;
    let u0 = 9e9,
      u1 = -9e9,
      v0 = 9e9,
      v1 = -9e9,
      cut = false;
    for (const q of p.poly) {
      u0 = Math.min(u0, q.u);
      u1 = Math.max(u1, q.u);
      v0 = Math.min(v0, q.v);
      v1 = Math.max(v1, q.v);
      cut = cut || q.cut;
    }
    const k = cut ? 0.84 : 0.985,
      h = [0, 0, 0];
    h[a] = (p.thick / 2) * 0.985;
    h[u] = Math.min(-u0, u1) * 0.4 * k + (u1 - u0) * 0.3 * k;
    h[v] = Math.min(-v0, v1) * 0.4 * k + (v1 - v0) * 0.3 * k;
    [p.hx, p.hy, p.hz] = h;
    p.size = Math.max(u1 - u0, v1 - v0);
    p.mass = Math.max(0.004, p.area * p.thick * DENS[p.mat]);
    p.bb = [u0, u1, v0, v1];
    prismMesh(p);
  }
  if (!mbCommit(p)) {
    let ok = false;
    for (let t = 0; t < 5 && !ok; t++) {
      const c = mbC,
        P = mbP.slice(0, c * 3),
        N = mbN.slice(0, c * 3),
        Q = mbT.slice(0, c);
      reclaim(90, 1.1 + t * 0.8);
      mbP.set(P);
      mbN.set(N);
      mbT.set(Q);
      mbC = c;
      ok = mbCommit(p);
    }
    if (!ok) {
      slotFree.push(p.slot);
      return null;
    }
  }
  if (o.setMass) p.mass = o.setMass;
  pieces.add(p);
  p.body.pieces.push(p);
  aabb(p);
  if (p.body.st || p.body.asleep) gridAdd(p);
  if (p.bld && p.body.st) p.bld.set.add(p);
  writeSlot(p);
  return p;
}
function box(x0, x1, y0, y1, z0, z1, ft, mat, extra) {
  const e = [x1 - x0, y1 - y0, z1 - z0],
    a = e[0] <= e[1] && e[0] <= e[2] ? 0 : e[1] <= e[2] ? 1 : 2;
  return makePiece({
    rest: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
    axis: a,
    thick: e[a],
    poly: boxPoly(e[(a + 1) % 3] / 2, e[(a + 2) % 3] / 2),
    ft,
    mat,
    body: WORLD,
    ...extra,
  });
}
function unlink(l) {
  for (const p of [l.a, l.b]) {
    const i = p.links.indexOf(l);
    if (i >= 0) {
      p.links[i] = p.links[p.links.length - 1];
      p.links.pop();
    }
  }
}
function link(a, b, area, ax) {
  const l = { a, b, area, ax };
  a.links.push(l);
  b.links.push(l);
  return l;
}
const other = (l, p) => (l.a === p ? l.b : l.a);
function detachBody(p) {
  const b = p.body,
    i = b.pieces.indexOf(p);
  if (i >= 0) {
    b.pieces[i] = b.pieces[b.pieces.length - 1];
    b.pieces.pop();
  }
  gridDel(p);
  if (p.bld) {
    p.bld.set.delete(p);
    if (b.st) {
      p.bld.dirty = true;
      p.bld.hurt = true;
    }
  }
}
function killPiece(p) {
  if (!pieces.delete(p)) return;
  if (p.fol) folFree(p);
  while (p.links.length) unlink(p.links[0]);
  const b = p.body;
  detachBody(p);
  vRelease(p.vs, p.vn);
  const o = p.slot * 16;
  xf.fill(0, o, o + 16);
  rowDirty[p.slot >> 8] = 1;
  slotFree.push(p.slot);
  for (let i = joints.length; i--; ) if (joints[i].a === p || joints[i].b === p) joints.splice(i, 1);
  if (!b.st && !b.pieces.length) killBody(b);
  p.gone = true;
}
function killBody(b) {
  b.dead = true;
  const i = bodies.indexOf(b);
  if (i >= 0) bodies.splice(i, 1);
}
function reclaim(n, sz = 1.1) {
  for (const far of [18, 0])
    for (const p of pieces) {
      if (n <= 0) return;
      if (
        !p.keep &&
        !p.body.st &&
        p.body.pieces.length === 1 &&
        p.poly &&
        p.size < sz &&
        p.body.asleep &&
        !p.gone &&
        Math.abs(p.wx - cam.x) + Math.abs(p.wz - cam.z) >= far
      ) {
        killPiece(p);
        n--;
      }
    }
}
function touch(a, b) {
  // касание по исходным габаритам: возвращает [площадь, ось]
  const A = restBox(a),
    B = restBox(b),
    o = [0, 0, 0];
  let ax = 0,
    mn = 9e9;
  for (let i = 0; i < 3; i++) {
    o[i] = Math.min(A[i + 3], B[i + 3]) - Math.max(A[i], B[i]);
    if (o[i] < -0.05) return null;
    if (o[i] < mn) {
      mn = o[i];
      ax = i;
    }
  }
  const s = Math.max(0.02, o[(ax + 1) % 3]) * Math.max(0.02, o[(ax + 2) % 3]);
  return s < 0.012 ? null : [s, ax];
}
function restBox(p) {
  if (p.rb) return p.rb;
  const r = p.rest;
  if (!p.poly) return (p.rb = [r[0] - p.hx, r[1] - p.hy, r[2] - p.hz, r[0] + p.hx, r[1] + p.hy, r[2] + p.hz]);
  const a = p.axis,
    u = (a + 1) % 3,
    v = (a + 2) % 3,
    o = [0, 0, 0, 0, 0, 0];
  o[a] = r[a] - p.thick / 2;
  o[a + 3] = r[a] + p.thick / 2;
  o[u] = r[u] + p.bb[0];
  o[u + 3] = r[u] + p.bb[1];
  o[v] = r[v] + p.bb[2];
  o[v + 3] = r[v] + p.bb[3];
  return (p.rb = o);
}

function wake(b) {
  if (!b.asleep || b.st) return;
  b.asleep = false;
  b.t = 0;
  b.sx = b.px;
  b.sy = b.py;
  b.sz = b.pz;
  b.moved = false;
  for (const p of b.pieces) gridDel(p);
}
const _q = [],
  _q2 = [],
  _q3 = [];
function wakeNear(x, y, z, r) {
  query(x - r, y - r, z - r, x + r, y + r, z + r, _q2);
  for (const p of _q2) if (p.body.asleep) wake(p.body);
}
function newBody(list, src) {
  const b = new Body();
  if (src && !src.st) {
    b.px = src.px;
    b.py = src.py;
    b.pz = src.pz;
    b.qx = src.qx;
    b.qy = src.qy;
    b.qz = src.qz;
    b.qw = src.qw;
    b.vx = src.vx;
    b.vy = src.vy;
    b.vz = src.vz;
    b.wx = src.wx;
    b.wy = src.wy;
    b.wz = src.wz;
    b.cx = src.cx;
    b.cy = src.cy;
    b.cz = src.cz;
    b.rot();
  }
  for (const p of list) {
    detachBody(p);
    p.body = b;
    b.pieces.push(p);
    p.born = simT;
  }
  b.remass();
  b.sx = b.px;
  b.sy = b.py;
  b.sz = b.pz;
  bodies.push(b);
  for (const p of list) {
    aabb(p);
    writeSlot(p);
  }
  if (src && !src.st && !src.pieces.length) killBody(src);
  return b;
}
function component(p, seen, same) {
  const out = [p];
  seen.add(p);
  for (let i = 0; i < out.length; i++)
    for (const l of out[i].links) {
      const o = other(l, out[i]);
      if (!seen.has(o) && o.body === same) {
        seen.add(o);
        out.push(o);
      }
    }
  return out;
}
function splitBody(b) {
  if (b.st || b.dead || !b.pieces.length) return;
  const seen = new Set(),
    cs = [];
  for (const p of b.pieces) if (!seen.has(p)) cs.push(component(p, seen, b));
  if (cs.length === 1) {
    b.remass();
    return;
  }
  cs.sort((x, y) => y.length - x.length);
  for (let i = 1; i < cs.length; i++) {
    if (cs[i].length < 9 && cs[i].every((q) => q.mat === 'glass')) {
      cs[i].forEach(shatter);
      continue;
    }
    newBody(cs[i], b);
  }
  if (!b.dead && b.pieces.length) b.remass();
}
function shatter(p) {
  if (p.gone) return;
  const v = p.body.st ? [0, 0, 0] : p.body.velAt(p.wx, p.wy, p.wz);
  FX.glass(p, v);
  const b = p.body;
  killPiece(p);
  if (!b.st && !b.dead) b.remass();
}

// ── разлом ──
function voronoi(poly, seeds) {
  const cells = [];
  for (let i = 0; i < seeds.length; i++) {
    let c = poly.map((q) => ({ u: q.u, v: q.v, cut: q.cut, nb: -1 }));
    const S = seeds[i];
    for (let j = 0; j < seeds.length && c.length > 2; j++) {
      if (i === j) continue;
      const Q = seeds[j],
        nx = Q[0] - S[0],
        ny = Q[1] - S[1],
        k = (Q[0] ** 2 + Q[1] ** 2 - S[0] ** 2 - S[1] ** 2) / 2,
        out = [];
      for (let e = 0; e < c.length; e++) {
        const A = c[e],
          B = c[(e + 1) % c.length],
          da = A.u * nx + A.v * ny - k,
          db = B.u * nx + B.v * ny - k;
        if (da <= 0) out.push(A);
        if (da <= 0 !== db <= 0) {
          const t = da / (da - db),
            P = { u: A.u + (B.u - A.u) * t, v: A.v + (B.v - A.v) * t, cut: A.cut, nb: A.nb };
          if (da <= 0) {
            P.cut = true;
            P.nb = j;
          }
          out.push(P);
        }
      }
      c = out.filter((q, n) => {
        const w = out[(n + 1) % out.length];
        return Math.hypot(q.u - w.u, q.v - w.v) > 0.004;
      });
    }
    cells.push(c.length > 2 ? c : null);
  }
  return cells;
}
function fracture(p, rp, nNear, spread, nFar) {
  // rp — точка удара в исходной системе
  if (p.gone || !p.poly) return null;
  const a = p.axis,
    u = (a + 1) % 3,
    v = (a + 2) % 3,
    cu = rp[u] - p.rest[u],
    cv = rp[v] - p.rest[v],
    bb = p.bb,
    seeds = [],
    mind = clamp(p.size * 0.07, 0.14, 0.3);
  const add = (x, y) => {
    x = clamp(x, bb[0] + 0.03, bb[1] - 0.03);
    y = clamp(y, bb[2] + 0.03, bb[3] - 0.03);
    for (const s of seeds) if (Math.hypot(s[0] - x, s[1] - y) < mind) return;
    seeds.push([x, y]);
  };
  for (let i = 0; i < nNear; i++) {
    const g = rnd(6.283),
      r = spread * Math.pow(Math.random(), 0.75);
    add(cu + Math.cos(g) * r, cv + Math.sin(g) * r);
  }
  for (let i = 0; i < nFar; i++) add(rnd(bb[0], bb[1]), rnd(bb[2], bb[3]));
  if (seeds.length < 2) return null;
  const cells = voronoi(p.poly, seeds),
    kids = cells.map(() => null),
    old = p.links.map((l) => other(l, p)),
    fid = ++qid;
  const base = {
    axis: a,
    thick: p.thick,
    ft: p.ft,
    mat: p.mat,
    tint: p.tint,
    body: p.body,
    bld: p.bld,
    rebar: p.rebar,
    frac: fid,
    ck: p.ck.slice(),
    dusty: Math.min(1, p.dusty + 0.55),
    slab: p.slab,
    tap: p.tap,
    lod: awakeShapes > 230 || vUsed > MAXV * 0.62,
  };
  const capD = p.cap / p.area,
    holdBody = p.body,
    pw = [p.wx, p.wy, p.wz];
  let lost = 0;
  const specs = [];
  cells.forEach((c, i) => {
    if (!c) return;
    const A = polyArea(c);
    if (A < 0.012) {
      lost += A * p.thick;
      return;
    }
    let x = 0,
      y = 0;
    for (let e = 0; e < c.length; e++) {
      const P = c[e],
        Q = c[(e + 1) % c.length],
        k = P.u * Q.v - Q.u * P.v;
      x += (P.u + Q.u) * k;
      y += (P.v + Q.v) * k;
    }
    x /= 6 * A;
    y /= 6 * A;
    if (A * p.thick < 0.018 && !(p.mat === 'wood')) {
      lost += A * p.thick;
      return;
    }
    const r = p.rest.slice();
    r[u] += x;
    r[v] += y;
    specs.push([i, r, c.map((q) => ({ u: q.u - x, v: q.v - y, cut: q.cut, nb: q.nb })), A]);
  });
  if (!specs.length) {
    const b = p.body;
    FX.gravel(pw[0], pw[1], pw[2], p.hx, p.hy, p.hz, p.mat, 8, b.st ? [0, 0, 0] : [b.vx, b.vy, b.vz]);
    killPiece(p);
    return [];
  }
  const jl = joints.filter((j) => j.a === p || j.b === p);
  // заменяем кусок детьми
  while (p.links.length) unlink(p.links[0]);
  const out = [];
  for (const [i, r, poly, A] of specs) {
    const k = makePiece({ ...base, rest: r, poly });
    if (!k) continue;
    k.cap = capD * A * 1.1 + 2;
    k.grounded = p.grounded && restBox(k)[1] < 0.06 + (p.gy || 0);
    k.gy = p.gy;
    kids[i] = k;
    out.push(k);
  }
  for (const [i] of specs) {
    const k = kids[i];
    if (k)
      for (let e = 0; e < k.poly.length; e++) {
        const q = k.poly[e],
          n = kids[q.nb];
        if (n && q.nb > i) {
          const w = k.poly[(e + 1) % k.poly.length];
          link(
            k,
            n,
            Math.hypot(w.u - q.u, w.v - q.v) * p.thick,
            Math.abs(n.rest[1] - k.rest[1]) > Math.hypot(n.rest[0] - k.rest[0], n.rest[2] - k.rest[2]) ? 1 : u === 1 ? v : u,
          );
        }
      }
  }
  for (const o of old)
    if (!o.gone)
      for (const k of out) {
        const t = touch(k, o);
        if (t) link(k, o, t[0], t[1]);
      }
  for (const j of jl) {
    let best = out[0],
      bd = 9e9;
    for (const k of out) {
      const d = Math.hypot(k.rest[0] - j.r[0], k.rest[1] - j.r[1], k.rest[2] - j.r[2]);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    if (best) {
      if (j.a === p) j.a = best;
      else j.b = best;
    }
  }
  const jk = jl.slice();
  killPiece(p);
  for (const j of jk) if (!joints.includes(j)) joints.push(j);
  if (holdBody.dead) {
    holdBody.dead = false;
    if (!bodies.includes(holdBody)) bodies.push(holdBody);
  }
  return out;
}

// ── удар молота ──
function hammerHit(pt, dir, R, pow, opt = {}) {
  const PU = opt.push || 1,
    CR = opt.crack || 1,
    SD = opt.seeds || 1;
  const [x, y, z] = pt;
  wakeNear(x, y, z, R + 4);
  const hit = [];
  query(x - R * 2.4, y - R * 2.4, z - R * 2.4, x + R * 2.4, y + R * 2.4, z + R * 2.4, _q3);
  const near = _q3.slice();
  for (const b of bodies)
    if (!b.asleep)
      for (const p of b.pieces)
        if (Math.abs(p.wx - x) < p.ex + R * 1.4 && Math.abs(p.wy - y) < p.ey + R * 1.4 && Math.abs(p.wz - z) < p.ez + R * 1.4)
          near.push(p);
  let broke = 0,
    mats = {};
  const split = new Set();
  for (const p of near) {
    if (p.gone || p.keep) continue;
    const L = p.body.toRest(x, y, z),
      c = L.map((v, i) => clamp(v, p.rest[i] - [p.hx, p.hy, p.hz][i], p.rest[i] + [p.hx, p.hy, p.hz][i])),
      d = Math.hypot(L[0] - c[0], L[1] - c[1], L[2] - c[2]);
    if (p.mat === 'glass') {
      if (d < R * (1.3 + pow)) {
        shatter(p);
        mats.glass = 1;
      }
      continue;
    }
    if (d < R) hit.push([p, c, d]);
    else if (d < R * 2.4 && p.poly && p.mat !== 'wood') {
      const s = (1 - d / (R * 2.4)) * (2 + 3 * pow) * CR;
      if (s > p.ck[3]) {
        p.ck = [...L, s];
        writeSlot(p);
      }
    }
  }
  for (const h of hit) {
    if (h[0].body.drv) crash(h[0].body);
    const B = h[0].bld;
    if (B && h[0].body.st) B.touched = (B.touched || 0) + 1;
  }
  hit.sort((a, b) => a[2] - b[2]);
  if (hit.length > 16) hit.length = 16;
  for (const [p, c, d] of hit) {
    if (p.gone) continue;
    mats[p.mat] = 1;
    const f = 1 - (d / R) * 0.7,
      b0 = p.body;
    broke += p.mass;
    const push = (q, sp) => {
      const b = q.body,
        ox = q.wx - x,
        oy = q.wy - y,
        oz = q.wz - z,
        ol = Math.hypot(ox, oy, oz) || 1,
        k = (sp * f * PU) / (1 + b.m * 0.12);
      b.vx += dir[0] * k + (ox / ol) * k * 0.35 + rnd(-1, 1);
      b.vy += dir[1] * k + (oy / ol) * k * 0.3 + rnd(0, 1.6);
      b.vz += dir[2] * k + (oz / ol) * k * 0.35 + rnd(-1, 1);
      const w = 5 / (1 + b.m);
      b.wx += rnd(-w, w);
      b.wy += rnd(-w, w);
      b.wz += rnd(-w, w);
    };
    if (!p.poly) {
      const rd = b0.dirRest(...dir),
        l = b0.toRest(x, y, z);
      if (p.mat === 'metal')
        dent(
          p,
          l[0] - p.rest[0],
          l[1] - p.rest[1],
          l[2] - p.rest[2],
          rd[0],
          rd[1],
          rd[2],
          R * 1.5,
          (0.5 + pow * 0.7) * (p.dentK || 1) * Math.min(1, Math.min(p.hx, p.hy, p.hz) * 1.6 + 0.25),
        );
      if (dir[1] < -0.6 && p.car) p.hy = Math.max(0.3, p.hy * 0.7);
      if (p.leafy) FX.leaves(p);
      while (p.links.length) unlink(p.links[0]);
      if (b0.st || b0.pieces.length > 1) {
        newBody([p], b0);
        if (!b0.st && !b0.dead) split.add(b0);
      }
      push(p, 5 + 6 * pow);
      continue;
    }
    if (p.size > 0.8) {
      const kids = fracture(p, c, ((7 + 7 * pow) * SD) | 0, R * 1.15, (3 + p.size * 0.9) | 0);
      if (!kids) {
        push(p, 6);
        continue;
      }
      if (!kids.length) continue;
      const wood = p.mat === 'wood',
        fr = R * (0.62 + 0.35 * pow),
        free = [];
      for (const k of kids) {
        const dd = Math.hypot(k.rest[0] - c[0], k.rest[1] - c[1], k.rest[2] - c[2]);
        if (dd < fr || wood) free.push(k);
        else {
          k.ck = [...c, 2 + 2.5 * pow];
          writeSlot(k);
        }
      }
      for (const k of free) {
        const nb = k.links.map((l) => other(l, k)).filter((o) => o.frac === k.frac && !free.includes(o));
        while (k.links.length) unlink(k.links[0]);
        const bn = newBody([k], b0);
        push(k, 7 + 8 * pow);
        if (nb.length && k.rebar && Math.random() < 0.3 && joints.length < 40) {
          const o = nb[0],
            r = [0, 1, 2].map((i) => (k.rest[i] + o.rest[i]) / 2);
          joints.push({ a: k, b: o, r, max: rnd(1.2, 4) * k.mass * 2 + 0.3, die: simT + rnd(4, 40) });
          bn.vx *= 0.4;
          bn.vy *= 0.4;
          bn.vz *= 0.4;
        }
      }
      if (!b0.st && !b0.dead) split.add(b0);
    } else {
      if (b0.st) {
        while (p.links.length) unlink(p.links[0]);
        newBody([p], b0);
      }
      push(p, 9 + 8 * pow);
    }
  }
  for (const b of split) splitBody(b);
  for (const [p] of hit)
    if (!p.gone && !p.body.st && p.body.pieces.length > 1)
      p.body.impulse(x, y, z, dir[0] * 12 * pow, dir[1] * 12 * pow, dir[2] * 12 * pow);
  return { broke, mats, n: hit.length };
}

// ── несущая способность ──
function linkBuilding(B) {
  if (DQ) {
    DQ.push(() => linkNow(B));
    return;
  }
  linkNow(B);
}
function linkNow(B) {
  for (const p of B.set) {
    const r = restBox(p);
    query(r[0] - 0.1, r[1] - 0.1, r[2] - 0.1, r[3] + 0.1, r[4] + 0.1, r[5] + 0.1, _q);
    for (const o of _q)
      if (o.bld === B && o.slot > p.slot) {
        const t = touch(p, o);
        if (t) link(p, o, t[0], t[1]);
      }
  }
  B.mass0 = 0;
  for (const p of B.set) B.mass0 += p.mass;
  loads(B);
  for (const p of B.set) p.cap = (p.load * 3.2 + p.mass * 3 + 4) * (B.capK || 1);
  B.mass = B.mass0;
}
function loads(B) {
  // Дейкстра от земли, затем вес стекает к опорам
  const heap = [],
    push = (d, p) => {
      heap.push([d, p]);
      let i = heap.length - 1;
      while (i) {
        const q = (i - 1) >> 1;
        if (heap[q][0] <= heap[i][0]) break;
        [heap[q], heap[i]] = [heap[i], heap[q]];
        i = q;
      }
    },
    pop = () => {
      const r = heap[0],
        e = heap.pop();
      if (heap.length) {
        heap[0] = e;
        let i = 0;
        for (;;) {
          let c = 2 * i + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[i][0] <= heap[c][0]) break;
          [heap[i], heap[c]] = [heap[c], heap[i]];
          i = c;
        }
      }
      return r;
    };
  for (const p of B.set) {
    p.d = 1e9;
    p.load = p.mass;
    if (p.grounded) {
      p.d = 0;
      push(0, p);
    }
  }
  const ord = [];
  while (heap.length) {
    const [d, p] = pop();
    if (d > p.d) continue;
    ord.push(p);
    if (p.mat === 'glass' || p.mat === 'wood') continue;
    for (const l of p.links) {
      const o = other(l, p);
      if (!o.body.st) continue;
      const dy = o.rest[1] - p.rest[1],
        c =
          l.ax === 1
            ? dy > 0
              ? 0.12
              : 2.6
            : 0.25 + Math.hypot(o.rest[0] - p.rest[0], o.rest[2] - p.rest[2]) * (l.area < 0.15 ? 1.3 : 0.9);
      if (d + c < o.d - 1e-6) {
        o.d = d + c;
        push(o.d, o);
      }
    }
  }
  for (let i = ord.length - 1; i >= 0; i--) {
    const p = ord[i];
    if (p.grounded) continue;
    let s = 0;
    for (const l of p.links) {
      const o = other(l, p);
      if (o.body.st && o.d < p.d && o.mat !== 'glass' && o.mat !== 'wood') s += l.area * (l.ax === 1 ? 6 : 1);
    }
    if (s)
      for (const l of p.links) {
        const o = other(l, p);
        if (o.body.st && o.d < p.d && o.mat !== 'glass' && o.mat !== 'wood')
          o.load += (p.load * l.area * (l.ax === 1 ? 6 : 1)) / s;
      }
  }
  return ord;
}
function analyse(B) {
  B.dirty = false;
  loads(B);
  const LIM = B.lim || 7.2;
  let fell = [];
  // опрокидывание: центр масс верха вышел за опорный контур
  if (B.floorH)
    for (let k = 0; k < B.floors; k++) {
      const y = k * B.floorH + B.floorH * 0.42;
      let x0 = 9e9,
        x1 = -9e9,
        z0 = 9e9,
        z1 = -9e9,
        m = 0,
        cx = 0,
        cz = 0,
        n = 0;
      for (const p of B.set) {
        if (p.d > LIM * 2) continue;
        const r = restBox(p);
        if (r[1] < y && r[4] > y && p.d < 2.4 + k * 0.35 && !p.slab && p.mat !== 'glass' && p.mat !== 'wood') {
          n++;
          x0 = Math.min(x0, r[0]);
          x1 = Math.max(x1, r[3]);
          z0 = Math.min(z0, r[2]);
          z1 = Math.max(z1, r[5]);
        } else if (p.rest[1] > y) {
          m += p.mass;
          cx += p.mass * p.rest[0];
          cz += p.mass * p.rest[2];
        }
      }
      if (m < 8 || !n) continue;
      cx /= m;
      cz /= m;
      if (cx < x0 + 0.25 || cx > x1 - 0.25 || cz < z0 + 0.25 || cz > z1 - 0.25) {
        B.tip = [cx < x0 + 0.25 ? -1 : cx > x1 - 0.25 ? 1 : 0, cz < z0 + 0.25 ? -1 : cz > z1 - 0.25 ? 1 : 0];
        const low = (p) => {
          if (p.rest[1] <= y) return true;
          const r = restBox(p);
          return r[1] < y && !p.slab && p.d < 2.4 + k * 0.35;
        };
        for (const p of B.set) if (low(p)) for (const l of p.links.slice()) if (!low(other(l, p))) unlink(l);
        loads(B);
        FX.sound('groan', cx, y, cz, 1);
        break;
      }
    }
  for (const p of B.set) if (p.d > LIM) fell.push(p);
  if (fell.length) {
    const fs = new Set(fell),
      seen = new Set();
    for (const p of fell) for (const l of p.links.slice()) if (!fs.has(other(l, p))) unlink(l);
    for (const p of fell) {
      if (seen.has(p) || p.gone) continue;
      let c = component(p, seen, WORLD);
      if (c.length === 1 && c[0].mat === 'glass') {
        shatter(c[0]);
        continue;
      }
      if (c.length > 3) for (const q of c) if (q.mat === 'glass' && Math.random() < 0.5) shatter(q);
      c = c.filter((q) => !q.gone);
      if (!c.length) continue;
      for (const q of c) {
        wakeNear(q.wx, q.wy + q.ey, q.wz, 1);
      }
      const b = newBody(c, WORLD);
      b.wx = rnd(-0.04, 0.04);
      b.wz = rnd(-0.04, 0.04);
      if (B.tip && c.length > 20) {
        const h = c.reduce((a, q) => Math.min(a, q.wy - q.ey), 9e9),
          w = 0.07;
        b.wx = B.tip[1] * w;
        b.wz = -B.tip[0] * w;
        b.vx = -b.wz * (b.py - h);
        b.vz = b.wx * (b.py - h);
        B.tip = null;
      } else if (B.lim > 30 && c.length > 5) {
        let y0 = 9e9;
        for (const q of c) y0 = Math.min(y0, q.wy - q.ey);
        const g = rnd(6.283),
          w = 0.16;
        b.wx = Math.sin(g) * w;
        b.wz = Math.cos(g) * w;
        b.vx = -b.wz * (b.py - y0);
        b.vz = b.wx * (b.py - y0);
      }
      if (b.m > 6) {
        FX.sound('groan', b.px, b.py, b.pz, Math.min(1, b.m / 80));
        for (let i = 0; i < Math.min(10, c.length); i++) {
          const q = c[(i * 7) % c.length];
          FX.dust(q.wx, q.wy - q.ey, q.wz, 1, 2, [0, -1, 0]);
        }
      }
    }
    B.dirty = true;
  }
  // перегруженные стены раздавливает
  const over = [];
  for (const p of B.set) if (p.load > p.cap && p.poly && p.mat !== 'glass' && p.mat !== 'wood') over.push(p);
  over.sort((a, b) => b.load / b.cap - a.load / a.cap);
  for (const p of over.slice(0, 3)) {
    FX.sound('crack', p.wx, p.wy, p.wz, 0.8);
    FX.dust(p.wx, p.wy, p.wz, 1.2, 4, [0, 0, 0]);
    crush(p);
  }
  if (over.length) B.dirty = true;
  let m = 0;
  for (const p of B.set) m += p.mass;
  B.mass = m;
}
function crush(p) {
  if (p.size < 0.7) {
    while (p.links.length) unlink(p.links[0]);
    newBody([p], p.body);
    return;
  }
  const kids = fracture(p, p.rest, 4, p.size * 0.4, 3);
  if (kids)
    for (const k of kids) {
      while (k.links.length) unlink(k.links[0]);
      const b = newBody([k], WORLD);
      b.vx += rnd(-1.5, 1.5);
      b.vz += rnd(-1.5, 1.5);
    }
}

// ── контакты ──
class Contact {
  constructor() {
    this.a = this.b = this.pa = this.pb = null;
    this.nx = this.ny = this.nz = this.x = this.y = this.z = this.d = 0;
  }
}
function addC(pa, pb, nx, ny, nz, x, y, z, d) {
  if (contactN >= 7000) return;
  const c = contacts[contactN] || (contacts[contactN] = new Contact());
  contactN++;
  c.pa = pa;
  c.pb = pb;
  c.a = pa.body;
  c.b = pb ? pb.body : WORLD;
  c.nx = nx;
  c.ny = ny;
  c.nz = nz;
  c.x = x;
  c.y = y;
  c.z = z;
  c.d = d;
}
const C9 = new Float64Array(9),
  A9 = new Float64Array(9),
  clipA = new Float64Array(64),
  clipB = new Float64Array(64);
function boxBox(a, b) {
  const RA = a.body.R,
    RB = b.body.R,
    dx = b.wx - a.wx,
    dy = b.wy - a.wy,
    dz = b.wz - a.wz,
    ha0 = a.hx,
    ha1 = a.hy,
    ha2 = a.hz,
    hb0 = b.hx,
    hb1 = b.hy,
    hb2 = b.hz;
  let best = -1e9,
    type = -1,
    nx = 0,
    ny = 0,
    nz = 0;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const c = RA[i] * RB[j] + RA[3 + i] * RB[3 + j] + RA[6 + i] * RB[6 + j];
      C9[i * 3 + j] = c;
      A9[i * 3 + j] = Math.abs(c) + 1e-6;
    }
  for (let i = 0; i < 3; i++) {
    const t = dx * RA[i] + dy * RA[3 + i] + dz * RA[6 + i],
      s = Math.abs(t) - ((i === 0 ? ha0 : i === 1 ? ha1 : ha2) + hb0 * A9[i * 3] + hb1 * A9[i * 3 + 1] + hb2 * A9[i * 3 + 2]);
    if (s > 0) return;
    if (s > best) {
      best = s;
      type = i;
      const g = t < 0 ? -1 : 1;
      nx = RA[i] * g;
      ny = RA[3 + i] * g;
      nz = RA[6 + i] * g;
    }
  }
  for (let j = 0; j < 3; j++) {
    const t = dx * RB[j] + dy * RB[3 + j] + dz * RB[6 + j],
      s = Math.abs(t) - ((j === 0 ? hb0 : j === 1 ? hb1 : hb2) + ha0 * A9[j] + ha1 * A9[3 + j] + ha2 * A9[6 + j]);
    if (s > 0) return;
    if (s > best + 0.002) {
      best = s;
      type = 3 + j;
      const g = t < 0 ? -1 : 1;
      nx = RB[j] * g;
      ny = RB[3 + j] * g;
      nz = RB[6 + j] * g;
    }
  }
  let ei = 0,
    ej = 0;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const ax = RA[i],
        ay = RA[3 + i],
        az = RA[6 + i],
        bx = RB[j],
        by = RB[3 + j],
        bz = RB[6 + j];
      let lx = ay * bz - az * by,
        ly = az * bx - ax * bz,
        lz = ax * by - ay * bx;
      const l = Math.sqrt(lx * lx + ly * ly + lz * lz);
      if (l < 0.05) continue;
      lx /= l;
      ly /= l;
      lz /= l;
      const t = dx * lx + dy * ly + dz * lz,
        ra =
          ha0 * Math.abs(RA[0] * lx + RA[3] * ly + RA[6] * lz) +
          ha1 * Math.abs(RA[1] * lx + RA[4] * ly + RA[7] * lz) +
          ha2 * Math.abs(RA[2] * lx + RA[5] * ly + RA[8] * lz),
        rb =
          hb0 * Math.abs(RB[0] * lx + RB[3] * ly + RB[6] * lz) +
          hb1 * Math.abs(RB[1] * lx + RB[4] * ly + RB[7] * lz) +
          hb2 * Math.abs(RB[2] * lx + RB[5] * ly + RB[8] * lz),
        s = Math.abs(t) - ra - rb;
      if (s > 0) return;
      if (s > best + 0.02) {
        best = s;
        type = 6;
        ei = i;
        ej = j;
        const g = t < 0 ? -1 : 1;
        nx = lx * g;
        ny = ly * g;
        nz = lz * g;
      }
    }
  if (type === 6) {
    let x = a.wx,
      y = a.wy,
      z = a.wz,
      X = b.wx,
      Y = b.wy,
      Z = b.wz;
    const h = [ha0, ha1, ha2],
      H = [hb0, hb1, hb2];
    for (let k = 0; k < 3; k++) {
      if (k !== ei) {
        const s = RA[k] * nx + RA[3 + k] * ny + RA[6 + k] * nz > 0 ? h[k] : -h[k];
        x += RA[k] * s;
        y += RA[3 + k] * s;
        z += RA[6 + k] * s;
      }
      if (k !== ej) {
        const s = RB[k] * nx + RB[3 + k] * ny + RB[6 + k] * nz > 0 ? -H[k] : H[k];
        X += RB[k] * s;
        Y += RB[3 + k] * s;
        Z += RB[6 + k] * s;
      }
    }
    const ux = RA[ei],
      uy = RA[3 + ei],
      uz = RA[6 + ei],
      vx = RB[ej],
      vy = RB[3 + ej],
      vz = RB[6 + ej],
      wx = X - x,
      wy = Y - y,
      wz = Z - z,
      uv = ux * vx + uy * vy + uz * vz,
      q1 = ux * wx + uy * wy + uz * wz,
      q2 = vx * wx + vy * wy + vz * wz,
      dd = 1 - uv * uv,
      s = dd < 1e-4 ? 0 : (q1 - uv * q2) / dd,
      t = dd < 1e-4 ? 0 : (uv * q1 - q2) / dd;
    addC(a, b, nx, ny, nz, (x + ux * s + X + vx * t) / 2, (y + uy * s + Y + vy * t) / 2, (z + uz * s + Z + vz * t) / 2, -best);
    return;
  }
  // грань к грани: отсекаем падающую грань
  let r = a,
    o = b,
    ax = type,
    sx = nx,
    sy = ny,
    sz = nz;
  if (type > 2) {
    r = b;
    o = a;
    ax = type - 3;
    sx = -nx;
    sy = -ny;
    sz = -nz;
  }
  const Rr = r.body.R,
    Ro = o.body.R,
    hr = [r.hx, r.hy, r.hz],
    ho = [o.hx, o.hy, o.hz];
  let m = 0,
    mv = 1e9,
    ms = 1;
  for (let k = 0; k < 3; k++) {
    const c = Ro[k] * sx + Ro[3 + k] * sy + Ro[6 + k] * sz;
    if (-Math.abs(c) < mv) {
      mv = -Math.abs(c);
      m = k;
      ms = c > 0 ? -1 : 1;
    }
  }
  const p = (m + 1) % 3,
    q = (m + 2) % 3,
    u = (ax + 1) % 3,
    v = (ax + 2) % 3;
  let src = clipA,
    dst = clipB,
    n = 4;
  const ox = o.wx + Ro[m] * ho[m] * ms - r.wx,
    oy = o.wy + Ro[3 + m] * ho[m] * ms - r.wy,
    oz = o.wz + Ro[6 + m] * ho[m] * ms - r.wz;
  for (let k = 0; k < 4; k++) {
    const s1 = k === 0 || k === 3 ? ho[p] : -ho[p],
      s2 = k < 2 ? ho[q] : -ho[q],
      X = ox + Ro[p] * s1 + Ro[q] * s2,
      Y = oy + Ro[3 + p] * s1 + Ro[3 + q] * s2,
      Z = oz + Ro[6 + p] * s1 + Ro[6 + q] * s2;
    src[k * 3] = X * Rr[u] + Y * Rr[3 + u] + Z * Rr[6 + u];
    src[k * 3 + 1] = X * Rr[v] + Y * Rr[3 + v] + Z * Rr[6 + v];
    src[k * 3 + 2] = X * sx + Y * sy + Z * sz;
  }
  for (let e = 0; e < 4; e++) {
    const c = e & 1,
      sg = e < 2 ? 1 : -1,
      H = hr[c ? v : u];
    let k2 = 0;
    for (let k = 0; k < n; k++) {
      const i = k * 3,
        j = ((k + 1) % n) * 3,
        da = src[i + c] * sg - H,
        db = src[j + c] * sg - H;
      if (da <= 0) {
        dst[k2 * 3] = src[i];
        dst[k2 * 3 + 1] = src[i + 1];
        dst[k2 * 3 + 2] = src[i + 2];
        k2++;
      }
      if (da <= 0 !== db <= 0) {
        const t = da / (da - db);
        dst[k2 * 3] = src[i] + (src[j] - src[i]) * t;
        dst[k2 * 3 + 1] = src[i + 1] + (src[j + 1] - src[i + 1]) * t;
        dst[k2 * 3 + 2] = src[i + 2] + (src[j + 2] - src[i + 2]) * t;
        k2++;
      }
    }
    const t = src;
    src = dst;
    dst = t;
    n = k2;
    if (!n) return;
  }
  let deep = 0;
  for (let k = 1; k < n; k++) if (src[k * 3 + 2] < src[deep * 3 + 2]) deep = k;
  const st = n > 4 ? n / 4 : 1,
    ct = Math.min(n, awakeShapes > 500 && (a.size < 1.3 || b.size < 1.3) ? 2 : 4);
  for (let e = 0; e < ct; e++) {
    const k = (deep + Math.floor(e * st)) % n,
      dep = hr[ax] - src[k * 3 + 2];
    if (dep <= 0) continue;
    const cu = src[k * 3],
      cv = src[k * 3 + 1],
      cn = src[k * 3 + 2];
    addC(
      a,
      b,
      nx,
      ny,
      nz,
      r.wx + Rr[u] * cu + Rr[v] * cv + sx * cn,
      r.wy + Rr[3 + u] * cu + Rr[3 + v] * cv + sy * cn,
      r.wz + Rr[6 + u] * cu + Rr[6 + v] * cv + sz * cn,
      dep,
    );
  }
}
function groundC(p) {
  if (p.wy - p.ey > 0.4) return;
  const R = p.body.R;
  let n = 0;
  for (let i = 0; i < 8; i++) {
    const a = i & 1 ? p.hx : -p.hx,
      b = i & 2 ? p.hy : -p.hy,
      c = i & 4 ? p.hz : -p.hz,
      y = p.wy + R[3] * a + R[4] * b + R[5] * c;
    if (y > 0.4) continue;
    const x = p.wx + R[0] * a + R[1] * b + R[2] * c,
      z = p.wz + R[6] * a + R[7] * b + R[8] * c,
      d = groundH(x, z) - y;
    if (d > 0 && n < 4) {
      n++;
      addC(p, null, 0, -1, 0, x, y, z, d);
    }
  }
}

const HN = 8192,
  hd = new Int32Array(HN),
  nxt = new Int32Array(40000),
  ent = new Array(40000),
  DC = 3.2;
const shapes = [];
const hk = (x, y, z) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (HN - 1);
function kOf(b, rx, ry, rz, nx, ny, nz) {
  const I = b.I,
    a = ry * nz - rz * ny,
    c = rz * nx - rx * nz,
    d = rx * ny - ry * nx;
  return (
    b.im + a * (I[0] * a + I[1] * c + I[2] * d) + c * (I[1] * a + I[3] * c + I[4] * d) + d * (I[2] * a + I[4] * c + I[5] * d)
  );
}
function app(b, rx, ry, rz, jx, jy, jz) {
  const I = b.I,
    m = b.im;
  b.vx += jx * m;
  b.vy += jy * m;
  b.vz += jz * m;
  const a = ry * jz - rz * jy,
    c = rz * jx - rx * jz,
    d = rx * jy - ry * jx;
  b.wx += I[0] * a + I[1] * c + I[2] * d;
  b.wy += I[1] * a + I[3] * c + I[4] * d;
  b.wz += I[2] * a + I[4] * c + I[5] * d;
}

function step(dt) {
  simT += dt;
  driveStep(dt);
  shapes.length = 0;
  contactN = 0;
  for (const b of bodies) {
    if (b.asleep) continue;
    b.vy -= G * dt;
    if (!ICE && inRiv(b.px)) {
      if (b.py < WATER) {
        const q = 1 - 3.2 * dt;
        b.vx *= q;
        b.vy *= q;
        b.vz *= q;
        b.wx *= q;
        b.wz *= q;
        b.vy += G * dt * 0.45;
        if (!b.wet) {
          b.wet = true;
          FX.splash(b.px, b.pz, Math.min(1, b.m * 0.25 + 0.1) * Math.min(1, Math.abs(b.vy) / 7));
        }
      } else b.wet = false;
    }
    const k = 1 - 0.15 * dt,
      w = 1 - 0.5 * dt;
    b.vx *= k;
    b.vz *= k;
    b.wx *= w;
    b.wy *= w;
    b.wz *= w;
    for (const p of b.pieces) {
      p.ix = shapes.length;
      shapes.push(p);
    }
  }
  awakeShapes = shapes.length;
  hd.fill(-1);
  let en = 0;
  const f = Math.floor;
  for (const p of shapes) {
    const x1 = f((p.wx + p.ex) / DC),
      y1 = f((p.wy + p.ey) / DC),
      z1 = f((p.wz + p.ez) / DC);
    p.q = 0;
    for (let x = f((p.wx - p.ex) / DC); x <= x1; x++)
      for (let y = f((p.wy - p.ey) / DC); y <= y1; y++)
        for (let z = f((p.wz - p.ez) / DC); z <= z1; z++) {
          const h = hk(x, y, z),
            id = -p.ix - 1;
          for (let e = hd[h]; e >= 0; e = nxt[e]) {
            const o = ent[e];
            if (o.body === p.body || (o.dq === p.ix && o.dt === simT)) continue;
            o.dq = p.ix;
            o.dt = simT;
            if (
              Math.abs(o.wx - p.wx) > o.ex + p.ex ||
              Math.abs(o.wy - p.wy) > o.ey + p.ey ||
              Math.abs(o.wz - p.wz) > o.ez + p.ez ||
              (p.frac && p.frac === o.frac && simT - Math.max(p.born, o.born) < 0.45)
            )
              continue;
            boxBox(p, o);
          }
          if (en < 40000) {
            ent[en] = p;
            nxt[en] = hd[h];
            hd[h] = en++;
          }
        }
    groundC(p);
    query(p.wx - p.ex, p.wy - p.ey, p.wz - p.ez, p.wx + p.ex, p.wy + p.ey, p.wz + p.ez, _q);
    for (const o of _q) {
      if (o.body === p.body || (p.frac && p.frac === o.frac && simT - p.born < 0.45)) continue;
      const n0 = contactN;
      boxBox(p, o);
      if (contactN > n0 && o.body.asleep) {
        const b = p.body;
        if (b.m * (b.vx * b.vx + b.vy * b.vy + b.vz * b.vz) > o.body.m * 0.8) o.body.wk = true;
      }
    }
  }
  events.clear();
  for (let i = 0; i < contactN; i++) {
    const c = contacts[i],
      a = c.a,
      b = c.b,
      bs = b.st || b.asleep;
    c.bs = bs;
    const rx = (c.rx = c.x - a.px),
      ry = (c.ry = c.y - a.py),
      rz = (c.rz = c.z - a.pz),
      qx = (c.qx = c.x - b.px),
      qy = (c.qy = c.y - b.py),
      qz = (c.qz = c.z - b.pz),
      nx = c.nx,
      ny = c.ny,
      nz = c.nz;
    let tx, ty, tz;
    if (Math.abs(nx) > 0.6) {
      const l = Math.hypot(nx, ny);
      tx = -ny / l;
      ty = nx / l;
      tz = 0;
    } else {
      const l = Math.hypot(ny, nz);
      tx = 0;
      ty = -nz / l;
      tz = ny / l;
    }
    const sx = ny * tz - nz * ty,
      sy = nz * tx - nx * tz,
      sz = nx * ty - ny * tx;
    c.tx = tx;
    c.ty = ty;
    c.tz = tz;
    c.sx = sx;
    c.sy = sy;
    c.sz = sz;
    c.kn = 1 / (kOf(a, rx, ry, rz, nx, ny, nz) + (bs ? 0 : kOf(b, qx, qy, qz, nx, ny, nz)));
    c.kt = 1 / (kOf(a, rx, ry, rz, tx, ty, tz) + (bs ? 0 : kOf(b, qx, qy, qz, tx, ty, tz)));
    c.ks = 1 / (kOf(a, rx, ry, rz, sx, sy, sz) + (bs ? 0 : kOf(b, qx, qy, qz, sx, sy, sz)));
    let vn = (a.vx + a.wy * rz - a.wz * ry) * nx + (a.vy + a.wz * rx - a.wx * rz) * ny + (a.vz + a.wx * ry - a.wy * rx) * nz;
    if (!bs)
      vn -= (b.vx + b.wy * qz - b.wz * qy) * nx + (b.vy + b.wz * qx - b.wx * qz) * ny + (b.vz + b.wx * qy - b.wy * qx) * nz;
    c.jn = c.jt = c.js = 0;
    c.max = 1e9;
    c.bias = Math.min(2.5, (Math.max(0, c.d - 0.015) * 0.18) / dt);
    if (vn > 2.5) c.bias = Math.max(c.bias, 0) + vn * 0.06;
    if (vn > 2.2) {
      const j = vn * c.kn;
      imp(c, c.pa, j, vn, a.pieces.length > 1);
      if (c.pb) imp(c, c.pb, j, vn, b.st || b.pieces.length > 1);
    }
  }
  for (const j of joints) {
    const a = j.a.body,
      b = j.b.body;
    const A = a.toWorld(...j.r),
      B = b.toWorld(...j.r);
    j.ra = [A[0] - a.px, A[1] - a.py, A[2] - a.pz];
    j.rb = [B[0] - b.px, B[1] - b.py, B[2] - b.pz];
    j.e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    j.J = 0;
    j.da = !a.st && !a.asleep;
    j.db = !b.st && !b.asleep;
    j.k = [0, 1, 2].map(
      (i) =>
        1 /
        ((j.da ? kOf(a, ...j.ra, +(i === 0), +(i === 1), +(i === 2)) : 0) +
          (j.db ? kOf(b, ...j.rb, +(i === 0), +(i === 1), +(i === 2)) : 0) +
          1e-6),
    );
  }
  const its = contactN > 3500 ? 4 : contactN > 1800 ? 5 : awakeShapes > 350 ? 6 : 9,
    busy = awakeShapes > 320,
    sV = busy ? 0.62 : 0.28,
    sW = busy ? 0.9 : 0.4,
    sT = busy ? 0.22 : 0.45,
    dl = busy ? 0.86 : 0.94;
  for (let it = 0; it < its; it++) {
    for (const j of joints) {
      if (!j.da && !j.db) continue;
      const a = j.a.body,
        b = j.b.body,
        r = j.ra,
        s = j.rb;
      for (let i = 0; i < 3; i++) {
        const va =
            i === 0
              ? a.vx + a.wy * r[2] - a.wz * r[1]
              : i === 1
                ? a.vy + a.wz * r[0] - a.wx * r[2]
                : a.vz + a.wx * r[1] - a.wy * r[0],
          vb = b.st
            ? 0
            : i === 0
              ? b.vx + b.wy * s[2] - b.wz * s[1]
              : i === 1
                ? b.vy + b.wz * s[0] - b.wx * s[2]
                : b.vz + b.wx * s[1] - b.wy * s[0],
          J = (vb - va + (j.e[i] * 0.2) / dt) * j.k[i];
        j.J += Math.abs(J);
        const X = i === 0 ? J : 0,
          Y = i === 1 ? J : 0,
          Z = i === 2 ? J : 0;
        if (j.da) app(a, r[0], r[1], r[2], X, Y, Z);
        if (j.db) app(b, s[0], s[1], s[2], -X, -Y, -Z);
      }
    }
    for (let i = 0; i < contactN; i++) {
      const c = contacts[i],
        a = c.a,
        b = c.b,
        bs = c.bs,
        rx = c.rx,
        ry = c.ry,
        rz = c.rz,
        qx = c.qx,
        qy = c.qy,
        qz = c.qz;
      let ux = a.vx + a.wy * rz - a.wz * ry,
        uy = a.vy + a.wz * rx - a.wx * rz,
        uz = a.vz + a.wx * ry - a.wy * rx;
      if (!bs) {
        ux -= b.vx + b.wy * qz - b.wz * qy;
        uy -= b.vy + b.wz * qx - b.wx * qz;
        uz -= b.vz + b.wx * qy - b.wy * qx;
      }
      let j = (ux * c.nx + uy * c.ny + uz * c.nz + c.bias) * c.kn,
        o = c.jn;
      c.jn = clamp(o + j, 0, c.max);
      j = c.jn - o;
      const mu = c.jn * 0.68;
      let t = (ux * c.tx + uy * c.ty + uz * c.tz) * c.kt;
      o = c.jt;
      c.jt = clamp(o + t, -mu, mu);
      t = c.jt - o;
      let s = (ux * c.sx + uy * c.sy + uz * c.sz) * c.ks;
      o = c.js;
      c.js = clamp(o + s, -mu, mu);
      s = c.js - o;
      const X = c.nx * j + c.tx * t + c.sx * s,
        Y = c.ny * j + c.ty * t + c.sy * s,
        Z = c.nz * j + c.tz * t + c.sz * s;
      app(a, rx, ry, rz, -X, -Y, -Z);
      if (!bs) app(b, qx, qy, qz, X, Y, Z);
    }
  }
  // длительная перегрузка: угол повалившегося блока раздавливает собственным весом
  for (let i = 0; i < contactN; i++) {
    const c = contacts[i];
    for (const p of c.pb ? [c.pa, c.pb] : [c.pa]) {
      const b = p.body;
      if (b.st || b.pieces.length < 6 || p.gone || !p.poly) continue;
      if (p.jt !== simT) {
        p.jt = simT;
        p.js = 0;
        b.hit = simT;
      }
      p.js += c.jn;
      if (p.over === undefined) p.over = 0;
      const up = Math.abs(b.R[4]) ** 6;
      if (p.js > Math.min(p.cap, 60 * p.area + 5) * G * dt * (0.12 + 0.7 * up)) {
        if (p.ot !== simT) {
          p.ot = simT;
          p.over += dt;
        }
        if (p.over > 0.07 && !events.has(p)) {
          p.over = 0;
          events.set(p, { p, e: 4 + p.mass, x: c.x, y: c.y, z: c.z, vn: 6 });
        }
      }
    }
  }
  // перекос: у наклонившегося блока рвутся сварные стыки панелей
  if (simT > nextRack) {
    nextRack = simT + 0.13;
    for (const b of bodies.slice()) {
      if (b.asleep || b.pieces.length < 7) continue;
      const up = Math.abs(b.R[4]);
      if (up > 0.975 || simT - (b.hit || -9) > 0.6 || (awakeShapes > 200 && bodies.length > 2600)) continue;
      const k = clamp((1 - up) * 0.5 + 0.018, 0, 0.09);
      let n = 0;
      for (const p of b.pieces)
        for (const l of p.links.slice())
          if (Math.random() < k) {
            unlink(l);
            if (n++ < 3) {
              FX.dust(p.wx, p.wy, p.wz, 1.4, 2, [b.vx * 0.5, b.vy * 0.3, b.vz * 0.5]);
              if (n === 1) FX.sound('crack', p.wx, p.wy, p.wz, 0.6);
            }
          }
      if (n) splitBody(b);
    }
  }
  for (let i = joints.length; i--; ) if (joints[i].J > joints[i].max * 3 || simT > joints[i].die) joints.splice(i, 1);
  for (const b of bodies) {
    if (b.asleep) {
      if (b.wk) {
        b.wk = false;
        wake(b);
      }
      continue;
    }
    const sp = Math.hypot(b.vx, b.vy, b.vz);
    if (sp > 45) {
      const k = 45 / sp;
      b.vx *= k;
      b.vy *= k;
      b.vz *= k;
    }
    const ws = Math.hypot(b.wx, b.wy, b.wz);
    if (ws > 14) {
      const k = 14 / ws;
      b.wx *= k;
      b.wy *= k;
      b.wz *= k;
    }
    b.px += b.vx * dt;
    b.py += b.vy * dt;
    b.pz += b.vz * dt;
    const { qx: x, qy: y, qz: z, qw: w } = b,
      h = dt / 2;
    let X = x + h * (b.wx * w + b.wy * z - b.wz * y),
      Y = y + h * (b.wy * w + b.wz * x - b.wx * z),
      Z = z + h * (b.wz * w + b.wx * y - b.wy * x),
      W = w - h * (b.wx * x + b.wy * y + b.wz * z);
    const l = Math.hypot(X, Y, Z, W);
    b.qx = X / l;
    b.qy = Y / l;
    b.qz = Z / l;
    b.qw = W / l;
    b.rot();
    for (const p of b.pieces) {
      aabb(p);
      writeSlot(p);
    }
    const big = b.pieces.length > 6;
    if (big ? sp < 0.06 && ws < 0.008 : sp < sV && ws < sW && !b.drv) {
      b.t += dt;
      b.vx *= dl;
      b.vz *= dl;
      b.wx *= 0.88;
      b.wy *= 0.88;
      b.wz *= 0.88;
    } else b.t = Math.max(0, b.t - dt * 2);
    if (big ? sp < 0.35 && ws < 0.03 : sp < 1.2 && ws < 1.8) b.sl = (b.sl || 0) + dt;
    else b.sl = 0;
    if (b.t > sT || (b.sl > (big ? 4 : 2.2) && !b.drv)) {
      b.sl = 0;
      b.asleep = true;
      b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0;
      for (const p of b.pieces) gridAdd(p);
    }
    if (!b.moved && Math.hypot(b.px - b.sx, b.py - b.sy, b.pz - b.sz) > (busy ? 0.6 : 0.3)) {
      b.moved = true;
      if (b.pieces.length < 30) for (const p of b.pieces) wakeNear(p.wx, p.wy + p.ey, p.wz, Math.max(p.ex, p.ez) + 0.2);
    }
  }
  // разрушения от ударов друг о друга
  if (events.size) {
    const ev = [...events.values()].sort((a, b) => b.e - a.e);
    let n = 0;
    const split = new Set();
    for (const e of ev) {
      if (n >= 5) break;
      if (e.p.gone) continue;
      n++;
      impact(e, split);
    }
    for (const b of split) splitBody(b);
  }
  for (let i = bodies.length; i--; ) {
    const b = bodies[i];
    if (b.py < -20 || b.py > 400 || b.px !== b.px || Math.abs(b.px) > 400 || Math.abs(b.pz) > 400)
      for (const p of b.pieces.slice()) killPiece(p);
  }
}
function imp(c, p, j, vn, comp) {
  const cap = p.mass * (p.mat === 'glass' ? 0.8 : p.mat === 'brick' ? 3.2 : 4.6);
  if (j < cap) return;
  if (comp) c.max = Math.min(c.max, cap * 0.45);
  else if (vn < 5 && p.mat !== 'glass') return;
  const o = events.get(p),
    e = j / cap;
  if (!o || o.e < e) events.set(p, { p, e: Math.min(e, 30) * Math.sqrt(p.mass + 0.1), x: c.x, y: c.y, z: c.z, vn });
}
function impact(e, split) {
  const { p, x, y, z, vn } = e,
    b = p.body,
    m = p.mass;
  if (p.mat === 'glass') {
    shatter(p);
    return;
  }
  const g = y < 1.2,
    v = b.st ? [0, 0, 0] : b.velAt(x, y, z),
    k = Math.min(1, m / 2.5 + 0.15) * Math.min(1, vn / 11);
  if (simT - (p.lastI || -9) > 0.12) {
    p.lastI = simT;
    FX.dust(x, y, z, 1 + k * 2.2, (2 + k * 7) | 0, g ? null : [v[0] * 0.3, v[1] * 0.2, v[2] * 0.3]);
    FX.sound(
      p.mat === 'metal'
        ? 'metal'
        : p.mat === 'wood' || p.mat === 'timber' || p.mat === 'tree'
          ? 'wood'
          : k > 0.45
            ? 'boom'
            : 'rubble',
      x,
      y,
      z,
      k,
    );
    if (k > 0.5) FX.shake(k * 0.35, x, y, z);
    if (g) FX.stain(x, z, 1 + k * 3, 0.25 + k * 0.4);
  }
  if (p.mat === 'metal') {
    const r = b.toRest(x, y, z),
      d = b.dirRest(0, 1, 0);
    if (vn > 4) dent(p, r[0] - p.rest[0], r[1] - p.rest[1], r[2] - p.rest[2], d[0], d[1], d[2], 1.2, 0.25);
    if (b.st) {
      while (p.links.length) unlink(p.links[0]);
      newBody([p], b);
    } else if (b.pieces.length > 1 && vn > 5) {
      for (const l of p.links.slice()) if (Math.random() < 0.6) unlink(l);
      split.add(b);
    }
    return;
  }
  if (!p.poly) {
    if (p.leafy) FX.leaves(p);
    if (b.st || b.pieces.length > 1) {
      while (p.links.length) unlink(p.links[0]);
      newBody([p], b);
      if (!b.st && !b.dead) split.add(b);
    }
    return;
  }
  const loose = b.pieces.length > 1 || b.st;
  let kids = [p];
  if (p.size > 0.75 && awakeShapes < MAXAWAKE && (vn > 4 || b.st)) {
    const few = awakeShapes > MAXAWAKE * 0.6,
      r = b.toRest(x, y, z);
    kids = fracture(p, r, few ? 1 : 2 + Math.min(4, (vn / 4) | 0), p.size * 0.35, few ? 2 : (2 + p.size * 0.5) | 0) || [p];
    FX.gravel(x, y, z, 0.4, 0.2, 0.4, p.mat, (3 + 6 * k) | 0, [v[0] * 0.3, Math.abs(v[1]) * 0.25, v[2] * 0.3]);
  }
  if (!kids.length) {
    if (!b.st && !b.dead) split.add(b);
    return;
  }
  if (kids.length === 1 && !loose) return;
  for (const q of kids) {
    if (q.gone) continue;
    if (!b.st || Math.random() < 0.7 || kids.length === 1) {
      for (const l of q.links.slice()) {
        const o = other(l, q);
        if (!b.st && o.body === b && Math.random() < 0.3) for (const l2 of o.links.slice()) if (Math.random() < 0.35) unlink(l2);
        if (q.links.includes(l)) unlink(l);
      }
      if (q.body.pieces.length > 1 || b.st) {
        const n = newBody([q], b);
        n.vx += rnd(-1, 1);
        n.vz += rnd(-1, 1);
        n.vy = n.vy * 0.75 + rnd(0, 0.8);
        n.wx += rnd(-2, 2);
        n.wz += rnd(-2, 2);
      }
    }
  }
  if (b.st) {
    if (p.bld) p.bld.dirty = true;
  } else if (!b.dead) split.add(b);
}

// луч: первый кусок на пути
function raycast(o, d, max) {
  let best = null,
    bt = max;
  const test = (p) => {
    const b = p.body,
      a = b.toRest(o[0], o[1], o[2]),
      e = b.dirRest(d[0], d[1], d[2]),
      h = [p.hx, p.hy, p.hz];
    let t0 = 0,
      t1 = bt,
      ax = -1,
      sg = 0;
    for (let i = 0; i < 3; i++) {
      const s = a[i] - p.rest[i];
      if (Math.abs(e[i]) < 1e-7) {
        if (Math.abs(s) > h[i]) return;
        continue;
      }
      let q = (-h[i] - s) / e[i],
        w = (h[i] - s) / e[i],
        g = -1;
      if (q > w) {
        [q, w] = [w, q];
        g = 1;
      }
      if (q > t0) {
        t0 = q;
        ax = i;
        sg = g;
      }
      if (w < t1) t1 = w;
      if (t0 > t1) return;
    }
    if (ax < 0 || t0 >= bt) return;
    bt = t0;
    const R = b.R;
    best = { p, t: t0, n: [R[ax] * sg, R[3 + ax] * sg, R[6 + ax] * sg] };
  };
  const id = ++qid;
  for (let t = 0; t < max; t += 1) {
    const x = o[0] + d[0] * t,
      y = o[1] + d[1] * t,
      z = o[2] + d[2] * t;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const cy = Math.floor(y / SC + j * 0.3);
          if (cy < -8) continue;
          const c = sgrid.get(sk(Math.floor(x / SC + i * 0.3), cy, Math.floor(z / SC + k * 0.3)));
          if (c)
            for (const p of c)
              if (p.q !== id && !p.keep) {
                p.q = id;
                test(p);
              }
        }
    if (best && bt < t - 2) break;
  }
  for (const b of bodies) if (!b.asleep) for (const p of b.pieces) test(p);
  if (d[1] < 0) {
    let t = (o[1] - 0.02) / -d[1];
    {
      const x = o[0] + d[0] * t;
      if (inRiv(x)) t = (o[1] - WATER) / -d[1];
    }
    if (t < bt) {
      bt = t;
      best = { p: null, t, n: [0, 1, 0] };
    }
  }
  return best && { ...best, pt: [o[0] + d[0] * bt, o[1] + d[1] * bt, o[2] + d[2] * bt] };
}

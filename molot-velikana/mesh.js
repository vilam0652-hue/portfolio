// Общий пул геометрии: все куски мира лежат в одном буфере и рисуются одним вызовом.
// Вершина = 20 байт: позиция(3f) | нормаль(3 i8) + материал(u8) | номер куска(u32)
const COARSE = matchMedia('(pointer:coarse)').matches,
  MAXV = COARSE ? 1300000 : 1700000,
  MAXP = 16384,
  STRIDE = 20;
const vbuf = new ArrayBuffer(MAXV * STRIDE);
const vF = new Float32Array(vbuf),
  vI8 = new Int8Array(vbuf),
  vU8 = new Uint8Array(vbuf),
  vU32 = new Uint32Array(vbuf);
let vHigh = 0;
let gpuUpload = () => {};
// 4 текселя на кусок: [поз,оттенок][кватернион][исходная точка,пыль][центр трещин,сила]
const xf = new Float32Array(MAXP * 16),
  rowDirty = new Uint8Array(MAXP / 256);
const slotFree = [];
for (let i = MAXP - 1; i >= 0; i--) slotFree.push(i);

const T = {
  EXT: 0,
  PAPER: 1,
  FRACT: 2,
  FLOOR: 3,
  REBAR: 4,
  ROOF: 5,
  GLASS: 6,
  WHITE: 7,
  BRICK: 8,
  BRICKFR: 9,
  PAINT: 10,
  RUBBER: 11,
  BARK: 12,
  STEEL: 13,
  FENCE: 14,
  BALLAST: 15,
  SKIN: 16,
  CLOTH: 17,
  HSTEEL: 18,
  HWOOD: 19,
  FURN: 20,
  CARGLASS: 21,
  FAR: 22,
  ASPHALT: 23,
  SMOOTH: 24,
  BALC: 25,
  WAGON: 26,
  WOODFR: 27,
};

const hash1 = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const hash3 = (x, y, z) => {
  const s = Math.sin(Math.round(x * 500) * 0.1271 + Math.round(y * 500) * 0.3117 + Math.round(z * 500) * 0.0747) * 43758.5453;
  return s - Math.floor(s);
};
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// Память под геометрию: свободные участки склеиваются, поэтому она не дробится после разрушений
let vUsed = 0;
const fLen = new Map(),
  fEnd = new Map(),
  fBk = Array.from({ length: 24 }, () => new Set()),
  bk = (n) => 31 - Math.clz32((n / 12) | 0 || 1);
function segDel(s) {
  const n = fLen.get(s);
  fLen.delete(s);
  fEnd.delete(s + n);
  fBk[bk(n)].delete(s);
  return n;
}
function segAdd(s, n) {
  if (fEnd.has(s)) {
    const p = fEnd.get(s);
    n += segDel(p);
    s = p;
  }
  if (fLen.has(s + n)) n += segDel(s + n);
  if (s + n === vHigh) {
    vHigh = s;
    return;
  }
  fLen.set(s, n);
  fEnd.set(s + n, s);
  fBk[bk(n)].add(s);
}
function segReset() {
  vHigh = vUsed = 0;
  fLen.clear();
  fEnd.clear();
  for (const b of fBk) b.clear();
}
function segTake(s, n) {
  const L = segDel(s);
  if (L > n) segAdd(s + n, L - n);
  vUsed += n;
  return [s, n];
}
function vAlloc(n) {
  n = Math.ceil(n / 12) * 12;
  const b = bk(n);
  let k = 0;
  for (const s of fBk[b]) {
    if (fLen.get(s) >= n) return segTake(s, n);
    if (++k > 20) break;
  }
  for (let i = b + 1; i < 24; i++) for (const s of fBk[i]) return segTake(s, n);
  if (vHigh + n <= MAXV) {
    const s = vHigh;
    vHigh += n;
    vUsed += n;
    return [s, n];
  }
  for (const s of fBk[b]) if (fLen.get(s) >= n) return segTake(s, n);
  return null;
}
function vRelease(s, n) {
  vU8.fill(0, s * STRIDE, (s + n) * STRIDE);
  gpuUpload(s, n);
  vUsed -= n;
  segAdd(s, n);
}
// временный сборщик треугольников
const mbP = new Float32Array(210000),
  mbN = new Float32Array(210000),
  mbT = new Uint8Array(70000);
let mbC = 0;
const mbReset = () => {
  mbC = 0;
};
function vert(x, y, z, nx, ny, nz, t) {
  const i = mbC * 3;
  mbP[i] = x;
  mbP[i + 1] = y;
  mbP[i + 2] = z;
  mbN[i] = nx;
  mbN[i + 1] = ny;
  mbN[i + 2] = nz;
  mbT[mbC++] = t;
}
function tri(a, b, c, t) {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    uz = b[2] - a[2],
    wx = c[0] - a[0],
    wy = c[1] - a[1],
    wz = c[2] - a[2];
  let nx = uy * wz - uz * wy,
    ny = uz * wx - ux * wz,
    nz = ux * wy - uy * wx;
  const l = Math.hypot(nx, ny, nz);
  if (l < 1e-9) return;
  nx /= l;
  ny /= l;
  nz /= l;
  vert(a[0], a[1], a[2], nx, ny, nz, t);
  vert(b[0], b[1], b[2], nx, ny, nz, t);
  vert(c[0], c[1], c[2], nx, ny, nz, t);
}
const quad = (a, b, c, d, t) => {
  tri(a, b, c, t);
  tri(a, c, d, t);
};
function mbCommit(p) {
  const r = vAlloc(mbC);
  if (!r) return false;
  p.vs = r[0];
  p.vn = r[1];
  {
    let m = 0;
    for (let i = 0; i < mbC; i++) {
      const x = mbP[i * 3],
        y = mbP[i * 3 + 1],
        z = mbP[i * 3 + 2];
      m = Math.max(m, x * x + y * y + z * z);
    }
    p.rad = Math.sqrt(m);
  }
  vU8.fill(0, p.vs * STRIDE, (p.vs + p.vn) * STRIDE);
  for (let i = 0; i < mbC; i++) {
    const f = (p.vs + i) * 5,
      b = (p.vs + i) * 20;
    vF[f] = mbP[i * 3];
    vF[f + 1] = mbP[i * 3 + 1];
    vF[f + 2] = mbP[i * 3 + 2];
    vI8[b + 12] = mbN[i * 3] * 127;
    vI8[b + 13] = mbN[i * 3 + 1] * 127;
    vI8[b + 14] = mbN[i * 3 + 2] * 127;
    vU8[b + 15] = mbT[i];
    vU32[f + 4] = p.slot;
  }
  gpuUpload(p.vs, p.vn);
  return true;
}
// согнутый пруток
function rod(pts, r, t, sides = 3) {
  let prev = null;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)];
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...d) || 1;
    d = d.map((x) => x / l);
    let u = Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [0, -d[2], d[1]];
    const ul = Math.hypot(...u);
    u = u.map((x) => x / ul);
    const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const rr = Array.isArray(r) ? r[i] : r,
      ring = [];
    for (let k = 0; k < sides; k++) {
      const g = (k / sides) * 6.2832,
        c = Math.cos(g),
        s = Math.sin(g),
        n = [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s];
      ring.push([pts[i][0] + n[0] * rr, pts[i][1] + n[1] * rr, pts[i][2] + n[2] * rr, ...n]);
    }
    if (prev)
      for (let k = 0; k < sides; k++) {
        const k2 = (k + 1) % sides,
          A = prev[k],
          B = prev[k2],
          C = ring[k2],
          D = ring[k];
        for (const v of [A, B, C, A, C, D]) vert(v[0], v[1], v[2], v[3], v[4], v[5], t);
      }
    prev = ring;
  }
}
// ящик с сеткой — чтобы металл было чем мять
function gridBox(x0, x1, y0, y1, z0, z1, nx, ny, nz, t) {
  const f = (o, u, v, nu, nv) => {
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const P = (a, b) => [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b];
        quad(P(i / nu, j / nv), P((i + 1) / nu, j / nv), P((i + 1) / nu, (j + 1) / nv), P(i / nu, (j + 1) / nv), t);
      }
  };
  const X = x1 - x0,
    Y = y1 - y0,
    Z = z1 - z0;
  f([x0, y0, z1], [X, 0, 0], [0, Y, 0], nx, ny);
  f([x1, y0, z0], [-X, 0, 0], [0, Y, 0], nx, ny);
  f([x1, y0, z1], [0, 0, -Z], [0, Y, 0], nz, ny);
  f([x0, y0, z0], [0, 0, Z], [0, Y, 0], nz, ny);
  f([x0, y1, z1], [X, 0, 0], [0, 0, -Z], nx, nz);
  f([x0, y0, z0], [X, 0, 0], [0, 0, Z], nx, nz);
}
// Призма куска: рваные сколы совпадают у соседей, потому что смещение берётся из хеша точки скола
function prismMesh(p) {
  const a = p.axis,
    u = (a + 1) % 3,
    v = (a + 2) % 3,
    h = p.thick / 2,
    R = p.rest,
    [tP, tM, tS, tC] = p.ft;
  const mk = (pu, pv, pa) => {
    const q = [0, 0, 0];
    q[u] = pu;
    q[v] = pv;
    q[a] = pa;
    return q;
  };
  const jit = (pu, pv, k, amp) => {
    const x = pu + R[u],
      y = pv + R[v];
    return [(hash3(x, y, k) - 0.5) * amp, (hash3(y, k + 3.3, x) - 0.5) * amp];
  };
  const n = p.poly.length,
    ring = [];
  for (let i = 0; i < n; i++) {
    const A = p.poly[i],
      B = p.poly[(i + 1) % n],
      pre = p.poly[(i + n - 1) % n],
      L = Math.hypot(B.u - A.u, B.v - A.v);
    ring.push({ u: A.u, v: A.v, cut: A.cut, m: A.cut && pre.cut && !p.lod ? Math.min(0.16, p.thick * 0.5) : 0, k: 1 });
    if (A.cut && L > 0.28 && !p.lod) {
      const s = L > 0.8 ? 3 : 2;
      for (let j = 1; j < s; j++) {
        // порядок обхода у соседей обратный, поэтому считаем от точки, а не от номера
        const x = A.u + ((B.u - A.u) * j) / s,
          y = A.v + ((B.v - A.v) * j) / s,
          d = jit(x, y, 1.7, Math.min((0.3 * L) / s, 0.3));
        ring.push({ u: x + d[0], v: y + d[1], cut: true, m: Math.min(0.2, p.thick * 0.6), k: 2 });
      }
    }
  }
  const N = ring.length,
    F = [],
    B = [],
    M = [];
  // конус: верх и низ кольца разного радиуса, чтобы труба была гладкой
  const tp = p.tap,
    sh = (pu, pv, f) => {
      if (!tp) return [pu, pv];
      const z = pu + R[u] - tp.cz,
        x = pv + R[v] - tp.cx,
        l = Math.hypot(x, z) || 1,
        d = (tp.d * (f * h + R[1] - tp.y0)) / tp.h;
      return [pu + (z / l) * d, pv + (x / l) * d];
    },
    mk2 = (pu, pv, f) => {
      const q = sh(pu, pv, f);
      return mk(q[0], q[1], f * h);
    };
  for (const r of ring) {
    F.push(mk2(r.u, r.v, 1));
    B.push(mk2(r.u, r.v, -1));
    const d = r.m ? jit(r.u, r.v, 5.1, r.m * 1.6) : [0, 0];
    const dm = sh(r.u + d[0], r.v + d[1], 0);
    M.push(mk(dm[0], dm[1], r.m ? (hash3(r.u + R[u], r.v + R[v], 8.8) - 0.5) * h : 0));
  }
  const cF = mk2(0, 0, 1),
    cB = mk2(0, 0, -1);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    if (N === 4) {
      if (i === 0) {
        quad(F[0], F[1], F[2], F[3], tP);
        quad(B[3], B[2], B[1], B[0], tM);
      }
    } else {
      tri(cF, F[i], F[j], tP);
      tri(cB, B[j], B[i], tM);
    }
    if (ring[i].cut && !p.lod) {
      quad(B[i], B[j], M[j], M[i], tC);
      quad(M[i], M[j], F[j], F[i], tC);
    } else quad(B[i], B[j], F[j], F[i], ring[i].cut ? tC : tS);
  }
  if (p.trim) {
    const [sw, f, ac] = p.trim,
      o = f ? 1 : -1,
      up = u === 1 ? p.bb[1] : p.bb[3],
      B = (s0, s1, y0, y1, d0, d1, t) => {
        const a0 = o * (h + d0),
          a1 = o * (h + d1),
          lo = Math.min(a0, a1),
          hi = Math.max(a0, a1);
        sw ? gridBox(lo, hi, y0, y1, s0, s1, 1, 1, 1, t) : gridBox(s0, s1, y0, y1, lo, hi, 1, 1, 1, t);
      };
    B(-0.86, 0.86, up - 0.05, up, 0, 0.1, T.RIM);
    if (ac) B(-0.75, 0.05, up - 0.72, up - 0.17, 0.05, 0.38, T.WHITE);
  }
  // круглые трубы и градирни: нормали по окружности, без граней
  if (p.tap && p.tap.cx !== undefined)
    for (let i = 0; i < mbC; i++)
      if (mbT[i] === tS && Math.abs(mbN[i * 3 + 1]) < 0.4) {
        const x = mbP[i * 3] + R[0] - p.tap.cx,
          z = mbP[i * 3 + 2] + R[2] - p.tap.cz,
          l = Math.hypot(x, z) || 1,
          s = mbN[i * 3] * x + mbN[i * 3 + 2] * z;
        if (Math.abs(s) / l > 0.8) {
          const g = s > 0 ? 1 / l : -1 / l;
          mbN[i * 3] = x * g;
          mbN[i * 3 + 2] = z * g;
        }
      }
  // торчащая арматура
  if (p.rebar && p.thick > 0.1) {
    let cnt = 0;
    const mx = p.lod ? 2 : p.area > 1.2 ? 6 : 3,
      sg = p.lod ? 2 : 4;
    for (let i = 0; i < n && cnt < mx; i++) {
      const A = p.poly[i],
        B2 = p.poly[(i + 1) % n];
      if (!A.cut) continue;
      const du = B2.u - A.u,
        dv = B2.v - A.v,
        L = Math.hypot(du, dv);
      if (L < 0.3) continue;
      const nu = dv / L,
        nv = -du / L,
        k = Math.max(1, Math.floor(L / 0.42));
      for (let j = 0; j < k && cnt < mx; j++) {
        if (Math.random() < 0.35) continue;
        cnt++;
        const s = (j + 0.5) / k;
        let x = A.u + du * s,
          y = A.v + dv * s,
          g = Math.random() < 0.5 ? h * 0.45 : -h * 0.45,
          len = rnd(0.25, 1.15),
          dx = nu,
          dy = nv,
          dz = 0;
        const bx = rnd(-0.5, 0.5),
          by = rnd(-0.5, 0.5),
          bz = rnd(-0.7, 0.7),
          pts = [mk(x - nu * 0.12, y - nv * 0.12, g)];
        for (let q = 0; q < sg; q++) {
          x += (dx * len) / sg;
          y += (dy * len) / sg;
          g += (dz * len) / sg;
          pts.push(mk(x, y, g));
          dx += bx * 0.5;
          dy += by * 0.5;
          dz += bz * 0.5;
          const l = Math.hypot(dx, dy, dz);
          dx /= l;
          dy /= l;
          dz /= l;
        }
        rod(pts, 0.021, T.REBAR, 3);
      }
    }
  }
}
function writeSlot(p) {
  const o = p.slot * 16,
    b = p.body,
    r = p.rest;
  xf[o] = p.wx;
  xf[o + 1] = p.wy;
  xf[o + 2] = p.wz;
  xf[o + 3] = p.tint;
  xf[o + 4] = b.qx;
  xf[o + 5] = b.qy;
  xf[o + 6] = b.qz;
  xf[o + 7] = b.qw;
  xf[o + 8] = r[0];
  xf[o + 9] = r[1];
  xf[o + 10] = r[2];
  xf[o + 11] = p.dusty;
  xf[o + 12] = p.ck[0];
  xf[o + 13] = p.ck[1];
  xf[o + 14] = p.ck[2];
  xf[o + 15] = p.ck[3];
  rowDirty[p.slot >> 8] = 1;
}
// вмятина в металле: двигаем вершины рядом с ударом (точка и направление — в системе куска)
function dent(p, lx, ly, lz, dx, dy, dz, r, amt) {
  if (p.car && !p.wr) {
    p.wr = 1;
    G_.cars = (G_.cars || 0) + 1;
  }
  for (let i = p.vs; i < p.vs + p.vn; i++) {
    const f = i * 5,
      x = vF[f] - lx,
      y = vF[f + 1] - ly,
      z = vF[f + 2] - lz,
      d = Math.hypot(x, y, z);
    if (d < r) {
      let k = 1 - d / r;
      k = k * k * (3 - 2 * k) * amt * (0.75 + 0.5 * hash3(vF[f], vF[f + 1], vF[f + 2]));
      vF[f] += dx * k;
      vF[f + 1] += dy * k;
      vF[f + 2] += dz * k;
      const b = i * 20,
        n = [
          vI8[b + 12] + (hash1(d * 9) - 0.5) * 60,
          vI8[b + 13] + (hash1(d * 7 + 1) - 0.5) * 60,
          vI8[b + 14] + (hash1(d * 5 + 2) - 0.5) * 60,
        ],
        l = Math.hypot(...n) || 1;
      vI8[b + 12] = (n[0] / l) * 127;
      vI8[b + 13] = (n[1] / l) * 127;
      vI8[b + 14] = (n[2] / l) * 127;
    }
  }
  gpuUpload(p.vs, p.vn);
}

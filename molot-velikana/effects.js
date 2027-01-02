// Пыль, щебень, осколки, следы на земле
const FXS = {
  ga: new Float32Array(1700 * 8),
  gv: new Float32Array(1700 * 5),
  gn: 0,
  gi: 0,
  da: new Float32Array(380 * 8),
  d: [],
  dn: 0,
};
function grain(x, y, z, vx, vy, vz, s, k) {
  let i;
  if (FXS.gn < 1700) i = FXS.gn++;
  else {
    i = FXS.gi;
    FXS.gi = (FXS.gi + 1) % 1700;
  }
  const a = FXS.ga,
    v = FXS.gv;
  a[i * 8] = x;
  a[i * 8 + 1] = y;
  a[i * 8 + 2] = z;
  a[i * 8 + 3] = s;
  a[i * 8 + 4] = rnd(6.28);
  a[i * 8 + 5] = Math.random();
  a[i * 8 + 6] = k;
  v[i * 5] = vx;
  v[i * 5 + 1] = vy;
  v[i * 5 + 2] = vz;
  v[i * 5 + 3] = rnd(-14, 14);
  v[i * 5 + 4] = k === 5 ? rnd(0.15, 0.5) : 1e9;
}
const KIND = { timber: 3, concrete: 0, brick: 1, glass: 2, wood: 3, tree: 3, asphalt: 4, metal: 5 };
FX.gravel = (x, y, z, ex, ey, ez, mat, n, v) => {
  for (let i = 0; i < n; i++) {
    const k = KIND[mat] || 0;
    grain(
      x + rnd(-ex, ex),
      y + rnd(-ey, ey),
      z + rnd(-ez, ez),
      v[0] + rnd(-4, 4),
      v[1] + rnd(-1, 5),
      v[2] + rnd(-4, 4),
      k === 1 ? rnd(0.16, 0.27) : k === 5 ? 0.05 : 0.05 + 0.24 * Math.random() ** 2.2,
      k,
    );
  }
};
FX.glass = (p, v) => {
  const n = 9;
  for (let i = 0; i < n; i++)
    grain(
      p.wx + rnd(-p.ex, p.ex),
      p.wy + rnd(-p.ey, p.ey),
      p.wz + rnd(-p.ez, p.ez),
      v[0] + rnd(-2.5, 2.5),
      v[1] + rnd(-1, 2),
      v[2] + rnd(-2.5, 2.5),
      rnd(0.08, 0.26),
      2,
    );
  play('glass', p.wx, p.wy, p.wz, 0.55);
};
FX.sparks = (x, y, z, n) => {
  for (let i = 0; i < n; i++) grain(x, y, z, rnd(-9, 9), rnd(1, 10), rnd(-9, 9), rnd(0.03, 0.07), 5);
};
FX.dust = (x, y, z, s, n, v, brick = 0) => {
  const g = !v;
  for (let i = 0; i < n; i++) {
    if (FXS.d.length >= 380) FXS.d.splice(0, 1);
    const a = rnd(6.283),
      sp = g ? rnd(2, 6.5) * Math.sqrt(s) : rnd(0.3, 1.6);
    FXS.d.push({
      x: x + rnd(-s, s) * 0.5,
      y: Math.max(0.2, y + rnd(-s, s) * 0.4),
      z: z + rnd(-s, s) * 0.5,
      vx: (g ? 0 : v[0]) + Math.cos(a) * sp,
      vy: (g ? 0 : v[1]) + rnd(0.1, g ? 1.4 : 1),
      vz: (g ? 0 : v[2]) + Math.sin(a) * sp,
      s: s * rnd(0.5, 1),
      g: s * rnd(0.7, 1.35),
      t: 0,
      L: rnd(3, 8),
      a: rnd(0.17, 0.42),
      r: a,
      w: rnd(-0.16, 0.16),
      k: Math.random(),
      b: brick,
    });
  }
};
FX.sound = (n, x, y, z, v) => play(n, x, y, z, v);
FX.shake = (k, x, y, z) => {
  const d = Math.hypot(x - cam.x, z - cam.z);
  cam.shake = Math.min(1.3, cam.shake + k / (1 + d * 0.04));
};
FX.stain = (x, z, r, a, crack = 0) => {
  const cx = (x / MAP + 0.5) * 512,
    cz = (z / MAP + 0.5) * 512,
    R = (r / MAP) * 512 + 1;
  for (let j = Math.max(0, (cz - R) | 0); j <= Math.min(511, cz + R); j++)
    for (let i = Math.max(0, (cx - R) | 0); i <= Math.min(511, cx + R); i++) {
      const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / R;
      if (d < 1) {
        const k = (j * 512 + i) * 2,
          q = (1 - d) * (1 - d) * 255;
        stain[k] = Math.min(235, stain[k] + q * a);
        stain[k + 1] = Math.min(255, stain[k + 1] + q * crack);
      }
    }
  stainDirty = true;
};
FX.leaves = (p) => {
  const n = p.leafy === 'bare' ? 0 : p.lv ? 8 : 46;
  p.lv = 1;
  if (p.fol) p.fol.n = (p.fol.n * 0.62) | 0;
  for (let i = 0; i < n; i++)
    grain(
      p.wx + rnd(-1.8, 1.8),
      p.wy + rnd(0, p.hy),
      p.wz + rnd(-1.8, 1.8),
      rnd(-3, 3),
      rnd(-1, 3),
      rnd(-3, 3),
      rnd(0.16, 0.3),
      p.leafy === 'fir' ? 7 : 6,
    );
};
FX.splash = (x, z, k) => {
  for (let i = 0; i < 14 + 46 * k; i++) {
    const a = rnd(6.283),
      v = rnd(0.5, 4) * (0.5 + k);
    grain(
      x + Math.cos(a) * 0.5,
      WATER + 0.1,
      z + Math.sin(a) * 0.5,
      Math.cos(a) * v,
      rnd(3, 13) * (0.4 + k * 0.7),
      Math.sin(a) * v,
      rnd(0.06, 0.22) * (0.6 + k),
      8,
    );
  }
  FX.dust(x, WATER + 0.5, z, 0.8 + 2 * k, (3 + 5 * k) | 0, [0, 3 * k, 0], -1);
  play('splash', x, WATER, z, 0.4 + 0.6 * k);
};
function stepFX(dt) {
  const a = FXS.ga,
    v = FXS.gv;
  for (let i = 0; i < FXS.gn; i++) {
    const p = i * 8,
      q = i * 5;
    if (v[q + 4] < 1e8) {
      v[q + 4] -= dt;
      if (v[q + 4] <= 0) {
        a[p + 3] = 0;
        v[q + 4] = 1e9;
        a[p + 1] = -5;
        v[q] = v[q + 1] = v[q + 2] = v[q + 3] = 0;
      }
    }
    if (v[q + 3] === 0) continue;
    {
      const K = a[p + 6];
      if (K === 6 || K === 7) {
        const d = Math.exp(-2.6 * dt);
        v[q] = v[q] * d + rnd(-3, 3) * dt;
        v[q + 2] = v[q + 2] * d + rnd(-3, 3) * dt;
        v[q + 1] = v[q + 1] * d - 4 * dt;
      } else v[q + 1] -= G * dt;
    }
    a[p] += v[q] * dt;
    a[p + 1] += v[q + 1] * dt;
    a[p + 2] += v[q + 2] * dt;
    a[p + 4] += v[q + 3] * dt;
    const h = groundH(a[p], a[p + 2]) + a[p + 3] * 0.3;
    if (!ICE && inRiv(a[p]) && a[p + 1] < WATER && v[q + 1] < 0) {
      a[p + 1] = -9;
      a[p + 3] = 0;
      v[q] = v[q + 1] = v[q + 2] = v[q + 3] = 0;
      continue;
    }
    if (a[p + 1] < h) {
      a[p + 1] = h;
      if (Math.abs(v[q + 1]) < 1.3) {
        v[q] = v[q + 1] = v[q + 2] = v[q + 3] = 0;
      } else {
        v[q + 1] *= -0.32;
        v[q] *= 0.55;
        v[q + 2] *= 0.55;
        v[q + 3] *= 0.6;
      }
    }
  }
  const D = FXS.d;
  for (let i = D.length; i--; ) {
    const p = D[i];
    p.t += dt;
    if (p.t > p.L) {
      D[i] = D[D.length - 1];
      D.pop();
      continue;
    }
    const k = Math.exp(-1.5 * dt);
    p.vx = p.vx * k + 0.45 * dt;
    p.vy = p.vy * k + (p.y < 1 ? 0.12 : -0.1) * dt;
    p.vz *= k;
    p.x += p.vx * dt;
    p.y = Math.max(p.s * 0.22 - (inRiv(p.x) ? 1.2 : 0), p.y + p.vy * dt);
    p.z += p.vz * dt;
    p.s += p.g * dt * Math.exp(-p.t * 0.55) * 1.6;
    p.r += p.w * dt;
  }
}
function packFX() {
  const D = FXS.d,
    f = cam.f,
    o = FXS.da;
  for (const p of D) p.q = (p.x - cam.x) * f[0] + (p.y - cam.y) * f[1] + (p.z - cam.z) * f[2];
  const S = D.slice().sort((a, b) => b.q - a.q);
  let n = 0;
  for (const p of S) {
    if (p.q < -p.s) continue;
    const k = n * 8,
      l = p.t / p.L;
    o[k] = p.x;
    o[k + 1] = p.y;
    o[k + 2] = p.z;
    o[k + 3] = p.s;
    o[k + 4] = p.a * Math.min(1, p.t * 9) * (1 - l) ** 1.4;
    o[k + 5] = p.r;
    o[k + 6] = p.k;
    o[k + 7] = p.b;
    n++;
  }
  FXS.dn = n;
}

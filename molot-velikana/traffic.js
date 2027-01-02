// Живое движение: машины, трамваи и поезд едут сами, тормозят перед великаном и препятствиями, а после удара становятся обычными телами
const DRV = [];
const _t = [];
function drive(p, o) {
  if (!p) return;
  const b = p.body;
  wake(b);
  b.drv = {
    v: o.v,
    u: o.v,
    ax: o.ax,
    d: o.d,
    a: o.a,
    b: o.b,
    y: o.rail ? b.py : b.py - groundH(b.px, b.pz) + 0.05,
    lane: o.lane,
    len: o.len || 4.4,
    wait: 0,
    train: o.train || null,
    gap: o.gap || 0,
    rail: !!o.rail,
  };
  b.qx = b.qz = 0;
  const yaw = o.ax === 'x' ? (o.d > 0 ? 0 : Math.PI) : o.d > 0 ? -Math.PI / 2 : Math.PI / 2;
  b.qy = Math.sin(yaw / 2);
  b.qw = Math.cos(yaw / 2);
  b.rot();
  DRV.push(b);
}
function spawnTraffic() {
  DRV.length = 0;
  const K = CITY.cars || ['sedan', 'hatch', 'suv', 'sedan', 'van', 'hatch', 'truck', 'bus'],
    L = [];
  for (const r of CITY.roads) if (r.traffic) for (const l of roadLanes(r)) L.push([r, l]);
  if (!L.length) return;
  const N = COARSE ? 12 : 26;
  for (let i = 0; i < N; i++) {
    const [r, l] = L[i % L.length],
      tram = l.tram,
      k = tram ? 'bus' : K[(i * 5) % K.length],
      s = r.a + (r.b - r.a) * ((i * 0.618 + 0.13) % 1),
      x = r.ax === 'x' ? s : l.c,
      z = r.ax === 'x' ? l.c : s;
    if (inRiv(x) && !onBridge(x, z)) continue;
    if (Math.hypot(x - cam.x, z - cam.z) < 12) continue;
    drive(vehicle(k, x, z, 0, tram ? 0.02 : hash1(i * 7.7 + 3)), {
      ax: r.ax,
      d: l.d,
      a: r.a,
      b: r.b,
      lane: l.c,
      v: tram ? 7 : 8 + ((i * 37) % 5),
      len: k === 'bus' ? 11 : k === 'truck' ? 7.6 : 4.4,
    });
  }
  if (CITY.train) {
    const T_ = { cars: [], dead: false };
    const n = COARSE ? 5 : 8;
    for (let i = 0; i < n; i++) {
      const p = i ? wagon(-150 - i * 13.9, (i * 0.37) % 1, CITY.train) : loco(-150);
      drive(p, { ax: 'x', d: 1, a: -190, b: 190 + n * 14, lane: ZR, v: 13, len: 13.9, train: T_, gap: i * 13.9, rail: true });
      T_.cars.push(p.body);
    }
  }
}
const onBridge = (x, z) => {
  query(x - 0.6, -0.6, z - 0.6, x + 0.6, 0.6, z + 0.6, _t);
  return _t.some((p) => p.slab && p.body.st);
};
function crash(b) {
  const d = b.drv;
  if (!d) return;
  b.drv = null;
  const i = DRV.indexOf(b);
  if (i >= 0) DRV.splice(i, 1);
  if (d.train && !d.train.dead) {
    d.train.dead = true;
    for (const c of d.train.cars)
      if (c !== b) {
        const k = c.drv ? c.drv.u : 0;
        crash(c);
        c.wy += rnd(-0.12, 0.12);
        c.vz += rnd(-0.6, 0.6);
        c.vx = k;
      }
  }
}
function driveStep(dt) {
  for (let i = DRV.length; i--; ) {
    const b = DRV[i];
    if (!b) continue;
    const d = b.drv;
    if (!d || b.dead) {
      DRV.splice(i, 1);
      continue;
    }
    if (d.want !== undefined) {
      const al = d.ax === 'x' ? b.vx : b.vz;
      if (Math.abs(al - d.want) > 1.1 || Math.abs(b.vy) > 1.6 || Math.abs(b.wy) > 0.5) {
        FX.sound('metal', b.px, b.py, b.pz, 0.6);
        crash(b);
        continue;
      }
    }
    let pos = d.ax === 'x' ? b.px : b.pz,
      end = d.d > 0 ? d.b : d.a;
    if ((pos - end) * d.d > 0) {
      pos = d.d > 0 ? d.a - (d.train ? d.gap + 0 : 0) : d.b;
      if (d.ax === 'x') b.px = pos;
      else b.pz = pos;
    }
    d.k = (d.k || i % 6) + 1;
    if (d.k % 6 === 0) {
      const L = d.len / 2,
        f = d.train ? 9 : 8,
        hx = d.ax === 'x',
        a0 = pos + d.d * (L + 0.4),
        a1 = pos + d.d * (L + f),
        lo = Math.min(a0, a1),
        hi = Math.max(a0, a1),
        w = 1;
      let stop = false;
      const lead = !d.train || d.gap === 0;
      if (lead) {
        const px = hx ? cam.x : cam.z,
          pz = hx ? cam.z : cam.x;
        if (Math.abs(pz - d.lane) < 2.6 && px > lo - 1 && px < hi + 5) {
          stop = true;
          if (!d.horn && !d.train) {
            d.horn = 1;
            FX.sound('horn', b.px, 1, b.pz, 0.5);
          }
        } else d.horn = 0;
        query(
          hx ? lo : d.lane - w,
          d.train ? 0.8 : 0.28,
          hx ? d.lane - w : lo,
          hx ? hi : d.lane + w,
          2.6,
          hx ? d.lane + w : hi,
          _t,
        );
        for (const p of _t)
          if (!p.keep && p.body !== b && p.mat !== 'tree' && p.size > 0.4) {
            stop = true;
            break;
          }
        if (!stop)
          for (const o of DRV)
            if (o !== b && o.drv && o.drv.ax === d.ax && o.drv.d === d.d && Math.abs(o.drv.lane - d.lane) < 1) {
              const q = ((hx ? o.px : o.pz) - pos) * d.d - o.drv.len / 2 - L;
              if (q > -L && q < 5) {
                stop = true;
                break;
              }
            }
        if (!stop && !d.train)
          for (const o of DRV)
            if (o.drv && o.drv.ax !== d.ax && !o.drv.train) {
              const ox = hx ? o.px : o.pz,
                oz = hx ? o.pz : o.px;
              if (Math.abs(oz - d.lane) < o.drv.len / 2 + 1.4 && ox > lo - 1 && ox < hi + 1 && i > DRV.indexOf(o)) {
                stop = true;
                break;
              }
            }
        if (!stop && ZR < 900 && !d.train && !hx) {
          const T_ = DRV.find((o) => o.drv.train && o.drv.gap === 0);
          if (
            T_ &&
            Math.abs(ZR - (pos + d.d * L)) < 9 &&
            (ZR - pos) * d.d > 0 &&
            T_.px > b.px - 60 &&
            T_.px - T_.drv.train.cars.length * 14 < b.px + 12
          )
            stop = true;
        }
      }
      if (d.train && d.gap) stop = d.train.stop;
      else if (d.train) d.train.stop = stop && d.train.cars.length > 0;
      d.stop = stop;
      const nose = pos + d.d * L * 0.6;
      if (hx && inRiv(nose) && !ICE && !onBridge(nose, d.lane)) {
        crash(b);
        continue;
      }
      if (d.rail && !railAt(nose)) {
        crash(b);
        FX.sound('metal', b.px, 1, b.pz, 1);
        continue;
      }
    }
    const tgt = d.stop && !(d.train && d.u > 6) ? 0 : d.v;
    d.u += clamp(tgt - d.u, -(d.train ? 5 : 11) * dt, 3.2 * dt);
    if (d.train && d.gap) {
      const h = d.train.cars[0];
      if (h.drv) {
        d.u = h.drv.u;
      }
    }
    const v = d.u * d.d;
    d.want = v;
    b.asleep = false;
    b.t = b.sl = 0;
    b.py = d.y;
    b.vx = d.ax === 'x' ? v : (d.lane - b.px) * 2;
    b.vz = d.ax === 'x' ? (d.lane - b.pz) * 2 : v;
    b.vy = 0;
    b.wx = b.wy = b.wz = 0;
  }
}
const railAt = (x) => {
  if (x < RAILX[0] || x > RAILX[1]) return true;
  query(x - 0.3, 0.5, ZR - 1, x + 0.3, 0.8, ZR - 0.6, _t);
  if (!_t.some((p) => p.rail && p.body.st)) return false;
  query(x - 0.3, 0.5, ZR + 0.6, x + 0.3, 0.8, ZR + 1, _t);
  return _t.some((p) => p.rail && p.body.st);
};
function loco(x) {
  const p = makePiece({
      rest: [x, 2.5, ZR],
      half: [6.6, 1.75, 1.4],
      mass: 40,
      mat: 'metal',
      body: WORLD,
      tint: 0.33,
      dentK: 0.7,
      mesh: () => {
        const G = (a, b, c, d, e, f, t, n = 1, m = 1, k = 1) => gridBox(a, b, c, d, e, f, n, m, k, t);
        G(-6.6, 6.2, -1, 1.5, -1.4, 1.4, T.PAINT, 12, 4, 3);
        G(6.2, 6.7, -1, 0.4, -1.35, 1.35, T.PAINT, 1, 2, 3);
        quad([6.7, 0.4, 1.3], [6.7, 0.4, -1.3], [6.2, 1.45, -1.25], [6.2, 1.45, 1.25], T.CARGLASS);
        for (const s of [-1.42, 1.4]) {
          G(4.6, 5.8, 0.3, 1.15, s, s + 0.02, T.CARGLASS);
          for (let i = 0; i < 5; i++) G(-5.6 + i * 1.9, -4.3 + i * 1.9, 0.3, 1.05, s, s + 0.02, T.RUBBER);
          G(-6.6, 6.2, -0.35, -0.15, s, s + 0.02, T.SIGN);
        }
        G(-5.8, 4.2, 1.5, 1.85, -1, 1, T.STEEL, 6, 1, 2);
        G(-6.3, 6.3, -1.3, -1, -1.2, 1.2, T.RUBBER, 6);
        for (const s of [-0.95, 0.95]) G(6.7, 6.76, -0.5, -0.25, s - 0.16, s + 0.16, T.LAMPW);
        for (const c of [-4.8, -3.2, 3.2, 4.8])
          for (const s of [-0.85, 0.65]) G(c - 0.45, c + 0.45, -1.75, -1.1, s, s + 0.2, T.STEEL, 2, 2);
      },
    }),
    b = newBody([p], WORLD);
  b.asleep = true;
  gridAdd(p);
  return p;
}

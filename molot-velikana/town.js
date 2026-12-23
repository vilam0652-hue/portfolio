// Город: панельки, кирпичный дом, башня, труба, гаражи, бетонный забор, железная дорога на бетонных шпалах
const BAY = 3.2, FH = 2.8;
function newB(name, extra) { const B = { name, set: new Set(), dirty: false, mass0: 0, mass: 0, floors: 0, ...extra }; buildings.push(B); return B }
function house({ name, x0, z0, nx, nz, floors, tint, brick, swap, balc }) {
  const B = newB(name, { floors, floorH: FH }), S = nx * BAY, D = nz * BAY, W = .3, E = brick ? T.BRICK : T.EXT, C = brick ? T.BRICKFR : T.FRACT, mat = brick ? 'brick' : 'concrete';
  // s — вдоль дома, t — поперёк; swap меняет их местами
  const P = (s0, s1, y0, y1, t0, t1, ft, m, ex) => { const e = { bld: B, tint, grounded: y0 < .01, rebar: m === 'concrete', ...ex }; return swap ? box(x0 + t0, x0 + t1, y0, y1, z0 + s0, z0 + s1, ft, m, e) : box(x0 + s0, x0 + s1, y0, y1, z0 + t0, z0 + t1, ft, m, e) };
  // у оси X при swap положительная сторона остаётся наружной для дальней грани — ориентация по знаку оси одинакова
  const side = brick ? T.BRICK : T.SMOOTH, out = f => f ? [E, T.PAPER, side, C] : [T.PAPER, E, side, C];
  for (let k = 0; k < floors; k++) { const y = k * FH;
    for (const f of [0, 1]) { const t0 = f ? D - W : 0, t1 = t0 + W;
      for (let i = 0; i < nx; i++) { const s = i * BAY, F = out(f);
        P(s, s + .8, y, y + FH, t0, t1, F, mat); P(s + 2.4, s + BAY, y, y + FH, t0, t1, F, mat); P(s + .8, s + 2.4, y, y + .85, t0, t1, F, mat); P(s + .8, s + 2.4, y + 2.35, y + FH, t0, t1, F, mat);
        const g = f ? t1 - .16 : t0 + .1; P(s + .8, s + 2.4, y + .85, y + 2.35, g, g + .06, [T.GLASS, T.GLASS, T.WHITE, T.GLASS], 'glass', { rebar: false });
        if (balc && k && (i + (f ? 1 : 0)) % 3 === 1) { const q0 = f ? D : -1.05, q1 = q0 + 1.05, o = f ? q1 - .07 : q0, bc = [T.BALC, T.BALC, T.BALC, T.FRACT], bt = tint + .5;
          P(s + .2, s + 3, y - .06, y + .08, q0, q1, [T.SMOOTH, T.SMOOTH, T.SMOOTH, C], 'concrete', { slab: true }); P(s + .2, s + 3, y + .08, y + 1, o, o + .07, bc, 'concrete', { tint: bt });
          for (const e of [.2, 2.93]) P(s + e, s + e + .07, y + .08, y + 1, f ? D : q0 + .07, f ? q1 - .07 : 0, bc, 'concrete', { tint: bt }) } } }
    for (const f of [0, 1]) for (let j = 0; j < nz; j++) P(f ? S - W : 0, f ? S : W, y, y + FH, j ? j * BAY : W, j < nz - 1 ? (j + 1) * BAY : D - W, out(f), mat);
    const iw = [T.PAPER, T.PAPER, T.SMOOTH, C];
    for (let i = 2; i < nx; i += 2) { P(i * BAY - .08, i * BAY + .08, y, y + 2.6, W, D / 2 - .08, iw, 'concrete'); P(i * BAY - .08, i * BAY + .08, y, y + 2.6, D / 2 + .08, D - W, iw, 'concrete') }
    for (let i = 0; i < nx; i++) P(i ? i * BAY : W, i < nx - 1 ? (i + 1) * BAY : S - W, y, y + 2.6, D / 2 - .08, D / 2 + .08, iw, 'concrete');
    for (let i = 0; i < nx; i++) for (const j of [0, 1]) { const top = k === floors - 1; P(i ? i * BAY : W, i < nx - 1 ? (i + 1) * BAY : S - W, y + 2.6, y + FH, j ? D / 2 : W, j ? D - W : D / 2, [top ? T.ROOF : T.FLOOR, T.WHITE, T.SMOOTH, T.FRACT], 'concrete', { slab: true }) }
    for (let i = 0; i < nx; i += 2) for (const j of [0, 1]) { const w = rnd(1.2, 2.1), h = rnd(.6, 1.9), s = Math.min(i * BAY + rnd(.5, 3.6), S - .4 - w), d = rnd(.5, .8), F = [T.FURN, T.FURN, T.FURN, T.WOODFR]; P(s, s + w, y + .005, y + h, j ? D / 2 + .1 : D / 2 - .1 - d, j ? D / 2 + .1 + d : D / 2 - .1, F, 'wood', { rebar: false, grounded: false, tint: rnd(0, 1), rebar: false }) } }
  const H = floors * FH, pf = [E, E, T.SMOOTH, C]; for (let i = 0; i < nx; i++) for (const f of [0, 1]) P(i * BAY, (i + 1) * BAY, H, H + .55, f ? D - W : 0, f ? D : W, pf, mat); for (let j = 0; j < nz; j++) for (const f of [0, 1]) P(f ? S - W : 0, f ? S : W, H, H + .55, j ? j * BAY : W, j < nz - 1 ? (j + 1) * BAY : D - W, pf, mat);
  for (let i = 1; i < nx; i += 3) P(i * BAY + .6, i * BAY + 1.9, H, H + 1.5, D / 2 - .5, D / 2 + .4, [T.BRICK, T.BRICK, T.BRICK, T.BRICKFR], 'brick', { rebar: false, tint: 3 });
  linkBuilding(B); B.mass = B.mass0; return B }

function chimney(cx, cz) { const B = newB('Труба', { floors: 16, floorH: 2.2 }), N = 12; for (let k = 0; k < 16; k++) { const R = 2.5 - k * .065, w = .42; for (let i = 0; i < N; i++) { const a0 = i / N * 6.2832, a1 = a0 + 6.2832 / N, am = (a0 + a1) / 2, rm = (R - w / 2) * .96, zc = Math.sin(am) * rm, xc = Math.cos(am) * rm; // u=z, v=x
        const pt = (r, a) => ({ u: Math.sin(a) * r - zc, v: Math.cos(a) * r - xc, cut: false }); makePiece({ rest: [cx + xc, k * 2.2 + 1.1, cz + zc], axis: 1, thick: 2.2, poly: [pt(R, a1), pt(R, a0), pt(R - w, a0), pt(R - w, a1)], ft: [T.BRICKFR, T.BRICKFR, T.BRICK, T.BRICKFR], mat: 'brick', body: WORLD, bld: B, tint: k > 12 && k % 2 ? 4 : 3, grounded: k === 0 }) } }
  linkBuilding(B); B.mass = B.mass0 }

function garages(x0, z0, n) { const B = newB('Гаражи'); const W = .18, D = 5.6, H = 2.5, F = [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT], e = { bld: B, tint: 0, rebar: true };
  for (let i = 0; i <= n; i++) box(x0 + i * 3.4 - W / 2, x0 + i * 3.4 + W / 2, 0, H, z0, z0 + D, F, 'concrete', { ...e, grounded: true });
  for (let i = 0; i < n; i++) { const a = x0 + i * 3.4 + W / 2, b = a + 3.4 - W; box(a, b, 0, H, z0, z0 + W, F, 'concrete', { ...e, grounded: true }); box(a - W / 2, b + W / 2, H, H + .2, z0 - .1, z0 + D + .15, [T.ROOF, T.WHITE, T.SMOOTH, T.FRACT], 'concrete', { ...e, slab: true });
    const cx = (a + b) / 2; makePiece({ rest: [cx, 1.2, z0 + D - .06], half: [1.5, 1.2, .05], mass: .5, mat: 'metal', body: WORLD, bld: B, tint: rnd(), grounded: true, mesh: () => { gridBox(-1.58, 1.58, -1.2, 1.25, -.04, .04, 8, 6, 1, T.PAINT); gridBox(-.03, .03, -1.2, 1.25, .04, .08, 1, 6, 1, T.RUBBER) } }) } linkBuilding(B); B.mass = B.mass0 }

function carMesh(p) { const L = p.L, W = .88, prof = [[-L, .32], [-L, .72], [-L * .93, .86], [-L * .42, .95], [L * .5, .95], [L * .96, .84], [L, .7], [L, .32]], cab = [[-L * .42, .94], [-L * .16, 1.42], [L * .46, 1.44], [L * .74, .95]], y0 = -.72;
  const ex = (pr, hw, hw2, t, tt, n) => { for (let i = 0; i < pr.length - 1; i++) { const A = pr[i], B = pr[i + 1], wa = A[1] > 1 ? hw2 : hw, wb = B[1] > 1 ? hw2 : hw; for (let k = 0; k < n; k++) { const f = k / n * 2 - 1, g = (k + 1) / n * 2 - 1; quad([A[0], A[1] + y0, g * wa], [B[0], B[1] + y0, g * wb], [B[0], B[1] + y0, f * wb], [A[0], A[1] + y0, f * wa], tt(i)) } }
    for (const s of [1, -1]) { const c = pr.map(q => [q[0], q[1] + y0, s * (q[1] > 1 ? hw2 : hw)]); for (let i = 1; i < c.length - 1; i++) s > 0 ? tri(c[0], c[i + 1], c[i], t) : tri(c[0], c[i], c[i + 1], t) } };
  ex(prof, W, W, T.PAINT, i => i === 0 || i === 6 ? T.RUBBER : T.PAINT, 4); ex(cab, W - .05, W - .17, T.CARGLASS, i => i === 1 ? T.PAINT : T.CARGLASS, 3); quad([-L, .32 + y0, -W], [L, .32 + y0, -W], [L, .32 + y0, W], [-L, .32 + y0, W], T.RUBBER);
  for (const x of [-L * .62, L * .62]) for (const s of [-1, 1]) { const z = s * (W - .1), N = 10; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832, r = .33, A = [x + Math.cos(a) * r, Math.sin(a) * r - .39, z], B = [x + Math.cos(b) * r, Math.sin(b) * r - .39, z], o = s * .13, A2 = [A[0], A[1], z + o], B2 = [B[0], B[1], z + o]; if (s > 0) { quad(B, A, A2, B2, T.RUBBER); tri([x, -.39, z + o], A2, B2, T.RUBBER) } else { quad(A, B, B2, A2, T.RUBBER); tri([x, -.39, z + o], B2, A2, T.RUBBER) } } } }
function car(x, z, yaw, tint) { const p = makePiece({ rest: [x, .73, z], half: [2.1, .68, .85], mass: 1.3, mat: 'metal', car: true, body: WORLD, tint, L: rnd(2, 2.25), mesh: carMesh }); if (!p) return; const b = newBody([p], WORLD); b.qy = Math.sin(yaw / 2); b.qw = Math.cos(yaw / 2); b.rot(); aabb(p); writeSlot(p); b.asleep = true; gridAdd(p) }

function tree(x, z, h) { makePiece({ rest: [x, h * .45, z], half: [.25, h * .45, .25], mass: 1.1, mat: 'tree', body: WORLD, tint: rnd(), mesh: () => { let budget = 115; const br = (p, d, l, r, dep) => { if (budget-- < 0) return; const pts = [p.slice()], q = p.slice(), v = d.slice(), rr = [r]; const n = dep ? 2 : 4; for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { v[k] += rnd(-.16, .16); q[k] += v[k] * l / n } v[1] += .05 * dep; pts.push(q.slice()); rr.push(Math.max(.022, r * (1 - (i + 1) / n * .45))) } rod(pts, rr, T.BARK, dep > 1 ? 3 : 5);
      if (dep < 4) { const c = dep ? 3 : 7; for (let i = 0; i < c; i++) { const k = dep ? rnd(.4, 1) : .35 + .65 * i / c, ii = Math.min(n - 1, Math.floor(k * n)), f = k * n - ii, s = pts[ii].map((a, j) => a + (pts[ii + 1][j] - a) * f), g = rnd(6.283), t = rnd(.5, .95), nd = [v[0] * .5 + Math.cos(g) * t, .55 + .25 * rnd(), v[2] * .5 + Math.sin(g) * t], m = Math.hypot(...nd); br(s, nd.map(a => a / m), l * rnd(.42, .62), r * (1 - k * .45) * .55, dep + 1) } } }; br([0, -h * .45, 0], [0, 1, 0], h * .72, h * .02 + .05, 0) } }) }

function rail(cx) { // рельсы на бетонных шпалах
  const B = newB('Железная дорога'); for (let x = cx - 48; x < cx + 48; x += .8) box(x - .14, x + .14, .33, .54, ZR - 1.35, ZR + 1.35, [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT], 'concrete', { bld: B, grounded: true, gy: .4, rebar: true, tint: rnd(0, .4) });
  for (let i = 0; i < 12; i++) for (const s of [-.78, .78]) { const x = cx - 48 + i * 8 + 4; makePiece({ rest: [x, .63, ZR + s], half: [3.95, .085, .07], mass: .55, mat: 'metal', dentK: 1.4, body: WORLD, bld: B, mesh: () => { gridBox(-3.98, 3.98, -.09, -.06, -.07, .07, 14, 1, 1, T.STEEL); gridBox(-3.98, 3.98, -.06, .05, -.012, .012, 14, 1, 1, T.STEEL); gridBox(-3.98, 3.98, .05, .09, -.037, .037, 14, 1, 1, T.HSTEEL) } }) } linkBuilding(B); B.mass = B.mass0; for (const p of B.set) p.cap = 1e9 }
function wagon(x, tint) { const p = makePiece({ rest: [x, 2.45, ZR], half: [6.4, 1.7, 1.4], mass: 14, mat: 'metal', body: WORLD, tint, mesh: () => { gridBox(-6.4, 6.4, -1.05, 1.55, -1.4, 1.4, 14, 5, 4, T.WAGON); gridBox(-6.5, 6.5, 1.55, 1.72, -1.2, 1.2, 14, 1, 3, T.STEEL); for (let i = -6; i <= 6; i++) for (const s of [-1.46, 1.4]) gridBox(i - .05, i + .05, -1.05, 1.55, s, s + .06, 1, 5, 1, T.WAGON); gridBox(-6.3, 6.3, -1.25, -1.05, -1.2, 1.2, 10, 1, 1, T.RUBBER); for (const c of [-4.6, -3, 3, 4.6]) for (const s of [-.85, .65]) { gridBox(c - .4, c + .4, -1.7, -1.1, s, s + .2, 2, 2, 1, T.STEEL) } } }); const b = newBody([p], WORLD); b.asleep = true; gridAdd(p) }
function fence(x0, x1, z) { const B = newB('Забор'); for (let x = x0; x < x1; x += 2.6) { box(x + .1, x + 2.6, .02, 2.3, z, z + .14, [T.FENCE, T.FENCE, T.SMOOTH, T.FRACT], 'concrete', { bld: B, grounded: true, rebar: true, tint: 0 }); box(x - .1, x + .1, 0, 2.45, z - .05, z + .19, [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT], 'concrete', { bld: B, grounded: true, rebar: true, tint: 0 }) } linkBuilding(B); B.mass = B.mass0 }
function lamp(x, z, s) { makePiece({ rest: [x, 4, z], half: [.12, 4, .12], mass: .9, mat: 'metal', dentK: 1.6, body: WORLD, tint: 0, mesh: () => { const pts = [], r = []; for (let i = 0; i <= 8; i++) { pts.push([0, -4 + i, 0]); r.push(.13 - i * .007) } rod(pts, r, T.SMOOTH, 7); rod([[0, 3.8, 0], [0, 4.3, s * .5], [0, 4.45, s * 1.6]], .04, T.STEEL, 5); gridBox(-.14, .14, 4.36, 4.5, s * 1.9 - .4, s * 1.9 + .4, 1, 1, 2, T.HSTEEL) } }) }

function farCity() { const put = (x, z, w, h, d, t) => { const p = makePiece({ rest: [x, h / 2, z], half: [w / 2, h / 2, d / 2], mass: 1, mat: 'metal', body: WORLD, tint: t, keep: true, mesh: () => { gridBox(-w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2, 1, 1, 1, T.FAR) } }); gridDel(p) };
  let s = 5; const r = () => hash1(s += 1.37); for (let ring = 0; ring < 3; ring++) { const R = 118 + ring * 62, n = 17 + ring * 6; for (let i = 0; i < n; i++) { const a = (i + r() * .5) / n * 6.283, tall = r() > .6, w = tall ? 19.2 : 25.6 + BAY * Math.floor(r() * 9), h = (tall ? 9 + Math.floor(r() * 8) : 5) * FH, d = 12.8, q = v => Math.round(v / BAY) * BAY, fl = r() > .5; put(q(Math.cos(a) * R), q(Math.sin(a) * R * .95), fl ? d : w, h, fl ? w : d, Math.floor(r() * 4)) } } }

function ballast() { const p = makePiece({ rest: [0, .175, ZR], half: [64, .17, 2.6], mass: 1, mat: 'metal', body: WORLD, keep: true, mesh: () => { const y = .175, X = 64, a = 1.8, b = 2.6; quad([-X, y, a], [X, y, a], [X, y, -a], [-X, y, -a], T.BALLAST); quad([-X, -y, b], [X, -y, b], [X, y, a], [-X, y, a], T.BALLAST); quad([X, -y, -b], [-X, -y, -b], [-X, y, -a], [X, y, -a], T.BALLAST) } }); gridDel(p) }

function buildTown() {
  ballast(); farCity();
  house({ name: 'Панельная пятиэтажка', x0: -12.8, z0: -6.4, nx: 8, nz: 3, floors: 5, tint: 1, balc: true });
  house({ name: 'Девятиэтажка', x0: 22.4, z0: -12.8, nx: 5, nz: 4, floors: 9, tint: 2, balc: true });
  house({ name: 'Кирпичный дом', x0: -35.2, z0: -19.2, nx: 7, nz: 3, floors: 4, tint: 3, brick: true, swap: true });
  house({ name: 'Дальняя пятиэтажка', x0: -12.8, z0: -35.2, nx: 8, nz: 3, floors: 5, tint: 0 });
  chimney(-30, -36); garages(22, -34, 6); fence(-50, 50, 20); rail(0); wagon(-27, .2); wagon(-13.4, .7); wagon(34, .45);
  for (let i = 0; i < 7; i++) lamp(-42 + i * 14, 8.6, 1);
  const cs = [[-9, 6.6, 0], [-3.5, 6.7, 3.1], [3, 6.6, .03], [9, 6.6, 3.15], [15.5, 6.7, 0], [-20, 11.5, 0], [6, 15.2, 3.14], [30, 11.4, 0], [19, -20, 1.57], [19, -8, 1.6], [-18.5, -4, 1.55], [-18.6, -12, 1.6], [-5, -20, 0], [5, -20.2, 3.1], [44, 15.3, 3.14]]; cs.forEach((c, i) => car(c[0], c[1], c[2] + rnd(-.04, .04), i / cs.length));
  for (const t of [[-16, 4], [-6, 4.6], [6.6, 4.8], [14.6, 1], [17, -14], [-16.6, -18], [-8, -14], [0, -13], [8, -14.6], [-22, 5], [43, 2], [43, -8], [-41, 2], [-41, -10], [-38, 9.4], [14, -26], [16, -38], [-24, -28], [20, 5.5]]) tree(t[0] + rnd(-.5, .5), t[1] + rnd(-.4, .4), rnd(7.5, 11)) }

// карта земли: R асфальт, G грязь, B разметка/плитка
function paintGround() { const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), S = 1024 / 220, R = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect((x0 + 110) * S, (z0 + 110) * S, (x1 - x0) * S, (z1 - z0) * S) };
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.globalAlpha = .5; for (let i = 0; i < 260; i++) { const x = hash1(i) * 1024, y = hash1(i + 400) * 1024, r = 5 + hash1(i + 800) * 34, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(0,255,0,.8)'); q.addColorStop(1, 'rgba(0,255,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r) } g.globalAlpha = 1;
  const A = '#f00', P = '#f0f'; R(-110, 9.6, 110, 17.4, A); R(-110, 8, 110, 9.4, P); R(-110, 17.7, 110, 18.9, P); R(-13, 5.4, 18, 8, A); R(17.2, -110, 20.8, 10, A); R(-20.4, -110, -17, 10, A); R(-20, -22, 20, -18.6, A); R(20.8, -28.2, 43, -23, A);
  R(-13.6, -7.4, 13.6, -6.4, P); R(-13.6, 3.2, 13.6, 4.2, P); R(21.6, -13.8, 39.2, 1, P); R(-36, -20, -24.8, 4, P); R(-13.6, -36.2, 13.6, -24.8, P); for (let x = -110; x < 110; x += 6) R(x, 13.35, x + 3, 13.55, '#ff8000'); return c }
// B=128 с R=255,G=128 — разметка

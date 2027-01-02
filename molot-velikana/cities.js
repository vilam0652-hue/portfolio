// Пять городов. Дороги, реки, застройка и задания
const H = (name, x0, z0, nx, nz, floors, tint, o = {}) => add('house', { name, x0, z0, nx, nz, floors, tint, ...o });
const F_ = (name, x0, z0, nx, nz, floors, gt = 0, o = {}) =>
  add('frame', { name, x0, z0, nx, nz, floors, gt, glass: true, ...o });
const small = (name, f) => {
  const B = newB(name);
  CUR = B;
  f(B);
  CUR = null;
  linkBuilding(B);
  return B;
};
const SM = () => [T.SMOOTH, T.SMOOTH, T.SMOOTH, T.FRACT];
function gas(x, z) {
  small('Заправка', (B) => {
    const e = { bld: B, rebar: true };
    for (const a of [2, 12])
      for (const b of [2, 7])
        box(x + a - 0.2, x + a + 0.2, 0, 4.6, z + b - 0.2, z + b + 0.2, SM(), 'concrete', { ...e, grounded: true });
    for (const a of [0, 7])
      box(x + a, x + a + 7, 4.6, 5, z, z + 9, [T.ROOF, T.WHITE, T.SIGN, T.FRACT], 'concrete', { ...e, slab: true, tint: 0.15 });
  });
  for (const a of [4, 10]) for (const b of [3.4, 5.8]) pump(x + a, z + b);
}
function roadBridge(name, r) {
  small(name, (B) => {
    B.capK = 1.6;
    bridge(B, r.c - r.w / 2 - (r.sw || 0) * 0.7, r.c + r.w / 2 + (r.sw || 0) * 0.7, 0.04, true);
  });
}
// портовый кран-перегружатель
function gantry(cx, cz) {
  small('Портовый кран', (B) => {
    B.floors = 4;
    B.floorH = 6;
    B.lim = 60;
    const e = { mat: 'metal', body: WORLD, bld: B, tint: 0.9 };
    for (let k = 0; k < 4; k++) {
      for (const a of [-7, 7])
        for (const b of [-7, 7])
          makePiece({
            ...e,
            grounded: !k,
            rest: [cx + a, 3 + k * 6, cz + b],
            half: [0.55, 3, 0.55],
            mass: 3,
            mesh: () => gridBox(-0.55, 0.55, -3, 3, -0.55, 0.55, 2, 4, 2, T.CRANE),
          });
      if (k === 1 || k === 3) {
        for (const a of [-7, 7])
          makePiece({
            ...e,
            rest: [cx + a, k * 6 + 5.4, cz],
            half: [0.4, 0.5, 6.5],
            mass: 3,
            mesh: () => gridBox(-0.4, 0.4, -0.5, 0.5, -6.5, 6.5, 1, 2, 8, T.CRANE),
          });
        for (const b of [-7, 7])
          makePiece({
            ...e,
            rest: [cx, k * 6 + 5.4, cz + b],
            half: [6.5, 0.5, 0.4],
            mass: 3,
            mesh: () => gridBox(-6.5, 6.5, -0.5, 0.5, -0.4, 0.4, 8, 2, 1, T.CRANE),
          });
      }
    }
    for (let i = 0; i < 9; i++)
      makePiece({
        ...e,
        rest: [cx - 16 + i * 6, 25.1, cz],
        half: [3, 1.1, 1.2],
        mass: 1.5,
        mesh: () => lattice(0, 6, 2.2, T.CRANE, 0.13),
      });
    for (const a of [-7, 7])
      makePiece({
        ...e,
        rest: [cx + a, 23.95, cz],
        half: [0.8, 0.25, 7.4],
        mass: 2,
        mesh: () => gridBox(-0.5, 0.5, -0.2, 0.2, -7.4, 7.4, 1, 1, 8, T.CRANE),
      });
    makePiece({
      ...e,
      rest: [cx - 13, 27.6, cz],
      half: [3, 1.5, 1.6],
      mass: 9,
      tint: 0.1,
      mesh: () => gridBox(-3, 3, -1.5, 1.5, -1.6, 1.6, 4, 2, 2, T.CORR),
    });
    makePiece({
      ...e,
      rest: [cx + 14, 23.2, cz],
      half: [1.2, 0.9, 1.1],
      mass: 1,
      mesh: () => {
        gridBox(-1.2, 1.2, -0.9, 0.3, -1.1, 1.1, 2, 2, 2, T.CARGLASS);
        gridBox(-1.2, 1.2, 0.3, 0.9, -1.1, 1.1, 2, 1, 2, T.CRANE);
      },
    });
  });
}
function ship(cx, z0, n) {
  small('Контейнеровоз', (B) => {
    const L = 11,
      W = 8.5;
    for (let i = 0; i < n; i++) {
      const bow = i === 0,
        st = i === n - 1;
      makePiece({
        rest: [cx, 0.8, z0 + i * L + L / 2],
        half: [W, 3.6, L / 2],
        mass: 60,
        mat: 'metal',
        body: WORLD,
        bld: B,
        grounded: true,
        gy: -3,
        dentK: 1.5,
        tint: 0.5,
        mesh: () => {
          const P = [],
            N = 8;
          for (let k = 0; k <= N; k++) {
            const t = k / N,
              w = W * (bow ? Math.sqrt(Math.min(1, t * 1.15 + 0.02)) : 1),
              y = bow ? 1.6 * (1 - t) ** 2 : 0,
              z = -L / 2 + L * t;
            P.push([
              [w * 0.55, -3.6, z],
              [w * 0.9, -2, z],
              [w, 0.4, z],
              [w, 3.6 + y, z],
              [w * 0.97, 3.6 + y, z],
              [w * 0.97, 2.9 + y, z],
              [0, 2.9 + y, z],
              [-w * 0.97, 2.9 + y, z],
              [-w * 0.97, 3.6 + y, z],
              [-w, 3.6 + y, z],
              [-w, 0.4, z],
              [-w * 0.9, -2, z],
              [-w * 0.55, -3.6, z],
            ]);
          }
          for (let k = 0; k < N; k++)
            for (let j = 0; j < 12; j++)
              quad(P[k][j], P[k][j + 1], P[k + 1][j + 1], P[k + 1][j], j > 4 && j < 7 ? T.HULL : T.HULL);
          if (st) {
            const R = P[N];
            for (let j = 1; j < 11; j++) tri(R[0], R[j], R[j + 1], T.HULL);
          }
        },
      });
    }
    for (let k = 0; k < 4; k++)
      makePiece({
        rest: [cx, 5.1 + k * 2.8, z0 + (n - 1) * L + 3],
        half: [7 - k * 0.4, 1.4, 4],
        mass: 12,
        mat: 'metal',
        body: WORLD,
        bld: B,
        tint: 0,
        mesh: () => {
          const w = 7 - k * 0.4;
          gridBox(-w, w, -1.4, 1.4, -4, 4, 8, 3, 5, T.RIM);
          for (const s of [-4.03, 4.01])
            for (let i = 0; i < 7; i++)
              gridBox(
                -w + 0.8 + (i * (w - 0.5)) / 3.4,
                -w + 1.9 + (i * (w - 0.5)) / 3.4,
                -0.2,
                0.7,
                s,
                s + 0.02,
                1,
                1,
                1,
                T.CARGLASS,
              );
          gridBox(-w - 0.3, w + 0.3, 1.3, 1.4, -4.4, 4.4, 1, 1, 1, T.STEEL);
        },
      });
    makePiece({
      rest: [cx, 17.1, z0 + (n - 1) * L + 5],
      half: [1.4, 2.2, 1.2],
      mass: 4,
      mat: 'metal',
      body: WORLD,
      bld: B,
      tint: 0.02,
      mesh: () => gridBox(-1.4, 1.4, -2.2, 2.2, -1.2, 1.2, 2, 3, 2, T.PAINT),
    });
  });
  for (let i = 1; i < n - 1; i++)
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 1 + ((i * 3 + j) % 3); k++)
        container(cx - 5.4 + j * 2.7, 5.02 + k * 2.62, z0 + i * 11 + 5.5, 1.5708, hash1(i * 5 + j * 3 + k));
}
function tank(cx, cz, R, h, t) {
  small('Нефтяной резервуар', (B) =>
    makePiece({
      rest: [cx, h / 2, cz],
      half: [R * 0.86, h / 2, R * 0.86],
      mass: 14,
      mat: 'metal',
      body: WORLD,
      bld: B,
      grounded: true,
      dentK: 2.2,
      tint: t,
      mesh: () => {
        const p = [];
        for (let i = 0; i <= 7; i++) p.push([-h / 2 + (h * i) / 7, R]);
        p.push([h / 2, R * 1.01], [h / 2 + 0.6, R * 0.5], [h / 2 + 0.9, 0.01]);
        lathe(p, 1, T.RIM, 30);
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * 2.6;
          gridBox(
            Math.cos(a) * (R + 0.4) - 0.4,
            Math.cos(a) * (R + 0.4) + 0.4,
            -h / 2 + (i * h) / 22,
            -h / 2 + (i * h) / 22 + 0.08,
            Math.sin(a) * (R + 0.4) - 0.4,
            Math.sin(a) * (R + 0.4) + 0.4,
            1,
            1,
            1,
            T.STEEL,
          );
        }
      },
    }),
  );
}
function yard(x0, z0, nx, nz, hmax, seed, rot) {
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const n = Math.floor(hash1(seed + i * 3.1 + j * 7.7) * (hmax + 1));
      for (let k = 0; k < n; k++)
        container(
          x0 + (rot ? j * 2.75 : i * 6.6),
          1.31 + k * 2.62,
          z0 + (rot ? i * 6.6 : j * 2.75),
          rot ? 1.5708 : 0,
          hash1(seed + i * 1.7 + j * 5.3 + k * 9.1),
        );
    }
}
function spire(x, z, y, R, B) {
  makePiece({
    rest: [x, y + 5, z],
    half: [R * 0.7, 5, R * 0.7],
    mass: 5,
    mat: 'metal',
    body: WORLD,
    bld: B,
    tint: 0,
    mesh: () => {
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
      lathe(
        [
          [7, 0.01],
          [7.1, 0.28],
          [7.5, 0.28],
          [7.6, 0.01],
        ],
        1,
        T.RIM,
        8,
      );
    },
  });
}
function obelisk(x, z) {
  small('Монумент', (B) => {
    B.floors = 5;
    B.floorH = 3;
    const e = { bld: B, rebar: true, tint: 0 },
      S = [T.STONE, T.STONE, T.STONE, T.FRACT];
    box(x - 3, x + 3, 0, 0.8, z - 3, z + 3, S, 'concrete', { ...e, grounded: true });
    box(x - 1.7, x + 1.7, 0.8, 2.6, z - 1.7, z + 1.7, S, 'concrete', e);
    for (let k = 0; k < 5; k++) {
      const w = 1 - k * 0.13;
      box(x - w, x + w, 2.6 + k * 2.9, 5.5 + k * 2.9, z - w, z + w, S, 'concrete', e);
    }
  });
}

const CITIES = [
  {
    id: 'spal',
    name: 'Спальный район',
    sub: 'Панельки, река и железная дорога',
    half: 190,
    start: [3.5, 19, -0.05, -0.36],
    env: 0,
    zr: 24,
    rv: { a: 68, b: 98 },
    train: 'box',
    sky: [0, 1, 2, 3],
    dirt: [
      [-66, -5, 22],
      [-52, -8, 14],
      [-58, 6, 10],
      [-60, -24, 16],
    ],
    roads: [
      { ax: 'x', c: 13.4, w: 8.8, a: -320, b: 320, sw: 2, mk: 1, traffic: 1, lamps: 28, trees: 0 },
      { ax: 'x', c: 47.5, w: 8.4, a: -320, b: 62, sw: 2, mk: 1, traffic: 1, lamps: 30, trees: 13 },
      { ax: 'x', c: -46.5, w: 8.4, a: -320, b: 62, sw: 2, mk: 1, traffic: 1, lamps: 30, trees: 13 },
      { ax: 'z', c: 53.4, w: 7.4, a: -320, b: 320, sw: 2, mk: 1, traffic: 1, lamps: 32, trees: 14 },
      { ax: 'z', c: -96, w: 8.4, a: -320, b: 320, sw: 2, mk: 1, traffic: 1, lamps: 32, trees: 13 },
      { ax: 'x', c: -116, w: 8.4, a: -320, b: 62, sw: 2, mk: 1, traffic: 1, lamps: 34, trees: 13 },
      { ax: 'x', c: 112, w: 8.4, a: -320, b: 62, sw: 2, mk: 1, traffic: 1, lamps: 34, trees: 13 },
      { ax: 'z', c: 146, w: 8.4, a: -320, b: 320, sw: 2, mk: 1, traffic: 1, lamps: 36, trees: 14 },
      { ax: 'z', c: 18.6, w: 4, a: -42.4, b: 9.2, sw: 0 },
      { ax: 'z', c: -18.6, w: 4, a: -42.4, b: 9.2, sw: 0 },
      { ax: 'x', c: -20.4, w: 4.2, a: -16.8, b: 16.8, sw: 0 },
      { ax: 'x', c: 6, w: 2.4, a: -13, b: 17, sw: 0 },
      { ax: 'x', c: 67.5, w: 4, a: -92, b: -6, sw: 0 },
    ],
    asphalt: [
      [20.8, -28.2, 43, -23],
      [17, 29, 37, 43.4],
      [-91.8, -23, -44, -19.6],
      [98, -30, 107, 12],
    ],
    pave: [
      [22, -14, 40, 3],
      [4, 52, 37, 76],
      [-34, 30, -17, 43.3],
      [-10, -17, 10, -9],
    ],
    build() {
      H('Панельная пятиэтажка', -12.8, -6.4, 8, 3, 5, 1, { balc: true, porch: [2, 6] });
      H('Девятиэтажка', 22.4, -12.8, 5, 4, 9, 2, { balc: true, porch: [2] });
      H('Кирпичный дом', -35.2, -19.2, 7, 3, 4, 3, { brick: true, swap: true, porch: [1, 5] });
      H('Серая пятиэтажка', -12.8, -35.2, 8, 3, 5, 0, { porch: [1, 5] });
      add('ring', { name: 'Кирпичная труба', cx: -30, cz: -36 });
      garages(22, -34, 6);
      H('Высотка', -6.4, -73.6, 5, 4, 13, 5, { balc: true, porch: [2] });
      H('Розовый дом', -57.6, -67.2, 9, 3, 5, 4, { balc: true, porch: [1, 4, 7] });
      F_('Стеклянный офис', 22.4, -76.8, 4, 3, 8);
      add('factory', { name: 'Цех завода', x0: -80, z0: -38.4, nb: 4 });
      add('frame', { name: 'Стройка', x0: -76.8, z0: -12.8, nx: 3, nz: 2, floors: 5, bare: true, FH2: 3.2 });
      add('crane', { name: 'Башенный кран', cx: -50, cz: -7, segs: 10, dir: -1 });
      H('Школа', 6.4, 60.8, 9, 4, 3, 5, { brick: true, porch: [4] });
      [
        [-83.2, 54.4],
        [-67.2, 54.4],
        [-51.2, 54.4],
        [-35.2, 54.4],
        [-19.2, 54.4],
        [-83.2, 73.6],
        [-67.2, 73.6],
        [-51.2, 73.6],
        [-35.2, 73.6],
        [-19.2, 73.6],
      ].forEach(
        ([x, z], i) =>
          (H('Частный дом', x, z, 3, 2, i % 3 === 1 ? 2 : 1, i % 2 ? i : 3, {
            brick: true,
            skin: i % 2 ? T.SIDING : 0,
            gable: true,
            porch: [1],
            ac: 0,
          }).minor = true),
      );
      F_('Магазин', -32, 32, 2, 1, 1);
      gas(20, 31);
      add('waterTower', { name: 'Водонапорная башня', cx: -60, cz: 36 });
      add('factory', { name: 'Склад за рекой', x0: 108.8, z0: -25.6, nb: 4 });
      H('Дом у реки', 105.6, 38.4, 6, 3, 5, 2, { balc: true, porch: [1, 4] });
      const P = { fl: [5, 5, 9, 9, 5], tint: [0, 1, 2, 4, 5], nx: [7, 10] };
      for (const r of [
        [-185, -108, -104, -52],
        [-185, -40, -104, 6],
        [-185, 54, -104, 106],
        [-88, -186, 44, -126],
        [-185, -186, -104, -126],
        [-88, 122, 44, 186],
        [-185, 122, -104, 186],
        [104, -110, 140, -34],
        [104, 60, 140, 180],
        [156, -120, 200, 180],
        [-88, 84, 44, 106],
        [-88, -110, 44, -82],
      ])
        micro(r, P, r[0] + r[1]);
      roadBridge('Мост', this.roads[0]);
      fence(-88, 48, 20.3);
      rail(0);
      wagon(108, 0.45);
      for (let i = 0; i < 4; i++) pipe(-55 + (i % 2) * 0.2, 3 + i * 1.25, 0.03);
      for (let i = 0; i < 3; i++) pipe(-47, -24 + i * 1.3, 1.6);
      park(-10, 6, 5, 'x', 1);
      park(18.8, -36, 7, 'z', 2);
      park(-18.8, -30, 6, 'z', 3);
      park(-12, -20.4, 5, 'x', 4);
      park(-80, 67.5, 10, 'x', 8);
      vehicle('truck', -60, -21, 0, 0.35);
      vehicle('truck', -45.5, -30, 1.57, 0.1);
      vehicle('truck', 103, -8, 1.57, 0.5);
      bench(-8, 4.5, 0);
      bench(8, 4.5, 0);
      bench(-3, -10, 0.3);
      bench(8, -11, 2.8);
      bin(14.5, -15, 0.1);
      bin(16, -15, 0);
      bin(-22.4, 1, 1.5);
      kiosk(12.5, 6.6, 3.14, 0.1);
      kiosk(-24.5, 6.2, 0, 0.55);
      kiosk(44, 39.5, 0, 0.8);
      busStop(-37, 7.8, 0);
      busStop(24, 53.4, 3.14);
      billboard(46, 5.5, 0.3, 0.35);
      billboard(-45, 40, -0.2, 0.75);
      swing(0, -13.5, 0.2);
      slide(4.6, -13, 2.6);
      swing(20, 79, 0);
    },
    green: {
      n: 290,
      bush: 130,
      mix: [
        ['fir', 0.2],
        ['birch', 0.25],
        ['linden', 0.25],
        ['maple', 0.3],
      ],
    },
    far: [30, 70, [9, 17, 0.45]],
    levels: [
      { t: 'Первый удар', d: 'Снесите Панельную пятиэтажку', goal: { k: 'destroy', n: ['Панельная пятиэтажка'] }, time: 220 },
      {
        t: 'Аккуратнее, школа!',
        d: 'Снесите Кирпичный дом и трубу, но не заденьте Серую пятиэтажку',
        goal: { k: 'destroy', n: ['Кирпичный дом', 'Кирпичная труба'] },
        protect: ['Серая пятиэтажка'],
        time: 260,
        tt: 'Точная работа',
      },
      {
        t: 'Перекур на стройке',
        d: 'Уроните башенный кран и развалите стройку',
        goal: { k: 'destroy', n: ['Башенный кран', 'Стройка'] },
        time: 200,
      },
      { t: 'Автохлам', d: 'Раздавите или разбейте 12 машин', goal: { k: 'cars', n: 12 }, time: 180 },
      { t: 'Десять замахов', d: 'Уроните Высотку, у вас 10 ударов', goal: { k: 'destroy', n: ['Высотка'] }, hits: 10 },
      { t: 'Крушение поезда', d: 'Пустите поезд под откос и обрушьте мост', goal: { k: 'train', n: ['Мост'] }, time: 260 },
    ],
  },

  {
    id: 'city',
    name: 'Деловой центр',
    sub: 'Стеклянные небоскрёбы и проспекты',
    half: 180,
    start: [-3, 34, 0, -0.02],
    env: 0,
    zr: 1e6,
    rv: { a: 122, b: 158, q: 1 },
    sky: [4, 5, 6, 0],
    roads: [
      { ax: 'x', c: 0, w: 15, a: -320, b: 320, sw: 5, mk: 1, traffic: 1, lamps: 22, trees: 11 },
      { ax: 'z', c: 0, w: 15, a: -320, b: 320, sw: 5, mk: 1, traffic: 1, lamps: 22, trees: 11 },
      ...[-64, 64, -128, 128].flatMap((c) => [
        {
          ax: 'x',
          c,
          w: 11.6,
          a: -320,
          b: Math.abs(c) === 64 && c < 0 ? 320 : 116,
          sw: 4,
          mk: 1,
          traffic: 1,
          lamps: 26,
          trees: 12,
        },
      ]),
      ...[-64, 64, -128].map((c) => ({ ax: 'z', c, w: 11.6, a: -320, b: 320, sw: 4, mk: 1, traffic: 1, lamps: 26, trees: 12 })),
      { ax: 'z', c: 112, w: 8.4, a: -320, b: 320, sw: 3, mk: 1, lamps: 24, trees: 11 },
    ],
    pave: [
      [-51, -51, 51, 51],
      [-51, 14, -14, 51],
      [71, -120, 106, 120],
    ],
    build() {
      F_('Башня «Кристалл»', -44.8, -41.6, 3, 3, 24, 0);
      F_('Башня «Бронза»', 22.4, -44.8, 3, 3, 19, 0.1);
      H('Бизнес-центр', -44.8, 19.2, 8, 5, 12, 0, { skin: T.STONE, porch: [3, 5], ac: 0 });
      F_('Торговая галерея', 19.2, 22.4, 4, 3, 3, 0.3);
      F_('Медиацентр', -48, -115.2, 5, 4, 7, 0.2);
      F_('Башня «Изумруд»', 22.4, -115.2, 3, 4, 21, 0.2);
      H('Гранд-отель', 73.6, -44.8, 9, 5, 15, 1, { skin: T.STONE, swap: true, porch: [4], ac: 0 });
      F_('Башня «Графит»', 73.6, 22.4, 4, 3, 17, 0.3);
      H('Дом на проспекте', -115.2, -41.6, 9, 5, 9, 2, { skin: T.STONE, porch: [2, 6], ac: 0 });
      F_('Башня «Волна»', -108.8, 22.4, 3, 3, 22, 0);
      add('frame', { name: 'Недострой', x0: 25.6, z0: 80, nx: 3, nz: 3, floors: 9, bare: true, FH2: 3.4 });
      add('crane', { name: 'Кран у недостроя', cx: 50.5, cz: 89, segs: 13, dir: -1 });
      F_('Банк', -48, 80, 5, 3, 6, 0.3);
      H('Апартаменты', -115.2, 80, 10, 5, 13, 0, { skin: T.STONE, balc: true, porch: [3, 7] });
      F_('Башня «Север»', -112, -118.4, 4, 3, 15, 0.1);
      F_('Набережная 7', 73.6, -115.2, 4, 4, 11, 0);
      F_('Набережная 9', 76.8, 83.2, 3, 4, 14, 0.1);
      for (const [x, z] of [
        [-180, -112],
        [-180, -44],
        [-180, 20],
        [-180, 84],
        [-44, -186],
        [22, -186],
        [-112, -186],
        [74, -186],
        [-44, 140],
        [22, 140],
        [-112, 140],
        [74, 140],
        [166, -112],
        [166, -44],
        [166, 20],
        [166, 84],
      ]) {
        const k = hash1(x * 0.37 + z * 0.11),
          q = (v) => Math.round(v / 3.2) * 3.2;
        if (k > 0.4)
          F_('Офисная башня', q(x), q(z), 4, 3 + (k > 0.7), 9 + Math.floor(k * 14), Math.floor((k * 40) % 4) / 10).minor = true;
        else
          H('Доходный дом', q(x), q(z), 10, 5, 8 + Math.floor(k * 16), Math.floor(k * 30) % 3, {
            skin: T.STONE,
            porch: [3],
            ac: 0,
          }).minor = true;
      }
      for (const i of [0, 2]) roadBridge('Мост', this.roads.filter((r) => r.ax === 'x' && r.b === 320)[i / 2]);
      obelisk(-32, 14.6);
      for (const x of [-30, -20, 20]) bench(x, 13.6, 0);
      busStop(-24, 11, 0);
      busStop(26, -11, 3.14);
      kiosk(-12.4, 48, 1.57, 0.3);
      billboard(-54, 14.5, 0.6, 0.4);
      billboard(54, -14.5, -2.6, 0.8);
      vehicle('truck', 40, 74.5, 0, 0.3);
    },
    green: {
      n: 190,
      bush: 110,
      h: 7,
      mix: [
        ['linden', 0.6],
        ['maple', 0.4],
      ],
    },
    far: [70, 80, [16, 42, 0.6]],
    levels: [
      { t: 'Доступ к небу', d: 'Снесите Торговую галерею', goal: { k: 'destroy', n: ['Торговая галерея'] }, time: 160 },
      { t: 'Кристалл', d: 'Подрубите 24-этажную башню «Кристалл»', goal: { k: 'destroy', n: ['Башня «Кристалл»'] }, time: 280 },
      { t: 'Час пик', d: 'Разбейте 15 машин на проспекте', goal: { k: 'cars', n: 15 }, time: 160 },
      {
        t: 'Соседей не трогать',
        d: 'Снесите башню «Бронза», сохраните Торговую галерею',
        goal: { k: 'destroy', n: ['Башня «Бронза»'] },
        protect: ['Торговая галерея'],
        hits: 16,
      },
      {
        t: 'Домино',
        d: 'Разрушьте Бизнес-центр, ни разу его не ударив. Уроните на него что-нибудь',
        goal: { k: 'domino', n: ['Бизнес-центр'] },
        time: 390,
      },
      { t: 'Двадцать тысяч тонн', d: 'Обрушьте 20 000 тонн бетона и стекла', goal: { k: 'tons', n: 20000 }, time: 450 },
    ],
  },

  {
    id: 'old',
    name: 'Старый город',
    sub: 'Черепица, брусчатка и канал',
    half: 150,
    start: [2, 32, 0, -0.3],
    env: 1,
    zr: 1e6,
    rv: { a: 60, b: 76, q: 1 },
    style: 1,
    oldLamps: 1,
    sky: [7, 8, 9],
    cars: ['hatch', 'sedan', 'hatch', 'van', 'suv'],
    roads: [
      { ax: 'x', c: 22, w: 8, a: -320, b: 320, sw: 2.6, traffic: 1, lamps: 15, tram: 0 },
      { ax: 'x', c: -42, w: 7, a: -320, b: 320, sw: 2.2, traffic: 1, lamps: 16 },
      { ax: 'x', c: 74, w: 7, a: -320, b: 54, sw: 2.2, traffic: 1, lamps: 16 },
      { ax: 'x', c: -92, w: 7, a: -320, b: 320, sw: 2.2, traffic: 1, lamps: 18 },
      { ax: 'x', c: 122, w: 7, a: -320, b: 54, sw: 2.2, lamps: 18 },
      { ax: 'z', c: -36, w: 7, a: -320, b: 320, sw: 2.2, traffic: 1, lamps: 16 },
      { ax: 'z', c: -88, w: 7, a: -320, b: 320, sw: 2.2, traffic: 1, lamps: 16 },
      { ax: 'z', c: 50, w: 6.6, a: -320, b: 320, sw: 2.2, traffic: 1, lamps: 15, trees: 9 },
      { ax: 'z', c: 86, w: 6.6, a: -320, b: 320, sw: 2.2, traffic: 1, lamps: 15, trees: 9 },
    ],
    pave: [[-30, -36, 44, 16]],
    build() {
      const st = (n, x, z, nx, fl, t, sw, o = {}) =>
        H(n, x, z, nx, 3, fl, t, {
          brick: true,
          skin: T.STUCCO,
          gable: true,
          swap: sw,
          roofT: 0,
          ac: 0,
          porch: [Math.floor(nx / 2)],
          nopad: true,
          ...o,
        });
      H('Ратуша', -6.4, -28.8, 7, 4, 4, 1, {
        brick: true,
        skin: T.STUCCO,
        gable: true,
        roofT: 1,
        ac: 0,
        porch: [2, 4],
        nopad: true,
      });
      add('house', {
        name: 'Часовая башня',
        x0: 16,
        z0: -28.8,
        nx: 2,
        nz: 2,
        floors: 9,
        tint: 6,
        brick: true,
        skin: T.STUCCO,
        ac: 0,
        nopad: true,
        spire: true,
      });
      obelisk(4, 4);
      st('Аптека', -25.6, -28.8, 5, 4, 3, 1);
      st('Дом с эркером', 32, -28.8, 6, 4, 2, 1);
      const block = (x0, z0, x1, z1, sd) => {
        let k = 0;
        const h = () => hash1(sd * 3.7 + k++ * 1.93),
          q = (v) => Math.round(v / 3.2) * 3.2;
        for (const zz of [q(z0), q(z1 - 9.6)])
          for (let x = q(x0); x < x1 - 9.5; ) {
            let n = 4 + Math.floor(h() * 3);
            n = Math.min(n, Math.floor((x1 - x + 0.1) / 3.2));
            if (n < 3) break;
            st('Доходный дом', x, zz, n, 3 + Math.floor(h() * 2.6), Math.floor(h() * 7)).minor = true;
            x += n * 3.2;
          }
        if (z1 - z0 > 34)
          for (const xx of [q(x0), q(x1 - 9.6)]) {
            const n = Math.floor((z1 - z0 - 19.2 - 1) / 3.2);
            if (n >= 3)
              st('Флигель', xx, q(z0) + 9.6, Math.min(8, n), 3 + Math.floor(h() * 2), Math.floor(h() * 7), 1).minor = true;
          }
      };
      block(-30, 29.5, 43, 67.5, 1);
      block(-81.5, 29.5, -42.5, 67.5, 2);
      block(-81.5, -35.5, -42.5, 13, 3);
      block(-30, -85.5, 43.5, -48.5, 4);
      block(-81.5, -85.5, -42.5, -48.5, 5);
      block(92.5, -35, 130, 13, 6);
      block(92.5, 29, 130, 68, 7);
      block(92.5, -85.5, 130, -48.5, 8);
      block(-30, 80.5, 43, 115, 9);
      block(-81.5, 80.5, -42.5, 115, 10);
      block(-140, -35, -94.5, 13, 11);
      block(-140, 29.5, -94.5, 67.5, 12);
      block(-140, -85.5, -94.5, -48.5, 13);
      block(-30, -138, 43, -99, 14);
      block(-81.5, -138, -42.5, -99, 15);
      block(92.5, 80, 130, 115, 16);
      block(-140, 80.5, -94.5, 115, 17);
      for (const r of this.roads) if (r.ax === 'x' && r.b === 320) roadBridge('Каменный мост', r);
      for (const [x, z] of [
        [-6, 10],
        [14, 10],
        [-16, -2],
        [24, -2],
      ])
        bench(x, z, x > 4 ? -1.57 : 1.57);
      kiosk(-22, 11.5, 0, 0.1);
      kiosk(36, 11.5, 0, 0.55);
      swing(-14, 8, 0.4);
    },
    green: {
      n: 120,
      bush: 60,
      h: 6,
      mix: [
        ['linden', 0.5],
        ['maple', 0.5],
      ],
    },
    far: [80, 120, [6, 9, 0.1]],
    levels: [
      { t: 'Полночь на башне', d: 'Уроните Часовую башню', goal: { k: 'destroy', n: ['Часовая башня'] }, time: 160 },
      {
        t: 'Тихие соседи',
        d: 'Снесите Аптеку, не задев Ратушу',
        goal: { k: 'destroy', n: ['Аптека'] },
        protect: ['Ратуша'],
        time: 200,
      },
      {
        t: 'Ледоход',
        d: 'Обрушьте три каменных моста',
        goal: { k: 'named', n: ['Каменный мост'], c: 3 },
        time: 300,
        tt: 'Разводные мосты',
      },
      { t: 'Генеральный план', d: 'Снесите 5 любых зданий', goal: { k: 'count', n: 5 }, time: 360 },
      {
        t: 'Один удар — одна пятая',
        d: 'Снесите Дом с эркером за 7 ударов',
        goal: { k: 'destroy', n: ['Дом с эркером'] },
        hits: 7,
        tt: 'Семь ударов',
      },
    ],
  },

  {
    id: 'port',
    name: 'Порт',
    sub: 'Море, краны и горы контейнеров под дождём',
    half: 170,
    start: [28, 24, 0.5, -0.22],
    env: 3,
    zr: -46,
    rv: { a: 62, b: 1400, q: 1 },
    train: 'flat',
    wet: 1,
    sky: [0, 5, 3],
    roads: [
      { ax: 'x', c: 0, w: 9, a: -320, b: 40, sw: 1.6, mk: 1, traffic: 1, lamps: 28 },
      { ax: 'z', c: 34, w: 9, a: -320, b: 320, sw: 0, mk: 1, traffic: 1, lamps: 28 },
      { ax: 'z', c: -78, w: 9, a: -320, b: 320, sw: 2, mk: 1, traffic: 1, lamps: 30, trees: 16 },
      { ax: 'x', c: 78, w: 8.4, a: -320, b: 40, sw: 1.6, mk: 1, traffic: 1, lamps: 30 },
      { ax: 'x', c: -92, w: 8.4, a: -320, b: 40, sw: 1.6, mk: 1, traffic: 1, lamps: 30 },
    ],
    asphalt: [
      [-72, -88, 62, 74],
      [30, -320, 62, 320],
    ],
    cars: ['truck', 'van', 'truck', 'suv', 'sedan', 'truck'],
    build() {
      gantry(50, -18);
      gantry(50, 22);
      gantry(50, 60);
      ship(75, -36, 9);
      yard(-10, 10, 5, 7, 4, 3);
      yard(-10, 38, 5, 9, 4, 11);
      yard(-10, -34, 5, 8, 3, 23);
      yard(-66, 10, 4, 7, 3, 31);
      add('factory', { name: 'Склад № 1', x0: -64, z0: -25.6, nb: 5 });
      add('factory', { name: 'Склад № 2', x0: -67.2, z0: 41.6, nb: 5 });
      add('ring', {
        name: 'Силос',
        cx: -56,
        cz: 64.5,
        rows: 9,
        h: 2.4,
        N: 16,
        R0: () => 4.4,
        w: 0.4,
        ty: T.SMOOTH,
        tf: () => 0,
        lim: 12,
      });
      add('ring', {
        name: 'Силос',
        cx: -45.8,
        cz: 64.5,
        rows: 9,
        h: 2.4,
        N: 16,
        R0: () => 4.4,
        w: 0.4,
        ty: T.SMOOTH,
        tf: () => 0,
        lim: 12,
      });
      add('ring', {
        name: 'Силос',
        cx: -35.6,
        cz: 64.5,
        rows: 9,
        h: 2.4,
        N: 16,
        R0: () => 4.4,
        w: 0.4,
        ty: T.SMOOTH,
        tf: () => 0,
        lim: 12,
      });
      for (const [x, z, r] of [
        [-58, -74, 7],
        [-40, -74, 7],
        [-22, -74, 7],
        [-4, -74, 6],
        [12, -74, 6],
      ])
        tank(x, z, r, 9.5, hash1(x));
      add('ring', {
        name: 'Дымовая труба',
        cx: -100,
        cz: -30,
        rows: 22,
        h: 2.4,
        N: 12,
        R0: (k) => 2.9 - k * 0.06,
        ty: T.SMOOTH,
        tf: () => 0,
      });
      add('factory', { name: 'Цех ремонта', x0: -121.6, z0: -22.4, nb: 5 });
      H('Управление порта', -112, 9.6, 9, 4, 6, 0, { porch: [2, 6] });
      F_('Терминал', -118.4, 38.4, 4, 2, 4, 0);
      add('factory', { name: 'Холодильник', x0: -124.8, z0: 89.6, nb: 5 });
      add('waterTower', { name: 'Водонапорная башня', cx: -100, cz: 68 });
      for (const [x, z, n] of [
        [-64, 89.6, 6],
        [-19.2, 89.6, 6],
        [-64, 112, 6],
        [-19.2, 112, 6],
        [-64, -115.2, 6],
        [-19.2, -115.2, 6],
        [-124.8, -112, 5],
        [-124.8, 115.2, 5],
        [-64, -140.8, 6],
        [-19.2, -140.8, 6],
      ])
        add('factory', { name: 'Пакгауз', x0: x, z0: z, nb: n }).minor = true;
      micro([-185, -80, -132, 180], { fl: [5, 5, 9], tint: [0, 2, 1], nx: [8, 11] }, 6);
      rail(0);
      wagon(-40, 0.2, 'flat');
      wagon(-26, 0.7, 'flat');
      vehicle('truck', 20, -10, 0, 0.2);
      vehicle('truck', -30, 6.8, 3.14, 0.5);
      vehicle('truck', 27, 30, 1.57, 0.7);
      for (let i = 0; i < 5; i++) pipe(-24, -30 + i * 1.25, 0);
      billboard(-66, 6, 0.4, 0.1);
    },
    green: {
      n: 60,
      bush: 20,
      mix: [
        ['linden', 0.5],
        ['birch', 0.5],
      ],
    },
    far: [40, 40, [9, 16, 0.3]],
    levels: [
      {
        t: 'Разгрузка',
        d: 'Уроните портовый кран в море или на причал',
        goal: { k: 'named', n: ['Портовый кран'], c: 1 },
        time: 160,
      },
      { t: 'Три силоса', d: 'Снесите все силосы', goal: { k: 'named', n: ['Силос'], c: 3 }, time: 240 },
      {
        t: 'Утечка',
        d: 'Сорвите с места 5 нефтяных резервуаров',
        goal: { k: 'named', n: ['Нефтяной резервуар'], c: 5 },
        time: 160,
      },
      {
        t: 'Высокая труба',
        d: 'Уроните Дымовую трубу, не разрушив Цех ремонта',
        goal: { k: 'destroy', n: ['Дымовая труба'] },
        protect: ['Цех ремонта'],
        time: 220,
      },
      { t: 'Конец смены', d: 'Снесите 6 любых построек порта', goal: { k: 'count', n: 6 }, time: 360 },
    ],
  },

  {
    id: 'winter',
    name: 'Северный город',
    sub: 'Снег, градирни и замёрзшая река',
    half: 180,
    start: [6, 26, -0.35, -0.18],
    env: 0,
    zr: -66,
    rv: { a: 76, b: 104 },
    ice: 1,
    snow: 1,
    train: 'box',
    sky: [0, 2, 3],
    roads: [
      { ax: 'x', c: 12, w: 9, a: -320, b: 320, sw: 2.4, mk: 1, traffic: 1, lamps: 28, trees: 14 },
      { ax: 'z', c: 48, w: 8.4, a: -320, b: 320, sw: 2.2, mk: 1, traffic: 1, lamps: 30, trees: 14 },
      { ax: 'z', c: -40, w: 8.4, a: -320, b: 320, sw: 2.2, mk: 1, traffic: 1, lamps: 30, trees: 14 },
      { ax: 'x', c: 86, w: 8.4, a: -320, b: 70, sw: 2.2, mk: 1, traffic: 1, lamps: 32, trees: 14 },
      { ax: 'x', c: -98, w: 8.4, a: -320, b: 70, sw: 2.2, mk: 1, traffic: 1, lamps: 32, trees: 14 },
      { ax: 'z', c: -128, w: 8.4, a: -320, b: 320, sw: 2.2, mk: 1, traffic: 1, lamps: 34, trees: 14 },
      { ax: 'x', c: -21, w: 4, a: -35, b: 43, sw: 0 },
      { ax: 'x', c: 50, w: 4, a: -35, b: 43, sw: 0 },
    ],
    asphalt: [[-120, -58, -48, 4]],
    build() {
      H('Дом на Полярной', -25.6, -12.8, 9, 4, 9, 2, { balc: true, porch: [2, 6] });
      H('Ледяная высотка', 16, -16, 6, 5, 14, 5, { balc: true, porch: [2] });
      H('Дом геологов', -22.4, -48, 10, 3, 5, 4, { porch: [2, 7] });
      H('Кирпичная девятиэтажка', 19.2, -51.2, 6, 4, 9, 3, { brick: true, balc: true, porch: [2] });
      H('Детский сад', -19.2, 25.6, 9, 4, 2, 4, { brick: true, porch: [4], ac: 0 });
      F_('Ледовый дворец', 12.8, 25.6, 4, 3, 3, 0);
      H('Дом шахтёров', -25.6, 57.6, 9, 3, 5, 1, { balc: true, porch: [1, 6] });
      H('Панельный дом', 12.8, 57.6, 8, 3, 9, 0, { balc: true, porch: [2, 5] });
      const T1 = {
        rows: 15,
        h: 2.7,
        N: 22,
        w: 0.5,
        ty: T.SMOOTH,
        tf: () => 0,
        lim: 30,
        R0: (k) => 7.6 + 5.4 * ((k - 10.5) / 10.5) ** 2,
      };
      for (const [x, z, n] of [
        [-104, -38, 1],
        [-72, -38, 2],
        [-88, -10, 3],
      ])
        add('ring', { ...T1, name: 'Градирня № ' + n, cx: x, cz: z });
      add('ring', {
        name: 'Труба ТЭЦ',
        cx: -56,
        cz: -14,
        rows: 24,
        h: 2.4,
        N: 12,
        R0: (k) => 2.9 - k * 0.055,
        ty: T.SMOOTH,
        tf: () => 0,
      });
      add('factory', { name: 'Машинный зал ТЭЦ', x0: -115.2, z0: 25.6, nb: 5 });
      add('factory', { name: 'Котельная', x0: -76.8, z0: 25.6, nb: 4 });
      const P = { fl: [5, 9, 9, 5, 9], tint: [0, 1, 2, 4, 5], nx: [7, 10] };
      for (const r of [
        [-122, 48, -48, 80],
        [-122, 94, -48, 186],
        [-34, 94, 42, 186],
        [-34, -186, 42, -106],
        [-122, -186, -48, -106],
        [-186, -186, -136, 186],
        [108, -180, 190, -74],
        [108, -58, 190, 4],
        [108, 22, 190, 180],
      ])
        micro(r, P, r[0] * 1.3 + r[1]);
      roadBridge('Мост через реку', this.roads[0]);
      rail(0);
      garages(54.5, 22, 5);
      garages(54.5, 36, 5);
      park(-30, -21, 7, 'x', 5);
      park(14, -21, 5, 'x', 6);
      park(-30, 50, 11, 'x', 7);
      busStop(-12, 18.8, 3.14);
      kiosk(36, 18.8, 3.14, 0.55);
      bin(-30, 20, 0);
      swing(-2, -28, 0);
      slide(4, -28, 1);
      vehicle('truck', -60, 20.5, 0, 0.4);
    },
    green: {
      n: 200,
      bush: 90,
      mix: [
        ['fir', 0.5],
        ['bare', 0.5],
      ],
    },
    far: [50, 60, [9, 17, 0.5]],
    levels: [
      { t: 'Лёд тронулся', d: 'Снесите Дом геологов', goal: { k: 'destroy', n: ['Дом геологов'] }, time: 210 },
      { t: 'Градирня', d: 'Обрушьте Градирню № 2', goal: { k: 'destroy', n: ['Градирня № 2'] }, time: 210 },
      {
        t: 'Тепло не нужно',
        d: 'Уроните все три градирни и трубу ТЭЦ',
        goal: { k: 'destroy', n: ['Градирня № 1', 'Градирня № 2', 'Градирня № 3', 'Труба ТЭЦ'] },
        time: 390,
      },
      {
        t: 'Сад должен жить',
        d: 'Снесите Дом на Полярной, не задев Детский сад',
        goal: { k: 'destroy', n: ['Дом на Полярной'] },
        protect: ['Детский сад'],
        time: 280,
      },
      { t: 'Великая высота', d: 'Уроните Ледяную высотку за 9 ударов', goal: { k: 'destroy', n: ['Ледяная высотка'] }, hits: 9 },
    ],
  },
];

function loadCity(C) {
  CITY = C;
  ZR = C.zr;
  RV = C.rv;
  ICE = !!C.ice;
  RAILX = [-104, RV && RV.b < 400 ? Math.max(120, RV.b + 24) : RV ? RV.a - 4 : 120];
  RAILX[1] = RAILX[0] + Math.round((RAILX[1] - RAILX[0]) / 8) * 8;
  CH.length = LAMPS.length = 0;
  NOGO = [...C.roads.map((r) => rrect(r, r.sw || 0)), ...(C.asphalt || []), ...(C.pave || [])];
  if (RV) NOGO.push([RV.a - 4, -400, Math.min(400, RV.b + 4), 400]);
  if (ZR < 900) NOGO.push([-400, ZR - 4, 400, ZR + 4]);
  hills();
  C.build();
  for (const B of CH) NOGO.push(B.rect);
  skyline(C.half + 30, 520, COARSE ? C.far[0] : C.far[0] + C.far[1], C.far[2], C.sky, C.half);
  ballast();
  lampsAlong();
  greenery(C.green);
  if (C.far[0] && !C.snow && !(RV && RV.b > 390)) woods(COARSE ? 2400 : 5200);
  buildMarks();
  setEnv(C.env);
  strT = 0;
}
function ballast() {
  if (ZR > 900) return;
  const S = RV ? [[-330, RV.a - 1], ...(RV.b < 400 ? [[RV.b + 1, 330]] : [])] : [[-330, 330]];
  for (const [a, b] of S) {
    const X = (b - a) / 2,
      m = (a + b) / 2,
      p = makePieceNow({
        rest: [m, 0.175, ZR],
        half: [X, 0.17, 2.6],
        mass: 1,
        mat: 'metal',
        body: WORLD,
        keep: true,
        mesh: () => {
          const y = 0.175,
            a2 = 1.8,
            b2 = 2.6;
          quad([-X, y, a2], [X, y, a2], [X, y, -a2], [-X, y, -a2], T.BALLAST);
          quad([-X, -y, b2], [X, -y, b2], [X, y, a2], [-X, y, a2], T.BALLAST);
          quad([X, -y, -b2], [-X, -y, -b2], [-X, y, -a2], [X, y, -a2], T.BALLAST);
          for (let x = a + 0.6; x < b; x += 1.6)
            if (x < RAILX[0] || x > RAILX[1]) gridBox(x - m - 0.14, x - m + 0.14, 0.16, 0.36, -1.35, 1.35, 1, 1, 1, T.SMOOTH);
          for (const [q, w] of [
            [a, Math.min(b, RAILX[0])],
            [Math.max(a, RAILX[1]), b],
          ])
            if (w > q) for (const s of [-0.78, 0.78]) gridBox(q - m, w - m, 0.36, 0.54, s - 0.037, s + 0.037, 1, 1, 1, T.HSTEEL);
        },
      });
    gridDel(p);
  }
}

// Листва, хвоя, трава, снег и дождь: карточки с рисованными листьями, рисуются пачками
const FOLN = COARSE ? 90000 : 165000,
  fBuf = new ArrayBuffer(FOLN * 20),
  fF = new Float32Array(fBuf),
  fI8 = new Int8Array(fBuf),
  fU8 = new Uint8Array(fBuf);
let fHigh = 0;
const fFree = new Map(),
  FOLS = new Set();
// карточка: [x, y, z, nx, ny, nz, картинка, размер, глубина в кроне 0..1]
function folAdd(p, L) {
  if (!L.length) return;
  for (let i = L.length; --i > 0; ) {
    const j = (Math.random() * (i + 1)) | 0;
    [L[i], L[j]] = [L[j], L[i]];
  }
  const cap = Math.ceil(L.length / 64) * 64,
    f = fFree.get(cap);
  let s;
  if (f && f.length) s = f.pop();
  else {
    if (fHigh + cap > FOLN) return;
    s = fHigh;
    fHigh += cap;
  }
  L.forEach((c, i) => {
    const o = (s + i) * 5,
      b = (s + i) * 20;
    fF[o] = c[0];
    fF[o + 1] = c[1];
    fF[o + 2] = c[2];
    fI8[b + 12] = c[3] * 127;
    fI8[b + 13] = c[4] * 127;
    fI8[b + 14] = c[5] * 127;
    fI8[b + 15] = clamp(c[8], 0, 1) * 127;
    fU8[b + 16] = c[6];
    fU8[b + 17] = Math.min(255, c[7] * 80);
    fU8[b + 18] = p.slot & 255;
    fU8[b + 19] = p.slot >> 8;
  });
  p.fol = { s, n: L.length, cap, full: L.length };
  p.folR = Math.max(...L.map((c) => Math.hypot(c[0], c[1], c[2]))) + 1;
  FOLS.add(p);
  if (R_.fb) {
    gl.bindBuffer(gl.ARRAY_BUFFER, R_.fb);
    gl.bufferSubData(gl.ARRAY_BUFFER, s * 20, fU8, s * 20, L.length * 20);
  }
}
// рощи за городом: у каждого дерева две скрещённые карточки
function woods(n) {
  const L = CITY.half + 14,
    S = 120,
    cells = new Map();
  let s = 17;
  const r = () => hash1((s += 1.913)),
    W = [];
  for (let i = 0; i < 130; i++) {
    const a = r() * 6.283,
      R = L + r() * (610 - L);
    W.push([Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05, 14 + r() * 46, 8 + r() * 24, r() * 3.14]);
  }
  for (let g = 0, m = 0; g < n * 6 && m < n; g++) {
    const w = W[g % W.length],
      a = r() * 6.283,
      q = Math.sqrt(r()),
      u = Math.cos(a) * q * w[2],
      v = Math.sin(a) * q * w[3],
      x = w[0] + u * Math.cos(w[4]) - v * Math.sin(w[4]),
      z = w[1] + u * Math.sin(w[4]) + v * Math.cos(w[4]);
    if (
      Math.max(Math.abs(x), Math.abs(z)) < L ||
      (RV && x > RV.a - 5 && x < RV.b + 5) ||
      Math.abs(z - ZR) < 7 ||
      roadAt(x, z, 3) ||
      SKYL.some((k) => x > k[0] + 4 && x < k[2] - 4 && z > k[1] + 4 && z < k[3] - 4)
    )
      continue;
    m++;
    const X = Math.round(x / S),
      Z = Math.round(z / S),
      k = X * 100 + Z;
    if (!cells.has(k)) cells.set(k, [X * S, Z * S, []]);
    cells.get(k)[2].push([x, z, 7 + r() * 7, 0.5 + r() * 0.5]);
  }
  for (const [X, Z, T_] of cells.values()) {
    const p = makePieceNow({
      rest: [X, 0, Z],
      half: [1, 1, 1],
      mass: 1,
      mat: 'metal',
      body: WORLD,
      keep: true,
      farW: true,
      tint: 0,
      mesh: () => quad([0, -9, 0], [0.1, -9, 0], [0.1, -9, 0.1], [0, -9, 0.1], T.BARK),
    });
    if (!p) return;
    gridDel(p);
    const c = [];
    for (const [x, z, h, a] of T_)
      for (const q of [0.66, 0.9]) c.push([x - X, h * 0.5, z - Z, 0, 0.9, 0.3, CITY.snow ? 3 : 7, Math.min(3.18, h / 5), q]);
    folAdd(p, c);
  }
}
function folFree(p) {
  if (!p.fol) return;
  const { s, cap } = p.fol;
  if (!fFree.has(cap)) fFree.set(cap, []);
  fFree.get(cap).push(s);
  p.fol = null;
  FOLS.delete(p);
}
function folReset() {
  fHigh = 0;
  fFree.clear();
  FOLS.clear();
}

// рисованные листья: 4×2 картинки по 256
function leafAtlas() {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(2, 2);
  const R = (a, b) => a + Math.random() * (b - a),
    tint = (l) => {
      const v = Math.round(255 * l);
      return `rgb(${v},${v},${v})`;
    };
  const tile = (i, f) => {
      g.save();
      g.beginPath();
      g.rect((i % 4) * 256, (i >> 2) * 256, 256, 256);
      g.clip();
      g.translate((i % 4) * 256 + 128, (i >> 2) * 256 + 128);
      f();
      g.restore();
    },
    at = (n, r, f) => {
      const M = 13,
        B = Array.from({ length: M }, (_, k) => [(k / M) * 6.283 + R(-0.25, 0.25), r * R(0.62, 1.04), R(-0.5, 0.5)]);
      for (let i = 0; i < n; i++) {
        const b = B[i % M],
          t = Math.pow(Math.random(), 0.62),
          a = b[0] + b[2] * t * 0.6,
          w = (1 - t * 0.7) * r * 0.17,
          d = t * b[1];
        g.save();
        g.translate(Math.cos(a) * d + R(-w, w), Math.sin(a) * d + R(-w, w));
        g.rotate(a + 1.57 + R(-1.1, 1.1));
        f(i);
        g.restore();
      }
    };
  const twig = (n, r) => {
    g.strokeStyle = tint(0.3);
    g.lineWidth = 2;
    for (let i = 0; i < n; i++) {
      g.beginPath();
      g.moveTo(R(-20, 20), R(-20, 20));
      g.lineTo(R(-r, r), R(-r, r));
      g.stroke();
    }
  };
  tile(0, () => {
    twig(9, 95);
    at(170, 112, () => {
      const s = R(5.6, 9.6);
      g.fillStyle = tint(R(0.62, 1));
      g.beginPath();
      for (let k = 0; k <= 10; k++) {
        const a = -2.5 + k * 0.5,
          r = k % 2 ? 0.48 : k === 4 || k === 6 ? 1 : k === 2 || k === 8 ? 0.88 : 0.62;
        g.lineTo(Math.sin(a) * s * r, -Math.cos(a) * s * r);
      }
      g.lineTo(0, s * 0.3);
      g.fill();
      g.strokeStyle = tint(0.5);
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(0, s * 0.8);
      g.lineTo(0, -s * 0.7);
      g.moveTo(0, 0);
      g.lineTo(s * 0.55, -s * 0.4);
      g.moveTo(0, 0);
      g.lineTo(-s * 0.55, -s * 0.4);
      g.stroke();
    });
  });
  tile(1, () => {
    twig(7, 95);
    at(300, 112, () => {
      const s = R(3.6, 6);
      g.fillStyle = tint(R(0.55, 1));
      g.beginPath();
      g.moveTo(0, -s);
      g.quadraticCurveTo(s * 0.95, 0, 0, s);
      g.quadraticCurveTo(-s * 0.95, 0, 0, -s);
      g.fill();
    });
  });
  tile(2, () => {
    const sp = (x0, y0, a, L, w) => {
      g.strokeStyle = tint(0.38);
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L);
      g.stroke();
      for (let t = 0; t < L; t += 2.3)
        for (const s of [-1, 1]) {
          const b = a + s * R(0.5, 0.95),
            l = R(9, 15) * (1 - (t / L) * 0.45);
          g.strokeStyle = tint(R(0.5, 1));
          g.lineWidth = 1.7;
          g.beginPath();
          g.moveTo(x0 + Math.cos(a) * t, y0 + Math.sin(a) * t);
          g.lineTo(x0 + Math.cos(a) * t + Math.cos(b) * l, y0 + Math.sin(a) * t + Math.sin(b) * l);
          g.stroke();
        }
    };
    sp(-124, 0, 0, 236, 5);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) sp(-108 + i * 27, 0, s * R(0.62, 0.85), 98 * (1 - i / 9), 3);
  });
  tile(3, () => {
    const br = (x, y, a, L, w) => {
      if (L < 9) return;
      const x2 = x + Math.cos(a) * L,
        y2 = y + Math.sin(a) * L;
      g.strokeStyle = tint(R(0.35, 0.6));
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
      for (let k = 0; k < 3; k++) {
        const t = R(0.35, 1);
        br(x + (x2 - x) * t, y + (y2 - y) * t, a + R(-0.8, 0.8), L * R(0.5, 0.74), Math.max(1.1, w * 0.6));
      }
    };
    br(-124, 0, 0, 95, 5);
    br(-90, 0, 0.4, 80, 3);
    br(-90, 0, -0.4, 80, 3);
  });
  tile(4, () => {
    for (let i = 0; i < 46; i++) {
      const x = R(-95, 95),
        h = R(90, 235),
        b = R(-55, 55),
        w = R(3, 6.5);
      g.fillStyle = tint(R(0.55, 1));
      g.beginPath();
      g.moveTo(x - w, 128);
      g.quadraticCurveTo(x, 128 - h * 0.6, x + b, 128 - h);
      g.quadraticCurveTo(x + w * 0.6, 128 - h * 0.6, x + w, 128);
      g.fill();
    }
  });
  tile(5, () => {
    twig(8, 95);
    at(330, 114, () => {
      const s = R(3.4, 6);
      g.fillStyle = tint(R(0.5, 1));
      g.beginPath();
      g.ellipse(0, 0, s, s * 0.55, 0, 0, 7);
      g.fill();
    });
  });
  tile(6, () => {
    twig(6, 90);
    at(230, 112, () => {
      const s = R(4.4, 7.2);
      g.fillStyle = tint(R(0.6, 1));
      g.beginPath();
      g.moveTo(0, -s);
      g.bezierCurveTo(s, -s * 0.7, s * 0.9, s * 0.7, 0, s * 0.8);
      g.bezierCurveTo(-s * 0.9, s * 0.7, -s, -s * 0.7, 0, -s);
      g.fill();
      g.strokeStyle = tint(0.5);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, s);
      g.lineTo(0, -s * 0.8);
      g.stroke();
    });
  });
  // дерево целиком: для рощ на горизонте
  tile(7, () => {
    const br = (x, y, a, L, w, dep) => {
      const x2 = x + Math.cos(a) * L,
        y2 = y + Math.sin(a) * L;
      g.strokeStyle = tint(0.3);
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x2, y2);
      g.stroke();
      if (dep < 3)
        for (let k = 0; k < 4; k++) {
          const t = R(0.45, 1);
          br(x + (x2 - x) * t, y + (y2 - y) * t, a + R(-0.95, 0.95), L * R(0.55, 0.75), w * 0.6, dep + 1);
        }
      if (dep > 0)
        for (let k = 0; k < 24; k++) {
          const q = R(4, 24),
            b = R(0, 6.28),
            X = clamp(x2 + Math.cos(b) * q, -118, 118),
            Y = clamp(y2 + Math.sin(b) * q * 0.8, -120, 84);
          g.fillStyle = tint(clamp(0.78 - (Y + 20) / 260 + R(-0.2, 0.2), 0.3, 1));
          g.beginPath();
          g.ellipse(X, Y, R(2, 4.4), R(1.6, 3), R(0, 3), 0, 7);
          g.fill();
        }
    };
    br(0, 128, -1.57 + R(-0.05, 0.05), 84, 9, 0);
  });
  const d = g.getImageData(0, 0, 2048, 1024),
    a = d.data;
  for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 8) a[i] = a[i + 1] = a[i + 2] = 190;
  return d;
}

// крона: ветви дают точки, вокруг них карточки
const KINDS = {
  maple: { a: 0, s: 1.5, n: 1, r: 0.95 },
  linden: { a: 6, s: 1.4, n: 1.1, r: 0.9 },
  birch: { a: 1, s: 1.35, n: 1, r: 0.8 },
  bare: { a: 3, s: 1.9, n: 0.62, r: 0.5 },
};
function tree(x, z, h, kind, tint = rnd()) {
  const y0 = groundH(x, z),
    cards = [];
  const p = makePiece({
    rest: [x, y0 + h * 0.45, z],
    half: [0.25, h * 0.45, 0.25],
    mass: 1.1,
    mat: 'tree',
    leafy: kind,
    body: WORLD,
    tint,
    mesh: () => {
      const B = -h * 0.45;
      if (kind === 'fir') {
        rod(
          [
            [0, B, 0],
            [0, h * 0.2, 0],
            [0, h * 0.54, 0],
          ],
          [h * 0.018 + 0.06, h * 0.012 + 0.03, 0.02],
          T.BARK,
          6,
        );
        const N = Math.round(h * 1.75);
        for (let k = 0; k < N; k++) {
          const f = k / (N - 1),
            y = B + h * (0.1 + 0.86 * f),
            R = h * 0.215 * (1 - f) ** 0.8 + 0.25,
            m = Math.max(3, Math.round((9 - 5 * f) * (COARSE ? 0.75 : 1))),
            o = k * 1.9;
          for (let i = 0; i < m; i++) {
            const a = o + (i / m) * 6.283 + rnd(-0.2, 0.2),
              r = R * rnd(0.42, 0.56),
              s = R * rnd(1, 1.25) + 0.15;
            cards.push([
              Math.cos(a) * r,
              y - r * 0.28 + rnd(-0.1, 0.1),
              Math.sin(a) * r,
              Math.cos(a) * 0.45,
              0.8,
              Math.sin(a) * 0.45,
              2,
              s,
              0.35 + 0.65 * f,
            ]);
          }
        }
        cards.push([0, h * 0.52, 0, 1, 0, 0, 2, 0.5, 1]);
        return;
      }
      const tips = [];
      let budget = COARSE ? 13 : 18;
      const bark = kind === 'birch' ? T.BIRCH : T.BARK,
        br = (p, d, l, r, dep) => {
          if (budget-- < 0) return;
          const pts = [p.slice()],
            q = p.slice(),
            v = d.slice(),
            rr = [r],
            n = dep ? 2 : 3;
          for (let i = 0; i < n; i++) {
            for (let k = 0; k < 3; k++) {
              v[k] += rnd(-0.13, 0.13);
              q[k] += (v[k] * l) / n;
            }
            v[1] += 0.05 * dep;
            pts.push(q.slice());
            rr.push(Math.max(0.022, r * (1 - ((i + 1) / n) * 0.5)));
          }
          rod(pts, rr, bark, dep ? 3 : 7);
          for (let i = dep ? 0 : 2; i <= n; i++) tips.push(pts[i]);
          if (dep < 2) {
            const c = dep ? 2 : 8;
            for (let i = 0; i < c; i++) {
              const k = dep ? rnd(0.5, 1) : 0.32 + (0.68 * i) / c,
                ii = Math.min(n - 1, Math.floor(k * n)),
                f = k * n - ii,
                s = pts[ii].map((a, j) => a + (pts[ii + 1][j] - a) * f),
                g = i * 2.4 + rnd(0.8),
                t = rnd(0.55, 0.95),
                nd = nrm([v[0] * 0.4 + Math.cos(g) * t, 0.42 + 0.3 * rnd(), v[2] * 0.4 + Math.sin(g) * t]);
              br(s, nd, l * rnd(0.38, 0.56), r * (1 - k * 0.45) * 0.5, dep + 1);
            }
          }
        };
      br([0, B, 0], [0, 1, 0], h * 0.72, h * 0.017 + 0.07, 0);
      const K = KINDS[kind] || KINDS.maple,
        C = [0, h * 0.2, 0],
        n = ((COARSE ? 290 : 440) * K.n) | 0,
        big = COARSE ? 1.14 : 1;
      for (let i = 0; i < n; i++) {
        const t = tips[(Math.random() * tips.length) | 0],
          g = nrm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]),
          q = K.r * Math.cbrt(Math.random()) * (h / 9),
          P = [t[0] + g[0] * q, Math.max(B + h * 0.2, t[1] + g[1] * q * 0.85 - (kind === 'birch' ? 0.3 : 0)), t[2] + g[2] * q],
          N = nrm([P[0] - C[0] + rnd(-0.9, 0.9), (P[1] - C[1]) * 0.8 + rnd(-0.2, 1.2), P[2] - C[2] + rnd(-0.9, 0.9)]),
          dep = Math.hypot(P[0], (P[1] - C[1]) * 0.8, P[2]) / (h * 0.36);
        cards.push([...P, ...N, K.a, K.s * rnd(0.7, 1.15) * big * (h / 9) ** 0.5, 0.25 + dep * 0.75]);
      }
    },
  });
  if (p && cards.length) folAdd(p, cards);
  return p;
}
function bush(x, z, s, tint = rnd()) {
  const y = groundH(x, z),
    cards = [],
    p = makePiece({
      rest: [x, y + 0.5 * s, z],
      half: [0.3 * s, 0.45 * s, 0.3 * s],
      mass: 0.08,
      mat: 'tree',
      leafy: 'bush',
      body: WORLD,
      tint,
      mesh: () => {
        for (let i = 0; i < 4; i++) {
          const a = i * 1.57 + rnd(1);
          rod(
            [
              [0, -0.5 * s, 0],
              [Math.cos(a) * 0.4 * s, 0.3 * s, Math.sin(a) * 0.4 * s],
            ],
            0.03,
            T.BARK,
            3,
          );
        }
      },
    });
  const w = CITY && CITY.snow;
  for (let i = 0; i < (COARSE ? 16 : 30); i++) {
    const g = nrm([rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)]),
      r = rnd(0.35, 0.7) * s;
    cards.push([
      g[0] * r,
      g[1] * r * 0.8,
      g[2] * r,
      ...nrm([g[0], g[1] + 0.6, g[2]]),
      w ? 3 : 5,
      rnd(0.7, 1.05) * s,
      0.4 + (0.6 * r) / s,
    ]);
  }
  if (p) folAdd(p, cards);
  return p;
}

const FOLV = `layout(location=0)in vec2 a;layout(location=4)in vec3 iP;layout(location=5)in vec4 iN;layout(location=6)in uvec4 iK;uniform sampler2D uX;uniform mat4 uVP;uniform float uLod,uTime;out vec2 vU;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 fol(out vec3 N,out float seed){int s=int(iK.z)+int(iK.w)*256,k=int(iK.x);ivec2 b=ivec2((s&255)*4,s>>8);vec4 p=texelFetch(uX,b,0),q=texelFetch(uX,b+ivec2(1,0),0);float sz=float(iK.y)/80.*(k==7?2.5:uLod*.5);vec3 n=normalize(iN.xyz+1e-4),h=fract(sin(iP*vec3(12.9,78.2,37.7)+iP.zxy*9.1)*437.5)-.5;vec3 T,B;if(k==7){T=normalize(vec3(iN.w>.75?1.:-1.,0.,1.)+vec3(h.x,0.,h.y)*.8);B=vec3(0.,1.,0.);}else if(k==2||(k==3&&iN.w<2.)){vec3 r=normalize(vec3(iP.x,0.,iP.z)+vec3(.001,0.,.0007));T=normalize(k==2?r+vec3(0.,-.42,0.):n+h*.9);B=normalize(cross(T,k==2?vec3(0.,1.,0.)+h*.5:h+vec3(0.,.02,0.)));}else{vec3 g=normalize(n*.55+h*1.7);T=normalize(cross(g,h.zxy+vec3(.01,.02,0.)));B=cross(g,T);}
vec3 c=iP+(T*a.x+B*a.y)*sz;c+=vec3(sin(uTime*1.7+p.x+iP.y*2.),0.,cos(uTime*1.3+p.z+iP.x*2.))*.022*(1.+iP.y*.06);if(k==7)c.y=iP.y-a.y*sz;vU=(vec2(k&3,k>>2)+clamp(a*.5+.5,.01,.99))/vec2(4.,2.);N=rot(q,n);seed=k==7?fract(floor(iP.x*2.)*.173+floor(iP.z*2.)*.317):p.w;return p.xyz+rot(q,c);}`;

// Звук целиком синтезируется при запуске
const SND = { ctx: null, on: true, buf: {}, last: {}, live: 0 };
function initAudio() {
  if (SND.ctx) {
    SND.ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const c = (SND.ctx = new AC()),
    sr = 22050,
    mk = (d, f) => {
      const b = c.createBuffer(1, (d * sr) | 0, sr),
        a = b.getChannelData(0);
      f(a, a.length);
      let m = 0;
      for (const v of a) m = Math.max(m, Math.abs(v));
      for (let i = 0; i < a.length; i++) a[i] /= m || 1;
      return b;
    };
  const lp = (a, k) => {
      let y = 0;
      for (let i = 0; i < a.length; i++) a[i] = y += (a[i] - y) * k;
    },
    burst = (a, t, d, g, k) => {
      let y = 0;
      const s = (t * sr) | 0,
        n = (d * sr * 5) | 0;
      for (let i = 0; i < n && s + i < a.length; i++) {
        y += (Math.random() * 2 - 1 - y) * k;
        a[s + i] += y * g * Math.exp(-i / (d * sr));
      }
    };
  SND.buf.boom = [0, 1, 2].map((q) =>
    mk(2, (a) => {
      burst(a, 0, 0.035, 2.2, 0.7);
      burst(a, 0.004, 0.16, 3.4, 0.12);
      for (let i = 0; i < 26; i++)
        burst(a, 0.02 + Math.random() ** 2 * 1.3, 0.008 + Math.random() * 0.03, 0.9 * Math.random(), 0.2 + Math.random() * 0.5);
      let ph = 0;
      for (let i = 0; i < a.length; i++) {
        const t = i / sr;
        ph += ((30 + 62 * Math.exp(-t * 14)) / sr) * 6.283;
        a[i] += Math.sin(ph) * 1.5 * Math.exp(-t * 4.5);
      }
    }),
  );
  SND.buf.crack = [0, 1].map(() =>
    mk(0.7, (a) => {
      for (let i = 0; i < 7; i++)
        burst(a, i * 0.02 * Math.random() * 3, 0.006 + Math.random() * 0.012, 1.5 * Math.random() + 0.4, 0.8);
      burst(a, 0, 0.06, 1, 0.25);
    }),
  );
  SND.buf.rubble = [0, 1, 2].map(() =>
    mk(1.3, (a) => {
      for (let i = 0; i < 40; i++)
        burst(a, Math.random() ** 1.5, 0.004 + Math.random() * 0.02, Math.random() ** 2, 0.1 + Math.random() * 0.4);
    }),
  );
  SND.buf.glass = [0, 1].map(() =>
    mk(1.2, (a) => {
      burst(a, 0, 0.02, 0.9, 0.95);
      for (let k = 0; k < 38; k++) {
        const s = (Math.random() ** 2 * 0.8 * sr) | 0,
          f = 2200 + Math.random() * 6500,
          d = 0.01 + Math.random() * 0.07,
          g = 0.1 + Math.random() * 0.3;
        for (let i = 0; i < d * 6 * sr && s + i < a.length; i++)
          a[s + i] += Math.sin((i / sr) * f * 6.283) * g * Math.exp(-i / (d * sr));
      }
    }),
  );
  SND.buf.metal = [
    mk(1.6, (a) => {
      burst(a, 0, 0.03, 1.5, 0.6);
      for (const [f, g, d] of [
        [143, 0.9, 0.3],
        [311, 0.7, 0.26],
        [523, 0.5, 0.35],
        [871, 0.4, 0.2],
        [1433, 0.3, 0.16],
        [2210, 0.2, 0.12],
      ])
        for (let i = 0; i < a.length; i++)
          a[i] += Math.sin((i / sr) * f * 6.283 * (1 + 0.002 * Math.sin(i / 900))) * g * Math.exp(-i / sr / d);
    }),
  ];
  SND.buf.wood = [
    mk(0.8, (a) => {
      for (let i = 0; i < 9; i++) burst(a, Math.random() ** 2 * 0.35, 0.01 + Math.random() * 0.015, Math.random() + 0.3, 0.45);
    }),
  ];
  SND.buf.groan = [
    mk(2.6, (a) => {
      let p = 0;
      for (let i = 0; i < a.length; i++) {
        const t = i / sr;
        p += (46 + 22 * Math.sin(t * 5.1) + 12 * Math.sin(t * 13)) / sr;
        a[i] = ((p % 1) * 2 - 1) * Math.sin(Math.min(1, t / 2.6) * 3.14) * 0.5;
      }
      lp(a, 0.06);
      for (let i = 0; i < 50; i++) burst(a, Math.random() * 2.2, 0.006 + Math.random() * 0.03, 0.16 * Math.random(), 0.3);
    }),
  ];
  SND.buf.whoosh = [
    mk(0.45, (a) => {
      let y = 0;
      for (let i = 0; i < a.length; i++) {
        const t = i / a.length,
          k = 0.03 + 0.2 * Math.sin(t * 3.14);
        y += (Math.random() * 2 - 1 - y) * k;
        a[i] = y * Math.sin(t * 3.14) ** 2;
      }
    }),
  ];
  SND.buf.step = [
    mk(0.7, (a) => {
      burst(a, 0, 0.07, 2, 0.05);
      burst(a, 0.03, 0.05, 0.3, 0.4);
    }),
  ];
  SND.buf.splash = [
    mk(1.6, (a) => {
      let y = 0,
        z = 0;
      for (let i = 0; i < a.length; i++) {
        const t = i / sr,
          k = 0.12 + 0.5 * Math.exp(-t * 5);
        y += (Math.random() * 2 - 1 - y) * k;
        z += (y - z) * 0.02;
        a[i] = (y - z) * Math.min(1, t * 40) * Math.exp(-t * 3.4);
      }
    }),
  ];
  SND.buf.pan = [
    mk(2.2, (a) => {
      burst(a, 0, 0.012, 1.2, 0.8);
      for (const [f, g, d] of [
        [392, 1, 0.7],
        [811, 0.7, 0.55],
        [1277, 0.5, 0.4],
        [1990, 0.35, 0.3],
        [3120, 0.2, 0.16],
      ])
        for (let i = 0; i < a.length; i++)
          a[i] += Math.sin((i / sr) * f * 6.283) * g * Math.exp(-i / sr / d) * (1 + 0.3 * Math.sin((i / sr) * 37));
    }),
  ];
  SND.buf.horn = [
    mk(0.7, (a) => {
      for (const f of [415, 523])
        for (let i = 0; i < a.length; i++) {
          const t = i / sr;
          a[i] += (((t * f) % 1) * 2 - 1) * 0.4 * Math.min(1, t * 60) * Math.min(1, (0.7 - t) * 20);
        }
      lp(a, 0.35);
    }),
  ];
  const m = (SND.master = c.createGain());
  m.gain.value = 0.85;
  const cp = c.createDynamicsCompressor();
  cp.threshold.value = -16;
  cp.ratio.value = 7;
  m.connect(cp);
  cp.connect(c.destination);
  const w = c.createBufferSource();
  w.buffer = mk(5, (a, n) => {
    let y = 0;
    for (let i = 0; i < n; i++) {
      y += (Math.random() * 2 - 1 - y) * 0.02;
      a[i] = y * (0.6 + 0.4 * Math.sin((i / n) * 12.566));
    }
  });
  w.loop = true;
  const g = c.createGain();
  g.gain.value = 0.05;
  w.connect(g);
  g.connect(m);
  w.start();
}
function play(name, x, y, z, vol = 1, pitch = 1) {
  const c = SND.ctx;
  if (!c || !SND.on || !SND.buf[name] || SND.live > 26) return;
  const t = c.currentTime;
  if (t - (SND.last[name] || -1) < (name === 'boom' ? 0.06 : 0.045)) return;
  SND.last[name] = t;
  const dx = x - cam.x,
    dy = y - cam.y,
    dz = z - cam.z,
    d = Math.hypot(dx, dy, dz),
    s = c.createBufferSource(),
    b = SND.buf[name];
  s.buffer = b[(Math.random() * b.length) | 0];
  s.playbackRate.value = pitch * rnd(0.8, 1.15) * (1.15 - 0.35 * Math.min(1, vol)) * (G_.slow ? 0.55 : 1);
  const g = c.createGain();
  g.gain.value = Math.min(1.2, vol) / (1 + d * 0.035);
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 14000 / (1 + d * 0.05);
  s.connect(f);
  f.connect(g);
  if (c.createStereoPanner) {
    const p = c.createStereoPanner();
    p.pan.value = clamp((dx * Math.cos(cam.yaw) + dz * Math.sin(cam.yaw)) / (d + 6), -0.8, 0.8);
    g.connect(p);
    p.connect(SND.master);
  } else g.connect(SND.master);
  SND.live++;
  s.onended = () => SND.live--;
  s.start(t + Math.min(0.25, d / 340));
}

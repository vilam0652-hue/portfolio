// Запуск: node dev/test.js dev/checks/views.js [--phone] [--size 1280x800] [--gpu]
// Один раз поставить: npm i -D playwright && npx playwright install chromium
const fs = require('fs'),
  path = require('path'),
  http = require('http');
const pw = process.env.PLAYWRIGHT || 'playwright';
const { chromium } = require(pw);
const a = process.argv.slice(2),
  phone = a.includes('--phone'),
  gpu = a.includes('--gpu'),
  si = a.indexOf('--size');
const script = a.find((x, i) => !x.startsWith('--') && (si < 0 || i !== si + 1));
const [width, height] = (si >= 0 ? a[si + 1] : phone ? '412x860' : '1280x800').split('x').map(Number);
const root = path.resolve(__dirname, '..'),
  out = path.join(__dirname, 'out');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };

const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});

(async () => {
  if (!script) throw Error('Укажите файл проверки, например dev/checks/views.js');
  fs.mkdirSync(out, { recursive: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({
    args: gpu ? [] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  let failed = false;
  try {
    const p = await b.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone });
    p.on('pageerror', (e) => {
      failed = true;
      console.log('ОШИБКА', e.stack);
    });
    p.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log('>', m.text().slice(0, 900));
    });
    await p.route('**/fonts.g*/**', (r) => r.abort());
    await p.addInitScript(() => {
      window.TEST = 1;
    }); // TEST отключает игровой цикл: время двигает сам тест
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(
      () => {
        const g = document.getElementById('go');
        return !g.disabled || g.hidden;
      },
      null,
      { timeout: 180000 },
    );
    await p.evaluate(() => {
      window.shot = () => {
        packFX();
        renderFrame(cam, T0, true);
        return canvas.toDataURL('image/jpeg', 0.9);
      };
      window.adv = (s) => {
        let mx = 0,
          tot = 0,
          n = 0;
        for (let i = 0; i < s * 60; i++) {
          const t = performance.now();
          tick(1 / 60);
          const d = performance.now() - t;
          mx = Math.max(mx, d);
          tot += d;
          n++;
        }
        return `шаг физики: среднее ${(tot / n).toFixed(1)} мс, максимум ${mx.toFixed(0)} мс, деталей ${pieces.size}`;
      };
      window.at = (x, z, yaw, pitch) => {
        Object.assign(cam, { x, z, yaw, pitch });
        ham.state = 'idle';
        needNear(x, z, 60);
        return adv(0.3);
      };
      window.floating = () => {
        const w = [];
        for (const B of buildings) {
          if (!(B.state === undefined || B.state === 2) || !B.set.size) continue;
          loads(B);
          let n = 0;
          for (const q of B.set) if (q.d > 1e8) n++;
          if (n && !B.dirty) w.push(`${B.name}: ${n}`);
        }
        return w;
      };
    });
    let n = 0;
    const E = async (f) => {
      const r = await p.evaluate(f);
      if (r !== undefined) console.log(r);
      return r;
    };
    const S = async (name) => {
      const d = await p.evaluate(() => shot()),
        f = path.join(out, `${name || n++}.jpg`);
      fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
      console.log('снимок', path.relative(root, f));
    };
    const fail = (m) => {
      failed = true;
      console.log('НЕ ПРОШЛО', m);
    };
    await require(path.resolve(script))({ p, E, S, fail });
  } finally {
    await b.close();
    server.close();
  }
  console.log(failed ? 'ИТОГ: есть ошибки' : 'ИТОГ: всё в порядке');
  process.exitCode = failed ? 1 : 0;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

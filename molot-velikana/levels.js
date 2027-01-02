// Задания, звёзды, меню
const LV = { c: 0, i: -1, def: null, t: 0, swings: 0, over: 0, end: 0, tg: [], pr: [] };
const SAVE = (() => {
    try {
      return JSON.parse(localStorage.getItem('giant-stars')) || {};
    } catch (e) {
      return {};
    }
  })(),
  starsOf = (c, i) => (SAVE[CITIES[c].id] || [])[i] || 0;
function putStars(c, i, n) {
  const a = (SAVE[CITIES[c].id] = SAVE[CITIES[c].id] || []);
  a[i] = Math.max(a[i] || 0, n);
  try {
    localStorage.setItem('giant-stars', JSON.stringify(SAVE));
  } catch (e) {}
}
const STAR =
    '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6.1 6.6.9-4.800 4.600 1.200 6.600L12 17.600l-5.900 3.200 1.200-6.600L2.500 9.600l6.600-.9z"/></svg>'.replace(
      /(\.\d)00/g,
      '$1',
    ),
  stars = (n) => [1, 2, 3].map((k) => `<i class="${k <= n ? 'on' : ''}">${STAR}</i>`).join('');
const lostOf = (B) => (B.state === 0 || B.state === 1 || B.state === 3 || !B.mass0 ? 0 : 1 - B.now / B.mass0),
  bridgeB = (B) => /мост/i.test(B.name),
  needOf = (B) => (bridgeB(B) ? 0.3 : B.kind === 'ring' ? 0.45 : 0.6),
  dead = (B) => lostOf(B) >= needOf(B);
const byName = (n) => buildings.filter((B) => B.name === n),
  sec = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function play_(c, i) {
  $('load').classList.add('on');
  document.body.classList.remove('play', 'menu', 'done');
  G_.run = false;
  setTimeout(() => {
    LV.c = c;
    LV.i = i;
    LV.def = i >= 0 ? CITIES[c].levels[i] : null;
    {
      const g = LV.def && LV.def.goal;
      LV.want = g && Array.isArray(g.n) ? g.n[0] : null;
    }
    resetWorld(CITIES[c]);
    LV.want = null;
    LV.t = LV.swings = LV.over = LV.end = 0;
    const d = LV.def,
      g = d && d.goal;
    LV.tg = g && Array.isArray(g.n) ? g.n.flatMap(byName) : [];
    LV.pr = d && d.protect ? d.protect.flatMap(byName) : [];
    for (const B of buildings) B.touched = 0;
    buildMarkers();
    G_.run = true;
    inp.mx = inp.my = 0;
    document.body.classList.add('play');
    document.body.classList.toggle('mission', !!d);
    $('load').classList.remove('on');
    $('ttl').textContent = d ? d.tt || d.t : CITIES[c].name;
    $('dsc').textContent = d ? d.d : 'Свободная игра: ломайте что хотите';
    hud();
    if (d) toast(d.d, 3600);
  }, 60);
}

// старт задания: свободное место в 15–20 метрах от цели, лицом к ней
function startNear(name) {
  const B = buildings.find((q) => q.name === name);
  if (!B || !B.rect) return null;
  const r = B.rect,
    cx = (r[0] + r[2]) / 2,
    cz = (r[1] + r[3]) / 2;
  let best = null,
    bs = -1e9;
  for (const [sx, sz] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ])
    for (const g of [17, 22, 28]) {
      const x = sx ? (sx > 0 ? r[2] + g : r[0] - g) : cx,
        z = sz ? (sz > 0 ? r[3] + g : r[1] - g) : cz;
      if (Math.abs(x) > CITY.half || Math.abs(z) > CITY.half || inRiv(x)) continue;
      let m = 60;
      for (const q of CH) if (q !== B) m = Math.min(m, distRect(q.rect, x, z));
      if (m < 3.5) continue;
      const s = Math.min(m, 14) - g * 0.5 + (sz > 0 ? 5 : 0);
      if (s > bs) {
        bs = s;
        best = [x, z, Math.atan2(cx - x, z - cz), B.top > 30 ? 0.02 : -0.26];
      }
    }
  return best;
}
function progress() {
  const g = LV.def.goal;
  if (g.k === 'cars') return [G_.cars, g.n, 'машин'];
  if (g.k === 'tons') return [Math.round(LV.lost), g.n, 'т'];
  if (g.k === 'count') return [won.size, g.n, 'зданий'];
  if (g.k === 'named') return [LV.tg.filter(dead).length, g.c, ''];
  const s = LV.tg.reduce((a, B) => a + Math.min(1, lostOf(B) / needOf(B)), 0) / (LV.tg.length || 1);
  if (g.k === 'train') {
    const T_ = LV.train;
    return [Math.floor((s * 0.5 + (T_ && T_.dead ? 0.5 : 0)) * 100), 100, '%'];
  }
  return [Math.floor(s * 100 + 0.001), 100, '%'];
}
function hud() {
  let m = 0;
  for (const B of buildings) {
    if (B.state === 0 || B.state === 1 || B.state === 3 || !B.mass0) continue;
    let s = 0;
    for (const p of B.set) s += p.mass;
    B.now = s;
    m += Math.max(0, B.mass0 - s);
    if (dead(B) && !won.has(B)) {
      won.add(B);
      if (!LV.def) toast(B.name + ': разрушено');
    }
  }
  LV.lost = m;
  $('tons').textContent = Math.round(m).toLocaleString('ru-RU') + ' т';
  const d = LV.def;
  if (!d) {
    $('cnt').textContent = `Зданий: ${won.size} · Машин: ${G_.cars}`;
    return;
  }
  const [a, b, u] = progress();
  $('pct').style.width = clamp((a / b) * 100, 0, 100) + '%';
  $('cnt').textContent =
    u === '%' ? `Готово ${Math.min(a, 100)}%` : `${Math.min(a, b).toLocaleString('ru-RU')} из ${b.toLocaleString('ru-RU')} ${u}`;
  const left = d.time ? Math.max(0, d.time - LV.t) : d.hits - LV.swings;
  $('lim').textContent = d.time ? sec(left) : `Ударов: ${Math.max(0, left)}`;
  $('lim').classList.toggle('hot', d.time ? left < 20 : left < 3);
  if (LV.end) return;
  const bad = LV.pr.find((B) => lostOf(B) > 0.1),
    dom = d.goal.k === 'domino' && LV.tg.some((B) => B.touched);
  if (a >= b) {
    LV.end = 1;
    const k = d.time ? left / d.time : left / d.hits;
    LV.stars = k >= (d.time ? 0.4 : 0.3) ? 3 : k >= 0.15 ? 2 : 1;
    if (bad) LV.stars = 0;
    setTimeout(finish, 1700);
  } else if (bad) fail(`${bad.name} повреждён, а его нужно было сберечь`);
  else if (dom) fail('Удар попал прямо по цели, а трогать её нельзя');
  else if (d.time && left <= 0) fail('Время вышло');
  else if (d.hits && left <= 0) {
    LV.over += 0.2;
    if (LV.over > 9) fail('Удары закончились');
  }
}
function fail(t) {
  LV.end = 1;
  LV.stars = 0;
  LV.why = t;
  setTimeout(finish, 900);
}
function finish() {
  if (!LV.def || !document.body.classList.contains('play')) return;
  G_.run = false;
  release();
  if (document.exitPointerLock) document.exitPointerLock();
  const n = LV.stars,
    d = LV.def,
    last = LV.i === CITIES[LV.c].levels.length - 1;
  if (n) putStars(LV.c, LV.i, n);
  $('rt').textContent = n ? ['', 'Есть!', 'Отлично!', 'Чистая работа!'][n] : 'Не вышло';
  $('rs').innerHTML = stars(n);
  $('rd').textContent = n
    ? `${d.tt || d.t}. Обрушено ${Math.round(LV.lost).toLocaleString('ru-RU')} т, ${d.time ? 'время ' + sec(LV.t) : 'ударов ' + LV.swings}`
    : LV.why || 'Попробуйте ещё раз';
  $('nx').hidden = !n || (last && LV.c === CITIES.length - 1);
  $('nx').textContent = last ? 'Следующий город' : 'Дальше';
  document.body.classList.add('done');
}
function levelTick(dt) {
  if (LV.def && G_.run && !LV.end) LV.t += dt * (G_.slow ? 0.22 : 1);
  if (!LV.train && DRV.length) {
    const t = DRV.find((b) => b.drv.train);
    LV.train = t ? t.drv.train : null;
  }
  placeMarkers();
}

// метки целей поверх картинки
function buildMarkers() {
  LV.train = null;
  const g = LV.def && LV.def.goal;
  $('mk').innerHTML = '';
  LV.mk = [];
  const mk = (B, c) => {
    const e = document.createElement('div');
    e.className = c;
    e.innerHTML = '<b></b><span></span>';
    e.firstChild.textContent = B.name;
    $('mk').append(e);
    LV.mk.push([B, e]);
  };
  if (g) {
    for (const B of LV.tg) mk(B, 'tg');
    for (const B of LV.pr) mk(B, 'pr');
  }
}
function placeMarkers() {
  if (!LV.mk || !LV.mk.length) return;
  const W = innerWidth,
    H = innerHeight,
    ty = Math.tan(cam.fov / 2),
    tx = (ty * W) / H;
  for (const [B, e] of LV.mk) {
    if (dead(B) || !G_.run) {
      e.style.display = 'none';
      continue;
    }
    const c = B.cen,
      d = [c[0] - cam.x, c[1] + 2 - cam.y, c[2] - cam.z],
      z = dot3(d, cam.f);
    let x = dot3(d, cam.r) / Math.max(0.1, Math.abs(z)) / tx,
      y = dot3(d, cam.u) / Math.max(0.1, Math.abs(z)) / ty;
    const off = z < 0 || Math.abs(x) > 0.94;
    if (off) {
      const s = (z < 0 ? dot3(d, cam.r) : x) >= 0 ? 1 : -1,
        X = s > 0 ? W - 66 : 8;
      e.className = e.className.split(' ')[0] + (s > 0 ? ' off r' : ' off l');
      e.style.transform = `translate(${X}px,${H * 0.56 + LV.mk.findIndex((q) => q[1] === e) * 58}px)`;
    } else {
      e.className = e.className.split(' ')[0];
      const X = clamp((x * 0.5 + 0.5) * W, 84, W - 145),
        Y = clamp((0.5 - y * 0.5) * H, 165, H * 0.7);
      e.style.transform = `translate(${X}px,${Y}px) translate(-50%,-100%)`;
    }
    e.style.display = '';
    e.lastChild.textContent = Math.round(Math.hypot(d[0], d[2])) + ' м';
  }
}

// ── меню ──
function buildMenu() {
  $('cities').innerHTML = CITIES.map(
    (c, i) =>
      `<button class="city" id="ct-${c.id}" data-i="${i}" style="background-image:url(city-${c.id}.jpg)"><b>${c.name}</b><span>${c.sub}</span><em></em></button>`,
  ).join('');
  for (const b of $('cities').children) b.onclick = () => pickCity(+b.dataset.i);
  $('back').onclick = () => showMenu();
  $('free').onclick = () => play_(LV.pick, -1);
  $('nx').onclick = () => {
    const n = CITIES[LV.c].levels.length;
    LV.i + 1 < n ? play_(LV.c, LV.i + 1) : pickCity((LV.c + 1) % CITIES.length);
  };
  $('rp').onclick = () => play_(LV.c, LV.i);
  $('mn').onclick = () => pickCity(LV.c);
}
function showMenu() {
  G_.run = false;
  if (document.exitPointerLock) document.exitPointerLock();
  document.body.classList.remove('play', 'done', 'levels');
  document.body.classList.add('menu');
  let all = 0,
    max = 0;
  CITIES.forEach((c, i) => {
    const s = c.levels.reduce((a, _, k) => a + starsOf(i, k), 0),
      m = c.levels.length * 3;
    all += s;
    max += m;
    $('ct-' + c.id).querySelector('em').innerHTML = `<i class="on">${STAR}</i>${s} из ${m}`;
  });
  $('sum').textContent = `Собрано звёзд: ${all} из ${max}`;
}
function pickCity(i) {
  G_.run = false;
  LV.pick = i;
  const c = CITIES[i];
  document.body.classList.remove('play', 'done');
  document.body.classList.add('menu', 'levels');
  $('cn').textContent = c.name;
  $('cs').textContent = c.sub;
  $('lvp').style.backgroundImage = `url(city-${c.id}.jpg)`;
  $('lvl').innerHTML = c.levels
    .map((l, k) => {
      const open = k === 0 || starsOf(i, k - 1) > 0;
      return `<button class="lv" data-k="${k}" ${open ? '' : 'disabled'}><b>${k + 1}</b><span><strong>${l.tt || l.t}</strong><small>${open ? l.d : 'Откроется после предыдущего задания'}${open ? (l.time ? ' · ' + sec(l.time) : '') : ''}</small></span><u>${stars(starsOf(i, k))}</u></button>`;
    })
    .join('');
  for (const b of $('lvl').children) b.onclick = () => play_(i, +b.dataset.k);
}

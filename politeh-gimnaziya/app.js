(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Время Нижнего Тагила: UTC+5 */
const t = new Date(Date.now() + 5 * 36e5);
const today = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()), wd = t.getUTCDay(), hr = t.getUTCHours() + t.getUTCMinutes() / 60;
const D = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }, DAY = 864e5;
const MON = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const say = ms => { const d = new Date(ms); return d.getUTCDate() + ' ' + MON[d.getUTCMonth()]; };
const pl = (n, a, b, c) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c);
const Y = [['1 четверть','2026-09-01','2026-10-25'],['Осенние каникулы','2026-10-26','2026-11-04',1],['2 четверть','2026-11-05','2026-12-30'],['Зимние каникулы','2026-12-31','2027-01-10',1],['3 четверть','2027-01-11','2027-03-27'],['Весенние каникулы','2027-03-28','2027-04-04',1],['4 четверть','2027-04-05','2027-05-26'],['Летние каникулы','2027-05-27','2027-08-31',1]].map(a => ({ n: a[0], a: D(a[1]), b: D(a[2]), h: !!a[3] }));
const OFF = ['2026-11-04','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04','2027-01-05','2027-01-06','2027-01-08','2027-02-22','2027-02-23','2027-03-08','2027-05-01','2027-05-03','2027-05-09','2027-05-10','2027-06-12'].map(D);
const cur = Y.findIndex(p => today >= p.a && today <= p.b), off = OFF.includes(today);

/* Полоса «Сейчас» */
const now = $('#now');
if (now) {
  const put = (id, a, b) => { $('#' + id + ' b').textContent = a; $('#' + id + ' span').textContent = b; };
  if (cur < 0) put('n1', 'Учебный год 2026/27', 'График нового года смотрите на официальном сайте');
  else { const p = Y[cur], nx = Y[cur + 1], left = Math.round((p.b - today) / DAY) + 1;
    put('n1', p.n, !nx ? 'До 31 августа' : p.h ? 'Занятия с ' + say(nx.a) + ', ' + (left === 1 ? 'уже завтра' : 'через ' + pl(left, 'день', 'дня', 'дней')) : 'Каникулы с ' + say(nx.a) + ', ' + (left === 1 ? 'уже завтра' : 'через ' + pl(left, 'день', 'дня', 'дней'))); }
  const free = off || (cur >= 0 && Y[cur].h);
  const state = (sat, wk, name) => { const end = wd === 6 ? sat : wk;
    if (free) return [name + ': праздники и каникулы', 'Часы могут отличаться, уточните по телефону 44-90-37'];
    if (wd === 0) return [name + ' закрыта', 'Воскресенье — выходной'];
    return hr >= 8 && hr < end ? [name + ' открыта до ' + end + ':00', wd === 6 ? 'По субботам с 8:00 до ' + end + ':00' : 'По будням с 8:00 до ' + end + ':00'] : [name + ' закрыта', (hr < 8 ? 'Откроется сегодня в 8:00' : wd === 6 ? 'Откроется в понедельник в 8:00' : 'Откроется завтра в 8:00')]; };
  put('n2', ...state(17, 19, 'Гимназия')); put('n3', ...state(13, 15, 'Столовая'));
}

/* Календарь учебного года */
const cal = $('#cal');
if (cal) {
  const names = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  const draw = first => { let h = '';
    for (let k = 0; k < 12; k++) { const y = 2026 + (k + 8 > 11), m = (k + 8) % 12, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), s = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
      h += `<div><h3>${names[m]}</h3><div class="g">${['пн','вт','ср','чт','пт','сб','вс'].map(x => `<abbr>${x}</abbr>`).join('')}`;
      for (let d = 1; d <= n; d++) { const u = Date.UTC(y, m, d), w = (s + d - 1) % 7, ex = first && u >= D('2027-02-15') && u <= D('2027-02-21');
        const c = u === today ? 'now' : OFF.includes(u) ? 'f' : ex || Y.some(p => p.h && u >= p.a && u <= p.b) ? 'h' : w > 4 ? 'we' : '';
        h += `<span class="d ${c}"${d === 1 ? ` style="grid-column:${s + 1}"` : ''}${u === today ? ' aria-label="Сегодня, ' + d + '"' : ''}>${d}</span>`; }
      h += '</div></div>'; }
    cal.innerHTML = h; };
  const b = $$('#who button'); draw(false);
  b.forEach(x => x.onclick = () => { b.forEach(y => y.setAttribute('aria-pressed', y === x)); draw(x.dataset.v === '1'); $('#extra').hidden = x.dataset.v !== '1'; });
}

/* Выпуск 2026: один кристалл — один человек */
const dots = $('#dots');
if (dots) {
  const S = JSON.parse(dots.dataset.s), kinds = []; S.pay.forEach(([, n], i) => { for (let j = 0; j < n; j++) kinds.push(i); });
  const total = kinds.length, col = [0, 1, 2, 3], els = kinds.map(k => { const i = document.createElement('i'); i.className = 'k' + col[k]; dots.append(i); return i; });
  // порядок по городам не связан с типом места: в источнике такой связки нет
  let mode = 'pay', tags = [];
  const lay = () => { const W = dots.clientWidth, small = W < 620, g = small ? 4 : 6; tags.forEach(x => x.remove()); tags = [];
    const groups = mode === 'pay' ? S.pay : S.city, cols = small ? 2 : mode === 'pay' ? 4 : 6;
    const s = small ? 13 : 19; dots.style.setProperty('--s', s + 'px');
    const cw = W / cols, per = Math.max(2, Math.floor((cw - (small ? 14 : 26)) / (s + g)));
    let k = 0, y = 0, rowH = 0;
    groups.forEach(([name, n], gi) => { const c = gi % cols; if (gi && !c) { y += rowH; rowH = 0; }
      const tag = document.createElement('span'); tag.innerHTML = `<b>${n}</b> ${name}`; tag.style.transform = `translate(${c * cw}px,${y}px)`; tag.style.maxWidth = cw - 12 + 'px'; dots.append(tag); tags.push(tag);
      const top = y + tag.offsetHeight + 10;
      for (let j = 0; j < n; j++, k++) { const e = els[k]; e.className = mode === 'pay' ? 'k' + kinds[k] : ''; e.style.transitionDelay = calm ? '0s' : (k % 17) * 14 + 'ms';
        e.style.transform = `translate(${c * cw + (j % per) * (s + g)}px,${top + Math.floor(j / per) * (s * 1.4 + g)}px)`; }
      rowH = Math.max(rowH, tag.offsetHeight + 10 + Math.ceil(n / per) * (s * 1.4 + g) + 22); });
    dots.style.height = y + rowH + 'px'; };
  const b = $$('#dotsw button'); b.forEach(x => x.onclick = () => { mode = x.dataset.v; b.forEach(y => y.setAttribute('aria-pressed', y === x)); lay(); });
  let w = 0; new ResizeObserver(() => { if (dots.clientWidth !== w) { w = dots.clientWidth; lay(); } }).observe(dots); document.fonts?.ready.then(lay);
}

/* Кружки: фильтр */
const clubs = $('#clubs');
if (clubs) {
  const li = $$('li', clubs), q = $('#cq') || { value: '' }, b = $$('#cf button'); let dir = '';
  const run = () => { const s = q.value.trim().toLowerCase().replace(/ё/g, 'е'); let n = 0;
    li.forEach(x => { const ok = (!dir || x.dataset.d === dir) && (!s || x.textContent.toLowerCase().replace(/ё/g, 'е').includes(s)); x.hidden = !ok; n += ok; });
    $('#cn').textContent = n ? 'Нашлось: ' + n : 'Ничего не нашлось. Попробуйте другое слово или нажмите «Все».'; };
  const go = () => document.startViewTransition && !calm && innerWidth > 760 ? document.startViewTransition(run) : run();
  q.oninput = run; b.forEach(x => x.onclick = () => { dir = x.dataset.v; b.forEach(y => y.setAttribute('aria-pressed', y === x)); go(); }); run();
}
const gs = $$('details[data-g]'); if (innerWidth > 760) gs.forEach(d => d.open = true);
const hq = $('#hq'); if (hq) hq.oninput = () => { const s = hq.value.trim().toLowerCase().replace(/ё/g, 'е'); let n = 0;
  gs.forEach(d => { let k = 0; $$('li', d).forEach(x => { x.hidden = !x.textContent.toLowerCase().replace(/ё/g, 'е').includes(s); k += !x.hidden; }); d.hidden = !k; d.open = s ? true : innerWidth > 760; n += k; });
  $('#hn').textContent = n ? '' : 'Такого имени в списке нет'; };

/* Копирование */
$$('.copy').forEach(b => b.onclick = async () => { const s = b.textContent; try { await navigator.clipboard.writeText(b.dataset.c); b.textContent = 'Скопировано'; } catch { b.textContent = 'Не вышло, выделите вручную'; } setTimeout(() => b.textContent = s, 1800); });

/* Кристалл */
const hc = $('#hero-c'); if (hc) { const c = Crystal(hc, { cut: 0, zoom: innerWidth < 760 ? 1.5 : 1.36, speed: .9, yaw: .3 }); c.cut = 1; }
const sc = $('#stone'); if (sc) {
  const c = Crystal(sc, { cut: 0, zoom: 1.5, speed: 3 }), it = $$('.tl li'), out = $('.stone output'); let at = -1;
  const f = () => { const line = innerHeight * (innerWidth < 760 ? .68 : .5); let i = 0; it.forEach((x, k) => { if (x.getBoundingClientRect().top < line) i = k; });
    if (i !== at) { at = i; out.textContent = it[i].dataset.y; c.cut = i / (it.length - 1); } };
  addEventListener('scroll', f, { passive: true }); f();
}

/* Раскол: прокрутка раздвигает половины и собирает обратно */
const oc = $('#open-c'); if (oc) {
  const c = Crystal(oc, { cut: 1, pitch: .34, spin: 0, yaw: .3 }), box = $('#open'), pin = $('.pin'); c.jump(1);
  const S = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const f = () => { const r = box.getBoundingClientRect(), p = Math.max(0, Math.min(1, -(r.top - 60) / (r.height - pin.offsetHeight)));
    if (r.bottom < 0 || r.top > innerHeight) return;
    const o = S(.14, .42, p) * (1 - S(.7, .88, p)), nar = innerWidth < 760;
    c.open(o * (nar ? .44 : .4), (nar ? 1.36 : 1.35) + o * (nar ? .42 : .28), .3 + p * 2.4);
    pin.style.setProperty('--a', 1 - S(.08, .18, p)); pin.style.setProperty('--b', S(.3, .44, p) * (1 - S(.66, .76, p))); pin.style.setProperty('--c', S(.84, .94, p)); };
  addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
}

/* Школьный день: шесть уроков с 8:30 до 14:05 */
const day = $('#day'); if (day) {
  const A = 8.5, B = 14 + 5 / 60, free = off || wd === 0 || wd === 6 || (cur >= 0 && Y[cur].h);
  day.innerHTML = [0, 1, 2, 3, 4, 5].map(i => `<i style="left:${i * 59 / 3.35}%;width:${40 / 3.35}%"></i>`).join('') + '<b></b><span style="left:0">8:30</span><span style="left:100%">14:05</span>';
  if (free) $('#daynow').textContent = 'Сегодня уроков нет' + (wd === 6 && !off && !Y[cur]?.h ? ' у 1–9 классов, а 10–11 учатся' : '') + '. В обычный день первый урок в 8:30, в понедельник сбор в 8:15 с подъёмом флага.';
  else if (hr >= A && hr <= B) { const b = $('b', day); b.style.display = 'block'; b.style.left = (hr - A) / (B - A) * 100 + '%'; }
}

/* Где я на странице */
const subs = $$('.sub a'); if (subs.length) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; subs.forEach(x => { const on = x.hash === '#' + e.target.id; on ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current');
    if (on) { const w = x.parentElement; w.scrollTo({ left: x.offsetLeft - w.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' }); } }); }), { rootMargin: '-35% 0px -60% 0px' });
  subs.forEach(x => { const t = document.getElementById(x.hash.slice(1)); t && io.observe(t); });
}

/* Поделиться, установка, работа без интернета */
const sb = $('#share'); if (sb) sb.onclick = async () => { const url = location.href.split('#')[0];
  try { if (navigator.share) return await navigator.share({ title: document.title, url }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); sb.textContent = 'Ссылка скопирована'; } catch { sb.textContent = url; } };
if (location.hostname.endsWith('github.io') && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
let ask; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; const b = document.createElement('button'); b.className = 'x2'; b.type = 'button'; b.textContent = 'Установить на телефон'; b.onclick = () => ask.prompt(); $('#install').replaceChildren(b); });

/* Поиск и меню */
const dlg = $('#dlg'), inp = $('#q'), hits = $('#hits'), menu = $('#menu'); let idx, sel = -1;
const norm = s => s.toLowerCase().replace(/ё/g, 'е'), esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const open = find => { dlg.showModal(); inp.value = ''; show(); if (find) inp.focus(); else $('.x').focus(); };
function show() {
  const s = norm(inp.value.trim()); menu.hidden = !!s; if (!s) { hits.innerHTML = ''; return; }
  idx ??= window.INDEX.map(r => ({ r, a: norm(r[0]), b: norm(r[0] + ' ' + r[1] + ' ' + (r[4] || '')) }));
  const w = s.split(/\s+/).map(x => x.length > 5 ? x.slice(0, -2) : x.length > 4 ? x.slice(0, -1) : x);
  const res = idx.map(o => ({ o, k: w.every(x => o.b.includes(x)) ? (w.every(x => o.a.includes(x)) ? 2 : 1) + (o.a.startsWith(w[0]) ? 1 : 0) : 0 })).filter(x => x.k).sort((a, b) => b.k - a.k).slice(0, 30);
  hits.innerHTML = res.map(({ o: { r } }) => `<a href="${esc(r[3])}"><b>${esc(r[0])}</b><i>${esc(r[2])}</i><small>${esc(r[1])}</small></a>`).join('') || '<p class="lead">Ничего не нашлось. Попробуйте одно слово: «каникулы», «питание», «робототехника».</p>';
}
inp.oninput = show;
$$('[data-find]').forEach(b => b.onclick = () => open(true)); $$('[data-menu]').forEach(b => b.onclick = () => open(false));
$('.x').onclick = () => dlg.close(); hits.onclick = e => e.target.closest('a') && dlg.close(); menu.onclick = hits.onclick;
addEventListener('keydown', e => { if (!dlg.open && (e.key === '/' || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); open(true); }
  if (dlg.open && /ArrowDown|ArrowUp/.test(e.key)) { const a = $$('a', hits); if (!a.length) return; e.preventDefault(); const i = a.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); (a[i] || (i < 0 ? inp : a[0])).focus(); } });
$('#dlg form').onsubmit = e => { e.preventDefault(); $('a', hits)?.click(); };
})();

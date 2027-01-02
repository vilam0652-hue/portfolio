// Проходит первое задание городов, где цель нужно снести
module.exports = async ({ p, fail }) => {
  for (const c of [0, 1, 2, 4]) {
    await p.evaluate((c) => {
      play_(c, 0);
    }, c);
    await p.waitForFunction(
      (c) => LV.def === CITIES[c].levels[0] && LV.tg.length && document.body.classList.contains('play'),
      c,
      { timeout: 90000 },
    );
    await p.waitForTimeout(3000);
    const r = await p.evaluate(() => {
      G_.run = true;
      let k = 0;
      const go = (n) => {
        for (let i = 0; i < n; i++) {
          tick(1 / 60);
          levelTick(1 / 60);
        }
        hud();
      };
      for (; k < 120 && !LV.end; k++) {
        const B = LV.tg.find((b) => !dead(b)) || LV.tg[0],
          r = B.rect;
        hammerHit(
          [r[0] + Math.random() * (r[2] - r[0]), 1.5 + Math.random() * 13, r[3] - Math.random() * (r[3] - r[1])],
          [0, -0.3, -1],
          2.3,
          1,
        );
        go(20);
      }
      go(200);
      return { t: LV.def.t, k, stars: LV.stars, end: LV.end };
    });
    console.log(`${r.t}: ударов ${r.k}, звёзд ${r.stars}`);
    if (!r.end || !r.stars) fail(r.t);
    await p.waitForTimeout(3500);
  }
};

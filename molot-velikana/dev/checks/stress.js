// Сносит по 4 здания в каждом городе и ищет детали, висящие без опоры
module.exports = async ({ E, S, fail }) => {
  for (const c of [0, 1, 2, 3, 4]) {
    const bad =
      await E(`(() => { resetWorld(CITIES[${c}]); G_.run = true; const far = b => Math.hypot(b.rect[0] - cam.x, b.rect[1] - cam.z), bad = [];
      for (const B of buildings.filter(b => b.name && b.rect).sort((a, b) => far(a) - far(b)).slice(0, 4)) { const r = B.rect; cam.x = (r[0] + r[2]) / 2; cam.z = r[3] + 12; adv(1);
        for (let q = 0; q < 18; q++) { hammerHit([r[0] + Math.random() * (r[2] - r[0]), 1.5 + Math.random() * 12, r[3] - Math.random() * (r[3] - r[1]) * .7], [0, -.3, -1], 2.3, 1); adv(.25); }
        adv(5); bad.push(...floating()); } return bad; })()`);
    if (bad.length) fail('висят детали: ' + bad.join(', '));
    await S('stress-' + c);
  }
};

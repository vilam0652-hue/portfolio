// Снимок стартового вида каждого города
module.exports = async ({ E, S, fail }) => {
  for (const c of [0, 1, 2, 3, 4]) {
    await E(`resetWorld(CITIES[${c}]);adv(1)`);
    await S('view-' + c);
  }
  const e = await E('gl.getError()');
  if (e) fail('ошибка WebGL ' + e);
};

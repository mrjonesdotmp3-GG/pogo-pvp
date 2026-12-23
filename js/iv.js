/*
  iv.js - the IV math. Nothing in here touches the screen.

  A Pokemon's CP comes from its base stats, its IVs and its level. In a league
  with a CP cap, the best IVs are the ones that give the most total stats
  without going over the cap. So for each of the 4,096 possible IV spreads we:

    1. find the highest level that stays at or under the cap
    2. multiply its three stats at that level (the "stat product")

  and then sort by stat product. The biggest is rank 1.
*/
const IV = (() => {
  const MAX_LEVEL = 50;

  // The game multiplies stats by one of these numbers, one per level, 1 to 50.
  const WHOLE_LEVELS = [
    0.094, 0.16639787, 0.21573247, 0.25572005, 0.29024988, 0.3210876, 0.34921268, 0.3752356, 0.39956728, 0.4225,
    0.44310755, 0.46279839, 0.48168495, 0.49985844, 0.51739395, 0.53435433, 0.55079269, 0.56675452, 0.58227891, 0.5974,
    0.61215729, 0.62656713, 0.64065295, 0.65443563, 0.667934, 0.68116492, 0.69414365, 0.70688421, 0.71939909, 0.7317,
    0.73776948, 0.74378943, 0.74976104, 0.75568551, 0.76156384, 0.76739717, 0.7731865, 0.77893275, 0.78463697, 0.7903,
    0.7953, 0.8003, 0.8053, 0.8103, 0.8153, 0.8203, 0.8253, 0.8303, 0.8353, 0.8403,
  ];

  // Add the half levels, so step 0 is level 1, step 1 is level 1.5, and so on.
  const STEPS = [];
  WHOLE_LEVELS.forEach((now, i) => {
    STEPS.push(now);
    const next = WHOLE_LEVELS[i + 1];
    if (next) STEPS.push(Math.sqrt((now * now + next * next) / 2));
  });

  const multiplier = (level) => STEPS[(level - 1) * 2];

  // base and ivs are both [attack, defense, hp]
  function cp(base, ivs, level) {
    const m = multiplier(level);
    const raw = (base[0] + ivs[0]) * Math.sqrt(base[1] + ivs[1]) * Math.sqrt(base[2] + ivs[2]) * m * m / 10;
    return Math.max(10, Math.floor(raw));
  }

  function statsAt(base, ivs, level) {
    const m = multiplier(level);
    return [(base[0] + ivs[0]) * m, (base[1] + ivs[1]) * m, Math.floor((base[2] + ivs[2]) * m)];
  }

  // The highest level at or under the cap. Halving the range each time finds it fast.
  function bestLevel(base, ivs, cap) {
    let low = 0;
    let high = STEPS.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (cp(base, ivs, 1 + middle / 2) <= cap) low = middle;
      else high = middle - 1;
    }
    return 1 + low / 2;
  }

  // All 4,096 spreads, best first. Kept once worked out, so sliders stay quick.
  const saved = {};
  function table(base, cap) {
    const key = `${base}|${cap}`;
    if (saved[key]) return saved[key];

    const rows = [];
    for (let a = 0; a <= 15; a++) {
      for (let d = 0; d <= 15; d++) {
        for (let h = 0; h <= 15; h++) {
          const ivs = [a, d, h];
          const level = bestLevel(base, ivs, cap);
          const [attack, defense, hp] = statsAt(base, ivs, level);
          rows.push({ ivs, level, cp: cp(base, ivs, level), product: attack * defense * hp });
        }
      }
    }
    rows.sort((x, y) => y.product - x.product);
    rows.forEach((row, i) => {
      const above = rows[i - 1];
      const tied = above && above.product - row.product < 1e-6;
      row.rank = tied ? above.rank : i + 1;
      row.percent = row.product / rows[0].product * 100;
    });
    return (saved[key] = rows);
  }

  const find = (base, cap, ivs) => table(base, cap).find((row) => row.ivs.join() === ivs.join());

  return { MAX_LEVEL, cp, statsAt, table, find };
})();

// Lets the math be tested outside a browser too.
if (typeof module !== 'undefined') module.exports = IV;

// Which moments of a zombie game are worth seeing once more at its end (film.js). Only arithmetic, runs in Node.
//   const moments = createMoments({ who: 'me' or the seat of another player, most: how many stay, keep(moment), free(moment) }); moments.add({ t, points, how, whom }) for each kill, moments.update(t) in every picture; moments.best = [{ kind: 'best', who, from, t: the last kill, kills, points, how, whom: the last one, score }, ...]
//   keep() is called once a moment is over and it is one of the best, free() when a better one came. moments.end() = nothing more comes, moments.reset() = another game
export const AFTER = 0.95, FALLS = 1.35, AGO = 2.6;   // s after the last kill and after a fall that are kept, s before a fall
export const MOST = 2;                          // moments of this player that are kept, of each of the others it is one
const APART = 1.3, LONG = 3.2, MORE = 0.3;      // s between two kills of one moment at most, s of all of them, how much each further kill makes all of them worth more

export function createMoments({ who = 'me', most = MOST, keep = () => {}, free = () => {} } = {}) {
  let best = [], now = null;
  function close() {
    const it = now; now = null;
    if (!it) return;
    it.score = it.points * (1 + MORE * (it.kills - 1));
    const worst = best.length < most ? null : best.reduce((a, b) => b.score < a.score ? b : a);
    if (worst && worst.score >= it.score) return;
    if (worst) { best = best.filter(b => b !== worst); free(worst); }
    best.push(it); keep(it);
  }
  return {
    get best() { return best; },
    add({ t, points, how = '', whom = null }) {
      if (now && (t - now.t > APART || t - now.from > LONG)) close();
      now ??= { kind: 'best', who, from: t, kills: 0, points: 0 };
      Object.assign(now, { t, how, whom }); now.kills++; now.points += points;
    },
    update(t) { if (now && t - now.t > APART) close(); },
    end: close,
    reset() { now = null; for (const it of best.splice(0)) free(it); }
  };
}
// What the film shows, in the order it happened: best = moments of all players, falls = of all who lie there. Alone it is MOST moments and the fall, with others the best one of everybody and all falls, everything shorter, so that it stays a short film. What is seen in a fall of the same player anyway is not shown twice
export function scenesOf(best, falls, many = false) {
  const fit = [...best].sort((a, b) => b.score - a.score).filter(b => { const own = falls.find(f => f.who === b.who); return !own || b.t < own.t - AGO || b.from > own.t; }).filter((b, i, all) => all.slice(0, i).filter(a => a.who === b.who).length < (many ? 1 : MOST));
  return [...fit.sort((a, b) => a.t - b.t), ...falls.map(f => ({ ...f, short: many })).sort((a, b) => a.t - b.t)];
}

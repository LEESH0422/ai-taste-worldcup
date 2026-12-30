// 대진, 진행, 점수 계산. 화면과 분리해 test/game.test.mjs에서 검사합니다.
(function (g) {
  const N = 16, MATCHES = 15;
  function order(seed) {
    let a = seed >>> 0;
    const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const o = [...Array(N).keys()];
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    return o;
  }
  // picks: 각 경기의 승자(0 = 왼쪽, 1 = 오른쪽). 후보 번호는 AI 순위 순서(0 = AI 1위)
  function play(seed, picks) {
    let round = order(seed), next = [], n = 0;
    const matches = [], reached = Array(N).fill(0); // 0 = 16강 탈락 ... 3 = 준우승, 4 = 우승
    for (;;) {
      for (let i = 0; i < round.length; i += 2) {
        const pair = [round[i], round[i + 1]];
        if (n >= picks.length) return { done: false, pair, size: round.length, index: i / 2 + 1, played: n };
        const w = pair[picks[n]], l = pair[1 - picks[n++]]; matches.push({ w, l }); reached[w]++; next.push(w);
      }
      if (next.length === 1) return { done: true, winner: next[0], reached, matches, played: n };
      round = next; next = [];
    }
  }
  // 한 경기에서 AI가 고른 쪽: 더 자주 언급한 후보. 똑같이 언급했거나 둘 다 언급하지 않으면 null
  function aiPick(items, id, { w, l }) {
    const rate = (i) => { const v = items[i].votes[id]; return v && v[1] > 0 ? v[0] / v[1] : null; };
    const a = rate(w), b = rate(l);
    return a === null || b === null || a === b ? null : a > b ? w : l;
  }
  // 비교 가능한 경기가 MIN_COMPARED보다 적은 AI는 우연일 수 있어 순위에서 제외
  const MIN_COMPARED = 5;
  function compare({ models, items }, matches) {
    return models.map((m) => {
      const p = matches.map((x) => [aiPick(items, m.id, x), x.w]).filter(([a]) => a !== null);
      return { ...m, compared: p.length, same: p.filter(([a, w]) => a === w).length };
    }).filter((m) => m.compared >= MIN_COMPARED)
      .sort((a, b) => b.same * a.compared - a.same * b.compared || b.compared - a.compared);
  }
  // 한 경기를 본 AI들의 반응: 고를 수 있었던 AI 수와 나와 같은 쪽을 고른 AI 수
  function reaction({ models, items }, match) {
    const p = models.map((m) => aiPick(items, m.id, match)).filter((x) => x !== null);
    return { compared: p.length, same: p.filter((x) => x === match.w).length };
  }
  // 대진이 같아도 고른 결과에 따라 뒤 경기의 상대가 달라진다. 그래서 친구가 더 높은 라운드까지 올린 후보를
  // 친구의 선택으로 보고, 같은 라운드에서 떨어진 두 후보는 비교하지 않는다(null)
  const friendPick = (reached, { w, l }) => reached[w] === reached[l] ? null : reached[w] > reached[l] ? w : l;
  function compareFriend(reached, matches) {
    const p = matches.map((x) => [friendPick(reached, x), x.w]).filter(([a]) => a !== null);
    return { compared: p.length, same: p.filter(([a, w]) => a === w).length };
  }
  // AI마다 언급한 비율의 차이가 가장 큰 후보. 비율을 아는 AI가 둘보다 적으면 null
  function split({ models, items }) {
    let top = null;
    for (const i of items) {
      const r = models.map((m) => ({ name: m.name, v: i.votes[m.id] })).filter((x) => x.v && x.v[1] > 0).sort((a, b) => b.v[0] / b.v[1] - a.v[0] / a.v[1]);
      if (r.length < 2) continue;
      const most = r[0], least = r.at(-1), gap = most.v[0] / most.v[1] - least.v[0] / least.v[1];
      if (gap > (top?.gap ?? 0)) top = { name: i.name, most, least, gap };
    }
    return top;
  }
  // 나만 고른 경기: 고를 수 있었던 AI가 셋 이상인데 모두 반대쪽을 고른 경기. AI가 많은 순
  const solo = (edition, matches) => matches.map((x) => ({ ...x, ...reaction(edition, x) })).filter((x) => x.compared >= 3 && !x.same).sort((a, b) => b.compared - a.compared);
  // AI마다 가장 자주 언급한 후보. 같은 횟수면 모두. 하나도 언급하지 않은 AI는 뺀다
  function tops({ models, items }) {
    return models.map((m) => {
      const r = items.map((i) => ({ name: i.name, v: i.votes[m.id] })).filter((x) => x.v && x.v[0] > 0 && x.v[1] > 0), max = Math.max(...r.map((x) => x.v[0] / x.v[1]));
      const best = r.filter((x) => x.v[0] / x.v[1] === max);
      return best.length ? { ai: m.name, names: best.map((x) => x.name), v: best[0].v } : null;
    }).filter(Boolean);
  }
  // 지난 측정 주와 비교한 순위 변화. 오른 만큼 양수, 후보 16개에 새로 들어왔으면 null
  const moves = (now, before) => Object.fromEntries(now.items.map((i) => { const p = before.items.find((x) => x.name === i.name); return [i.name, p ? p.rank - i.rank : null]; }));
  // 취향이 맞는 AI의 다음 추천: 내가 일찍(16강, 8강) 떨어뜨린 후보 중 그 AI가 가장 자주 언급한 것
  function next({ items }, reached, id) {
    const rate = (i) => { const v = items[i].votes[id]; return v && v[1] > 0 ? v[0] / v[1] : 0; };
    return items.map((_, i) => i).filter((i) => reached[i] <= 1 && rate(i) > 0).sort((a, b) => rate(b) - rate(a))[0] ?? null;
  }
  // 여러 주제의 결과를 AI별로 더한다. games: [{ edition, matches }]
  function total(games) {
    const sum = new Map();
    for (const { edition, matches } of games) for (const m of compare(edition, matches)) { const t = sum.get(m.id) ?? { id: m.id, name: m.name, same: 0, compared: 0 }; t.same += m.same; t.compared += m.compared; sum.set(m.id, t); }
    return [...sum.values()].sort((a, b) => b.same * a.compared - a.same * b.compared || b.compared - a.compared);
  }
  const stage = (r) => ["16강 탈락", "8강 탈락", "4강 탈락", "준우승", "우승"][r];
  g.Game = { N, MATCHES, order, play, stage, aiPick, compare, reaction, friendPick, compareFriend, split, solo, tops, moves, next, total };
})(globalThis);

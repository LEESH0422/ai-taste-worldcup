import test from "node:test";
import assert from "node:assert/strict";
import "../game.js";
const { Game } = globalThis;
const { order, play, compare, reaction, compareFriend } = globalThis.Game;
const items = [...Array(16).keys()].map((i) => ({ votes: { up: [16 - i, 20], down: [i, 20], flat: [3, 20], none: [0, 0] } }));
const models = ["down", "flat", "none", "up"].map((id) => ({ id, name: id }));
test("AI별 비교: 같은 취향, 반대 취향, 비교 불가를 구분한다", () => {
  const p = []; let s; while (!(s = play(9, p)).done) p.push(s.pair[0] < s.pair[1] ? 0 : 1);
  assert.equal(s.matches.length, 15);
  assert.deepEqual(compare({ models, items }, s.matches).map((m) => [m.id, m.same, m.compared]), [["up", 15, 15], ["down", 0, 15]]);
});
test("같은 시드는 같은 대진이고 후보가 겹치지 않는다", () => {
  assert.deepEqual(order(42), order(42)); assert.notDeepEqual(order(42), order(43));
  assert.equal(new Set(order(42)).size, 16);
});
test("15번 고르면 끝나고 단계별 인원이 맞는다", () => {
  for (let s = 1; s < 300; s++) {
    const p = [...Array(15)].map((_, i) => (s >> i % 9) & 1);
    assert.equal(play(s, p.slice(0, 14)).done, false);
    const r = play(s, p); assert.equal(r.done, true); assert.equal(r.reached[r.winner], 4);
    assert.deepEqual([0, 1, 2, 3, 4].map((k) => r.reached.filter((x) => x === k).length), [8, 4, 2, 1, 1]);
  }
});
test("항상 AI 상위를 고르면 AI 1위가 우승한다", () => {
  const p = []; let s; while (!(s = play(7, p)).done) p.push(s.pair[0] < s.pair[1] ? 0 : 1);
  assert.equal(s.winner, 0);
});
test("AI 반응: 고를 수 없는 AI는 빼고 센다", () => {
  assert.deepEqual(reaction({ models, items }, { w: 0, l: 5 }), { compared: 2, same: 1 });
  assert.deepEqual(reaction({ models: models.filter((m) => m.id === "none"), items }, { w: 0, l: 5 }), { compared: 0, same: 0 });
});
test("친구 비교: 똑같이 고르면 15번 모두 같고, 첫 라운드를 반대로 고르면 8번 모두 다르다", () => {
  for (let s = 1; s < 200; s++) {
    const p = [...Array(15)].map((_, i) => (s >> i % 7) & 1), a = play(s, p);
    assert.deepEqual(compareFriend(a.reached, a.matches), { compared: 15, same: 15 });
    const b = play(s, p.map((x) => 1 - x)), c = compareFriend(a.reached, b.matches.slice(0, 8));
    assert.deepEqual(c, { compared: 8, same: 0 });
  }
});
test("갈린 후보: 언급 비율 차이가 가장 큰 후보를 찾고, 자료가 없는 AI는 뺀다", () => {
  const d = Game.split({ models, items });
  assert.equal(d.name, items[0].name); assert.equal(d.most.name, "up"); assert.equal(d.least.name, "down");
  assert.equal(Game.split({ models: models.slice(1, 2), items }), null);
});
test("나만 고른 경기: AI 셋 이상이 모두 반대쪽을 고른 경기만 센다", () => {
  const three = ["a", "b", "c"].map((id) => ({ id, name: id })), it = [0, 1].map((i) => ({ votes: { a: [i, 5], b: [i, 5], c: [i, 5] } }));
  assert.equal(Game.solo({ models: three, items: it }, [{ w: 0, l: 1 }, { w: 1, l: 0 }]).length, 1);
  assert.equal(Game.solo({ models: three.slice(1), items: it }, [{ w: 0, l: 1 }]).length, 0);
});
test("AI별 1위: 같은 횟수면 모두 넣고, 언급이 없는 AI는 뺀다", () => {
  const t = Game.tops({ models, items }).map((x) => [x.ai, x.names.length]);
  assert.deepEqual(t, [["down", 1], ["flat", 16], ["up", 1]]);
});
test("순위 변화: 오르면 양수, 새 후보는 null", () => {
  assert.deepEqual(Game.moves({ items: [{ name: "a", rank: 1 }, { name: "b", rank: 2 }] }, { items: [{ name: "a", rank: 4 }] }), { a: 3, b: null });
});
test("다음 추천: 일찍 떨어뜨린 후보 중 그 AI가 가장 자주 언급한 것", () => {
  const reached = Array(16).fill(0); reached[0] = 4; reached[1] = 3; reached[2] = 1;
  assert.equal(Game.next({ items }, reached, "up"), 2); assert.equal(Game.next({ items }, reached, "none"), null);
});
test("주제 합계: AI별로 경기를 더한다", () => {
  const p = []; let s; while (!(s = play(9, p)).done) p.push(s.pair[0] < s.pair[1] ? 0 : 1);
  const g = { edition: { models, items }, matches: s.matches };
  assert.deepEqual(Game.total([g, g]).map((m) => [m.id, m.same, m.compared]), [["up", 30, 30], ["down", 0, 30]]);
});

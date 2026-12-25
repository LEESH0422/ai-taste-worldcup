// GenRank.com에서 카테고리별 상위 후보 16개와 AI별 언급 횟수를 받아 data.js에 저장합니다. (Node 18+, 설치할 패키지 없음)
// node scripts/fetch-data.mjs          순위 받기
// node scripts/fetch-data.mjs --list   고를 수 있는 카테고리 보기
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const at = (...p) => path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ...p);
const BASE = process.env.GENRANK_BASE || "https://www.genrank.com/api/v2";
const GAP = Number(process.env.GENRANK_GAP_MS || 6500); // 기본 키 한도: 1분 10회
const env = fs.existsSync(at(".env")) ? fs.readFileSync(at(".env"), "utf8") : "";
const KEY = process.env.GENRANK_API_KEY || env.match(/^GENRANK_API_KEY=(\S+)/m)?.[1];
if (!KEY?.startsWith("grk_")) { console.error(".env 파일에 GENRANK_API_KEY=grk_... 를 넣어 주세요."); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(at("topics.json"), "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function get(route, params = {}, pin = []) {
  for (let n = 0; ; n++) {
    await sleep(Math.max(0, last + GAP - Date.now())); last = Date.now();
    const res = await fetch(`${BASE}${route}?${new URLSearchParams([...Object.entries({ language: cfg.language, ...params }), ...pin.map((id) => ["pin", id])])}`, { headers: { Authorization: `Bearer ${KEY}` } });
    if (res.ok) return res.json();
    const b = await res.json().catch(() => ({}));
    if (n === 2 || !((res.status === 429 && b.code === "RATE_LIMITED") || res.status === 503)) throw new Error(`${route}: ${res.status} ${b.code ?? ""} ${b.error ?? ""}`);
    await sleep(1000 * Number(res.headers.get("retry-after") || 30));
  }
}
const cache = at(".cache", "categories.json");
let cats;
if (fs.existsSync(cache) && Date.now() - fs.statSync(cache).mtimeMs < 864e5) cats = JSON.parse(fs.readFileSync(cache, "utf8"));
else { cats = (await get("/categories")).categories; fs.mkdirSync(at(".cache"), { recursive: true }); fs.writeFileSync(cache, JSON.stringify(cats)); }
cats = cats.filter((c) => c.questions > 0 && c.brands >= 16);
if (process.argv.includes("--list")) { for (const c of cats) console.log(`${c.key}\t${c.name_ko}\t후보 ${c.brands}\t1위 ${c.leaders?.[0]?.name ?? "-"}`); process.exit(0); }
const find = (t) => t.key ? cats.find((c) => c.key === t.key) : cats.filter((c) => c.name_ko?.includes(t.search))
  .sort((a, b) => (b.name_ko === t.search) - (a.name_ko === t.search) || b.level - a.level || b.questions - a.questions)[0];
// 측정이 끝난 주만 사용
const runs = (await get("/runs")).runs.filter((r) => r.scope === "national");
if (runs.some((r) => r.status === "running")) { console.error("지금 새 순위를 측정하는 중입니다. 끝난 뒤 다시 실행해 주세요."); process.exit(1); }
const week = runs.filter((r) => r.status === "completed").map((r) => r.week_start).sort().at(-1);
if (!week) { console.error("측정이 끝난 주가 없습니다."); process.exit(1); }
// 예전 주도 남겨 이미 공유된 링크가 같은 결과를 보여주게 함
let old = [];
if (fs.existsSync(at("data.js"))) { const d = JSON.parse(fs.readFileSync(at("data.js"), "utf8").replace(/^[\s\S]*?=\s*/, "").replace(/;\s*$/, "")); if (!d.demo) old = d.topics; }
// 화면용 이름: topics.json의 rename이 우선, 없으면 끝의 "(웹툰)" 같은 설명만 뗌
const label = (t, n) => t.rename?.[n] ?? (n.replace(/\s*\([^()]*\)$/, "") || n);
// topics.json의 include: 순위가 낮아도 넣을 후보. 이름으로 id를 찾아 matrix의 pin으로 함께 받음
async function pins(t, c) {
  const out = new Map();
  for (const name of t.include ?? []) {
    const hits = (await get("/entities/search", { q: name })).entities.filter((e) => ["exact", "name", "alias"].includes(e.match?.kind));
    const e = hits.find((e) => e.categories?.some((x) => x.key === c.key)) ?? hits[0];
    if (e) out.set(e.id, name); else console.warn(`찾지 못함: ${name} (GenRank에 없는 이름)`);
  }
  return out;
}
const topics = [];
for (const t of cfg.topics) {
  const c = find(t);
  if (!c) { console.warn(`건너뜀: ${t.title} (후보 16개 이상인 카테고리 없음. --list로 확인)`); continue; }
  const editions = Object.fromEntries(Object.entries(old.find((o) => o.key === c.key)?.editions ?? {}).filter(([, e]) => e.models)); // AI별 데이터가 없는 옛 형식은 버림
  const skip = new Set(t.exclude); // 다른 종류가 섞인 후보. 이미 받은 순위에 있으면 다시 받아 다음 순위 후보로 채움
  const has = (n) => editions[week].items.some((i) => i.name === n);
  if (!editions[week] || editions[week].items.some((i) => skip.has(i.name)) || t.include?.some((n) => !has(n))) {
    const seen = new Set(), pin = await pins(t, c), name = (r) => pin.get(r.id) ?? label(t, r.name);
    const m = await get(`/categories/${encodeURIComponent(c.key)}/matrix`, { limit: 30 }, [...pin.keys()]);
    const models = m.surfaces.filter((s) => s.role === "scored").map((s) => ({ id: s.model_id, name: s.name }));
    for (const [id, n] of pin) if (!m.rows.some((r) => r.id === id && r.rank)) console.warn(`넣지 못함: ${n} (${t.title}에 순위 없음)`);
    const rows = m.rows.filter((r) => r.rank && !skip.has(r.name) && !seen.has(name(r)) && seen.add(name(r)));
    const must = rows.filter((r) => pin.has(r.id)), rest = rows.filter((r) => !pin.has(r.id)).slice(0, 16 - must.length);
    const items = [...must, ...rest].sort((a, b) => a.rank - b.rank).map((r) => ({
      name: name(r), rank: r.rank,
      votes: Object.fromEntries(r.cells.filter((x) => models.some((s) => s.id === x.model_id)).map((x) => [x.model_id, [x.mentions, x.trials]])),
    }));
    if (items.length < 16) { console.warn(`건너뜀: ${t.title} (고유 후보 ${items.length}개)`); continue; }
    editions[week] = { models, items };
  }
  for (const i of editions[week].items) i.name = label(t, i.name);
  topics.push({ key: c.key, title: t.title, editions });
  console.log(`${t.title} -> ${c.name_ko} (${c.key}): ${editions[week].items.map((i) => i.name).join(", ")}`);
}
if (!topics.length) { console.error("저장할 주제가 없습니다."); process.exit(1); }
fs.writeFileSync(at("data.js"), `window.WORLDCUP = ${JSON.stringify({ demo: false, topics }, null, 1)};\n`);
console.log(`저장 완료: ${week} 측정 주, 주제 ${topics.length}개`);

// 새 순위를 첫 화면과 주제별 페이지에도 반영
await import("./build-pages.mjs");

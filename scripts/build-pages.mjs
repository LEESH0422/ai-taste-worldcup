// data.js를 읽어 index.html의 제목과 첫 화면, 주제별 페이지(kpop/index.html 등), sitemap.xml을 만듭니다. 설치할 패키지 없음
// 화면은 index.html만 고치세요. 주제별 페이지는 index.html을 복사해 만들므로 직접 고치면 다음 실행 때 사라집니다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../game.js";
import "../art.js";
const { Game, Art } = globalThis;
const at = (...p) => path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ...p);
const SITE = process.env.SITE_URL || "https://leesh0422.github.io/ai-taste-worldcup/";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const icon = (key) => `<svg class="icon" viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${Art.iconPath(key)}"/></svg>`;
const put = (html, name, body) => html.replace(new RegExp(`(<!--${name}:[^\\n]*-->\\n)[\\s\\S]*?(<!--/${name}-->)`), (_, a, b) => `${a}${body}\n${b}`);

const { topics } = JSON.parse(fs.readFileSync(at("data.js"), "utf8").replace(/^[\s\S]*?=\s*/, "").replace(/;\s*$/, ""));
const head = ({ title, text, url, image, base }) => `${base ? `<base href="${base}">\n` : ""}<title>${esc(title)}</title>
<meta name="description" content="${esc(text)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(text)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}og/${image}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`;

const latest = (t) => { const w = Object.keys(t.editions).sort(); return { week: w.at(-1), now: t.editions[w.at(-1)], before: t.editions[w.at(-2)] }; };
const source = (t, week) => `<p class="src">출처: <a href="https://www.genrank.com/ko-kr/c/${encodeURIComponent(t.key)}">GenRank.com ${esc(t.title)} 순위</a> (${week} 측정 주)</p>`;
// AI들이 1위로 꼽은 후보와 꼽은 AI 수. 많은 순
const firsts = (e) => { const c = new Map(); for (const x of Game.tops(e)) for (const n of x.names) c.set(n, [...(c.get(n) ?? []), x.ai]); return [...c].sort((a, b) => b[1].length - a[1].length); };
const board = topics.map((t) => ({ t, ...latest(t) })).map((x) => ({ ...x, first: firsts(x.now) })).sort((a, b) => b.first.length - a.first.length);
const fresh = ({ now, before }) => before ? Object.entries(Game.moves(now, before)).filter(([, m]) => m === null).map(([n]) => n) : [];
const boardHtml = `<div class="week"><h2>이번 주, AI마다<br>1위가 이렇게 달라요</h2><p>같은 질문에 AI가 가장 자주 추천한 후보예요. 횟수가 같은 공동 1위는 모두 적었어요.</p>
${board.map((x) => `<section><h3><a href="${Art.slug(x.t.key)}/">${esc(x.t.title)}</a> 1위 후보 ${x.first.length}개</h3>
<ul>${x.first.map(([n, ais]) => `<li><b>${esc(n)}</b><small>${esc(ais.join(", "))}</small></li>`).join("")}</ul>${fresh(x).length ? `\n<p class="src">1위와 별개로 이번 주 16강에 새로 들어온 후보: ${esc(fresh(x).join(", "))}</p>` : ""}
${source(x.t, x.week)}</section>`).join("\n")}</div>`;

const home = `<main id="app"><div class="page home"><h1>나랑 취향이<br>비슷한 AI는?</h1><p>뭐 볼지, 어디 갈지 못 정했을 때 둘 중 하나만 15번 고르세요. 취향이 맞는 AI를 찾아 다음 후보를 추천해 드려요.</p><div class="cats">
${topics.map((t, i) => `<a href="${Art.slug(t.key)}/" data-start="${esc(t.key)}" style="--c:${Art.COLORS[i % 8]}">${icon(t.key)}<span>${esc(t.title)}<small>AI 종합 1위 ${esc(latest(t).now.items[0].name)}</small></span></a>`).join("\n")}
</div>
${boardHtml}</div></main>`;
let index = fs.readFileSync(at("index.html"), "utf8");
index = put(index, "head", head({ title: "AI 취향 월드컵", text: "뭐 볼지, 어디 갈지 못 정했을 때 둘 중 하나만 15번 고르세요. 취향이 제일 비슷한 AI를 찾아 다음 후보를 추천해 드려요.", url: SITE, image: "home" }));
index = put(index, "main", home);
fs.writeFileSync(at("index.html"), index);

for (const [n, t] of topics.entries()) {
  const slug = Art.slug(t.key), { week, now: e, before } = latest(t), d = Game.split(e), mv = before ? Game.moves(e, before) : {};
  const move = (n) => !(n in mv) || mv[n] === 0 ? "" : mv[n] === null ? `<em class="up">새로</em>` : mv[n] > 0 ? `<em class="up" role="img" aria-label="${mv[n]}계단 상승">▲${mv[n]}</em>` : `<em role="img" aria-label="${-mv[n]}계단 하락">▼${-mv[n]}</em>`;
  const ais = e.models.length, rate = (x) => `${x.name} ${x.v[1]}번 중 ${x.v[0]}번`;
  const main = `<main id="app"><div class="hero" style="--c:${Art.COLORS[n % 8]}">${icon(t.key)}<div class="page"><h1>${esc(t.title)}<br>월드컵</h1><p>${esc(Art.guide(t.key).when)} 15번만 고르세요. AI ${ais}개 중 취향이 맞는 AI를 찾아 다음 후보를 추천해 드려요.</p>
<div class="act"><button data-start="${esc(t.key)}">시작하기</button><a href="./">다른 주제</a></div></div></div>
<div class="page topic"><h2>AI가 많이 추천한 후보 16</h2>
<ol class="rank">
${e.items.map((i) => `<li><b>${i.rank}위</b><span>${esc(i.name)}</span>${move(i.name)}</li>`).join("\n")}
</ol>
${source(t, week)}
<div class="finds"><h2>AI마다 1위로 꼽은 후보</h2>
<table><thead><tr><th scope="col">AI</th><th scope="col">1위</th><th scope="col">언급</th></tr></thead><tbody>
${Game.tops(e).map((x) => `<tr><td>${esc(x.ai)}</td><td class="pick">${esc(x.names.join(", "))}</td><td>${x.v[1]}번 중 ${x.v[0]}번</td></tr>`).join("\n")}
</tbody></table></div>
${d ? `<div class="finds"><h2>AI끼리 의견이 크게 갈린 후보</h2><p><b>${esc(d.name)}</b>추천 답변에서 언급한 횟수가 ${esc(rate(d.most))}, ${esc(rate(d.least))}으로 달라요.</p></div>` : ""}</div></main>`;
  let page = put(index, "head", head({ title: `${t.title} 월드컵, 나랑 취향이 비슷한 AI는?`, text: `${e.items.slice(0, 3).map((i) => i.name).join(", ")} 등 ${t.title} 후보 16개 중 하나씩 고르고, AI ${ais}개와 취향을 비교해 보세요.`, url: `${SITE}${slug}/`, image: slug, base: "../" }));
  page = put(page, "main", main).replace("<body>", `<body data-topic="${esc(t.key)}">`).replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- scripts/build-pages.mjs가 만든 파일입니다. index.html을 고치세요. -->\n');
  fs.mkdirSync(at(slug), { recursive: true });
  fs.writeFileSync(at(slug, "index.html"), page);
}
const urls = ["", ...topics.map((t) => `${Art.slug(t.key)}/`), "credits.html"];
fs.writeFileSync(at("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`페이지 ${topics.length + 1}개를 만들었습니다.`);

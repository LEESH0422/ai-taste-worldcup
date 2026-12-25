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

const home = `<main id="app"><div class="page home"><h1>나랑 취향이<br>비슷한 AI는?</h1><p>둘 중 하나, 15번만 고르세요.</p><div class="cats">
${topics.map((t, i) => `<a href="${Art.slug(t.key)}/" data-start="${esc(t.key)}" style="--c:${Art.COLORS[i % 8]}">${icon(t.key)}${esc(t.title)}</a>`).join("\n")}
</div></div></main>`;
let index = fs.readFileSync(at("index.html"), "utf8");
index = put(index, "head", head({ title: "AI 취향 월드컵", text: "둘 중 하나, 15번만 고르세요. 나와 취향이 제일 비슷한 AI를 찾아드려요.", url: SITE, image: "home" }));
index = put(index, "main", home);
fs.writeFileSync(at("index.html"), index);

for (const [n, t] of topics.entries()) {
  const slug = Art.slug(t.key), week = Object.keys(t.editions).sort().at(-1), e = t.editions[week], d = Game.split(e);
  const ais = e.models.length, rate = (x) => `${x.name} ${x.v[1]}번 중 ${x.v[0]}번`;
  const main = `<main id="app"><div class="hero" style="--c:${Art.COLORS[n % 8]}">${icon(t.key)}<div class="page"><h1>${esc(t.title)}<br>월드컵</h1><p>둘 중 하나를 15번 고르면, AI ${ais}개 중 나랑 취향이 제일 비슷한 AI를 알려드려요.</p>
<div class="act"><button data-start="${esc(t.key)}">시작하기</button><a href="./">다른 주제</a></div></div></div>
<div class="page topic"><h2>AI가 많이 추천한 후보 16</h2>
<ol class="rank">
${e.items.map((i) => `<li><b>${i.rank}위</b>${esc(i.name)}</li>`).join("\n")}
</ol>
<p class="src">출처: <a href="https://www.genrank.com/ko-kr/c/${encodeURIComponent(t.key)}">GenRank.com ${esc(t.title)} 순위</a> (${week} 측정 주)</p>
${d ? `<div class="finds"><h2>AI끼리 의견이 크게 갈린 후보</h2><p><b>${esc(d.name)}</b>추천 답변에서 언급한 횟수가 ${esc(rate(d.most))}, ${esc(rate(d.least))}으로 달라요.</p></div>` : ""}</div></main>`;
  let page = put(index, "head", head({ title: `${t.title} 월드컵, 나랑 취향이 비슷한 AI는?`, text: `${e.items.slice(0, 3).map((i) => i.name).join(", ")} 등 ${t.title} 후보 16개 중 하나씩 고르고, AI ${ais}개와 취향을 비교해 보세요.`, url: `${SITE}${slug}/`, image: slug, base: "../" }));
  page = put(page, "main", main).replace("<body>", `<body data-topic="${esc(t.key)}">`).replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n<!-- scripts/build-pages.mjs가 만든 파일입니다. index.html을 고치세요. -->\n');
  fs.mkdirSync(at(slug), { recursive: true });
  fs.writeFileSync(at(slug, "index.html"), page);
}
const urls = ["", ...topics.map((t) => `${Art.slug(t.key)}/`), "credits.html"];
fs.writeFileSync(at("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`페이지 ${topics.length + 1}개를 만들었습니다.`);

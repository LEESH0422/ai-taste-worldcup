// 후보 색과 무늬, 주제 아이콘, 국기. 관광지 사진은 photos.js에 있습니다.
// 아이콘은 직접 그린 것이고, 국기는 flag-icons(MIT, flags/LICENSE.txt)입니다.
(function (g) {
  const INK = "#17130f", WHITE = "#fff";
  // 앞 8개는 밝은 색(검은 글자), 뒤 8개는 짙은 색(흰 글자)
  const COLORS = ["#ffc92e", "#ff8161", "#6fd6a6", "#7cc4ff", "#ff9ecb", "#b9a5ff", "#c3e04f", "#ffa33c",
    "#4d5a10", "#0b6b4f", "#c4213f", "#6a2bc4", "#0a6680", "#a8206f", "#7a3e12", "#1c2456"];
  const PATTERNS = ["dots", "stripes", "checks", "waves", "rings"];
  // 100x100 칸에 그린 한 색 그림. 겹친 부분은 뚫립니다(evenodd)
  const ICONS = {
    lightstick: "M50 4a28 28 0 1 1 0 56a28 28 0 1 1 0-56ZM50 14l5.6 12 13 1.500-9.600 9 2.600 13L50 43l-11.600 6.500 2.600-13-9.600-9 13-1.500ZM39 63h22v7H39ZM43 73h14l-2 23H45Z",
    tv: "M10 26h32L28 8l5-4 17 20L67 4l5 4-14 18h32a6 6 0 0 1 6 6v48a6 6 0 0 1-6 6H80l4 10h-8l-5-10H29l-5 10h-8l4-10H10a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6ZM50 76C36 66 30 60 30 52c0-11 14-14 20-4 6-10 20-7 20 4 0 8-6 14-20 24Z",
    clapper: "M6 46h88v44a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6ZM41 56v30l26-15ZM4 26L88 4l4 15L8 41ZM22 21.300l10 13.400 12-3.100-10-13.500ZM50 14l10 13.400 12-3.200-10-13.400Z",
    mic: "M50 4a18 18 0 0 1 18 18v20a18 18 0 0 1-36 0V22A18 18 0 0 1 50 4ZM20 44h7a23 23 0 0 0 46 0h7a30 30 0 0 1-26 29.700V88h16v8H30v-8h16V73.700A30 30 0 0 1 20 44Z",
    bubble: "M12 8h76a8 8 0 0 1 8 8v48a8 8 0 0 1-8 8H50L28 94V72H12a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8ZM43 18h14l-3.500 26h-7ZM50 49a6 6 0 1 1 0 12a6 6 0 1 1 0-12Z",
    plane: "M50 2c5 0 8 7 8 14v20l38 24v10L58 58v20l12 10v8l-20-6-20 6v-8l12-10V58L4 70V60l38-24V16c0-7 3-14 8-14Z",
    star: "M50 4l14 30 33 4-24 23 6 33-29-16-29 16 6-33L3 38l33-4Z",
  };
  const TOPICS = { "content-music-kpop": "lightstick", "content-tv-kdramas": "tv", "content-film-korean": "clapper", "content-tv-reality": "mic", "content-webtoons": "bubble", "places-travel-countries": "plane" };
  // 주제별 페이지의 폴더 이름. 없으면 GenRank 카테고리 key를 그대로 씁니다
  const SLUGS = { "content-music-kpop": "kpop", "content-tv-kdramas": "kdrama", "content-film-korean": "korean-movie", "content-tv-reality": "variety", "content-webtoons": "webtoon", "places-travel-countries": "travel" };
  // 주제별로 이 게임을 쓰는 순간, 결과에서 바로 찾아보는 버튼
  const naver = (word) => (n) => "https://search.naver.com/search.naver?query=" + encodeURIComponent(`${n} ${word}`);
  const GUIDES = {
    "content-music-kpop": { when: "뭐 들을지 못 정했을 때", label: "YouTube에서 듣기", url: (n) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(`${n} 노래`) },
    "content-tv-kdramas": { when: "오늘 밤 뭐 볼지 못 정했을 때", label: "볼 수 있는 곳 찾기", url: naver("드라마 OTT") },
    "content-film-korean": { when: "주말에 볼 영화를 못 정했을 때", label: "볼 수 있는 곳 찾기", url: naver("영화 OTT") },
    "content-tv-reality": { when: "밥 먹으면서 볼 예능을 못 정했을 때", label: "볼 수 있는 곳 찾기", url: naver("예능 OTT") },
    "content-webtoons": { when: "다음에 읽을 웹툰을 못 정했을 때", label: "웹툰 찾기", url: naver("웹툰") },
    "places-travel-countries": { when: "다음 여행지를 못 정했을 때", label: "여행 정보 찾기", url: naver("여행") },
  };
  const FLAGS = Object.fromEntries("일본:jp 베트남:vn 태국:th 대만:tw 이탈리아:it 몰디브:mv 싱가포르:sg 스페인:es 필리핀:ph 인도네시아:id 말레이시아:my 스위스:ch 뉴질랜드:nz 튀르키예:tr 터키:tr 포르투갈:pt 이집트:eg 대한민국:kr 한국:kr 미국:us 프랑스:fr 영국:gb 독일:de 호주:au 오스트레일리아:au 캐나다:ca 중국:cn 홍콩:hk 마카오:mo 몽골:mn 라오스:la 캄보디아:kh 미얀마:mm 인도:in 네팔:np 스리랑카:lk 부탄:bt 우즈베키스탄:uz 카자흐스탄:kz 아랍에미리트:ae 카타르:qa 요르단:jo 이스라엘:il 모로코:ma 튀니지:tn 케냐:ke 탄자니아:tz 남아프리카공화국:za 마다가스카르:mg 모리셔스:mu 세이셸:sc 그리스:gr 크로아티아:hr 슬로베니아:si 체코:cz 오스트리아:at 헝가리:hu 폴란드:pl 네덜란드:nl 벨기에:be 덴마크:dk 노르웨이:no 스웨덴:se 핀란드:fi 아이슬란드:is 아일랜드:ie 조지아:ge 몰타:mt 멕시코:mx 쿠바:cu 페루:pe 볼리비아:bo 칠레:cl 아르헨티나:ar 브라질:br 콜롬비아:co 코스타리카:cr 피지:fj 팔라우:pw 괌:gu".split(" ").map((x) => x.split(":")));
  const style = (i) => ({ color: COLORS[i % 16], ink: i % 16 < 8 ? INK : WHITE, pattern: PATTERNS[i % 5] });
  const guide = (key) => GUIDES[key] ?? { when: "둘 중 하나를 못 고르겠을 때", label: "찾아보기", url: naver("") };
  const slug = (key) => SLUGS[key] ?? key;
  const iconPath = (key) => ICONS[TOPICS[key] ?? "star"];
  const flag = (key, name) => key === "places-travel-countries" && Object.hasOwn(FLAGS, name) ? `flags/${FLAGS[name]}.svg` : null;
  function icon(key) {
    const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    s.setAttribute("viewBox", "0 0 100 100"); s.setAttribute("class", "icon"); s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", iconPath(key)); p.setAttribute("fill", "currentColor"); p.setAttribute("fill-rule", "evenodd"); s.append(p); return s;
  }
  g.Art = { COLORS, guide, slug, style, icon, iconPath, flag };
})(globalThis);

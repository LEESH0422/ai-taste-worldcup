# AI 취향 월드컵

나와 취향이 제일 비슷한 AI는 누구일까? 둘 중 하나를 15번 고르면, 경기마다 각 AI가 어느 쪽을 더 자주 추천했는지 비교해 가장 비슷한 AI를 알려줍니다. 뭐 볼지, 어디 갈지 못 정했을 때 쓰면 됩니다.

**바로 해보기** · https://leesh0422.github.io/ai-taste-worldcup/

순위는 GenRank.com API에서 받은 실제 데이터이며 `data.js`에 저장되어 있습니다.

## 무엇을 보여주나

- **다음 추천**: 취향이 맞는 AI가 자주 언급하지만 내가 일찍 떨어뜨린 후보를 골라, 볼 수 있는 곳이나 여행 정보를 찾는 링크와 함께 보여줍니다.
- **AI마다 다른 1위**: 같은 질문에 AI별로 가장 자주 언급한 후보를 횟수와 함께 비교합니다.
- **지난주와 달라진 순위**: 저장해 둔 지난 측정 주와 비교해 오르내린 후보와 새 후보를 표시합니다.
- **전체 결과**: 해본 주제를 모아 가장 비슷한 AI를 계산합니다. 기록은 이 브라우저에만 저장됩니다.
- **오류 안내**: 순위 파일을 받지 못하면 이유와 다시 시도 버튼을 보여줍니다.

## 실행

`index.html`을 브라우저로 엽니다. 설치할 것은 없습니다.

## 새 순위 받기 (Node 18 이상)

1. https://www.genrank.com/api-key 에서 키를 발급받습니다.
2. `.env.example`을 `.env`로 복사하고 키를 넣습니다.
3. `node scripts/fetch-data.mjs`를 실행합니다.
4. 출력된 카테고리와 후보가 맞는지 봅니다. 다르면 `node scripts/fetch-data.mjs --list`로 key를 찾아 `topics.json`의 `"key"`를 고칩니다.

주제마다 `"include"`에 순위가 낮아도 넣을 후보를, `"exclude"`에 뺄 후보를, `"rename"`에 화면에 보일 이름을 적을 수 있습니다. 뺀 자리는 다음 순위 후보가 채웁니다.

배포된 사이트는 GitHub Actions(`.github/workflows/update.yml`)가 매주 새 순위를 받아 갱신합니다. 키는 저장소 Secrets의 `GENRANK_API_KEY`에 넣습니다. PC에서 직접 받으려면 매주 일요일 측정이 끝난 뒤 3번을 다시 실행합니다. 지난주 순위도 남겨 두어 공유된 링크의 결과가 바뀌지 않습니다.

## 주제별 페이지

`kpop/`, `kdrama/`, `korean-movie/`, `variety/`, `webtoon/`, `travel/`은 `node scripts/build-pages.mjs`가 `index.html`과 `data.js`로 만듭니다. 순위를 새로 받으면 자동으로 다시 만들어집니다. 화면을 고칠 때는 `index.html`만 고치고 이 명령을 실행하세요. 폴더 이름은 `art.js`의 `SLUGS`, 공유 이미지는 `og/`에 있습니다. 다른 주소에 배포하면 `SITE_URL` 환경 변수로 주소를 바꿉니다.

## 쓴 API

GenRank.com API v2의 `/categories`, `/runs`, `/categories/{key}/matrix`(AI별 언급 횟수), `/entities/search`(순위 밖 후보 찾기)를 씁니다.

## 친구와 비교

결과 링크를 받은 사람은 같은 측정 주, 같은 대진으로 게임합니다. 고른 결과에 따라 뒤 경기의 상대가 달라지므로, 더 높은 라운드까지 올린 후보를 친구의 선택으로 보고 비교합니다. 서버 없이 링크에 선택 기록만 담습니다.

## 색, 아이콘, 국기

`art.js`에 있습니다. 저작권과 초상권 문제가 없도록 후보 사진은 쓰지 않습니다. 예외로 "여행 갈 나라"에는 위키미디어 공용의 자유 이용 사진을 쓰며, 작가와 라이선스는 [credits.html](credits.html)에, 화면 설정은 `photos.js`에 있습니다. 사진이 없는 나라는 국기만 나옵니다. 아이콘은 직접 그렸고, 국기는 [flag-icons](https://github.com/lipis/flag-icons)(MIT)입니다. 주제를 바꾸면 `TOPICS`에 아이콘을 지정하세요. 지정하지 않으면 별이 나옵니다.

## 배포와 테스트

GitHub Pages 등에 폴더를 그대로 올리면 됩니다. API 키는 `.env`에만 두고 커밋하지 마세요.
테스트: `node --test test/game.test.mjs`

- [기획 검토와 점수 계산](REVIEW.md)
- [개발 로드맵](ROADMAP.md)

출처: GenRank.com

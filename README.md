# Devil's Shot Bar (공개 웹 버전)

술집 카운터에서 즐기는 보드게임 열 가지와 스토리 모드(7일, 결말 3). Frenemy Shots, Pick Your Poison, Black & Whiteout, Shades of Proof, Cover Charge, Top Shelf, Another Round, Wallbanger, One for the Road, Flip Your Lid.

- 완성본은 `dist/` 폴더다. 통째로 올리고 시작 파일은 `index.html`이다. 더블클릭으로도 열린다.
- 로그인, 랭킹, GA4를 실제로 연결하는 일은 [HANDOFF.md](HANDOFF.md)에 있다.

| 명령 | 하는 일 |
|---|---|
| `npm install` | esbuild 설치 |
| `npm run build` | `dist/` 만들기. python3에 `fonttools`, `brotli`가 있어야 한다(글꼴 줄이기) |
| `npm run dev` | http://127.0.0.1:8080 에서 보기 |
| `npm test` | 규칙과 AI 시험. 자동 대국이 많아 몇 분 걸린다 |

| 파일 | 하는 일 |
|---|---|
| `config.js` | GA4 측정 ID, Firebase 웹 설정. 다시 묶지 않고 `dist/config.js`만 고쳐도 된다 |
| `src/backend.js` | 로그인, 별명, 계정 기록의 이음새. 지금은 내 컴퓨터에서만 되는 시험용 계정 |
| `src/egg.js` | 이스터에그의 조건과 저장, 숨은 체스의 대사. 이 버전에만 있다 |
| `src/chess/` | 숨은 체스(규칙, 컴퓨터, 화면, 기물 그림). 로비의 나이트를 연달아 세 번 누르면 열린다 |
| `src/track.js` | 사용 기록(GA4) |
| `src/spin.js` | 선 뽑기(먼저 두는 쪽 = 랜덤). 병목이 가리키는 쪽이 선 |
| `src/rank.js`, `src/badge.js` | 랭킹 동기화와 표시, 뱃지와 점수 |
| `src/main.js`, `index.html` | 시작 문, 로비, 대화상자, 판 진행 |
| `src/<게임>/` | `rules.js`(규칙), `ai.js`(컴퓨터), `game.js`(화면). twelve, card, duel, fade, cover, rack, rail, wall, road, insh |
| `src/story.js`, `src/days.js`, `src/guide.js` | 스토리 모드의 진행, 날마다의 대본, 게임 화면 위 규칙 안내 |
| `src/net.js`, `src/people.js` | 온라인 대국의 짝짓기와 손님 표시. 서버가 없어 화면에는 나오지 않는다 |
| `src/draw.js`, `src/table.js`, `src/devil.js` | 그림, 술집 장면, 초상 |
| `vendor/`, `bgm/`, `art/`, `icon/` | 글꼴(OFL), 배경음악(공개 전 교체 대상, `HANDOFF.md` 5절), 그림, 아이콘과 공유 그림 |

화면 글은 `tr('한글', 'English')`와 `data-en`에 두 언어를 나란히 적는다. 게임 제목은 두 언어에서 같다.

게임 더하기: `src/<이름>/`을 만들고 `main.js`의 `GAMES`, `worker.js`의 `AI`, `lobby.js`의 `LOOK`과 `ART`, `badge.js`의 `ICON`에 넣는다. 금 뱃지만 주는 게임은 `badge.js`의 `HARD`에도 넣는다. 계정 기록의 뱃지는 `게임:난이도` 글자라 순서를 신경 쓸 필요가 없다.

# 인수인계: GA4, Firebase, GCP 연결

## 지금 상태

| 항목 | 상태 |
|---|---|
| 게스트로 시작 | 완성. 뱃지는 그 브라우저에만 남고 랭킹에는 올라가지 않는다 |
| Google로 로그인, 별명 | 어댑터 완성(`src/firebase.js`, 2026-12-19). `config.js`의 `firebase`가 비어 있어 아직 꺼져 있다. 비어 있으면 내 컴퓨터에서는 시험용 계정, 공개 주소에서는 "준비 중" |
| 랭킹 | Firestore 어댑터 완성, Firebase 프로젝트 설정 전. 시험용 계정에는 가짜 세 명(Sample A, B, C)이 함께 보인다 |
| GA4 | 코드는 완성, 측정 ID가 비어 있음 |
| 온라인 대국 | 서버가 없어 숨김 |
| 배경음악 | 4곡 모두 교체 대상. 사내 도구로 만든 곡이라 공개판에 실을 수 없다(5절) |

## 1. GA4

`config.js`의 `ga4`에 측정 ID(`G-...`)를 넣으면 켜진다. 비어 있으면 Google에 아무 요청도 하지 않는다. 내 컴퓨터에서는 콘솔의 `__arcade.tracked`로 쌓인 기록을 볼 수 있다.

| 이벤트 | 언제 | 매개변수 |
|---|---|---|
| `gate_view` | 시작 문이 보임(로그인이 남아 있지 않은 방문) | |
| `guest_start` / `login` / `login_fail` / `logout` / `delete_account` | 시작 방식 | `login`: `method`(google, trial) |
| `set_nickname` | 별명이 계정에 저장됨(별명은 보내지 않음) | |
| `egg_found` | 이스터에그를 처음 찾음 | `egg`(long, regular, chess) |
| `chess_ask` | 로비의 나이트를 세 번 눌러 에타노르가 체스를 물음. 수락하면 `game_start`의 `game`이 chess로 온다 | |
| `select_game` | 로비에서 게임을 고름 | `game` |
| `game_start` | 판 시작 | `game`, `mode`(ai, two), `level`, `first`, `match`, `play_no`(이번 방문의 몇 번째 판) |
| `game_end` | 판이 끝나거나 나감 | `game`, `mode`, `level`, `result`, `ply`, `seconds` |
| `unlock_achievement` | 뱃지를 처음 받음 | `achievement_id`(예 `duel:hard`) |
| `post_score` | 내 점수가 오름 | `score` |
| `open_ranking`, `open_collection`, `story_tap`, `change_language` | 단추 | `change_language`: `to` |

- `result`: 컴퓨터와 둘 때 `win`, `lose`, `draw`, `quit`. 둘이서는 `green`, `pink`, `draw`, `quit`. `quit`의 `ply`는 0이다.
- 판 도중 탭을 닫거나 옵션에서 새 게임을 시작하면 `game_end`가 남지 않는다. 완주율은 `game_end`(quit 제외) ÷ `game_start`로 보고, 차이는 이탈로 읽는다.
- `game`, `mode`, `level`, `result`는 GA4 관리 화면에서 맞춤 측정기준으로 등록해야 보고서에 나온다.
- 게임 코드: twelve = Frenemy Shots, card = Pick Your Poison, duel = Black & Whiteout, fade = Shades of Proof, cover = Cover Charge, rack = Top Shelf, rail = Another Round, wall = Wallbanger, road = One for the Road, insh = Flip Your Lid.
- wall, road, insh는 컴퓨터와 어려움으로만 두고 금 뱃지만 준다.
- 스토리 모드의 판도 `game_start`, `game_end`로 남는다(`mode`는 `ai`). `story_tap`은 Story mode 단추를 누른 횟수다.

## 2. Firebase 로그인과 랭킹

`src/backend.js`의 `connect()`가 같은 파일 위쪽에 적힌 꼴(`user`, `restore`, `signIn`, `signOut`, `load`, `setNick`, `save`, `top`)의 객체를 돌려주면 끝이다. 다른 파일은 고치지 않아도 된다. 시험용 계정 `trial()`이 그대로 본보기다.

1. Firebase 프로젝트에서 Authentication의 Google 제공업체와 Firestore를 켠다.
2. (끝남) `src/firebase.js`에 어댑터가 있고, `cfg.firebase.apiKey`가 있을 때만 `connect()`가 돌려준다. SDK(13.5.1)는 번들에 넣지 않고 설정이 있을 때만 gstatic CDN에서 받는다(번들에 넣으면 `main.js`가 388KB → 994KB). 남은 일: 웹 앱 설정을 `config.js`의 `firebase`에 넣고, 저장소의 `firestore.rules`를 에뮬레이터로 시험한 뒤 올린다.
3. Authentication의 승인된 도메인에 배포 주소를 넣는다.

지킬 것:
- `signIn`은 누른 순간 바로 `signInWithPopup`을 부른다. 앞에 다른 `await`를 두면 브라우저가 팝업을 막는다. 사용자가 닫은 경우(`auth/popup-closed-by-user`, `auth/cancelled-popup-request`)는 `null`을 돌려준다.
- `load`는 읽기에 실패하면 던진다. `null`은 "새 계정"이라는 뜻이라, 실패를 `null`로 돌려주면 기존 기록을 덮는다.
- `setNick`은 별명 번호(정수)를 받는다. 같은 별명을 여럿이 쓸 수 있어 겹침 확인은 없다.
- `save`는 트랜잭션으로 저장된 뱃지와 합친다. 두 기기에서 동시에 이겨도 사라지지 않게 한다.
- Google 이름, 사진, 이메일은 `user`에도 Firestore에도 넣지 않는다. 화면에는 별명만 나온다.

로그인 순서: `signIn` → `load` → 입장. 별명은 꾸밈말과 술 이름을 주사위로 뽑아 정하고(`src/nick.js`), 글자를 직접 받지 않는다. 첫 게임에 들어가기 전에 한 번 정하며 그 뒤에는 바꿀 수 없다. 계정에 별명이 있으면 그것을 쓰고, 없으면 로그인하자마자 별명 창을 띄운다(이 브라우저에서 쓰던 별명이 먼저 보이고 주사위로 바꿀 수 있다). 고른 것을 `setNick`으로 올린다. 별명이 없는 계정의 기록은 저장하지 않는다.

Firestore 제안:
- `players/{uid}`: `nick`(별명 번호, `nick.js`의 `pack` 값), `score`, `badges`, `tale`, `eggs`, `stats`, `updatedAt`. 순위는 `score > 0`을 내림차순 열 명, 내 순위는 나보다 높은 사람 수 + 1(`getCountFromServer`).

보안 규칙 초안(아직 시험하지 않음. 에뮬레이터로 확인한 뒤 쓴다):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /players/{uid} {
      function ok(d) {
        return d.keys().hasOnly(['nick', 'score', 'badges', 'tale', 'eggs', 'stats', 'updatedAt'])
          && d.nick is int && d.nick >= 1 && d.nick < 65536
          && d.score is int && d.score >= 0 && d.score <= 5000
          && (!('tale' in d) || (d.tale is int && d.tale >= 0 && d.tale < 343))
          && d.badges is list && d.badges.size() <= 24
          && (!('eggs' in d) || (d.eggs is list && d.eggs.size() <= 64))
          && (!('stats' in d) || (d.stats is map && d.stats.size() <= 32))
          && d.updatedAt == request.time;
      }
      allow read: if true;
      allow create: if request.auth.uid == uid && ok(request.resource.data);
      allow update: if request.auth.uid == uid && ok(request.resource.data)
        && request.resource.data.badges.hasAll(resource.data.badges);
      allow delete: if request.auth.uid == uid;
    }
  }
}
```

- 별명은 정해진 낱말의 번호라 욕설 거르기가 필요 없다. 한 번 정한 별명을 못 바꾸게 서버에서도 막으려면 `update` 규칙에 `request.resource.data.nick == resource.data.nick`을 더한다.
- `eggs`는 찾은 이스터에그의 이름 목록, `stats`는 게임 id마다 끝낸 판 수다(`src/egg.js`). 둘 다 늘기만 하고, 다른 기기의 기록과는 합집합과 큰 값으로 합친다. 점수와 랭킹 순위에는 쓰지 않는다. 다만 `top`이 돌려주는 줄에 `eggs`가 있어야 랭킹에서 체스를 이긴 사람의 별명의 꾸밈말이 "체스왕"으로 바뀌어 보인다(저장된 `nick`은 그대로다). `stats`만 바뀐 때는 따로 저장하지 않고 다음 저장(입장, 컬렉션이나 랭킹 열기, 새 뱃지, 새 이스터에그) 때 함께 올라간다.
- `nick.js`의 낱말 목록은 순서를 바꾸지 말고 끝에 덧붙인다. 번호가 곧 저장 값이다.
- 게임을 더하면 만점 5000과 뱃지 24개를 같이 올린다(게임 열 개, 그중 셋은 금 뱃지만).
- `tale`은 스토리 진행 값(0~342)이다. `save`가 `{ score, badges, tale }`를 받고 `load`가 `tale`을 돌려줘야 다른 기기에서 스토리가 이어진다. 장부에서 처음부터 다시 하면 0으로 저장되므로 `tale`은 줄어들 수 있다.
- 승패는 브라우저에서 정해지므로 코드를 고쳐 점수를 올리는 것은 이 규칙으로 막지 못한다. 문제가 되면 수순을 서버(Cloud Functions, Cloud Run)로 보내 `rules.js`로 다시 판정한다.

## 3. 배포

- GitHub Pages: `main`에 올리면 `.github/workflows/static.yml`이 `npm run build`로 `dist/`를 만들어 배포한다. `dist/`는 저장소에 넣지 않는다. 빌드는 `ganeum-vitals.js`와 `CNAME`도 `dist/`에 복사한다.
- `dist/`를 그대로 올린다(약 16MB, 그중 배경음악 9.2MB). 주소가 모두 상대 경로라 하위 경로도 된다. Firebase Hosting이면 `public`은 `dist`.
- 파일 이름에 해시가 없다. `index.html`, `main.js`, `config.js`, `fonts.css`는 `Cache-Control: no-cache`, `art/`, `bgm/`은 길게 잡는다.
- 공유 그림은 주소가 정해진 뒤 `index.html`에 `og:image`(절대 주소, `icon/share.jpg` 1280×720)와 `og:url`을 넣는다.
- 서비스 계정 키는 저장소와 `config.js`에 두지 않는다. Firebase 웹 설정(`apiKey` 등)은 공개돼도 되는 값이지만 GCP에서 HTTP 리퍼러 제한을 건다.

## 4. 공개 전에 정할 것

- 끝난 것: 외부 공개 승인, 게임 규칙 사용권(사용자 확인 2026-12-17).
- 배경음악: 공개 전에 4곡을 모두 바꾼다(5절). 2026-12-17에 적었던 "배경음악 사용권 확인"은 2026-12-19에 바뀌었다.
- 개인정보 안내: 처리방침(`privacy.html`, 시행 2026-12-20)과 탈퇴(계정 화면의 기록 삭제)를 넣었다. 수집 항목이나 위탁 업체가 바뀌면 `privacy.html`도 고친다. 법률 검토는 받지 않았다.
- 쿠키 동의: 유럽 방문자를 받으면 GA4를 켜기 전에 동의를 받아야 한다. 지금 코드는 ID가 있으면 바로 켠다.

## 5. 배경음악 교체

지금 `bgm/`의 4곡은 사내 음원 생성 도구로 만든 것이라 공개판에 그대로 실을 수 없다. 공개 전에 외부 도구로 다시 만들어 같은 파일 이름으로 바꿔 넣는다. 파일 이름과 형식이 같으면 코드는 고칠 것이 없다.

### 바꿀 파일

| 파일 | 쓰는 곳 | 지금 길이 | 지금 음량 | 불러오는 때 |
|---|---|---|---|---|
| `bgm/lobby.mp3` | 첫 화면, 스토리 대화 장면 | 177.4초(92 BPM, 68마디) | -19.4 LUFS | 처음부터 |
| `bgm/game.mp3` | 게임 화면 | 117.7초(90 BPM, 44마디와 반 박) | -19.6 LUFS | 처음부터 |
| `bgm/final.mp3` | 스토리 7일째 앞 세 판 | 144.5초(85 BPM) | -20.0 LUFS | 그 판에 들어갈 때 |
| `bgm/final4.mp3` | 스토리 7일째 넷째 판 | 163.8초(85 BPM) | -20.1 LUFS | 그 판에 들어갈 때 |

- 형식은 넷 다 MP3 128kbps, 44.1kHz, 스테레오다. 네 곡 합계 9.2MB.
- 넷 다 `index.html`의 `<audio loop>`로 끝없이 돈다. 곡 끝과 처음이 이어지지 않으면 2~3분마다 끊기는 소리가 난다.
- 가사와 목소리가 없는 연주곡이어야 한다. 대사를 읽는 화면 뒤에 깔린다.

### 어떤 도구로 만드나 (2026-12-19 조사)

| 도구 | 음원 생성 | 공개 배포 조건 | 판단 |
|---|---|---|---|
| Claude | 못 한다. 프롬프트 작성과 ffmpeg 후처리 명령 작성까지만 된다 | 해당 없음 | 프롬프트 다듬기에 쓴다 |
| ChatGPT | 확인된 기능 없음. OpenAI가 음악 모델을 개발 중이라는 보도(2025-10)만 있고 출시 발표는 찾지 못했다 | 해당 없음 | 프롬프트 다듬기에 쓴다 |
| Suno | 된다 | 유료 요금제(Pro, Premier)를 쓰는 동안 만든 곡만 상업적 이용 가능. 무료로 만든 곡은 비상업 전용이고 나중에 결제해도 소급되지 않는다 | 1순위 |
| ElevenLabs Music | 된다 | 무료 요금제는 상업적 이용 금지, 유료는 요금제별 권리 표를 따른다. 여러 플랫폼에 내고 수익을 내는 게임("Studio Games")은 셀프 요금제에서 빠져 있다 | 2순위. 권리 표 확인 뒤 |
| Stable Audio | 된다(연주곡 전용) | 공식 FAQ는 상업적 이용에 유료 구독이 필요하다고 하고, 다른 정리 글은 무료도 된다고 해서 서로 어긋난다 | 약관 원문 확인 뒤 |
| Gemini 앱(Lyria 3.5) | 된다. 2026-09부터 모든 사용자 | 생성물 배포와 판매를 다룬 문구를 찾지 못했다. 개발자 포럼 질문에 Google 답이 없다 | 보류 |
| Udio | 된다 | 2025-10부터 내려받기가 막혀 있다 | 제외 |

- 권장: Suno 유료 요금제에서 4곡을 만든다. 결제한 상태에서 만들고, 그 요금제의 내려받기 한도 안에서 내려받는다. 구독을 끝내도 그동안 만든 곡의 권리는 남는다고 Suno 도움말에 적혀 있다.
- 이 게임은 무료이고 광고가 없지만, 공개 배포를 비상업으로 볼지는 약관마다 다르다. 무료 요금제 곡은 쓰지 않는다(조사한 사람의 판단).
- Suno와 Udio는 학습 데이터 소송이 진행 중이라는 보도가 있다(2026-04 기준). 이 점이 걸리면 학습 데이터를 라이선스 받았다고 밝힌 ElevenLabs Music이나 Stable Audio로 간다.
- 위 표는 검색 결과 요약이고 약관 원문 전체를 읽은 것이 아니다. 결제 전에 아래 "출처"의 공식 약관을 직접 확인한다.

### 프롬프트 (3판, 2026-12-19)

옛 곡을 만든 프롬프트는 기록에 없다. 아래는 옛 4곡을 측정한 값에 맞춰 지은 것이다. 귀로 들은 것이 아니라 수치와 스펙트로그램으로 읽은 것이므로 악기 이름은 추정이다.

2판 프롬프트는 버린다. "half-time feel at 92", "very little high end"라고 적은 탓에 2판으로 만든 곡(v2)이 느리고 먹먹하게 나왔다. 옛 곡과 v2를 같은 방법으로 잰 차이는 아래와 같다.

| 항목 | 옛 곡 (lobby / game / final / final4) | v2 | 뜻 |
|---|---|---|---|
| 저음(30~150Hz) 타격의 주기 | 184 / 178.5 / 56.5 / 56.5 BPM | 123 / 60.5 / 56.5 / 84.5 BPM | 옛 로비와 게임 곡은 킥과 베이스가 180대 박마다 친다. v2는 절반 이하로 쳐서 90으로 들린다 |
| 고음(6kHz 위) 타격 수 | 초당 3.3 / 3.7 / 2.7 / 3.9 | 초당 1.6 / 1.1 / 0.6 / 1.1 | 옛 곡은 하이햇과 스네어가 박마다 들린다 |
| 1~4kHz 에너지 | 7.7 / 3.9 / 2.4 / 4.5% | 0.6 / 0.4 / 0.1 / 0.3% | v2는 리드와 타악의 중고음이 거의 없다 |
| 4~11kHz 에너지 | 2.16 / 1.22 / 0.69 / 1.85% | 0.01 / 0.01 / 0.01 / 0.03% | 위와 같다 |
| 음색 중심(centroid 중앙값) | 2432 / 2008 / 1662 / 2264Hz | 402 / 307 / 279 / 498Hz | v2가 5배쯤 어둡다 |
| 최대값과 평균의 차(crest) | 15.0 / 14.6 / 14.2 / 14.8dB | 8.1 / 9.7 / 8.4 / 8.3dB | v2는 타격의 날이 없다 |

조성은 그대로 쓴다: `lobby` C 으뜸(3음 약함), `game` D 단조, `final` D 단조, `final4` C 단조. 250Hz 아래 비중(로비와 게임 80% 안팎, 7일째 두 곡 90% 안팎)도 그대로다. 저음 비중은 지키되 그 위에 중고음 타악과 리드를 얹는 것이 3판의 요점이다.

도구에 "Instrumental" 옵션이 있으면 켜고, 실제 음악가나 곡 이름은 넣지 않는다. "half-time"이라는 낱말은 쓰지 않는다.

`lobby.mp3` (첫 화면과 대화 장면)

```
Instrumental only, no vocals. Fast dark electronic dance groove at 184 BPM, 4/4, counted and felt at 184, not at 92. Kick drum on every beat (four-on-the-floor at 184), snare or clap on beats 2 and 4, crisp closed hi-hats on every beat with open hats on the off-beats. Thick gated synth bass in C playing a driving eighth-note pattern locked to the kick, C-Bb-F-G movement, no clear major or minor third. Bright square-wave synth lead with a short catchy stepped melody, clearly audible presence in the 1-4 kHz range, retro arcade character. Punchy transients, not over-compressed. Bass-heavy but with clear sparkling top end from hats and lead. Mischievous late-night devil's bar mood, energetic and bouncy. Constant drive from first bar to last, no intro build-up, no breakdown, no fade-out. Seamless loop, about 3 minutes.
```

`game.mp3` (게임 화면)

```
Instrumental only, no vocals. Fast dark minimal electronic groove at 180 BPM, 4/4, counted and felt at 180, not at 90. Kick drum on every beat, dry snare on beats 2 and 4, tight closed hi-hats on every beat. Gated synth bass in D minor playing a steady driving pattern locked to the kick, Dm-Bb-Gm-A. Sparse square-wave synth lead with long held notes and rests, quieter and less busy than a title theme but still clearly audible. Punchy transients, crisp hats. Tense and focused: the rhythm section keeps running fast while the melody stays calm. Even energy with no drops and no dynamic changes. No intro build-up, no breakdown, no fade-out. Seamless loop, about 2 minutes.
```

`final.mp3` (스토리 7일째 앞 세 판)

```
Instrumental only, no vocals. Dark cinematic bass music at 170 BPM, 4/4, for a final wager against a devil. Fast ticking closed hi-hats on every beat at 170 keep the pulse running the whole time, including the quiet sections. Massive sustained sub-bass drone on D. Long 808 kicks with downward pitch slides hitting every three beats (a 3-against-4 tresillo pattern over the fast hats). Cracking snare with audible snap, accelerating snare-roll risers into each drop, cold synth pads with some upper harmonics. Quiet ominous sections alternating with heavy sub drops every 8 bars. Sub-heavy mix but with crisp, clearly audible hats and snare on top. Menacing, urgent. No fade-out, no final hit. Seamless loop, about 2 minutes 30 seconds.
```

`final4.mp3` (스토리 7일째 넷째 판, 마지막 판)

```
Instrumental only, no vocals. The same dark cinematic bass music at 170 BPM pushed to its peak for the very last round, C minor. Fast rolling hi-hats in sixteenth notes with constant ticking on every beat at 170, never dropping out. Massive sub-bass drone on C, long 808 kicks with downward pitch slides every three beats, hard cracking snare, accelerating snare-roll risers. Bright harmonic-rich saw synth chord stabs, loud and clearly present in the 1-4 kHz range, stacked over cold pads. Busier than the previous round: more drops, denser percussion, brighter top end. All-or-nothing tension. No fade-out, no final hit. Seamless loop, about 2 minutes 45 seconds.
```

합성 코드로 직접 만들 때의 합격 기준(옛 곡 측정값, 22.05kHz 모노 STFT 2048/256 기준):

| 파일 | 박 | 저음 타격 | 고음 타격 | 60Hz 아래 | 60~250Hz | 1~4kHz | 4~11kHz | centroid | crest |
|---|---|---|---|---|---|---|---|---|---|
| `lobby` | 184 BPM, 길이 177.4초 안팎 | 초당 약 2.9 | 초당 약 3.3 | 17% | 64% | 7% 이상 | 2% 이상 | 2400Hz 안팎 | 14dB 이상 |
| `game` | 180 BPM, 길이 117.7초 안팎 | 초당 약 3.2 | 초당 약 3.7 | 17% | 67% | 4% 이상 | 1% 이상 | 2000Hz 안팎 | 14dB 이상 |
| `final` | 170 BPM, 길이 144초 안팎 | 초당 약 1.8(세 박마다) | 초당 약 2.7 | 56% | 35% | 2% 이상 | 0.7% 이상 | 1700Hz 안팎 | 14dB 이상 |
| `final4` | 170 BPM, 길이 163.8초 안팎 | 초당 약 2.1 | 초당 약 3.9 | 55% | 31% | 4% 이상 | 1.8% 이상 | 2300Hz 안팎 | 14dB 이상 |

- 길이는 옛 곡과 같게 둔다. 184 BPM으로 세면 로비는 136마디, 180으로 세면 게임은 88마디, 170으로 세면 `final` 102마디와 `final4` 116마디다.
- 타악에는 6kHz 위까지 닿는 노이즈 성분(하이햇, 스네어의 스냅)을 넣는다. v2는 6kHz 위가 0.0%였다.
- 리미터나 강한 압축으로 crest를 10dB 아래로 누르지 않는다. 음량은 -19 ~ -20 LUFS에 맞추되 타격의 날을 남긴다.
- `final`과 `final4`는 한 장면에서 이어 들으므로 같은 음색으로 만든다.
- 옛 곡 파일을 참조 음원이나 샘플로 쓰지 않는다. 사내 도구 산출물이 새 곡에 섞이면 바꾸는 뜻이 없어진다.
- 곡마다 여러 번 만들어 고른다. 고를 때는 20초 듣고 끝내지 말고 대사를 읽으며 두 바퀴를 돌려 본다.

### 받은 곡을 게임에 넣기

1. WAV(없으면 가장 높은 음질의 MP3)로 내려받는다.
2. 반복 구간을 마디 경계에서 자른다. 4/4에서 한 마디는 `240 ÷ BPM`초다. 92 BPM 68마디면 `68 × 240 ÷ 92 = 177.39`초. 생성 도구가 말한 BPM과 실제가 다를 수 있으니 파형에서 첫 박을 찾아 맞춘다.
3. 음량을 -19 ~ -20 LUFS로 낮춘다. 이보다 크면 효과음이 묻힌다.
4. MP3 128kbps, 44.1kHz, 스테레오로 저장하고 태그를 지운다.

```
ffmpeg -ss <첫 박 시각> -t <반복 길이> -i 원본.wav -af loudnorm=I=-19.5:TP=-2:LRA=11 -ar 44100 -ac 2 -map_metadata -1 -c:a libmp3lame -b:a 128k bgm/lobby.mp3
```

5. `npm run build` 뒤 브라우저에서 곡이 끝나고 처음으로 돌아가는 순간을 네 곡 모두 듣는다. 끊기면 2번의 길이를 다시 맞춘다. MP3는 앞뒤에 짧은 무음이 붙어 이음새가 아주 조금 벌어질 수 있다. 옛 곡은 끝의 여운을 곡 머리에 겹치고 마지막 3ms를 줄여서 가렸다.
6. 음량 확인: `ffmpeg -i bgm/lobby.mp3 -af loudnorm=print_format=summary -f null -`의 `Input Integrated` 값.

위 명령은 이 폴더에서 돌려 보지 않았다(6번의 측정 명령만 돌렸다).

### 바꾼 뒤

- 어느 도구, 어느 요금제, 만든 날짜, 프롬프트를 이 절에 적어 둔다. 권리를 증명할 기록이 된다.
- 지금 상태 표와 4절의 배경음악 줄을 고친다.
- 사내용 원본에는 새 곡을 되돌려 넣지 않아도 된다. 동기화할 때 `bgm/`은 공개판 것을 지킨다.

### 출처

- Suno 권리와 소유: https://help.suno.com/en/categories/550145-rights-ownership , https://help.suno.com/en/articles/2416769 , https://help.suno.com/en/articles/9601985
- ElevenLabs Music 약관과 권리 표: https://elevenlabs.io/music-terms , https://elevenlabs.io/eleven-music-model-specific-terms
- Stable Audio: https://stableaudio.com/faqs , https://stableaudio.com/pricing , https://stability.ai/terms-of-service
- Gemini 앱의 Lyria: https://blog.google/innovation-and-ai/products/gemini-app/lyria-3/ , https://discuss.ai.google.dev/t/commercial-use-and-youtube-publishing-rights-for-lyria-3-5-music-generated-via-paid-gemini-api/189157
- OpenAI 음악 모델 보도: https://techcrunch.com/2025/10/25/openai-reportedly-developing-new-generative-music-tool
- 도구 비교(2차 자료): https://fast.io/resources/suno-alternatives-2026/ , https://stability.ai/explainers/stable-audio-vs-competitors-licensing-export-rights-and-self-hosting-compared

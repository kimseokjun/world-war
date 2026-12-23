# 동아시아 쟁탈전

동아시아 65구역이나 세계 176구역에서 AI 나라들과 땅을 다투는 실시간 전략 게임. 브라우저에서 바로 돌아가고 서버가 필요 없어.

플레이: https://kimseokjun.github.io/world-war/

## 특징

- 돌리고 확대할 수 있는 입체 지구본 (메뉴에서 평면 지도로 전환)
- 도시와 일반 땅, 건물 12종과 예약, 시대 3단계
- 육지 행군, 항구 상륙, 미사일 폭격, 공수, 사드 요격
- 동맹(최대 2개국), 지역 보너스 13곳, 안개
- AI 난이도 3종, 한반도 1대1 튜토리얼

## 폴더

| 폴더 | 내용 |
|---|---|
| `src/engine.ts` | 게임 규칙. 화면을 전혀 모르고, 밸런스 수치는 `RULES`에 모여 있음 |
| `src/ai.ts` | AI 판단과 외교, 난이도 |
| `src/ui.ts` | 화면, 입력, 저장 |
| `src/globe.ts` | 입체 지구본과 건물 모형 (three.js) |
| `src/tutorial.ts` | 튜토리얼 단계 |
| `docs/` | GitHub Pages로 배포되는 완성본. JS는 `src`를 빌드한 결과 |
| `data/` | 지도 생성 스크립트. 원본(Natural Earth 1:10m 행정구역)은 용량이 커서 빼 둠 |
| `tools/` | 밸런스 시뮬레이션 |

## 개발

```
npm install
npm run build    # src를 docs로 빌드
npm start        # http://localhost:8080
npm run sim      # AI끼리 40판, 판 길이 확인
npm run winrate  # 손이 느린 사람을 흉내 내서 승률 확인
```

`src`를 고친 뒤 `npm run build`를 하고 `docs`까지 같이 커밋해야 배포에 반영돼.

## 출처

- 지도: [Natural Earth](https://www.naturalearthdata.com/) (퍼블릭 도메인)
- 3D: [three.js](https://threejs.org/) r160 (MIT)

## 맵

| 맵 | 구역 | 나라 | 승리 | 파일 |
|---|---|---|---|---|
| 동아시아 | 65 | 8 + 소국 3 | 60% | `docs/map.json` |
| 세계 | 176 | 12 + 소국 8 | 35% | `docs/earth.json` |

세계 맵은 `data/earth.py` → mapshaper → `earth_post.mjs` → `earth_sea.py` → `earth_conf.py` 순서로 만든다. 구역 이름과 나누는 기준은 `earth.py`, 나라 수와 승리 조건은 `earth_conf.py`에 있다. 시뮬은 `M=docs/earth.json node tools/winrate.mjs 1 1 20`처럼 돌린다.

## 멀티플레이

방 코드 4자리로 최대 8명. 서버에서 게임을 돌리지 않고, Supabase Realtime의 broadcast로 **명령만** 주고받는다(`src/net.ts`). 데이터베이스는 쓰지 않는다.

- 방장이 0.5초마다 그동안 모인 명령을 한 묶음(프레임)으로 돌리고, 모두가 같은 순서로 실행한다. 규칙이 난수까지 상태 안에 있어서 결과가 똑같다.
- 10초마다 결과를 견줘서 어긋난 사람은 방장의 상태를 받아 맞춘다.
- 방장이 5초쯤 조용하면 다음 자리 사람이 이어받는다. 끊긴 사람의 나라는 AI가 맡고, 같은 기기로 같은 코드에 들어오면 돌려받는다.
- 상태를 바꾸는 조작을 새로 만들면 반드시 `ui.ts`의 `CMD`에 넣고 `act()`로 부른다. 직접 바꾸면 사람마다 판이 달라진다.

혼자 시험하기: `npm i ws && node tools/relay.mjs 8201`을 켜고 `docs`를 띄운 뒤 `?relay=ws://localhost:8201`을 붙여 연다. 같은 브라우저에서 창을 여러 개 열 땐 `&as=아무이름`으로 사람을 나눈다.

## 정책과 도시 한도

- 정책 카드: 중세 시대부터 지식으로 카드 3장 중 하나를 고른다(`POLICIES`, `RULES.policy`). n번째 비용은 150×n, 최대 10개.
- 도시 한도: 시대별 2·3·5개에 땅 6곳마다 1개(`RULES.cities`, `RULES.cityLand`).

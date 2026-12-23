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

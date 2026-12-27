# 서버
- 표는 `schema.sql` (Supabase `text-rpg` 프로젝트의 `hex` 스키마). 그쪽 migration 기록에는 넣지 않았다.
- 함수 이름은 `hex`. `docs/hex/engine.js`, `server.js`, `hex.json`을 이 저장소의 정해진 커밋에서 가져온다. 규칙을 바꾸면 커밋 번호를 바꿔서 함수를 다시 올려야 한다.
- 서버는 저절로 안 생긴다. 열고 싶을 때 `insert into hex.games(round, no, speed, level, opens_ms, closes_ms, map)`로 한 줄 넣는다(round는 새 번호, no는 1, speed 75, level 1, 시각은 ms, map은 asia, europe, mideast, oceania, namerica, samerica, africa 중 하나).
- 1분마다 `cron`의 `hex-tick`이 여는 시각이 된 서버를 시작하고, 닫는 시각에 끝내고, 진행 중인 게임을 앞으로 돌린다. 열린 서버가 없으면 함수를 부르지 않는다. 자리가 다 차면 같은 때 끝나는 다음 번호 서버를 만든다.
- 내 컴퓨터에서 시험: `hex/dev`에서 `npm i @electric-sql/pglite` 후 `node serve.mjs`.

# 서버
- 표는 `schema.sql` (Supabase `text-rpg` 프로젝트의 `hex` 스키마). 그쪽 migration 기록에는 넣지 않았다.
- 함수 이름은 `hex`. `docs/hex/engine.js`, `server.js`, `hex.json`을 이 저장소의 정해진 커밋에서 가져온다. 규칙을 바꾸면 커밋 번호를 바꿔서 함수를 다시 올려야 한다.
- 두 주마다 토요일 20시(한국 시각)에 서버가 열리고 2주 뒤 토요일 18시에 닫힌다. 일정은 `src/server.ts`의 FIRST, EVERY에 있다.
- 1분마다 `cron`의 `hex-tick`이 일정대로 서버를 만들고 열고 닫으며, 진행 중인 게임을 앞으로 돌린다.
- 내 컴퓨터에서 시험: `hex/dev`에서 `npm i @electric-sql/pglite` 후 `node serve.mjs`.

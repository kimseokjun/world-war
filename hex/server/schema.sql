-- 육각형 쟁탈전 전용. 다른 게임의 표는 건드리지 않고, 밖에서 바로 읽을 수도 없다(서버 함수만 쓴다)
create schema if not exists hex;
revoke all on schema hex from public;
create table hex.users (id bigint generated always as identity primary key, name text not null, pass text not null, bad int not null default 0, lock_ms bigint not null default 0, made timestamptz not null default now());
create unique index users_name on hex.users (lower(name));
create table hex.sessions (key text primary key, u bigint not null references hex.users on delete cascade, till_ms bigint not null);
create index sessions_u on hex.sessions (u);
create table hex.games (id bigint generated always as identity primary key, round int, no int, status text not null default 'open', speed int not null, level int not null, at_ms bigint not null default 0, opens_ms bigint not null default 0, closes_ms bigint not null default 0, map text not null default 'asia', state text, made timestamptz not null default now(), done timestamptz, unique (round, no)); -- round: 몇 번째 서버 일정, no: 1서버, 2서버
create index games_on on hex.games (status) where status = 'on';
create table hex.seats (g bigint not null references hex.games on delete cascade, u bigint not null references hex.users on delete cascade, p int not null default -1, c int not null default -1, seen_ms bigint not null default 0, told real not null default 0, push_ms bigint not null default 0, primary key (g, u)); -- told: 알림으로 알린 데까지의 게임 시각, push_ms: 마지막으로 알린 때
create index seats_u on hex.seats (u);
create table hex.config (k text primary key, v text not null);
-- 폰 알림을 받을 기기
create table hex.pushes (endpoint text primary key, u bigint not null references hex.users on delete cascade, p256dh text not null, auth text not null, made timestamptz not null default now());
create index pushes_u on hex.pushes (u);
alter table hex.pushes enable row level security;
alter table hex.users enable row level security; alter table hex.sessions enable row level security; alter table hex.games enable row level security; alter table hex.seats enable row level security; alter table hex.config enable row level security;
insert into hex.config values ('tick', encode(extensions.gen_random_bytes(24), 'hex'));

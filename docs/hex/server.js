// 온라인 서버가 받는 요청 처리. 데이터베이스는 q와 tx로만 만지고, 시각은 밖에서 받는다
import { MAPS, tally, mend } from './engine.js';
import { DT, HUMANS, open, spot, run, act, peek, leave, spawn, whySpawn, pack } from './online.js';
import { makeKeys, send, valid } from './push.js';
class No extends Error {
}
const no = (t) => { throw new No(t); }, hexes = (b) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), hash = async (t) => hexes(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const DAY = 864e5, H = 36e5, MOST = 5;
export const TICKS = 600;
const wake = (t) => { const s = JSON.parse(t); mend(s); return s; };
/** 실제 시각 now까지 게임을 돌린다. 닫는 시각이 되면 땅이 제일 많은 나라가 이긴다. 돌린 데까지의 시각을 돌려준다 */
export function advance(w, row, s, now) {
    const one = DT * row.speed * 1000, at = Number(row.at_ms), end = row.closes_ms ? Number(row.closes_ms) : Infinity, n = Math.max(0, Math.min(TICKS, Math.floor((Math.min(now, end) - at) / one)));
    if (n)
        run(w, s, n);
    const to = at + n * one;
    if (now >= end && end - to < one && s.winner < 0) {
        tally(w, s);
        s.winner = s.players.filter(p => p.alive).sort((a, b) => b.lands - a.lands || b.total - a.total)[0]?.id ?? 99;
    } // 99: 아무도 없이 끝남
    return to;
}
/* ---------- 폰 알림 ---------- */
async function keys(db) { const get = async () => (await db.q("select v from hex.config where k = 'push'"))[0]; let r = await get(); if (!r) {
    await db.q("insert into hex.config values ('push', $1) on conflict do nothing", [JSON.stringify(await makeKeys())]);
    r = await get();
} return JSON.parse(r.v); }
async function buzz(db, l, msg, now, ttl) { if (!l.length)
    return; const k = await keys(db); await Promise.all(l.map(async (s) => { if (await send(k, s, msg, now, ttl) === 'gone')
    await db.q('delete from hex.pushes where endpoint = $1', [s.endpoint]); })); }
const BAD = ['hit', 'lost', 'crack', 'fall', 'boom', 'ask', 'bye'], NOW = ['fall', 'bye'], QUIET = 3 * 6e4, GAP = H;
/** 안 보고 있는 사람에게 공격받은 소식을 알린다. 한 시간에 한 번까지, 성채를 뺏겼거나 동맹이 깨졌을 때는 바로 */
async function alarm(db, maps, map, gid, now) {
    const seats = await db.q('select s.u, s.p, s.told, s.seen_ms, s.push_ms, g.at_ms, g.speed from hex.seats s join hex.games g on g.id = s.g where s.g = $1 and s.p >= 0 and s.seen_ms < $2 and exists (select 1 from hex.pushes x where x.u = s.u)', [gid, now - QUIET]);
    if (!seats.length)
        return;
    const w = await maps(map), s = JSON.parse((await db.q('select state from hex.games where id = $1', [gid]))[0].state);
    for (const q of seats) {
        const since = Math.max(Number(q.told), s.t - (Number(q.at_ms) - Number(q.seen_ms)) / 1000 / q.speed), l = (s.news[q.p] ?? []).filter(n => n.t > since + .05 && BAD.includes(n.k));
        if (!l.length)
            continue;
        const top = ['fall', 'bye', 'lost', 'boom', 'crack', 'hit'].map(k => l.findLast(n => n.k === k)).find(n => n) ?? l[l.length - 1];
        if (!NOW.includes(top.k) && now - Number(q.push_ms) < GAP)
            continue;
        if (!(await db.q('update hex.seats set told = $3, push_ms = $4 where g = $1 and u = $2 and push_ms = $5 returning 1', [gid, q.u, s.t, now, q.push_ms])).length)
            continue;
        const who = s.players[top.by]?.name ?? '모르는 나라', at = top.at >= 0 ? w.place(top.at) : '', n = l.reduce((a, b) => a + (b.k === 'lost' ? b.n : 0), 0);
        await buzz(db, await db.q('select endpoint, p256dh, auth from hex.pushes where u = $1', [q.u]), { ...({ fall: ['성채를 뺏겼어!', `${who}에게 ${at} 성채를 뺏겼어`], lost: [`${who}에게 땅을 뺏기고 있어`, `${at}${n > 1 ? ` 등 ${n}칸을` : ' 땅을'} 뺏겼어`], boom: ['미사일이 떨어졌어!', `${who}의 미사일이 ${at}에 떨어졌어`], crack: ['공격받고 있어!', `${at} 성벽이 무너졌어`], hit: ['공격받고 있어!', `${who}, ${at} 공격 중`], bye: ['동맹이 깨졌어!', `${who}, 1시간 뒤부터 서로 공격할 수 있어`], ask: ['동맹 신청이 왔어', `${who}, 동맹을 맺자고 해`] }[top.k].reduce((o, t, i) => ({ ...o, [i ? 'body' : 'title']: t }), {})), tag: top.k === 'ask' || top.k === 'bye' ? 'ally' : 'war' }, now, 3600);
    }
}
/** 서버가 열렸다고 알린다. 신청한 사람에게는 자기 서버를, 나머지에게는 1서버가 열릴 때만 */
async function opened(db, g, map, now) { const l = await db.q('select endpoint, p256dh, auth, exists (select 1 from hex.seats s where s.g = $1 and s.u = x.u) as mine from hex.pushes x', [g.id]), nm = MAPS[map]?.[0] ?? ''; await buzz(db, l.filter(x => x.mine), { title: `${nm} 서버가 열렸어!`, body: '신청한 땅에서 시작했어. 지금 들어가 봐', tag: 'open' }, now, 12 * 3600); if (g.no === 1)
    await buzz(db, l.filter(x => !x.mine), { title: `${nm} 서버가 열렸어!`, body: '원하는 땅을 골라서 시작해 봐', tag: 'open' }, now, 12 * 3600); }
/** 서버는 만든 사람이 표에 넣을 때만 생긴다. 여는 시각이 된 서버를 시작하고, 자리가 다 찼으면 같은 때 끝나는 서버를 하나 더 만든다 */
export async function plan(db, maps, now) {
    const l = await db.q("select id, round, no, status, speed, level, map, opens_ms, closes_ms, (select count(*)::int from hex.seats x where x.g = g.id) as n from hex.games g where status <> 'done' and round is not null order by no");
    for (const k of new Set(l.map(g => g.round))) {
        const a = l.filter(g => g.round === k), z = a[a.length - 1];
        if (z.no < MOST && a.every(g => g.n >= HUMANS))
            await db.q('insert into hex.games(round, no, speed, level, opens_ms, closes_ms, map) values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing', [k, z.no + 1, z.speed, z.level, z.opens_ms, z.closes_ms, z.map]);
    }
    for (const { id, map } of await db.q("select id, map from hex.games where status = 'open' and round is not null and opens_ms <= $1", [now])) {
        const w = await maps(map), g = await db.tx(async (q) => { const [g] = await q("select id, no, level from hex.games where id = $1 and status = 'open' for update skip locked", [id]); if (g)
            await begin(q, w, g, now); return g; });
        if (g)
            await opened(db, g, map, now);
    }
}
const dice = () => crypto.getRandomValues(new Uint32Array(1))[0];
async function begin(q, w, g, now) {
    const l = await q('select s.u, s.c, u.name from hex.seats s join hex.users u on u.id = s.u where s.g = $1 order by s.u', [g.id]), used = l.filter(x => x.c >= 0).map(x => x.c);
    for (const x of l)
        if (x.c < 0) {
            do
                x.c = dice() % w.n;
            while (spot(w, x.c, used));
            used.push(x.c);
        }
    const s = open(w, l.map(x => ({ c: x.c, name: x.name })), dice() % 2e9, g.level);
    for (let i = 0; i < l.length; i++)
        await q('update hex.seats set p = $3, c = $4, seen_ms = $5 where g = $1 and u = $2', [g.id, l[i].u, i, l[i].c, now]);
    await save(q, g.id, s, now);
}
export async function handle(db, maps, r, now) {
    try {
        return { ok: true, ...await serve(db, maps, r, now) };
    }
    catch (e) {
        if (e instanceof No)
            return { ok: false, why: e.message };
        throw e;
    }
}
async function serve(db, maps, r, now) {
    if (r.a === 'join' || r.a === 'login') {
        const name = String(r.name ?? '').trim(), pw = String(r.pw ?? '');
        if (!/^[가-힣a-zA-Z0-9]{2,10}$/.test(name))
            no('이름은 한글, 영어, 숫자로 2~10글자야');
        if (pw.length < 6 || pw.length > 60)
            no('비밀번호는 6글자가 넘어야 해');
        let id;
        if (r.a === 'join') {
            if (Number((await db.q('select count(*) n from hex.users'))[0].n) >= 300)
                no('지금은 새로 가입할 수 없어');
            const l = await db.q("insert into hex.users(name, pass) values ($1, extensions.crypt($2, extensions.gen_salt('bf', 8))) on conflict do nothing returning id", [name, pw]);
            if (!l.length)
                no('이미 있는 이름이야');
            id = l[0].id;
        }
        else {
            const [u] = await db.q('select id, bad, lock_ms, pass = extensions.crypt($2, pass) as good from hex.users where lower(name) = lower($1)', [name, pw]);
            if (!u)
                no('이름이나 비밀번호가 달라');
            if (Number(u.lock_ms) > now)
                no('여러 번 틀려서 5분 동안 잠겼어');
            if (!u.good) {
                const bad = u.bad + 1;
                await db.q('update hex.users set bad = $2, lock_ms = $3 where id = $1', [u.id, bad >= 5 ? 0 : bad, bad >= 5 ? now + 300000 : 0]);
                no('이름이나 비밀번호가 달라');
            }
            if (u.bad)
                await db.q('update hex.users set bad = 0 where id = $1', [u.id]);
            id = u.id;
        }
        const key = hexes(crypto.getRandomValues(new Uint8Array(32)));
        await db.q('delete from hex.sessions where u = $1 and till_ms < $2', [id, now]);
        await db.q('insert into hex.sessions values ($1, $2, $3)', [await hash(key), id, now + 60 * 864e5]);
        return { key, name };
    }
    const [me] = await db.q('select u.id, u.name from hex.sessions s join hex.users u on u.id = s.u where s.key = $1 and s.till_ms > $2', [await hash(String(r.key ?? '')), now]);
    if (!me)
        no('다시 로그인해줘');
    if (r.a === 'pushkey')
        return { pub: (await keys(db)).pub };
    if (r.a === 'bell') {
        if (!valid(r.sub))
            no('이 기기에서는 알림을 켤 수 없어');
        const s = r.sub;
        await db.q('insert into hex.pushes(endpoint, u, p256dh, auth) values ($1, $2, $3, $4) on conflict (endpoint) do update set u = $2, p256dh = $3, auth = $4', [s.endpoint, me.id, s.p256dh, s.auth]);
        await db.q('delete from hex.pushes where u = $1 and endpoint not in (select endpoint from hex.pushes where u = $1 order by made desc limit 5)', [me.id]);
        await buzz(db, [s], { title: '알림이 켜졌어', body: '서버가 열리거나 공격받으면 여기로 알려줄게', tag: 'hex' }, now, 600);
        return {};
    }
    if (r.a === 'unbell') {
        await db.q('delete from hex.pushes where u = $1 and endpoint = $2', [me.id, String(r.sub?.endpoint ?? '')]);
        return {};
    }
    if (r.a === 'logout') {
        await db.q('delete from hex.sessions where key = $1', [await hash(r.key)]);
        return {};
    }
    if (r.a === 'list') {
        await plan(db, maps, now);
        const l = await db.q("select g.id, g.no, g.status, g.map, g.opens_ms, g.closes_ms, m.u is not null as mine, m.p, case when g.status = 'done' then g.state end as state, (select count(*)::int from hex.seats x where x.g = g.id) as people from hex.games g left join hex.seats m on m.g = g.id and m.u = $1 where g.round is not null and (g.status <> 'done' or m.u is not null and g.closes_ms > $2) order by g.opens_ms desc, g.no", [me.id, now - 7 * DAY]);
        return { name: me.name, now, most: HUMANS, games: l.map(({ state, p, opens_ms, closes_ms, ...g }) => { const s = state ? JSON.parse(state) : null; return { ...g, open: Number(opens_ms), till: Number(closes_ms), won: s ? s.players[s.winner]?.name ?? '' : '', win: !!s && s.winner === p }; }) };
    }
    if (r.a === 'scout') {
        const [g] = await db.q("select id, no, speed, map, at_ms, opens_ms, closes_ms, state from hex.games where id = $1 and round is not null and status = 'on'", [Number(r.g) || 0]);
        if (!g)
            no('지금은 들어갈 수 없는 서버야');
        const w = await maps(g.map), s = wake(g.state);
        if (s.gone?.includes(Number(me.id)))
            no('나온 서버에는 다시 못 들어가');
        return { g: g.id, map: g.map, no: g.no, speed: g.speed, open: Number(g.opens_ms), till: Number(g.closes_ms), now, scout: peek(w, s, -1) };
    }
    if (r.a === 'enter') {
        const gid = Number(r.g);
        if (!Number.isInteger(gid))
            no('서버를 골라줘');
        const w = await maps(await where(db, gid));
        const got = await db.tx(async (q) => {
            const [g] = await q('select id, round, map, status, state, speed, at_ms, closes_ms from hex.games where id = $1 and round is not null for update', [gid]);
            if (!g)
                no('그런 서버가 없어');
            const l = await q('select u from hex.seats where g = $1', [gid]);
            if (l.some(x => String(x.u) === String(me.id)))
                return g.status === 'open' ? lobby(q, gid, me.id, now) : { g: gid, map: g.map, on: true };
            if (g.status === 'done')
                no('이미 끝난 서버야');
            if (l.length >= HUMANS)
                no(`${HUMANS}명이 다 찼어. 다른 서버로 들어가줘`);
            if ((await q("select 1 from hex.seats s join hex.games g on g.id = s.g where s.u = $1 and g.round = $2 and g.status <> 'done'", [me.id, g.round])).length)
                no('다른 서버에 이미 들어가 있어. 거기서 나온 뒤에 들어가줘');
            if (g.status === 'open') {
                await q('insert into hex.seats(g, u) values ($1, $2)', [gid, me.id]);
                return lobby(q, gid, me.id, now);
            }
            const s = wake(g.state);
            if (s.gone?.includes(Number(me.id)))
                no('나온 서버에는 다시 못 들어가');
            const at = advance(w, g, s, now), e = whySpawn(w, s, r.c);
            if (s.winner >= 0)
                no('이미 끝난 서버야');
            if (e)
                no(e);
            const p = spawn(w, s, r.c, me.name);
            if (p < 0)
                no('들어갈 자리가 없어');
            await q('insert into hex.seats(g, u, p, seen_ms) values ($1, $2, $3, $4)', [gid, me.id, p, now]);
            await save(q, gid, s, at);
            return { g: gid, map: g.map, on: true };
        });
        await plan(db, maps, now);
        return got;
    }
    const gid = Number(r.g);
    if (!Number.isInteger(gid))
        no('서버를 골라줘');
    if (r.a === 'lobby') {
        const v = await lobby(db.q, gid, me.id, now);
        if (v.on || v.left > 0)
            return v;
        await plan(db, maps, now);
        return lobby(db.q, gid, me.id, now);
    }
    const w = await maps(await where(db, gid));
    return db.tx(async (q) => {
        const [g] = await q('select id, no, map, status, speed, level, at_ms, opens_ms, closes_ms, state from hex.games where id = $1 for update', [gid]), [seat] = await q('select p, c, seen_ms from hex.seats where g = $1 and u = $2', [gid, me.id]);
        if (!g || !seat)
            no('들어가 있지 않은 서버야');
        if (g.status === 'open') {
            if (r.a === 'pick') {
                const l = await q('select c from hex.seats where g = $1 and u <> $2 and c >= 0', [gid, me.id]), e = spot(w, r.c, l.map(x => x.c));
                if (e)
                    no(e);
                await q('update hex.seats set c = $3 where g = $1 and u = $2', [gid, me.id, r.c]);
                return lobby(q, gid, me.id, now);
            }
            if (r.a === 'quit') {
                await q('delete from hex.seats where g = $1 and u = $2', [gid, me.id]);
                return {};
            }
            return lobby(q, gid, me.id, now);
        }
        const s = wake(g.state), was = Number(g.at_ms), at = g.status === 'on' ? advance(w, g, s, now) : was;
        let why = '';
        if (r.a === 'quit') {
            if (s.players[seat.p].alive)
                (s.gone ??= []).push(Number(me.id));
            leave(w, s, seat.p);
            await q('delete from hex.seats where g = $1 and u = $2', [gid, me.id]);
            await save(q, gid, s, at);
            return {};
        }
        if (r.a === 'do') {
            why = act(w, s, seat.p, r.cmd ?? { k: '' });
            tally(w, s);
        }
        else if (r.a !== 'view')
            no('모르는 요청이야');
        const view = peek(w, s, seat.p), seen = Number(seat.seen_ms);
        if (at !== was || r.a === 'do' || g.status === 'on' && s.winner >= 0)
            await save(q, gid, s, at);
        await q('update hex.seats set seen_ms = $3 where g = $1 and u = $2', [gid, me.id, now]);
        return { g: gid, map: g.map, on: true, no: g.no, open: Number(g.opens_ms ?? 0), till: Number(g.closes_ms ?? 0), speed: g.speed, now, at, seen: s.t - (at - seen) / 1000 / g.speed, why, view };
    });
}
const where = async (db, id) => { const [g] = await db.q('select map from hex.games where id = $1', [id]); return g && MAPS[g.map] ? g.map : 'asia'; };
async function save(q, id, s, at) { await q("update hex.games set state = $2, at_ms = $3, status = case when $4 then 'done' else 'on' end, done = case when $4 then coalesce(done, now()) end where id = $1", [id, pack(s), at, s.winner >= 0]); }
async function lobby(q, id, u, now) { const [g] = await q('select id, no, map, status, opens_ms from hex.games where id = $1', [id]), l = await q('select u.name, s.c, s.u = $2 as me from hex.seats s join hex.users u on u.id = s.u where s.g = $1 order by s.u', [id, u]); if (!g || !l.some(x => x.me))
    no('들어가 있지 않은 서버야'); return { g: g.id, map: g.map, on: g.status !== 'open', no: g.no, open: Number(g.opens_ms), left: Number(g.opens_ms) - now, people: l }; }
/** 1분마다: 여는 시각이 된 서버를 열고, 아무도 안 들어와도 게임을 앞으로 돌린다 */
export async function tick(db, maps, now) { await plan(db, maps, now); const l = await db.q("select id, map from hex.games where status = 'on'"); let n = 0; for (const { id, map } of l) {
    const w = await maps(map);
    await db.tx(async (q) => { const [g] = await q("select id, speed, at_ms, closes_ms, state from hex.games where id = $1 and status = 'on' for update skip locked", [id]); if (!g)
        return; const s = wake(g.state), at = advance(w, g, s, now); if (at !== Number(g.at_ms) || s.winner >= 0) {
        await save(q, id, s, at);
        n++;
    } });
    await alarm(db, maps, map, id, now);
} return { ok: true, n }; }

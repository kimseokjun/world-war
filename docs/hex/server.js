// 온라인 서버가 받는 요청 처리. 데이터베이스는 q와 tx로만 만지고, 시각은 밖에서 받는다
import { tally, mend } from './engine.js';
import { DT, HUMANS, open, spot, run, act, peek, leave, adopt, pack } from './online.js';
class No extends Error {
}
const no = (t) => { throw new No(t); }, hexes = (b) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), hash = async (t) => hexes(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
export const SPEEDS = [150, 15], TICKS = 600;
const wake = (t) => { const s = JSON.parse(t); mend(s); return s; };
/** 실제 시각 now까지 게임을 돌린다. 바뀌었으면 참 */
export function advance(w, row, s, now) { const one = DT * row.speed * 1000, at = Number(row.at_ms), n = Math.max(0, Math.min(TICKS, Math.floor((now - at) / one))); if (n)
    run(w, s, n); return at + n * one; }
export async function handle(db, w, r, now) {
    try {
        return { ok: true, ...await serve(db, w, r, now) };
    }
    catch (e) {
        if (e instanceof No)
            return { ok: false, why: e.message };
        throw e;
    }
}
async function serve(db, w, r, now) {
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
    if (r.a === 'logout') {
        await db.q('delete from hex.sessions where key = $1', [await hash(r.key)]);
        return {};
    }
    if (r.a === 'list')
        return { name: me.name, games: await db.q("select g.id, g.code, g.status, g.speed, g.host = $1 as mine, (select count(*)::int from hex.seats x where x.g = g.id) as people from hex.seats s join hex.games g on g.id = s.g where s.u = $1 and (g.status <> 'done' or g.done > now() - interval '7 days') order by g.id desc limit 10", [me.id]) };
    if (r.a === 'make') {
        if (!SPEEDS.includes(r.speed))
            no('속도를 골라줘');
        if (Number((await db.q("select count(*) n from hex.games where status <> 'done'"))[0].n) >= 5)
            no('열린 판이 너무 많아. 다른 판이 끝난 뒤에 만들어줘');
        if (Number((await db.q("select count(*) n from hex.games where status <> 'done' and host = $1", [me.id]))[0].n) >= 2)
            no('판은 두 개까지만 만들 수 있어');
        const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => L[x % 32]).join('');
        return db.tx(async (q) => { const [g] = await q('insert into hex.games(code, host, speed, level) values ($1, $2, $3, 1) returning id', [code, me.id, r.speed]); await q('insert into hex.seats(g, u) values ($1, $2)', [g.id, me.id]); return lobby(q, g.id, me.id); });
    }
    if (r.a === 'enter')
        return db.tx(async (q) => {
            const [g] = await q('select id, status, state, speed, at_ms from hex.games where code = $1 for update', [String(r.code ?? '').trim().toUpperCase()]);
            if (!g)
                no('그런 초대 코드가 없어');
            const l = await q('select u from hex.seats where g = $1', [g.id]);
            if (l.some(x => String(x.u) === String(me.id)))
                return g.status === 'open' ? lobby(q, g.id, me.id) : { g: g.id, on: true };
            if (g.status === 'done')
                no('이미 끝난 판이야');
            if (l.length >= HUMANS)
                no(`${HUMANS}명이 다 찼어`);
            if (g.status === 'open') {
                await q('insert into hex.seats(g, u) values ($1, $2)', [g.id, me.id]);
                return lobby(q, g.id, me.id);
            }
            const s = wake(g.state), at = advance(w, g, s, now), p = adopt(s, me.name);
            if (p < 0)
                no('이어받을 나라가 없어');
            await q('insert into hex.seats(g, u, p, seen_ms) values ($1, $2, $3, $4)', [g.id, me.id, p, now]);
            await save(q, g.id, s, at);
            return { g: g.id, on: true };
        });
    const gid = Number(r.g);
    if (!Number.isInteger(gid))
        no('판을 골라줘');
    if (r.a === 'lobby')
        return lobby(db.q, gid, me.id);
    return db.tx(async (q) => {
        const [g] = await q('select id, code, host, status, speed, level, at_ms, state from hex.games where id = $1 for update', [gid]), [seat] = await q('select p, c, seen_ms from hex.seats where g = $1 and u = $2', [gid, me.id]);
        if (!g || !seat)
            no('들어가 있지 않은 판이야');
        if (g.status === 'open') {
            if (r.a === 'pick') {
                const l = await q('select c from hex.seats where g = $1 and u <> $2 and c >= 0', [gid, me.id]), e = spot(w, r.c, l.map(x => x.c));
                if (e)
                    no(e);
                await q('update hex.seats set c = $3 where g = $1 and u = $2', [gid, me.id, r.c]);
                return lobby(q, gid, me.id);
            }
            if (r.a === 'quit') {
                if (String(g.host) === String(me.id))
                    await q('delete from hex.games where id = $1', [gid]);
                else
                    await q('delete from hex.seats where g = $1 and u = $2', [gid, me.id]);
                return {};
            }
            if (r.a === 'start') {
                if (String(g.host) !== String(me.id))
                    no('방장만 시작할 수 있어');
                const l = await q('select s.u, s.c, u.name from hex.seats s join hex.users u on u.id = s.u where s.g = $1 order by s.u', [gid]), used = l.filter(x => x.c >= 0).map(x => x.c);
                for (const x of l)
                    if (x.c < 0) {
                        do
                            x.c = crypto.getRandomValues(new Uint32Array(1))[0] % w.n;
                        while (spot(w, x.c, used));
                        used.push(x.c);
                    }
                const s = open(w, l.map(x => ({ c: x.c, name: x.name })), crypto.getRandomValues(new Uint32Array(1))[0] % 2e9, g.level);
                for (let i = 0; i < l.length; i++)
                    await q('update hex.seats set p = $3, c = $4, seen_ms = $5 where g = $1 and u = $2', [gid, l[i].u, i, l[i].c, now]);
                await q("update hex.games set status = 'on' where id = $1", [gid]);
                await save(q, gid, s, now);
                return { g: gid, on: true };
            }
            return lobby(q, gid, me.id);
        }
        const s = wake(g.state), was = Number(g.at_ms), at = g.status === 'on' ? advance(w, g, s, now) : was;
        let why = '';
        if (r.a === 'quit') {
            leave(s, seat.p);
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
        if (at !== was || r.a === 'do')
            await save(q, gid, s, at);
        await q('update hex.seats set seen_ms = $3 where g = $1 and u = $2', [gid, me.id, now]);
        return { g: gid, on: true, code: g.code, speed: g.speed, now, at, seen: s.t - (at - seen) / 1000 / g.speed, why, view };
    });
}
async function save(q, id, s, at) { await q("update hex.games set state = $2, at_ms = $3, status = case when $4 then 'done' else 'on' end, done = case when $4 then coalesce(done, now()) end where id = $1", [id, pack(s), at, s.winner >= 0]); }
async function lobby(q, id, u) { const [g] = await q('select id, code, status, speed, host = $2 as mine from hex.games where id = $1', [id, u]), l = await q('select u.name, s.c, s.u = $2 as me from hex.seats s join hex.users u on u.id = s.u where s.g = $1 order by s.u', [id, u]); if (!g || !l.some(x => x.me))
    no('들어가 있지 않은 판이야'); return { g: g.id, on: g.status !== 'open', code: g.code, speed: g.speed, mine: g.mine, people: l }; }
/** 아무도 안 들어와도 판을 앞으로 돌린다 */
export async function tick(db, w, now) { const l = await db.q("select id from hex.games where status = 'on'"); let n = 0; for (const { id } of l)
    await db.tx(async (q) => { const [g] = await q("select id, speed, at_ms, state from hex.games where id = $1 and status = 'on' for update skip locked", [id]); if (!g)
        return; const s = wake(g.state), at = advance(w, g, s, now); if (at !== Number(g.at_ms)) {
        await save(q, id, s, at);
        n++;
    } }); return { ok: true, n }; }

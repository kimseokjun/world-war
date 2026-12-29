import { RULES, rand, route, send, here, forecast, build, why, bases, hold, empty, walled, raiseEra, whyEra, trade, idle, reroute, recall, full as atMax, ports, fields, fire, whyFire, hop, guarded, share, owed, choose, reachAir, reachShell } from './engine.js';
const EVERY = [5, 3.2, 2.2], U = RULES.unit;
export function runAI(w, s, dt) { let done = false; for (const p of s.players)
    if (p.kind === 'ai' && p.alive && (p.think -= dt) <= 0 && !done) {
        p.think = EVERY[s.level] * (.8 + rand(s) * .4);
        think(w, s, p.id);
        done = true;
    } }
/** 한 나라가 한 번 생각한다: 막기, 짓기, 빈 땅 먹기, 이웃 치기 */
export function think(w, s, me) {
    const p = s.players[me], mine = (i) => s.owner[i] === me, base = bases(s, me);
    if (!base.length)
        return;
    const busy = new Set();
    for (const a of s.armies)
        if (a.o === me)
            for (let k = a.i; k < a.path.length; k++)
                busy.add(a.path[k]);
    const from = (i) => base.reduce((b, c) => dist(w, c, i) < dist(w, b, i) ? c : b, base[0]), foesNear = border(w, s, me), keep = p.limit * (foesNear.length ? .12 : .04);
    let free = p.pool - keep;
    for (const e of owed(p))
        choose(s, me, e, Math.floor(rand(s) * 3));
    // 1. 깊이 들어온 적 부대를 길에서 막는다
    const foe = s.armies.filter(a => a.o !== me && a.n > 15 * U && mine(a.path[a.i + 1] ?? -1)).sort((a, b) => b.n - a.n)[0];
    if (foe && here(foe) < w.n && p.pool > foe.n * 1.1 && !s.armies.some(a => a.o === me && a.path[a.path.length - 1] === here(foe))) {
        const c = from(here(foe)), at = here(foe);
        if (c !== at) {
            const q = route(w, c, at, mine);
            if (q && q.length < 22 && send(w, s, me, q, foe.n * 1.3 + 15 * U))
                free = p.pool - keep;
        }
    }
    // 2. 성채를 올리고 짓는다. 후방엔 농장과 생산 건물, 앞쪽엔 막사와 탑, 탑 앞엔 성벽
    const next = RULES.era[p.era + 1];
    if (next && !p.up) {
        if (!whyEra(s, me))
            raiseEra(s, me);
        else if (p.era >= RULES.coin && rand(s) < .3)
            for (const k of [0, 1]) {
                const n = next[k] - p.res[k], spare = p.res[2] - next[2];
                if (n > 0 && spare > 20 * U && p.inc[2] > p.inc[k])
                    trade(s, me, k, Math.min(n, spare / 2 / RULES.buy));
            }
    }
    const saving = next && !p.up && next.slice(0, 3).every((n, k) => p.res[k] >= n * .55);
    if (rand(s) < .5 && !(saving && rand(s) < .8)) {
        const pick = (ok) => { let b = -1, t = 0; for (let k = 0; k < 60; k++) {
            const i = Math.floor(rand(s) * w.n);
            if (!mine(i) || s.cut[i] || s.bld[i] || i === p.capital)
                continue;
            const v = ok(i);
            if (v > t) {
                t = v;
                b = i;
            }
        } return b; };
        const edge = (i) => w.near[i].filter(j => j >= 0 && s.owner[j] >= 0 && !mine(j)).length, back = (i) => edge(i) ? 0 : 1 + rand(s), front = (i) => edge(i) && ![...w.ring(i)].some(([j, d]) => d <= 3 && s.bld[j] === 3 && mine(j)) ? 1 + rand(s) : 0;
        const l = [[6, 30, back], [7, 30, back], [2, 40, i => edge(i) ? 0 : RULES.farm[w.t[i]] + rand(s)], [5, 30, back], [1, 80, i => edge(i) ? 0 : Math.min(...base.map(c => dist(w, c, i)))]];
        if (foesNear.length)
            l.push([3, 45, front]);
        const todo = l.filter(([k, per]) => p.era >= RULES.need[k] && p.has[k] < p.lands / per + (k > 4 ? 1 : 0) && !atMax(s, me, k)).sort(() => rand(s) - .5)[0];
        if (todo) {
            const [k, , ok] = todo, c = pick(ok);
            if (c >= 0 && !why(w, s, me, c, k))
                build(w, s, me, c, k);
        }
        // 항구: 바다 쪽 땅이 있으면 하나, 나라가 커지면 더. 바다 건너 땅이 끊겨 있으면 거기에 먼저
        if (p.era >= RULES.need[8] && p.lands > 60 && p.has[8] < 1 + p.lands / 220 && rand(s) < .35 && !atMax(s, me, 8)) {
            const l = w.coast.filter(i => mine(i) && !s.bld[i] && i !== p.capital && !edge(i)), far = l.filter(i => s.cut[i] && w.adj[i].filter(mine).length > 2), q = p.has[8] && far.length ? far : l.filter(i => !s.cut[i]), c = q[Math.floor(rand(s) * q.length)];
            if (c !== undefined && !why(w, s, me, c, 8))
                build(w, s, me, c, 8);
        }
        for (const k of [9, 10])
            if (p.era >= RULES.need[k] && rand(s) < .25 && !atMax(s, me, k)) {
                const c = pick(back);
                if (c >= 0 && !why(w, s, me, c, k))
                    build(w, s, me, c, k);
            }
        if (s.towers.length) {
            const t = s.towers.filter(mine), c = t[Math.floor(rand(s) * t.length)];
            if (c !== undefined) {
                const l = [...w.ring(c)].filter(([i, d]) => d && d < 3 && mine(i) && !s.bld[i] && i !== p.capital && edge(i)).slice(0, 2);
                for (const [i] of l)
                    if (p.has[4] < p.has[3] * 4)
                        build(w, s, me, i, 4);
                const near = [...w.ring(c)].some(([i, d]) => d <= 3 && edge(i)), want = near ? p.limit * .25 / Math.max(3, t.length) : 0;
                if (s.troops[c] > want * 1.6 + 5 * U) {
                    empty(s, me, c);
                    free = p.pool - keep;
                }
                if (want > 5 * U && s.troops[c] < want * .6 && free > want && !s.armies.some(a => a.o === me && a.path[a.path.length - 1] === c)) {
                    const q = route(w, from(c), c, mine);
                    if (q && send(w, s, me, q, want - s.troops[c]))
                        free = p.pool - keep;
                }
            }
        }
    }
    // 3. 나가 있는 부대: 이어서 넓히거나 치고, 국경이면 지키고, 할 일이 없으면 돌아온다
    let turns = 4;
    for (const a of s.armies.filter(a => a.o === me && idle(a) && !a.held).sort(() => rand(s) - .5)) {
        if (!turns--)
            break;
        const c = here(a), n = a.n;
        let q = n >= 10 * U ? trim(w, s, me, spread(w, s, me, c, busy, -1, 8), n - 4 * U) : null;
        if (q && left(w, s, me, q, n) >= 3 * U && reroute(w, s, me, a.id, q)) {
            q.forEach(i => busy.add(i));
            continue;
        }
        const by = [...new Set(w.near[c].concat(...w.near[c].filter(j => j >= 0).map(j => w.near[j])).filter(j => j >= 0 && s.owner[j] >= 0 && !mine(j) && !guarded(s, s.owner[j])).map(j => s.owner[j]))];
        if (by.length && n >= 20 * U) {
            const t = by.sort((x, y) => s.players[x].total - s.players[y].total)[0], cap = s.players[t].capital;
            q = cap >= 0 && n > 80 * U ? route(w, c, cap, i => mine(i) || s.owner[i] === t || s.owner[i] < 0, i => mine(i) ? 0 : 1 + (walled(s, i) ? 8 : 0) + (s.bld[i] === 3 ? 3 : 0)) : null;
            if (q && q.length < 30 && left(w, s, me, q, n) > n * .15 && reroute(w, s, me, a.id, q))
                continue;
            q = spread(w, s, me, c, busy, t, 6, n > 150 * U);
            if (q && left(w, s, me, q, n) > n * .25 && reroute(w, s, me, a.id, q)) {
                q.forEach(i => busy.add(i));
                continue;
            }
            if (n < p.limit * .2 && rand(s) < .93)
                continue;
        }
        recall(w, s, me, a.id);
    }
    // 4. 빈 땅
    for (let k = 0; k < 3 && free >= 14 * U; k++) {
        const c = base[Math.floor(rand(s) * base.length)], q = trim(w, s, me, spread(w, s, me, c, busy, -1, 34), free * .9 - 5 * U);
        if (!q)
            break;
        let u = 0, n = q.reduce((a, i) => a + (mine(i) ? 0 : hold(w, s, i, undefined, me, u++)), 5 * U);
        if (n > free)
            break;
        if (left(w, s, me, q, n) < 4 * U) {
            n *= 1.5;
            if (n > free)
                break;
        }
        if (!send(w, s, me, q, n))
            break;
        free -= n;
        q.forEach(i => busy.add(i));
    }
    // 비행기와 미사일: 닿는 적 땅 몇 곳을 살펴서, 미사일은 건물과 병력이 많은 곳에, 병력은 허술한 건물에
    if (p.era >= RULES.need[9]) {
        const aim = (from, r, val) => { let b = -1, t = 0; for (let k = 0; k < 120; k++) {
            const i = Math.floor(rand(s) * w.n);
            if (s.owner[i] < 0 || mine(i) || guarded(s, s.owner[i]) || w.t[i] === 2 || w.far(from, i) > r)
                continue;
            const v = val(i);
            if (v > t) {
                t = v;
                b = i;
            }
        } return b; };
        for (const a of fields(s, me, 10))
            if (rand(s) < .2) {
                const c = aim(a, reachShell(s, me), i => (s.bld[i] ? 20 : 0) + s.troops[i] / U + (s.bld[i] > 8 ? 60 : 0));
                if (c >= 0 && !whyFire(w, s, me, a, c))
                    fire(w, s, me, a, c);
            }
        const l = fields(s, me, 9), a = l[Math.floor(rand(s) * l.length)];
        if (a !== undefined && free >= 60 * U && rand(s) < .12) {
            const c = aim(a, reachAir(s, me), i => busy.has(i) || walled(s, i) ? 0 : (s.bld[i] ? 30 : 8) / (4 + hold(w, s, i) / U));
            if (c >= 0 && hop(w, s, me, [a, c])) {
                const n = Math.min(free * .6, Math.max(50 * U, hold(w, s, c) * 2.2));
                if (left(w, s, me, [a, c], n) > n * .35 && send(w, s, me, [a, c], n)) {
                    free -= n;
                    busy.add(c);
                }
            }
        }
    }
    // 배: 걸어서 먹을 빈 땅이 없거나 가끔씩, 항구에서 바다 건너 빈 땅이나 약한 해안을 친다
    if (free >= 30 * U && rand(s) < (p.lands > 150 && !foesNear.length ? .5 : .12)) {
        const l = ports(s, me), c = l[Math.floor(rand(s) * l.length)];
        if (c !== undefined) {
            const q = cruise(w, s, me, c, busy);
            if (q) {
                let n = 14 * U;
                for (const i of q)
                    if (i < w.n && !mine(i))
                        n += U + hold(w, s, i, undefined, me) * 1.6;
                n = Math.max(n, Math.min(free * .5, p.limit * .12));
                if (n <= free && left(w, s, me, q, n) > n * .3 && send(w, s, me, q, n)) {
                    free -= n;
                    q.forEach(i => busy.add(i));
                }
            }
        }
    }
    // 5. 약한 이웃: 수도까지 뚫을 수 있으면 뚫고, 아니면 국경 땅을 뺏는다
    if (free < 30 * U || !foesNear.length)
        return;
    const full = p.total > p.limit * .8, t = foesNear.map(o => ({ o, v: (s.players[o].total + s.players[o].lands * 2 * U) * (.8 + rand(s) * .5) })).sort((a, b) => a.v - b.v)[0].o, v = s.players[t], cap = v.capital;
    if (cap >= 0 && free > p.limit * (full ? .2 : .4)) {
        const c = from(cap), q = route(w, c, cap, i => mine(i) || s.owner[i] === t || s.owner[i] < 0, i => mine(i) ? 0 : 1 + s.troops[i] / U * .05 + (walled(s, i) ? 8 : 0) + (s.bld[i] === 3 ? 3 : 0));
        if (q && q.length < (full ? 140 : 60) && left(w, s, me, q, free) > free * (full ? .1 : .25)) {
            send(w, s, me, q, free);
            return;
        }
    }
    for (let k = 0; k < (full ? 3 : 1); k++) {
        const c = base[Math.floor(rand(s) * base.length)], q = spread(w, s, me, c, busy, t, 60);
        if (!q)
            break;
        let n = 12 * U;
        for (let i = 1; i < q.length; i++)
            if (!mine(q[i]))
                n += U + hold(w, s, q[i]) * 1.25;
        if (n > free)
            break;
        if (!send(w, s, me, q, n))
            break;
        free -= n;
        q.forEach(i => busy.add(i));
    }
    // 6. 성벽과 탑에 막혔으면 병력을 모아서 부순다
    if (full && free > p.limit * .3) {
        const c = base[Math.floor(rand(s) * base.length)], q = spread(w, s, me, c, busy, t, 60, true);
        if (q)
            for (const n of [free * .4, free * .7, free])
                if (left(w, s, me, q, n) > n * .15) {
                    send(w, s, me, q, n);
                    break;
                }
    }
}
const dist = (w, a, b) => Math.hypot(w.x[a] - w.x[b], w.y[a] - w.y[b]);
const left = (w, s, me, q, n) => forecast(w, s, me, q, n).left;
function border(w, s, me) { const o = new Set(); s.owner.forEach((v, i) => { if (v === me)
    for (const j of w.adj[i])
        if (s.owner[j] >= 0 && s.owner[j] !== me && !guarded(s, s.owner[j]))
            o.add(s.owner[j]); }); return [...o]; }
/** 항구 c에서 배로 갈 만한 해안과, 내려서 이어 먹는 길. 가깝고 덜 지키는 곳을 고른다 */
function cruise(w, s, me, c, busy) {
    const prev = new Map([[c, -1]]);
    let f = [c], best = -1, top = -Infinity;
    for (let d = 0; d < 70 && f.length; d++) {
        const nx = [];
        for (const u of f)
            for (const v of w.sail[u]) {
                if (prev.has(v))
                    continue;
                prev.set(v, u);
                if (v >= w.n) {
                    nx.push(v);
                    continue;
                }
                const o = s.owner[v];
                if (o === me || busy.has(v) || guarded(s, o) || walled(s, v) || s.bld[v] === 3)
                    continue;
                const k = -d * .5 - hold(w, s, v) / U * .6 + (o < 0 ? w.adj[v].filter(j => s.owner[j] < 0).length * 3 : 0) + rand(s) * 14;
                if (k > top) {
                    top = k;
                    best = v;
                }
            }
        f = nx;
    }
    if (best < 0)
        return null;
    const q = [best];
    let k = best;
    while ((k = prev.get(k)) >= 0)
        q.push(k);
    q.reverse();
    const want = s.owner[best];
    for (let i = 0; i < 7; i++) {
        const l = w.adj[q[q.length - 1]].filter(v => s.owner[v] === want && !busy.has(v) && !q.includes(v) && !walled(s, v) && s.bld[v] !== 3).sort((a, b) => s.troops[a] / U + w.cost(q[q.length - 1], a) - s.troops[b] / U - w.cost(q[q.length - 1], b));
        if (!l.length)
            break;
        q.push(l[0]);
    }
    return q;
}
/** 병력으로 먹을 수 있는 데까지만 남긴다. 한 칸도 못 먹으면 null */
function trim(w, s, me, q, have) { if (!q)
    return null; let u = 0, end = 0; for (let i = 1; i < q.length; i++) {
    if (s.owner[q[i]] !== me) {
        have -= hold(w, s, q[i], undefined, me, u++);
        if (have < 0)
            break;
        end = i;
    }
} return end ? q.slice(0, end + 1) : null; }
/** c에서 내 땅을 지나 가장 가까운 want 땅으로 간 뒤, 이어서 몇 칸 더 먹는 길 */
function spread(w, s, me, c, busy, want, reach, siege = false) {
    const ok = (v) => s.owner[v] === want && !busy.has(v) && (siege || !walled(s, v) && s.bld[v] !== 3 && (want < 0 || share(s, v) < s.players[me].pool * .5)), prev = new Map([[c, -1]]);
    let front = [c], hit = -1;
    for (let d = 0; d < reach && hit < 0 && front.length; d++) {
        const nx = [];
        for (const u of front)
            for (const v of w.adj[u]) {
                if (prev.has(v))
                    continue;
                if (s.owner[v] === me) {
                    prev.set(v, u);
                    nx.push(v);
                }
                else if (ok(v) && (d > 6 || !w.sea.has(w.key(u, v)))) {
                    prev.set(v, u);
                    hit = v;
                    break;
                }
            }
        front = nx;
    }
    if (hit < 0)
        return null;
    const q = [hit];
    let k = hit;
    while ((k = prev.get(k)) >= 0)
        q.push(k);
    q.reverse();
    const len = want < 0 ? 9 + Math.floor(rand(s) * 7) : 10;
    for (let i = 1; i < len; i++) {
        const u = q[q.length - 1], l = w.adj[u].filter(v => ok(v) && !q.includes(v)).map(v => ({ v, k: w.adj[v].filter(j => s.owner[j] === me || q.includes(j)).length - w.cost(u, v) * .8 - (want < 0 ? s.troops[v] / U * .12 : 0) + (w.horse.has(v) ? 2 : 0) + rand(s) * .8 }));
        if (!l.length)
            break;
        q.push(l.sort((a, b) => b.k - a.k)[0].v);
    }
    return q;
}

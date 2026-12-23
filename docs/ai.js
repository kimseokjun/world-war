// AI(보통). 사람과 똑같은 명령만 쓰고, 자원 보너스도 없다.
import { vision, friend, truce, allied, alliesOf, pactBlock, join, leave as breakPact, invite, decline, askWait, travelTime, posts, guards, forecastGroup, sendGroup, send, launch, airlift, airBlock, airRange, RULES, rand, advanceEra, setFocus, foundCity, foundBlock, foundCost, cityCap, adopt } from './engine.js';
export const LEVELS = [
    { name: '쉬움', text: '느긋하고, 확실할 때만 공격해. 병력 생산은 너의 40%', every: 12, hits: 1, moves: 2, sure: 1.25 },
    { name: '보통', text: '적당한 속도로 판단해. 병력 생산은 너의 50%', every: 8, hits: 1, moves: 3, sure: 1.1 },
    { name: '어려움', text: '쉴 틈 없이 여러 곳을 쳐. 병력 생산은 너와 같아', every: 4, hits: 2, moves: 6, sure: 1 },
];
const turn = (s, dt, every, id) => { const phase = (id * .77) % every; return Math.floor((s.t - phase) / every) !== Math.floor((s.t - dt - phase) / every); };
/** dt초가 지난 뒤 호출. 나라마다 차례를 어긋나게 해서 계산이 몰리지 않는다. */
export function runAI(w, s, dt) {
    if (s.winner >= 0)
        return;
    const lv = LEVELS[s.level ?? 2];
    for (const p of s.players) {
        if (!p.alive)
            continue;
        if (p.generals?.length && turn(s, dt, 5, 1))
            lead(w, s, p.id);
        if (p.kind === 'human' && !p.sub || (p.wake ?? 0) > s.t)
            continue;
        if (turn(s, dt, lv.every, p.id))
            think(w, s, p.id, lv);
        if (!s.duel)
            answer(w, s, p.id);
        if (!s.duel && p.kind !== 'minor') {
            if (turn(s, dt, 15, p.id))
                parley(w, s, p.id);
        }
    }
}
// ── 외교 ──
const lands = (s, p) => s.regions.filter(g => g.owner === p).length;
const rivals = (w, s, p) => { const o = new Set(); s.regions.forEach((g, i) => { if (g.owner === p)
    for (const e of w.adj[i]) {
        const q = s.regions[e.to].owner;
        if (q >= 0 && q !== p && !friend(s, p, q))
            o.add(q);
    } }); return o; };
/** 이웃에 나보다 훨씬 크고, 이기는 데 필요한 땅의 40%를 넘긴 나라가 있는지 */
const threatened = (w, s, me) => [...rivals(w, s, me)].some(q => lands(s, q) > lands(s, me) * 1.4 && lands(s, q) > w.goal * .4);
/** me가 you와 동맹하고 싶은 정도(0~1). 받아들일지는 이 확률로 정한다 */
export function liking(w, s, me, you) {
    const need = w.goal, mine = rivals(w, s, me), theirs = rivals(w, s, you), big = lands(s, you) / need, top = Math.max(...s.players.filter(p => p.alive).map(p => lands(s, p.id))) === lands(s, me);
    let v = .35;
    if (mine.has(you))
        v += .15;
    if ([...mine].some(q => q !== you && theirs.has(q)))
        v += .2;
    if ([...mine].some(q => q !== you && lands(s, q) > lands(s, me) * 1.4))
        v += .2; // 감당하기 힘든 이웃이 있으면 친구가 필요하다
    if (s.players[you].kind !== 'human' && !threatened(w, s, me))
        v -= .3; // AI끼리는 큰 위협이 있을 때만 뭉친다
    if (big > .5)
        v -= (big - .5) * 1.6;
    if (top && lands(s, me) > need * .4)
        v -= .3;
    if (s.players[me].kind !== 'minor' && mine.size <= 1 && mine.has(you))
        v -= .5; // 칠 곳이 거기뿐이면 거절
    return Math.max(0, Math.min(.95, v));
}
/** 받은 제안에 2초쯤 생각하고 답한다 */
function answer(w, s, me) {
    for (const o of [...(s.offers ?? [])])
        if (o.to === me && o.until - s.t < RULES.pact.wait - 2) {
            if (!pactBlock(s, o.from, me) && rand(s) < liking(w, s, me, o.from))
                join(w, s, o.from, me);
            else {
                decline(s, o.from, me);
                s.events.push({ t: s.t, type: 'offer', region: s.players[me].capital, by: me, vs: o.from, a: 1, b: 0, left: 0 });
            }
        }
}
/** 동맹을 정리하거나 새로 찾는다 */
export function parley(w, s, me) {
    const need = w.goal, pals = alliesOf(s, me), foes = rivals(w, s, me);
    const danger = pals.find(q => lands(s, q) > need * .7), empty = s.regions.some((g, i) => g.owner === me && w.adj[i].some(e => s.regions[e.to].owner < 0));
    if (danger !== undefined) {
        breakPact(s, me, danger);
        return;
    } // 곧 이길 나라를 도울 수는 없다
    if (pals.length && !foes.size && !empty) {
        breakPact(s, me, pals.sort((a, b) => lands(s, a) - lands(s, b))[0]);
        return;
    } // 칠 곳이 없으면 약한 동맹과 갈라선다
    if (s.t < 90 || pals.length >= RULES.pact.max || rand(s) > .35)
        return;
    const l = s.players.filter(p => p.kind !== 'minor' && !pactBlock(s, me, p.id) && truce(s, me, p.id) <= 0 && askWait(s, me, p.id) <= 0 && !(p.kind === 'human' && !p.sub && (s.offers?.some(o => o.to === p.id) || ![...vision(w, s, p.id)].some(i => s.regions[i].owner === me)))).map(p => ({ id: p.id, v: liking(w, s, me, p.id) })).filter(x => x.v > .5).sort((a, b) => b.v - a.v);
    if (l[0]) {
        invite(s, me, l[0].id);
        if (s.players[l[0].id].kind === 'human')
            s.asked[`${me}-${l[0].id}`] = s.t + 150;
    } // 사람에게는 자주 묻지 않는다
}
/** p가 동맹 q에게 지원군을 부탁한다. 보낸 인원을 돌려준다. 0이면 보낼 여유가 없는 것 */
export function askHelp(w, s, p, q, at) {
    if (!allied(s, p, q))
        return '동맹이 아니야';
    const wait = (s.players[q].helped ?? 0) - s.t;
    if (wait > 0)
        return `${Math.ceil(wait)}초 뒤에 다시 부탁할 수 있어`;
    const need = (i) => s.battles.filter(b => b.region === i).reduce((n, b) => n + b.n, 0) * 2 + s.marches.filter(m => m.to === i && m.owner !== p && !m.give).reduce((n, m) => n + m.troops, 0);
    const goal = at ?? s.regions.map((_, i) => i).filter(i => s.regions[i].owner === p && need(i) > 0).sort((a, b) => need(b) - need(a))[0];
    if (goal === undefined)
        return '지금 공격받는 땅이 없어';
    const src = s.regions.map((_, i) => i).filter(i => s.regions[i].owner === q && s.regions[i].hold >= 1).map(r => ({ r, n: Math.floor((s.regions[r].troops - guardFor(w, s, q, r, .3)) * .6), path: w.route(s, q, r, goal) })).filter(x => x.n >= 80 && x.path).map(x => ({ ...x, t: travelTime(w, s, q, x.path) })).filter(x => x.t < 90).sort((a, b) => a.t - b.t).slice(0, 3);
    let n = 0;
    for (const x of src) {
        const m = send(w, s, q, x.r, goal, x.n);
        if (m)
            n += m.troops;
    }
    if (!n)
        return '지금은 보낼 병력이 없대';
    s.players[q].helped = s.t + RULES.pact.help;
    return { n, at: goal };
}
/** p가 동맹 q에게 같이 칠 땅을 찍어 준다 */
export function askJoin(w, s, p, q, at) {
    const o = s.regions[at].owner;
    if (!allied(s, p, q))
        return '동맹이 아니야';
    if (o === p || o === q)
        return '동맹끼리 가진 땅은 칠 수 없어';
    if (friend(s, q, o))
        return `${s.players[o].name}도 그 나라의 동맹이라 못 친대`;
    if (!s.regions.some((g, i) => g.owner === q && w.route(s, q, i, at)))
        return '거기까지 갈 길이 없대';
    s.players[q].call = { at, until: s.t + 150 };
    return null;
}
/** r에 남겨야 할 병력. 도시 방어력으로 모자란 만큼만 */
function guardFor(w, s, me, r, guard) {
    let threat = 0;
    for (const e of w.adj[r]) {
        const g = s.regions[e.to];
        if (g.owner >= 0 && g.owner !== me && s.players[g.owner].kind !== 'minor' && !friend(s, me, g.owner))
            threat = Math.max(threat, g.troops);
    }
    for (const m of s.marches)
        if (m.to === r && m.owner !== me && !m.give)
            threat = Math.max(threat, m.troops * 2);
    for (const b of s.battles)
        if (b.region === r)
            threat = Math.max(threat, b.n * 3);
    return Math.max(s.regions[r].hold < 1 ? 250 : 0, threat * guard * (r === s.players[me].capital ? 1.6 : 1) - s.regions[r].def); // 점령 중엔 사람이 남아 있어야 한다
}
/** 장군들이 맡은 땅의 군단을 움직인다. 플레이어가 직접 만진 땅은 비켜 준다 */
function lead(w, s, me) {
    const pl = s.players[me], zone = posts(w, s, me), foe = (i) => w.adj[i].map(e => e.to).filter(t => s.regions[t].owner !== me && !friend(s, me, s.regions[t].owner));
    for (const q of pl.generals)
        if (q.at >= 0)
            general(w, s, me, q, [...zone].filter(([, g]) => g === q).map(([i]) => i), foe);
}
function general(w, s, me, q, land, foe) {
    const free = land.filter(r => (s.regions[r].hand ?? 0) <= s.t), front = land.filter(r => foe(r).length), keep = (r) => guardFor(w, s, me, r, .35), used = new Set();
    // 맡은 곳에 적이 없으면, 공격 명령일 때 가장 가까운 전선으로 본진을 옮긴다
    if (!front.length) {
        if (q.order === 'push') {
            const d = w.hops(q.at), t = s.regions.map((_, i) => i).filter(i => s.regions[i].owner === me && d[i] < Infinity && foe(i).length).sort((a, b) => d[a] - d[b])[0];
            if (t !== undefined)
                q.at = t;
        }
        return;
    }
    const busy = (t) => s.battles.some(b => b.region === t && b.by !== me) || s.marches.some(m => m.owner === me && m.to === t);
    const plans = [...new Set(front.flatMap(foe))].filter(t => !busy(t) && (q.order === 'push' || s.regions[t].hold < 1)).map(to => {
        const g = s.regions[to], near = w.adj[to].map(e => e.to).filter(i => free.includes(i));
        if (!near.length)
            return null;
        const f = forecastGroup(w, s, near.map(i => ({ path: [i, to], n: 1000 }))), power = guards(s, to) * f.defMul / f.atkMul / (q.kind === 'atk' ? 1.1 : 1);
        return { to, near, power, score: (g.pop / 1000 + 4 + 1.5 * near.length + (g.city ? 8 : 0) + (g.hold < 1 ? 5 : 0)) / (power + 400) };
    }).filter(x => x !== null).sort((a, b) => b.score - a.score);
    for (const p of plans) {
        const parts = p.near.map(r => ({ r, n: Math.floor(s.regions[r].troops - keep(r)) })).filter(x => x.n >= 50), all = parts.reduce((n, x) => n + x.n, 0);
        if (all < 100 || all < p.power * 1.25)
            continue;
        const cut = Math.min(1, Math.max(p.power * 2.2, p.power + 600) / all);
        if (sendGroup(w, s, me, parts.map(x => ({ r: x.r, n: Math.ceil(x.n * cut) })), p.to, q.id) > 0) {
            parts.forEach(x => used.add(x.r));
            break;
        }
    }
    // 위험한 땅을 먼저 채우고, 여유가 있으면 다음 공격지 옆이나 가장 약한 국경으로 모은다
    const need = front.map(r => ({ r, gap: keep(r) - s.regions[r].troops - s.marches.reduce((n, m) => n + (m.owner === me && m.to === r ? m.troops : 0), 0) })).sort((a, b) => b.gap - a.gap)[0];
    const threat = (r) => Math.max(...foe(r).map(t => s.regions[t].owner >= 0 ? s.regions[t].troops : 0)) - s.regions[r].troops - s.regions[r].def;
    const goal = need.gap > 60 ? need.r : q.order === 'push' && plans[0] ? [...plans[0].near].sort((a, b) => s.regions[b].troops - s.regions[a].troops)[0] : [...front].sort((a, b) => threat(b) - threat(a))[0];
    let n = 0;
    for (const r of free) {
        const spare = Math.floor(s.regions[r].troops - keep(r));
        if (n < 4 && r !== goal && !used.has(r) && s.regions[r].hold >= 1 && spare >= (front.includes(r) ? 150 : 40) && (q.order === 'push' || !front.includes(r) || need.gap > 60) && send(w, s, me, r, goal, spare, q.id))
            n++;
    }
}
export function think(w, s, me, lv) {
    const pl = s.players[me], minor = pl.kind === 'minor';
    const own = s.regions.map((_, i) => i).filter(i => s.regions[i].owner === me);
    const other = (i) => s.regions[i].owner !== me && !friend(s, me, s.regions[i].owner);
    const front = own.filter(r => w.adj[r].some(e => other(e.to)));
    const busy = (r) => s.marches.some(m => m.owner === me && m.to === r) || s.battles.some(b => b.region === r);
    advanceEra(s, me);
    // 산업 시대까지 간 뒤에 남는 지식으로 정책을 고른다
    if (pl.era >= 2 && pl.cards?.length)
        adopt(s, me, pl.cards[Math.floor(rand(s) * pl.cards.length)]);
    // 1. 구역마다 건설 방침. 전선은 군사, 후방은 경제와 연구
    const towns = own.filter(r => s.regions[r].city);
    towns.forEach((r, i) => { if (s.regions[r].focus === 'none')
        setFocus(s, me, r, r === pl.capital ? 'sci' : i % 3 === 2 ? 'eco' : 'mil'); });
    // 도시가 모자라면 내 땅이 많이 맞닿은 곳을 키운다. 이미 있는 도시 바로 옆은 피한다
    if (!minor && towns.length < cityCap(s, me) && pl.stock.gold >= foundCost(s, me)) {
        const spot = own.filter(r => !foundBlock(s, me, r)).map(r => { const n = w.adj[r].map(e => e.to).filter(i => s.regions[i].owner === me); return { r, v: n.length * 2 + s.regions[r].cap / 5000 - 4 * n.filter(i => s.regions[i].city).length + (w.coastal(r) && !towns.some(i => w.coastal(i)) ? 3 : 0) }; }).sort((a, b) => b.v - a.v)[0];
        if (spot)
            foundCity(s, me, spot.r);
    }
    // 2. 도시 방어력으로 모자란 만큼만 군단을 남긴다. 후반엔 과감해져서 교착을 푼다
    const late = Math.max(0, s.t - 600), guard = Math.max(.1, .25 - late / 3000), ratio = Math.max(1.02, 1.15 - late / 5000) * lv.sure;
    const keep = (r) => guardFor(w, s, me, r, guard);
    // 3. 노릴 곳 고르기: 가치 / 드는 병력. 맞닿은 군단을 다 합쳐서 이길 수 있으면 합동 공격
    const share = s.players.map(() => 0);
    for (const g of s.regions)
        if (g.owner >= 0)
            share[g.owner]++;
    const targets = new Set();
    for (const r of front)
        for (const e of w.adj[r])
            if (other(e.to))
                targets.add(e.to);
    const eyes = minor ? new Set() : vision(w, s, me);
    // 항구가 있으면 사거리 안의 허술한 해안도 노린다
    const ports = minor ? [] : own.filter(r => s.regions[r].b.port), sail = new Map(ports.map(r => [r, new Set(w.harbour(s, r))])), bySea = new Set();
    for (const r of ports)
        for (const t of sail.get(r))
            if (other(t) && eyes.has(t) && !targets.has(t) && guards(s, t) < 900) {
                targets.add(t);
                bySea.add(t);
            }
    // 동맹이 부탁한 목표는 멀어도 길이 있으면 간다
    if (pl.call && (pl.call.until <= s.t || !other(pl.call.at)))
        pl.call = undefined;
    const call = pl.call?.at, far = call === undefined ? [] : own.filter(r => s.regions[r].troops >= 150).map(r => ({ r, p: w.route(s, me, r, call) })).filter(x => x.p && x.p.length <= 7).sort((a, b) => a.p.length - b.p.length || s.regions[b.r].troops - s.regions[a.r].troops).slice(0, 5).map(x => x.r);
    if (call !== undefined && far.length)
        targets.add(call);
    const used = new Set();
    let want = null, sent = 0;
    const plans = [...targets].filter(to => !busy(to)).map(to => {
        const g = s.regions[to], near = [...new Set([...w.adj[to].map(e => e.to), ...ports.filter(r => sail.get(r).has(to)), ...(to === call ? far : [])])].filter(i => s.regions[i].owner === me);
        if (minor && to !== call && !(pl.lost > 0 && g.owner >= 0 && g.hold < 1))
            return null; // 소국은 빼앗긴 직후의 땅만 되찾는다
        let value = g.pop / 1000 + 4 + 1.5 * near.length + 3 * (g.b.barracks ?? 0) + (g.city ? 5 : 0) + Object.keys(g.b).length;
        if (g.owner >= 0) {
            if (g.hold < 1)
                value *= 1.4;
            if (share[g.owner] > w.size * .3)
                value *= 1.4;
            if (share[g.owner] < own.length * .5)
                value *= 1.3;
        }
        const area = w.areas[w.areaOf[to]];
        if (area) {
            const got = area.list.filter(i => s.regions[i].owner === me).length;
            value += 10 * got / area.list.length;
        } // 지역을 채울 땅을 더 탐낸다
        if (bySea.has(to))
            value *= .6;
        if (to === call)
            value *= 8;
        if (pl.aim?.at === to && pl.aim.until > s.t)
            value *= 2.5; // 한 번 정한 목표는 한동안 밀고 간다
        const f = forecastGroup(w, s, near.map(i => ({ path: to === call ? w.route(s, me, i, to) ?? [i, to] : [i, to], n: 1000 }))), power = guards(s, to) * f.defMul / f.atkMul;
        return { to, near, power, score: value / (power + 400) * (.9 + rand(s) * .2) };
    }).filter(x => x !== null).sort((a, b) => b.score - a.score);
    if (plans[0]) {
        want = plans[0];
        if (pl.aim?.at !== want.to || pl.aim.until <= s.t)
            pl.aim = { at: want.to, until: s.t + 60 };
    }
    for (const p of plans) {
        if (sent >= lv.hits)
            break;
        const parts = p.near.filter(i => !used.has(i)).map(r => ({ r, n: Math.floor(s.regions[r].troops - keep(r)) })).filter(x => x.n >= 80);
        const all = parts.reduce((n, x) => n + x.n, 0);
        if (all < 150 || all < p.power * ratio)
            continue;
        const cut = Math.min(1, Math.max(p.power * 2.2, p.power + 700) / all); // 너무 많이 몰지 않는다
        if (sendGroup(w, s, me, parts.map(x => ({ r: x.r, n: Math.ceil(x.n * cut) })), p.to) > 0) {
            sent++;
            parts.forEach(x => used.add(x.r));
        }
    }
    // 미사일은 다음 목표나 가장 단단한 국경에, 공수는 텅 빈 후방에
    if (pl.era >= 2)
        for (const r of own) {
            if (!s.regions[r].b.airport || (s.regions[r].airReady ?? 0) > s.t)
                continue;
            const far = airRange(s, r), foes = s.regions.map((_, i) => i).filter(i => s.regions[i].owner >= 0 && other(i) && eyes.has(i) && w.gap(r, i) <= far && !s.strikes.some(m => m.to === i));
            const n = Math.min(RULES.air.lift, s.regions[r].troops - keep(r)), soft = n < 250 ? [] : foes.filter(i => !busy(i) && forecastGroup(w, s, [{ path: [r, i], n, air: true }]).ratio > 1.5).sort((a, b) => Object.keys(s.regions[b].b).length - Object.keys(s.regions[a].b).length);
            if (soft.length && rand(s) < .5) {
                airlift(w, s, me, r, soft[0], n);
                continue;
            }
            if (airBlock(s, me, r, 'missile') || pl.stock.gold < 400)
                continue;
            const t = want && foes.includes(want.to) ? want.to : foes.filter(i => guards(s, i) > 600 && w.adj[i].some(e => s.regions[e.to].owner === me)).sort((a, b) => guards(s, b) - guards(s, a))[0];
            if (t !== undefined)
                launch(w, s, me, r, t);
        }
    // 4. 병력은 병영에서 나온다. 노는 군단을 위험한 국경이나 다음 공격지로 모은다
    const danger = front.map(r => ({ r, gap: keep(r) - s.regions[r].troops })).sort((a, b) => b.gap - a.gap)[0];
    const strong = (l) => l.sort((a, b) => s.regions[b].troops - s.regions[a].troops)[0];
    const goal = danger && danger.gap > 200 ? danger.r : want ? strong([...want.near]) : pl.capital;
    let moved = 0;
    for (const r of own) {
        const spare = s.regions[r].troops - keep(r);
        if (r !== goal && moved < lv.moves && !used.has(r) && spare > 100 && s.regions[r].hold >= 1 && send(w, s, me, r, goal, spare))
            moved++;
    }
}

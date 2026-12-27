// 온라인 판의 서버 규칙. 데이터베이스와 통신은 모르고, 상태를 앞으로 돌리고 명령을 확인하고 볼 수 있는 것만 골라 준다
import { RULES, newGame, step, send, recall, reroute, build, raze, empty, why, starts, passable, tally, here, split, soon, raiseEra, whyEra, trade, full, ERAS, stride, hop, fire, whyFire } from './engine.js';
import { runAI } from './ai.js';
export const DT = .1, NATIONS = 12, HUMANS = 10, QUEUE = 20;
const flies = (w, s, o, p) => Array.isArray(p) && p.length === 2 && p.every(c => cell(w, c)) && hop(w, s, o, p);
export function open(w, seats, seed, level) { const s = newGame(w, seats, '', seed, level, NATIONS - seats.length); s.news = {}; s.orders = {}; s.met = {}; s.oid = 1; return s; }
/** 시작 칸으로 쓸 수 있나. others는 다른 사람이 고른 칸 */
export function spot(w, c, others) { if (!cell(w, c) || w.t[c] === 2 || w.adj[c].length < 4)
    return '거기서는 시작할 수 없어'; return others.some(o => Math.hypot(w.x[o] - w.x[c], w.y[o] - w.y[c]) < 400) ? '다른 사람과 너무 가까워. 8칸 넘게 떨어져야 해' : ''; }
const cell = (w, c) => Number.isInteger(c) && c >= 0 && c < w.n;
const trail = (w, p) => Array.isArray(p) && p.length > 1 && p.length <= 700 && p.every(c => Number.isInteger(c) && c >= 0 && c < w.all) && p[p.length - 1] < w.n && p.every((c, i) => !i || w.joined(p[i - 1], c));
function tell(s, o, k, by, at, b) {
    if (s.players[o]?.kind !== 'human' || !s.news)
        return;
    const l = s.news[o] ??= [], m = l.findLast(q => q.k === k && q.by === by && s.t - q.t < 14);
    if (m && 'hit lost gain break crack'.split(' ').includes(k)) {
        m.n++;
        m.at = at;
        return;
    }
    l.push({ t: +s.t.toFixed(1), k, by, at, n: 1, ...(b === undefined ? {} : { b }) });
    if (l.length > 60)
        l.shift();
}
/** 상태를 n걸음(한 걸음 DT초) 앞으로 */
export function run(w, s, n) {
    for (let i = 0; i < n && s.winner < 0; i++) {
        s.ev = [];
        step(w, s, DT);
        runAI(w, s, DT);
        orders(w, s);
        for (const e of s.ev) {
            if (e.type === 'hit')
                tell(s, e.vs, 'hit', e.by, e.at);
            else if (e.type === 'lost') {
                tell(s, e.vs, 'lost', e.by, e.at);
                tell(s, e.by, 'gain', e.vs, e.at);
            }
            else if (e.type === 'break') {
                tell(s, e.vs, 'crack', e.by, e.at);
                tell(s, e.by, 'break', e.vs, e.at);
            }
            else if (e.type === 'fall') {
                tell(s, e.vs, 'fall', e.by, e.at);
                tell(s, e.by, 'took', e.vs, e.at);
            }
            else if (e.type === 'era') {
                tell(s, e.by, 'era', -1, -1, s.players[e.by].era);
                for (const p of s.players)
                    if (p.id !== e.by && s.met[p.id]?.includes(e.by))
                        tell(s, p.id, 'rise', e.by, -1, s.players[e.by].era);
            }
            else if (e.type === 'boom') {
                if (e.vs >= 0 && e.vs !== e.by)
                    tell(s, e.vs, 'boom', e.by, e.at);
                tell(s, e.by, 'bang', e.vs, e.at);
            }
            else if (e.type === 'cap')
                tell(s, e.by, 'cap', -1, e.at);
            else if (e.type === 'dead')
                for (const p of s.players)
                    tell(s, p.id, 'dead', e.vs, -1);
            else if (e.type === 'win')
                for (const p of s.players)
                    tell(s, p.id, 'win', e.by, -1);
        }
    }
}
/** 예약한 명령. 건물은 앞에 건 것부터 병력이 모이면 짓고, 부대는 정한 시각에 떠난다 */
export function orders(w, s) {
    for (const k in s.orders) {
        const o = +k, l = s.orders[k];
        if (!l.length) {
            delete s.orders[k];
            continue;
        }
        let first = true, base;
        for (const q of [...l]) {
            const drop = () => l.splice(l.indexOf(q), 1);
            if (q.k === 'build') {
                if (!first)
                    continue;
                first = false;
                const e = why(w, s, o, q.c, q.b);
                if (!e) {
                    build(w, s, o, q.c, q.b);
                    drop();
                    tell(s, o, 'built', -1, q.c, q.b);
                }
                else if (!soon(e)) {
                    drop();
                    tell(s, o, 'fail', -1, q.c, q.b);
                    first = true;
                }
            }
            else if (s.t >= q.at) {
                drop();
                base ??= s.players[o].pool;
                const ok = send(w, s, o, q.path, base * q.q);
                tell(s, o, ok ? 'sent' : 'stay', -1, q.path[q.path.length - 1]);
            }
        }
    }
}
/** 사람이 보낸 명령을 확인하고 처리한다. 안 되면 까닭을 돌려준다 */
export function act(w, s, o, m) {
    if (s.winner >= 0)
        return '이미 끝난 판이야';
    if (!s.players[o]?.alive)
        return '나라가 멸망했어';
    const p = s.players[o], l = s.orders[o] ??= [];
    if (m.k === 'send') {
        if (!trail(w, m.path) && !flies(w, s, o, m.path) || !(Number.isFinite(m.n) && m.n >= 1))
            return '보낼 수 없는 길이야';
        return send(w, s, o, m.path, m.n) ? '' : '지금은 보낼 수 없어';
    }
    if (m.k === 'many') {
        if (!Array.isArray(m.list) || !m.list.length || m.list.length > 12)
            return '한 번에 12곳까지야';
        let e = '';
        for (const q of m.list)
            if (q && ['send', 'split', 'later'].includes(q.k))
                e = act(w, s, o, q) || e;
        return e;
    }
    if (m.k === 'split') {
        const a = s.armies.find(q => q.id === m.id && q.o === o);
        if (!a || !trail(w, m.path) || !(Number.isFinite(m.n) && m.n >= 1))
            return '보낼 수 없는 길이야';
        if (a.fight || a.held)
            return '싸우는 중에는 못 나눠';
        const i = m.path.indexOf(here(a));
        if (i < 0)
            return '부대가 그새 움직였어. 다시 해줘';
        const q = m.path.slice(i);
        return q.length > 1 && split(w, s, o, a.id, q, m.n) ? '' : '지금은 못 나눠';
    }
    if (m.k === 'fire') {
        const [a, c] = Array.isArray(m.path) ? m.path : [];
        if (!cell(w, a) || !cell(w, c))
            return '거기로는 못 쏴';
        return whyFire(w, s, o, a, c) || (fire(w, s, o, a, c) ? '' : '지금은 못 쏴');
    }
    if ((m.k === 'recall' || m.k === 'reroute' || m.k === 'split') && s.armies.some(q => q.id === m.id && q.o === o && q.air))
        return '날아가는 중에는 못 바꿔';
    if (m.k === 'recall')
        return recall(w, s, o, m.id) ? '' : '돌아오는 중이거나 돌아갈 길이 없어. 이어진 내 땅이나 항구가 있어야 해';
    if (m.k === 'reroute') {
        const a = s.armies.find(q => q.id === m.id && q.o === o);
        if (!a || !trail(w, m.path))
            return '이미 도착했어';
        let q = m.path;
        const i = q.indexOf(here(a));
        if (i < 0)
            return '부대가 그새 움직였어. 다시 해줘';
        q = q.slice(i);
        return q.length > 1 && reroute(w, s, o, a.id, q) ? '' : '지금은 못 바꿔';
    }
    if (m.k === 'build') {
        if (!cell(w, m.c) || ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(m.b))
            return '거기엔 못 지어';
        const r = l.filter(q => q.k === 'build' && q.b === m.b).length, lim = r && s.players[o].era >= RULES.need[m.b] ? full(s, o, m.b, r) : '';
        if (lim)
            return `${lim} (예약 ${r}개 포함)`;
        const e = why(w, s, o, m.c, m.b);
        if (!e) {
            build(w, s, o, m.c, m.b);
            tally(w, s);
            return '';
        }
        if (!soon(e))
            return e;
        if (l.length >= QUEUE)
            return `예약은 ${QUEUE}개까지야`;
        if (l.some(q => q.k === 'build' && q.c === m.c))
            return '이미 예약했어';
        l.push({ id: s.oid++, k: 'build', c: m.c, b: m.b });
        return '';
    }
    if (m.k === 'later') {
        if (!trail(w, m.path) && !flies(w, s, o, m.path) || !starts(w, s, o, m.path) || !passable(w, s, o, m.path) || !(m.q > 0 && m.q <= 1) || !(m.wait > 0 && m.wait < 2000))
            return '예약할 수 없는 길이야';
        if (l.length >= QUEUE)
            return `예약은 ${QUEUE}개까지야`;
        l.push({ id: s.oid++, k: 'send', c: m.path[m.path.length - 1], b: 0, path: m.path, q: m.q, at: s.t + m.wait });
        return '';
    }
    if (m.k === 'era') {
        const e = whyEra(s, o);
        return e || (raiseEra(s, o) ? '' : '지금은 못 올려');
    }
    if (m.k === 'buy') {
        if (!(m.n === 10 || m.n === 100 || m.n === 1000))
            return '살 수 없는 양이야';
        return trade(s, o, m.b, m.n) ? '' : `금이 모자라거나 아직 ${ERAS[RULES.coin]} 시대가 아니야`;
    }
    if (m.k === 'cancel') {
        const i = l.findIndex(q => q.id === m.id);
        if (i >= 0)
            l.splice(i, 1);
        return '';
    }
    if (m.k === 'raze')
        return cell(w, m.c) && raze(s, o, m.c) ? (tally(w, s), '') : '싸우는 중에는 못 없애';
    if (m.k === 'empty')
        return cell(w, m.c) && empty(s, o, m.c) ? (tally(w, s), '') : '싸우는 중에는 못 빼';
    void p;
    return '모르는 명령이야';
}
/** 늦게 들어온 사람이 받는 것: 다른 나라 평균보다 조금 적은 땅, 병력, 자원, 시대 */
export function gift(s, skip = -1) { const l = s.players.filter(p => p.alive && p.id !== skip), avg = (f) => l.reduce((a, p) => a + f(p), 0) / Math.max(1, l.length), k = RULES.late1; return { lands: Math.max(1, Math.round(avg(p => p.lands) * k)), pool: Math.max(RULES.start, Math.round(avg(p => p.total) * k)), res: RULES.stock.map((n, i) => Math.max(n, Math.round(avg(p => p.res[i]) * k))), era: Math.floor(avg(p => p.era)), safe: RULES.safe }; }
/** 거기서 새로 시작할 수 없으면 까닭을 돌려준다. 사람이 하는 나라의 땅과 그 성채 둘레, AI의 성채는 안 된다 */
export function whySpawn(w, s, c) { if (!cell(w, c) || w.t[c] === 2 || w.adj[c].length < 4)
    return '거기서는 시작할 수 없어'; const o = s.owner[c]; if (o >= 0 && s.players[o].kind === 'human')
    return `${s.players[o].name}의 땅이야. 다른 데를 골라줘`; if (o >= 0 && s.players[o].capital === c)
    return 'AI 나라의 성채가 있는 칸이야'; if (s.players.some(p => p.alive && p.kind === 'human' && p.capital >= 0 && w.far(p.capital, c) < RULES.far))
    return '다른 사람 성채와 너무 가까워. 8칸 넘게 떨어져야 해'; return ''; }
/** 고른 칸에 새 나라를 세운다. 멸망한 AI 자리나 제일 작은 AI 나라 자리를 쓰고, 그 나라 땅은 주인 없는 땅이 된다. 나라 번호를 돌려준다 */
export function spawn(w, s, c, name) {
    if (s.winner >= 0 || whySpawn(w, s, c))
        return -1;
    tally(w, s);
    const q = s.players.filter(p => p.kind === 'ai').sort((a, b) => +a.alive - +b.alive || a.lands - b.lands)[0];
    if (!q)
        return -1;
    const g = gift(s, q.id), o = q.id;
    s.owner.forEach((v, i) => { if (v === o) {
        s.owner[i] = -1;
        s.bld[i] = 0;
        s.troops[i] = Math.round(4 * (w.city[i] ? 2 : 1));
        delete s.worn[i];
        delete s.lent[i];
        delete s.cool[i];
    } });
    s.armies = s.armies.filter(a => a.o !== o);
    s.miss = s.miss.filter(m => m.o !== o);
    Object.assign(q, { name, kind: 'human', alive: true, capital: c, pool: g.pool, res: g.res, era: g.era, up: 0, stop: 0, crew: undefined, safe: s.t + RULES.safe });
    s.news[o] = [];
    s.orders[o] = [];
    s.met[o] = [];
    // 시작 칸에서 가까운 빈 땅과 AI 땅(성채 빼고)을 차례로 받는다
    const seen = new Set([c]), l = [c];
    let n = 0;
    for (const i of l) {
        if (n >= g.lands)
            break;
        const v = s.owner[i];
        if (v >= 0 && (s.players[v].kind === 'human' || s.players[v].capital === i))
            continue;
        if (v >= 0) {
            s.players[v].pool += s.troops[i];
            delete s.worn[i];
            delete s.lent[i];
        }
        if (i === c || s.bld[i] === 3 || s.bld[i] === 4)
            s.bld[i] = 0;
        s.owner[i] = o;
        s.troops[i] = 0;
        n++;
        for (const j of w.adj[i])
            if (!seen.has(j) && !w.sea.has(w.key(i, j))) {
                seen.add(j);
                l.push(j);
            }
    }
    for (const a of s.armies)
        if (!a.air && here(a) < w.n && s.owner[here(a)] === o) {
            s.players[a.o].pool += a.n;
            a.n = 0;
        }
    s.armies = s.armies.filter(a => a.n >= 1);
    s.dirty = true;
    tally(w, s);
    return o;
}
const f1 = (n) => Math.round(n * 10) / 10, f3 = (n) => Math.round(n * 1000) / 1000;
/** 화면에 보낼 것. 안개가 없어서 땅과 부대는 다 보이고, 받는 사람이 늘 0번이 되도록 번호를 바꾼다. o가 -1이면 아직 안 들어온 구경꾼 */
export function peek(w, s, o) {
    const id = (i) => o < 0 ? i + 1 : i === o ? 0 : i === 0 ? o : i;
    // 땅 주인은 한 칸에 한 글자(고립은 대문자), 주인 없는 땅의 병력도 한 글자
    let own = '', wild = '';
    const mil = [], blds = [], worn = [];
    for (let i = 0; i < w.n; i++) {
        const v = s.owner[i];
        own += v < 0 ? '.' : String.fromCharCode((s.cut[i] ? 65 : 97) + id(v));
        wild += v < 0 ? Math.min(35, Math.round(s.troops[i])).toString(36) : '.';
        if (v >= 0 && s.troops[i] > .01)
            mil.push([i, f1(s.troops[i])]);
        if (s.bld[i])
            blds.push([i, s.bld[i], f1(s.ready[i])]);
        if (s.worn[i] !== undefined)
            worn.push([i, Math.round(s.worn[i])]);
    }
    const players = s.players.map(p => { const mine = p.id === o; return { id: id(p.id), name: p.name, kind: p.kind, alive: p.alive, known: true, capital: p.capital, pool: f1(p.pool), lands: p.lands, linked: mine ? p.linked : 0, total: mine ? f1(p.total) : 0, limit: mine ? p.limit : 0, rate: mine ? f1(p.rate) : 0, crew: mine ? p.crew : undefined, has: mine ? p.has : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], era: p.era, horse: p.horse, safe: p.safe ? f1(p.safe) : 0, up: mine ? f1(p.up) : 0, res: mine ? p.res.map(f1) : [0, 0, 0], inc: mine ? p.inc : [0, 0, 0] }; }).sort((a, b) => a.id - b.id);
    if (o < 0)
        players.unshift({ ...players[0], id: 0, name: '', alive: false, capital: -1, lands: 0, pool: 0 });
    const armies = s.armies.map(a => ({ id: a.id, o: id(a.o), n: f1(a.n), path: a.o === o ? a.path : a.path.slice(a.i, a.i + 2), i: a.o === o ? a.i : 0, p: f3(a.p), fight: a.fight, held: a.held, back: !!a.back && a.o === o, air: !!a.air }));
    const miss = s.miss.map(m => ({ ...m, o: id(m.o), t0: f3(m.t0), t1: f3(m.t1) })), cool = {};
    for (const k in s.cool)
        if (s.owner[k] === o && s.cool[k] > s.t)
            cool[k] = f1(s.cool[k]);
    // 다가오는 적: 보이는 부대가 내 땅에 처음 닿는 칸과 남은 시간
    const near = [];
    for (const a of s.armies) {
        if (o < 0 || a.o === o || s.owner[here(a)] === o)
            continue;
        let t = 0;
        for (let k = a.i + 1; k < a.path.length && k < a.i + 24; k++) {
            const c = a.path[k], v = s.owner[c];
            t += stride(w, s, a, k) * (k === a.i + 1 ? 1 - Math.min(1, a.p) : 1);
            if (v === o) {
                near.push({ at: c, by: id(a.o), n: Math.round(a.n), eta: f1(t) });
                break;
            }
        }
    }
    return { t: f3(s.t), winner: s.winner < 0 ? -1 : id(s.winner), level: s.level, players, own, wild, mil, blds, worn, armies, miss, cool, shots: s.shots, near: near.sort((a, b) => a.eta - b.eta).slice(0, 8), news: (s.news[o] ?? []).map(q => ({ ...q, by: q.by < 0 ? -1 : id(q.by), who: q.by < 0 ? '' : s.players[q.by].name })), orders: s.orders[o] ?? [] };
}
/** 받은 것을 화면과 규칙 계산이 쓰는 상태로 되돌린다 */
export function unpack(w, v) {
    const s = { t: v.t, seed: 1, owner: Array(w.n).fill(-1), troops: Array(w.n).fill(0), cut: Array(w.n).fill(false), players: v.players.map(p => ({ ...p, stop: 0, main: 0, each: 0, crop: 0, think: 0 })), armies: v.armies, next: 1, winner: v.winner, level: v.level, ev: [], dirty: false, bld: Array(w.n).fill(0), ready: Array(w.n).fill(0), worn: {}, lent: {}, towers: [], camps: [], ports: [], fields: [], miss: v.miss ?? [], cool: v.cool ?? {}, shots: v.shots };
    for (let i = 0; i < w.n; i++) {
        const c = v.own.charCodeAt(i);
        if (c === 46)
            s.troops[i] = parseInt(v.wild[i], 36) || 0;
        else {
            s.cut[i] = c < 97;
            s.owner[i] = c < 97 ? c - 65 : c - 97;
        }
    }
    for (const [i, n] of v.mil)
        s.troops[i] = n;
    for (const [i, h] of v.worn)
        s.worn[i] = h;
    for (const [i, b, r] of v.blds) {
        s.bld[i] = b;
        s.ready[i] = r;
        if (r <= v.t && s.owner[i] >= 0) {
            if (b === 3)
                s.towers.push(i);
            else if (!s.cut[i]) {
                if (b === 1)
                    s.camps.push(i);
                if (b === 8)
                    s.ports.push(i);
                if (b > 8)
                    s.fields.push(i);
            }
        }
    }
    return s;
}
/** 떠난 사람의 나라는 AI가 맡는다 */
export function leave(s, o) { s.players[o].kind = 'ai'; delete s.orders[o]; delete s.news[o]; }
/** 저장할 때 소수점을 줄여 크기를 아낀다 */
export const pack = (s) => JSON.stringify(s, (_, v) => typeof v === 'number' ? f3(v) : v);

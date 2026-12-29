/** 육각형 모드 규칙. 화면과 분리돼 있어서 나중에 서버에서도 그대로 돌린다 */
export const RULES = {
    unit: 25, // 병력과 자원 숫자의 크기. 병력, 자원, 값이 모두 이 배수로 커져서 균형은 그대로다
    pace: .36, // 평지 한 칸을 가는 초. 24시간 서버에서는 이 값만 키운다
    step: [1, 1.7, 0, 1.3, 1.2], // 지형별 이동 시간 배수: 평지, 언덕, 높은 산(못 감), 숲, 사막
    river: 1.2, sea: 8, sail: .5, own: .6, foe: 3.5,
    guard: [1, 1.35, 1, 1.15, 1], riverGuard: 1.25, seaGuard: 1.5, capGuard: 1.4, cut: .7,
    hit: .2, bite: 37.5, shot: .08, // 싸움은 1대1로 같이 줄어든다. 초당 줄어드는 인원(맞붙은 인원의 비율, 고정), 성벽 위에서 쏘는 비율
    toll: [10, .7], // 내 땅이 늘수록 빈 땅에 병력이 더 든다: (1 + 땅/앞)^뒤 배
    wild: [50, 175], // 주인 없는 땅을 지키는 병력(최소, 최대)
    start: 0, base: 3750, land: 375, curve: .8, grow: .42, growBase: 1500, pause: 30,
    // 안 내보낸 나라 병력은 성채와 건물 둘레만 통째로 지킨다(성채, 막사, 성벽, 그 외 건물이 지키는 거리). 끊긴 땅은 cutHold만큼만
    ward: [3, 3, 2, 1], cutHold: .3,
    hour: 24, // 자원과 건물 값을 정할 때 쓰는 단위(게임 시간 초). 온라인에서는 실제 30분이다
    // 건물 값 [목재, 석재, 금], 짓는 초, 지을 수 있는 시대. 막사, 농장, 수비탑, 성벽, 시장, 벌목장, 채석장, 항구, 비행장, 미사일 기지. 지을 때마다 more만큼 비싸진다(성벽은 늘 같다)
    cost: [[0, 0, 0], [1500, 750, 0], [1000, 250, 0], [1000, 1500, 500], [500, 750, 0], [1250, 1250, 0], [0, 750, 0], [750, 0, 0], [2000, 1000, 0], [10000, 10000, 7500], [0, 37500, 50000]], time: [0, 15, 10, 15, 8, 12, 8, 8, 15, 20, 24], need: [0, 0, 1, 2, 1, 2, 0, 0, 3, 6, 7], more: .2, crew: 2, // crew: 한 나라가 동시에 지을 수 있는 수
    // 시대마다 지을 수 있는 건물 수(위와 같은 차례). 뺏은 건물도 세지만, 넘쳐도 그대로 쓴다
    max: [[], [1, 2, 3, 4, 5, 7, 9, 12], [0, 2, 4, 6, 8, 10, 13, 16], [0, 0, 3, 5, 8, 11, 15, 20], [0, 8, 12, 18, 25, 35, 45, 60], [0, 0, 3, 5, 7, 9, 12, 15], [2, 4, 6, 8, 10, 12, 15, 18], [2, 4, 6, 8, 10, 12, 15, 18], [0, 0, 0, 1, 2, 3, 4, 6], [0, 0, 0, 0, 0, 0, 2, 4], [0, 0, 0, 0, 0, 0, 0, 3]],
    // 공수: 닿는 칸 수, 한 칸을 나는 초, 내리면서 싸울 때 더 잃는 배수. 미사일: 닿는 칸 수, 날아가는 초, 다시 쏠 때까지, 맞은 칸과 옆 칸이 잃는 몫, 한 발 값
    air: [20, .1, 1.25], shell: [30, .8, 48], blast: [.7, .35], shot1: [0, 37500, 50000], safe: 288, seats: 23, pact: [2, 48], // 동맹 수와, 깬 뒤 끝날 때까지의 초
    // 늦게 온 사람을 지켜주는 초, 한 서버에 있을 수 있는 나라 수(색이 24개라서)
    far: 8,
    keep: 1000, work: 1000, town: 500, yield: [[0, 0, 100], [0, 100, 0], [0, 0, 0], [100, 0, 0], [0, 0, 50]], coin: 2, stock: [2500, 1500, 0], buy: 2, loot: .5, // 1시간마다: 성채, 전용 건물, 도시 금, 지형별 땅 한 칸. 금이 나오는 시대, 처음 자원, 목재·석재 1을 사는 금, 성채를 뺏으면 가져가는 몫
    // 성채를 올리는 값과 시간(시간 단위)
    era: [[0, 0, 0, 0], [5000, 2500, 0, 1], [17500, 12500, 0, 2], [45000, 45000, 30000, 3], [100000, 125000, 100000, 5], [225000, 275000, 300000, 7], [400000, 500000, 700000, 9], [700000, 900000, 1375000, 12]],
    iron: .1, stoneWall: 2, cannon: 4, rail: .5, horse: .05, horseMax: .2, // 철기: 공격 때 덜 잃는 몫, 중세: 성벽 배수, 화약: 탑 사거리, 산업: 내 땅 이동 배수, 말 하나마다 빨라지는 몫
    late: 14 * 576, fade: .03, floor: .2, // 이 시각이 지나면 하루마다 이기는 데 필요한 땅이 줄어든다
    camp: [480, .0192], farm: [8, 5, 0, 6, 3], dry: 1, // 막사가 분당 더 내는 병력(고정, 한도 비율), 농장 하나가 땅 몇 칸 몫을 하는지(지형별), 사막의 주인 없는 땅을 지키는 병력 배수
    range: 3, arrow: [12.5, .02, 12500], // 수비탑 사거리(칸), 초당 피해: 고정, 넣은 1명당, 세는 최대 인원
    wallHp: 900, chip: [2, .7], mendWall: 15, share: .5, // 성벽(서 있는 동안 안쪽은 안 다친다): 튼튼함, 부수는 힘(고정, 인원의 거듭제곱), 초당 수리, 탑에서 도우러 나오는 비율
    goal: .6, retreat: .15, level: [.55, .72, 1],
};
/** 고를 수 있는 지도: 이름과 파일 */
export const MAPS = { asia: ['동아시아', 'hex.json'], europe: ['유럽', 'maps/europe.json'], mideast: ['중동·인도', 'maps/mideast.json'], oceania: ['동남아·호주', 'maps/oceania.json'], namerica: ['북미', 'maps/namerica.json'], samerica: ['남미', 'maps/samerica.json'], africa: ['아프리카', 'maps/africa.json'] };
export class World {
    d;
    n;
    t;
    x = [];
    y = [];
    name;
    city;
    side;
    adj;
    near;
    rings = new Map();
    river = new Set();
    sea = new Set();
    at = new Map();
    land;
    goal; /** 바다 칸은 n번부터 all번 앞까지. sail은 배로 갈 수 있는 옆 칸(땅이면 옆 바다, 바다면 옆 바다와 내릴 수 있는 땅), coast는 바다에 붙은 땅 */
    all;
    grid = [];
    sail;
    coast;
    wides = new Map();
    names = new Map();
    horse = new Set();
    constructor(d) {
        this.d = d;
        const c = d.cells, R = d.size / Math.sqrt(3);
        this.n = c.length;
        this.t = c.map(q => q[2]);
        this.name = c.map(q => q[3]);
        this.city = c.map(q => !!q[4]);
        this.side = c.map(q => q[5]);
        c.forEach(([q, r], i) => { this.x.push((q + (r & 1 ? .5 : 0)) * d.size); this.y.push(r * R * 1.5); this.at.set(q + ',' + r, i); });
        this.near = c.map((_, i) => this.around(i));
        this.adj = c.map((_, i) => this.t[i] === 2 ? [] : this.around(i).filter(j => j >= 0 && this.t[j] !== 2));
        const [q0, r0, C] = d.grid, wet = new Map();
        this.grid = c.map(([q, r]) => (r - r0) * C + q - q0);
        for (let k = 0; k < d.kind.length; k++)
            if (d.kind[k] === '0') {
                const q = k % C + q0, r = Math.floor(k / C) + r0;
                wet.set(k, this.n + wet.size);
                this.grid.push(k);
                this.x.push((q + (r & 1 ? .5 : 0)) * d.size);
                this.y.push(r * R * 1.5);
            }
        this.all = this.n + wet.size;
        this.sail = this.grid.map((k, i) => i < this.n && this.t[i] === 2 ? [] : this.beside(k % C + q0, Math.floor(k / C) + r0).flatMap(([q, r]) => { if (q < q0 || q >= q0 + C || r < r0 || r >= r0 + d.grid[3])
            return []; const v = wet.get((r - r0) * C + q - q0); if (v !== undefined)
            return [v]; const l = this.at.get(q + ',' + r); return i >= this.n && l !== undefined && this.t[l] !== 2 ? [l] : []; }));
        // 땅에 갇힌 작은 물은 바다로 치지 않는다
        const seenSea = new Set();
        for (let i = this.n; i < this.all; i++)
            if (!seenSea.has(i)) {
                const l = [i];
                seenSea.add(i);
                for (const u of l)
                    for (const v of this.sail[u])
                        if (v >= this.n && !seenSea.has(v)) {
                            seenSea.add(v);
                            l.push(v);
                        }
                if (l.length < 20)
                    for (const u of l) {
                        for (const v of this.sail[u])
                            if (v < this.n)
                                this.sail[v] = this.sail[v].filter(q => q !== u);
                        this.sail[u] = [];
                    }
            }
        this.coast = c.map((_, i) => i).filter(i => this.sail[i].length);
        for (const [a, b] of d.river)
            this.river.add(this.key(a, b));
        for (const [a, b] of d.sea) {
            this.sea.add(this.key(a, b));
            this.adj[a].push(b);
            this.adj[b].push(a);
        }
        this.land = this.t.filter(t => t !== 2).length;
        this.goal = Math.ceil(this.land * RULES.goal);
        this.herd();
    }
    /** 말이 있는 평지. 지도마다 늘 같은 자리 */
    herd() { const c = this.t.map((t, i) => t === 0 && !this.city[i] ? { i, v: Math.abs(Math.sin(i * 91.7 + 4.1) * 9973 % 1) - (this.y[i] < -200 ? .35 : 0) } : null).filter(q => q).sort((a, b) => a.v - b.v); for (const q of c) {
        if (this.horse.size >= 28)
            break;
        if (![...this.horse].some(h => Math.hypot(this.x[h] - this.x[q.i], this.y[h] - this.y[q.i]) < 300))
            this.horse.add(q.i);
    } }
    /** 두 칸 사이가 직선으로 몇 칸인지 */
    far(a, b) { const f = (i) => { const [q, r] = this.d.cells[i]; return [q - (r - (r & 1)) / 2, r]; }, [x, y] = f(a), [u, v] = f(b), p = x - u, t = y - v; return Math.max(Math.abs(p), Math.abs(t), Math.abs(p + t)); }
    key(a, b) { return a < b ? a * this.all + b : b * this.all + a; }
    /** 방향 0~5: 동, 남동, 남서, 서, 북서, 북동. 없으면 -1 */
    around(i) { const [q, r] = this.d.cells[i]; return this.beside(q, r).map(p => this.at.get(p[0] + ',' + p[1]) ?? -1); }
    beside(q, r) { const o = r & 1; return [[q + 1, r], [q + o, r + 1], [q - 1 + o, r + 1], [q - 1, r], [q - 1 + o, r - 1], [q + o, r - 1]]; }
    /** 걸어서든 배로든 바로 옆으로 갈 수 있나 */
    joined(a, b) { return a < this.n && this.adj[a].includes(b) || (this.sail[a]?.includes(b) ?? false); }
    /** 바다까지 쳐서 네 칸 안에 드는 칸과 거리. 화살이 닿는 곳 */
    wide(i) { let m = this.wides.get(i); if (!m) {
        m = new Map([[i, 0]]);
        let f = [i];
        for (let d = 1; d <= RULES.cannon; d++) {
            const n = [];
            for (const u of f)
                for (const v of u < this.n ? [...this.near[u], ...this.sail[u]] : this.sail[u])
                    if (v >= 0 && !m.has(v)) {
                        m.set(v, d);
                        n.push(v);
                    }
            f = n;
        }
        this.wides.set(i, m);
    } return m; }
    cost(a, b) { if (b >= this.n)
        return RULES.sail; if (a >= this.n)
        return RULES.step[this.t[b]]; const k = this.key(a, b); return RULES.step[this.t[b]] + (this.sea.has(k) ? RULES.sea : this.river.has(k) ? RULES.river : 0); }
    /** i에서 네 칸 안에 드는 칸과 거리 */
    ring(i) { let m = this.rings.get(i); if (!m) {
        m = new Map([[i, 0]]);
        let f = [i];
        for (let d = 1; d <= RULES.cannon; d++) {
            const n = [];
            for (const u of f)
                for (const v of this.near[u])
                    if (v >= 0 && !m.has(v)) {
                        m.set(v, d);
                        n.push(v);
                    }
            f = n;
        }
        this.rings.set(i, m);
    } return m; }
    place(i) { if (i >= this.n) {
        let m = this.names.get(i);
        if (!m) {
            let b = 0, t = Infinity;
            for (let j = 0; j < this.n; j++)
                if (this.city[j]) {
                    const e = (this.x[j] - this.x[i]) ** 2 + (this.y[j] - this.y[i]) ** 2;
                    if (e < t) {
                        t = e;
                        b = j;
                    }
                }
            this.names.set(i, m = this.name[b] + ' 앞바다');
        }
        return m;
    } return this.city[i] ? this.name[i] : `${this.name[i]} ${this.side[i]}쪽`; }
}
/** 정책 카드. 시대가 될 때마다 셋 중 하나를 고르고 못 바꾼다. 모두에게 같은 셋이 나온다 */
export const CARDS = [[],
    [['빠른 발', '부대가 10% 빨라져'], ['큰 마을', '전체 병력 최대치가 10% 늘어'], ['부지런한 손', '목재와 석재가 20% 더 나와']],
    [['훈련', '병력이 15% 빨리 늘어'], ['두꺼운 벽', '성벽이 1.5배 튼튼해져'], ['장터', '금이 20% 더 나와']],
    [['날카로운 창', '쳐들어갈 때 병력을 5% 덜 잃어'], ['지키는 마음', '내 땅에서 10% 더 잘 막아'], ['뱃사람', '배가 30% 빨라져']],
    [['공성추', '성벽을 1.5배 빨리 부숴'], ['명사수', '수비탑이 1.3배 세져'], ['두레', '농장 효과가 30% 커져']],
    [['길잡이', '적의 땅에서 30% 빨라져'], ['근위대', '성채를 10% 더 잘 막아'], ['목수', '건물을 30% 빨리 지어']],
    [['긴 활주로', '비행기가 5칸 더 멀리 가'], ['대도시', '전체 병력 최대치가 15% 늘어'], ['공장', '목재, 석재, 금이 20% 더 나와']],
    [['장거리 미사일', '미사일이 10칸 더 멀리 가'], ['방공호', '미사일에 다치는 병력이 절반이 돼'], ['총동원', '병력이 25% 빨리 늘어']]];
export const BUILD = ['', '막사', '농장', '수비탑', '성벽', '시장', '벌목장', '채석장', '항구', '비행장', '미사일 기지'];
export const ERAS = ['구석기', '신석기', '청동기', '철기', '중세', '화약', '산업', '현대'], GOODS = ['목재', '석재', '금'];
const ZERO = () => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
/** o가 e시대 카드로 k번을 골랐나 */
export const got = (s, o, e, k) => o >= 0 && s.players[o].cards?.[e] === k;
/** 아직 안 고른 카드가 있는 시대들 */
export const owed = (p) => CARDS.map((_, e) => e).filter(e => e && e <= p.era && !((p.cards?.[e] ?? -1) >= 0));
/** 카드를 고른다. 안 되면 까닭을 돌려준다 */
export function choose(s, o, e, k) { const p = s.players[o]; if (!CARDS[e]?.[k])
    return '없는 카드야'; if (e > p.era)
    return `${ERAS[e]} 시대가 되면 고를 수 있어`; if (!owed(p).includes(e))
    return '이미 골랐어. 카드는 못 바꿔'; (p.cards ??= CARDS.map(() => -1))[e] = k; s.dirty = true; return ''; }
/** 비행기와 미사일이 닿는 칸 수, 건물 k를 짓는 초 */
export const reachAir = (s, o) => RULES.air[0] + (got(s, o, 6, 0) ? 5 : 0), reachShell = (s, o) => RULES.shell[0] + (got(s, o, 7, 0) ? 10 : 0), span = (s, o, k) => RULES.time[k] * (got(s, o, 5, 2) ? .7 : 1);
const ram = (s, o) => got(s, o, 4, 0) ? 1.5 : 1, bow = (s, c) => got(s, s.owner[c], 4, 1) ? 1.3 : 1;
/** 두 나라의 동맹. 없으면 undefined. 깨기로 한 동맹도 끝나기 전까지는 동맹이다 */
export const pact = (s, a, b) => a < 0 || b < 0 || a === b ? undefined : s.pacts?.find(p => p.a === a && p.b === b || p.a === b && p.b === a);
export const friend = (s, a, b) => !!pact(s, a, b);
/** 동맹을 끝낸다. 상대 땅에 있던 부대는 나라 병력으로 돌아가고, 상대 땅을 지나려던 부대는 그 자리에 멈춘다 */
export function part(s, a, b) {
    s.pacts = s.pacts?.filter(p => !(p.a === a && p.b === b || p.a === b && p.b === a));
    const n = s.owner.length;
    for (const q of s.armies) {
        const o = q.o === a ? b : q.o === b ? a : -1;
        if (o < 0)
            continue;
        const c = here(q);
        if (c < n && s.owner[c] === o) {
            s.players[q.o].pool += q.n;
            q.n = 0;
        }
        else if (q.path.some((v, i) => i > q.i && v < n && s.owner[v] === o)) {
            if (c < n && !q.air) {
                q.path = [c];
                q.i = 0;
                q.p = 0;
                q.back = false;
            }
            else {
                s.players[q.o].pool += q.n;
                q.n = 0;
            }
        }
    }
    s.armies = s.armies.filter(q => q.n >= 1);
}
export const range = (s, o) => o >= 0 && s.players[o].era >= 5 ? RULES.cannon : RULES.range;
/** 그 칸 성벽의 원래 튼튼함 */
export const tough = (s, c) => RULES.wallHp * (s.owner[c] >= 0 && s.players[s.owner[c]].era >= 4 ? RULES.stoneWall : 1) * (got(s, s.owner[c], 2, 1) ? 1.5 : 1);
/** 부대가 옆 칸으로 가는 데 걸리는 초 */
export const leg = (w, s, o, a, b, to = s.owner[b]) => { const p = s.players[o]; return RULES.pace * w.cost(a, b) * (to === o ? RULES.own * (p.era >= 6 ? RULES.rail : 1) : to >= 0 && !friend(s, o, to) ? RULES.foe / (got(s, o, 5, 0) ? 1.3 : 1) : 1) / (got(s, o, 1, 0) ? 1.1 : 1) / ((a >= w.n || b >= w.n) && got(s, o, 3, 2) ? 1.3 : 1) * (b >= w.n ? 1 : 1 - Math.min(RULES.horseMax, p.horse * RULES.horse)); };
export const rand = (s) => { s.seed = (s.seed * 48271) % 2147483647; return s.seed / 2147483647; };
const NAMES = ['청람', '백야', '황원', '자운', '설국', '흑요', '송림', '단풍', '은하', '비취', '노을', '서리', '해일', '새벽', '구름', '모래'];
/** start가 배열이면 여러 사람이 각자 고른 칸에서 시작한다 */
export function newGame(w, start, name, seed, level, foes = 11) {
    const s = { unit: RULES.unit, t: 0, seed: seed % 2147483646 + 1, owner: Array(w.n).fill(-1), troops: Array(w.n).fill(0), cut: Array(w.n).fill(false), players: [], armies: [], next: 1, winner: -1, level, ev: [], dirty: true, bld: Array(w.n).fill(0), ready: Array(w.n).fill(0), worn: {}, lent: {}, towers: [], camps: [], ports: [], fields: [], miss: [], cool: {}, shots: [] };
    // 주인 없는 땅에도 지키는 병력이 있다. 험한 땅일수록 많고, 도시가 있던 칸은 두 배
    const lump = Array.from({ length: 40 }, () => { const c = Math.floor(rand(s) * w.n); return [w.x[c], w.y[c], rand(s)]; });
    for (let i = 0; i < w.n; i++)
        if (w.t[i] !== 2) {
            let a = 0, b = 0;
            for (const [x, y, v] of lump) {
                const k = 1 / ((w.x[i] - x) ** 2 + (w.y[i] - y) ** 2 + 9000);
                a += v * k;
                b += k;
            }
            s.troops[i] = Math.round((RULES.wild[0] + (RULES.wild[1] - RULES.wild[0]) * (a / b * .7 + rand(s) * .3)) * (w.t[i] === 4 ? RULES.dry : RULES.guard[w.t[i]]) * (w.city[i] ? 2 : 1));
        }
    const put = (c, nm, kind) => { const id = s.players.length; s.players.push({ id, name: nm, kind, alive: true, capital: c, pool: RULES.start, stop: 0, main: 0, each: 0, has: ZERO(), res: [...RULES.stock], inc: [0, 0, 0], era: 0, up: 0, horse: 0, crop: 0, lands: 1, linked: 1, total: RULES.start, limit: 0, rate: 0, think: rand(s) * 3 }); s.owner[c] = id; s.troops[c] = 0; };
    if (typeof start === 'number')
        put(start, name, 'human');
    else
        for (const q of start)
            put(q.c, q.name, 'human');
    const used = new Set(s.players.map(p => p.name)), names = NAMES.filter(n => !used.has(n));
    // 서로 멀리 떨어지게 AI 수도를 놓는다
    for (let k = 0; k < foes; k++) {
        let best = -1, top = -1;
        for (let q = 0; q < 40; q++) {
            const c = Math.floor(rand(s) * w.n);
            if (w.t[c] === 2 || w.adj[c].length < 4)
                continue;
            const d = Math.min(...s.players.map(p => Math.hypot(w.x[c] - w.x[p.capital], w.y[c] - w.y[p.capital])));
            if (d > top) {
                top = d;
                best = c;
            }
        }
        put(best, names.splice(Math.floor(rand(s) * names.length), 1)[0], 'ai');
    }
    tally(w, s);
    return s;
}
/** 가장 빠른 길. ok가 거짓인 칸은 지나지 않는다(목적지는 예외). extra는 칸마다 더할 비용. dock이 있으면 바다로도 가는데, dock이 참인 땅에서만 배를 탄다 */
export function route(w, from, to, ok, extra, dock) {
    if (from === to || w.t[to] === 2)
        return null;
    const dist = new Float64Array(w.all).fill(Infinity), prev = new Int32Array(w.all).fill(-1), heap = [[0, from]];
    dist[from] = 0;
    while (heap.length) {
        const [d, u] = pop(heap);
        if (d > dist[u])
            continue;
        if (u === to) {
            const p = [to];
            let k = to;
            while (prev[k] >= 0)
                p.push(k = prev[k]);
            return p.reverse();
        }
        const go = (v) => { if (v !== to && v < w.n && ok && !ok(v))
            return; const n = d + w.cost(u, v) + (extra && v < w.n ? extra(v) : 0); if (n < dist[v]) {
            dist[v] = n;
            prev[v] = u;
            push(heap, [n, v]);
        } };
        if (u < w.n)
            for (const v of w.adj[u])
                go(v);
        if (dock && (u >= w.n || dock(u)))
            for (const v of w.sail[u])
                go(v);
    }
    return null;
}
function push(h, v) { let i = h.push(v) - 1; while (i) {
    const p = (i - 1) >> 1;
    if (h[p][0] <= h[i][0])
        break;
    [h[p], h[i]] = [h[i], h[p]];
    i = p;
} }
function pop(h) { const o = h[0], l = h.pop(); if (h.length) {
    h[0] = l;
    let i = 0;
    for (;;) {
        let c = i * 2 + 1;
        if (c >= h.length)
            break;
        if (c + 1 < h.length && h[c + 1][0] < h[c][0])
            c++;
        if (h[i][0] <= h[c][0])
            break;
        [h[c], h[i]] = [h[i], h[c]];
        i = c;
    }
} return o; }
export const here = (a) => a.path[a.i];
/** 부대가 떠날 수 있는 곳: 수도와 다 지은 막사 */
export const bases = (s, o) => { const p = s.players[o], l = p.capital >= 0 && s.owner[p.capital] === o ? [p.capital] : []; for (const c of s.camps)
    if (s.owner[c] === o && !s.cut[c])
        l.push(c); return l; };
/** 배가 떠날 수 있는 다 지은 내 항구 */
const field = (s, o, c, b) => s.owner[c] === o && s.bld[c] === b && s.ready[c] <= s.t && !s.cut[c];
export const fields = (s, o, b) => s.fields.filter(c => field(s, o, c, b));
/** 비행장에서 한 번에 날아가는 길인가: [비행장, 내릴 칸] */
export const hop = (w, s, o, q) => q.length === 2 && field(s, o, q[0], 9) && q[0] !== q[1] && q[1] < w.n && w.t[q[1]] !== 2 && w.far(q[0], q[1]) <= reachAir(s, o);
/** 부대가 다음 칸까지 가는 데 걸리는 초 */
export const stride = (w, s, a, k = a.i + 1, to = s.owner[a.path[k]]) => a.air ? w.far(a.path[k - 1], a.path[k]) * RULES.air[1] : leg(w, s, a.o, a.path[k - 1], a.path[k], to);
/** 못 쏘면 까닭을 돌려준다 */
export function whyFire(w, s, o, a, c) { if (!field(s, o, a, 10))
    return '다 지은 미사일 기지에서만 쏠 수 있어'; if (!(c >= 0 && c < w.n) || w.t[c] === 2 || c === a)
    return '거기로는 못 쏴'; if (w.far(a, c) > reachShell(s, o))
    return `${reachShell(s, o)}칸 안에만 쏠 수 있어`; if (s.owner[c] !== o && friend(s, o, s.owner[c]))
    return '동맹 땅은 못 쏴'; if (s.owner[c] !== o && guarded(s, s.owner[c]))
    return '새로 들어와서 보호받는 나라야'; if ((s.cool[a] ?? 0) > s.t)
    return '아직 다음 미사일을 준비하는 중이야'; return lack(s.players[o], RULES.shot1); }
export function fire(w, s, o, a, c) { if (s.winner >= 0 || whyFire(w, s, o, a, c))
    return false; pay(s.players[o], RULES.shot1); s.players[o].safe = 0; s.cool[a] = s.t + RULES.shell[2]; s.miss.push({ id: s.next++, o, from: a, to: c, t0: s.t, t1: s.t + RULES.shell[1] }); return true; }
/** 새로 들어와서 보호받는 나라인가 */
export const guarded = (s, o) => o >= 0 && (s.players[o].safe ?? 0) > s.t;
/** 보호받는 중이라 o가 못 들어가는 나라인가. 동맹은 들어갈 수 있다 */
export const shut = (s, o, v) => v !== o && guarded(s, v) && !friend(s, o, v);
/** 터진다: 맞은 칸 건물을 부수고, 그 칸과 옆 칸의 병력을 누구 것이든 줄인다. 성채는 안 부서진다 */
function boom(w, s, m) {
    const c = m.to, v = s.owner[c];
    for (const i of [c, ...w.near[c]]) {
        if (i < 0 || s.owner[i] !== m.o && (guarded(s, s.owner[i]) || friend(s, m.o, s.owner[i])))
            continue;
        const o = s.owner[i], hurt = RULES.blast[i === c ? 0 : 1], f = hurt * (got(s, o, 7, 1) ? .5 : 1);
        if (o >= 0 && !s.lent[i])
            s.players[o].pool -= s.players[o].pool / Math.max(1, s.players[o].lands) * f;
        s.troops[i] *= 1 - f;
        for (const a of s.armies)
            if (!a.air && here(a) === i)
                a.n *= 1 - hurt * (got(s, a.o, 7, 1) ? .5 : 1);
    }
    if (s.bld[c] && (v === m.o || !guarded(s, v) && !friend(s, m.o, v)) && (v < 0 || s.players[v].capital !== c)) {
        if (v >= 0 && !s.lent[c]) {
            s.players[v].pool += s.troops[c];
            s.troops[c] = 0;
        }
        s.bld[c] = 0;
        delete s.worn[c];
    }
    s.dirty = true;
    s.ev.push({ t: s.t, type: 'boom', by: m.o, vs: v, at: c });
}
export const starts = (w, s, o, q) => hop(w, s, o, q) || bases(s, o).includes(q[0]) || q[1] >= w.n && isPort(s, o, q[0]);
export const isPort = (s, o, c) => s.owner[c] === o && s.bld[c] === 8 && s.ready[c] <= s.t && !s.cut[c];
export const ports = (s, o) => s.ports.filter(c => isPort(s, o, c));
/** 이 길로 갈 수 있나. 배는 내 항구에서만 타고, 끝은 땅이어야 한다 */
export const passable = (w, s, o, q) => hop(w, s, o, q) || q[q.length - 1] < w.n && q.every((c, i) => !i || w.joined(q[i - 1], c) && (c < w.n || q[i - 1] >= w.n || isPort(s, o, q[i - 1])));
/** 나라 병력에서 n명을 떼어 보낸다. path는 수도나 막사, 항구(바다로만)에서 시작한다. 내 탑에 닿으면 탑에 들어가고, 수도나 막사에 닿으면 나라 병력에 합쳐지고, 나머지는 그 자리에 남는다 */
export function send(w, s, o, path, n) {
    const p = s.players[o];
    n = Math.floor(Math.min(n, p.pool));
    if (s.winner >= 0 || path.length < 2 || n < 1 || !starts(w, s, o, path) || !passable(w, s, o, path))
        return null;
    p.pool -= n;
    const a = { id: s.next++, o, n, path: [...path], i: 0, p: 0, fight: false, held: false };
    if (hop(w, s, o, path))
        a.air = true;
    s.armies.push(a);
    return a;
}
/** 탑에 넣은 병력을 나라 병력으로 되돌린다. 싸우는 중에는 못 뺀다 */
export function empty(s, o, c) { if (s.owner[c] !== o || s.lent[c] || s.troops[c] < 1)
    return false; s.players[o].pool += s.troops[c]; s.troops[c] = 0; return true; }
/** 도착해서 그 자리에 머무는 부대인가 */
export const idle = (a) => a.path.length - 1 <= a.i;
export const isBase = (s, o, c) => s.owner[c] === o && (s.players[o].capital === c || (s.bld[c] === 1 || s.bld[c] === 8) && s.ready[c] <= s.t && !s.cut[c]);
/** 부대를 가까운 수도나 막사로 걸어서 돌려보낸다. 싸우는 중이면 병력을 조금 잃는다. 내 땅으로 이어진 길이 없으면 못 간다 */
export function recall(w, s, o, id) {
    const a = s.armies.find(q => q.id === id && q.o === o);
    if (!a || a.back || a.air)
        return false;
    const c = here(a);
    if (c < w.n && isBase(s, o, c)) {
        s.players[o].pool += a.n;
        a.n = 0;
        s.armies = s.armies.filter(q => q !== a);
        return true;
    }
    let best = null;
    for (const b of bases(s, o).sort((x, y) => Math.hypot(w.x[x] - w.x[c], w.y[x] - w.y[c]) - Math.hypot(w.x[y] - w.x[c], w.y[y] - w.y[c])).slice(0, 3)) {
        const q = c < w.n ? route(w, c, b, i => s.owner[i] === o || friend(s, o, s.owner[i])) : null;
        if (q && (!best || q.length < best.length))
            best = q;
    }
    // 걸어서 못 가면 배를 타고 가까운 항구로 간다. 돌아올 때는 바닷가 어디서나 탈 수 있다
    if (!best)
        for (const b of ports(s, o).sort((x, y) => Math.hypot(w.x[x] - w.x[c], w.y[x] - w.y[c]) - Math.hypot(w.x[y] - w.x[c], w.y[y] - w.y[c])).slice(0, 2)) {
            const q = route(w, c, b, i => s.owner[i] === o || friend(s, o, s.owner[i]), undefined, () => true);
            if (q && (!best || q.length < best.length))
                best = q;
        }
    if (!best)
        return false;
    if (a.fight)
        a.n *= 1 - RULES.retreat;
    a.path = best;
    a.i = 0;
    a.p = 0;
    a.fight = false;
    a.back = true;
    return true;
}
/** 부대에서 n명을 떼어 다른 곳으로 보낸다. 거의 다 보내면 부대째 움직인다 */
export function split(w, s, o, id, path, n) {
    const a = s.armies.find(q => q.id === id && q.o === o);
    n = Math.floor(n);
    if (!a || a.air || hop(w, s, o, path) || here(a) !== path[0] || path.length < 2 || !(n >= 1) || !passable(w, s, o, path))
        return false;
    if (n >= Math.floor(a.n))
        return reroute(w, s, o, id, path);
    if (a.fight || a.held)
        return false;
    a.n -= n;
    s.armies.push({ id: s.next++, o, n, path: [...path], i: 0, p: 0, fight: false, held: false });
    return true;
}
/** 움직이는 부대의 길을 새로 정한다. path는 지금 있는 칸에서 시작한다 */
export function reroute(w, s, o, id, path) { const a = s.armies.find(q => q.id === id && q.o === o); if (!a || a.air || hop(w, s, o, path) || here(a) !== path[0] || path.length < 2 || !passable(w, s, o, path))
    return false; if (a.fight)
    a.n *= 1 - RULES.retreat; const same = a.path[a.i + 1] === path[1]; a.path = [...path]; a.i = 0; if (!same)
    a.p = 0; a.fight = false; a.back = false; return true; }
export const count = (s, o, k) => { let n = 0; s.bld.forEach((b, i) => { if (b === k && s.owner[i] === o)
    n++; }); return n; };
export const price = (s, o, k) => RULES.cost[k].map(n => Math.round(n * (k === 4 ? 1 : 1 + RULES.more * count(s, o, k))));
/** 모자란 자원을 글로. 넉넉하면 빈 글자 */
export const lack = (p, c) => { const l = GOODS.map((g, i) => p.res[i] + 1e-6 < c[i] ? `${g} ${Math.ceil(c[i] - p.res[i]).toLocaleString('ko-KR')}` : '').filter(q => q); return l.length ? `${l.join(', ')} 모자라` : ''; };
const pay = (p, c) => { for (let i = 0; i < 3; i++)
    p.res[i] -= c[i]; };
/** 동시에 지을 수 있는 수(나중에 장인을 사면 crew가 늘어난다)와 지금 짓고 있는 수 */
export const crew = (p) => p.crew ?? RULES.crew;
export const working = (s, o) => { let n = 0; s.ready.forEach((t, i) => { if (t > s.t && s.bld[i] && s.owner[i] === o)
    n++; }); return n; };
/** 이 시대에 지을 수 있는 수를 다 채웠으면 까닭을 돌려준다. extra는 예약해 둔 수 */
export const full = (s, o, k, extra = 0) => { const e = s.players[o].era, m = RULES.max[k][e]; return count(s, o, k) + extra < m ? '' : `${ERAS[e]} 시대엔 ${BUILD[k]} ${m}개까지야${e < ERAS.length - 1 ? `. ${ERAS[e + 1]}부터 ${RULES.max[k][e + 1]}개` : ''}`; };
/** 기다리면 풀리는 까닭인가(자원이나 건설 자리) */
export const soon = (e) => e.endsWith('모자라') || e.endsWith('다 찼어');
/** 지을 수 없으면 까닭을, 지을 수 있으면 빈 글자를 돌려준다. 기다리면 되는 것은 soon으로 가른다 */
export function why(w, s, o, c, k) {
    const p = s.players[o];
    if (p.era < RULES.need[k])
        return `${ERAS[RULES.need[k]]} 시대부터 지을 수 있어`;
    if (s.owner[c] !== o)
        return '내 땅에만 지을 수 있어';
    if (p.capital === c)
        return '성채가 있는 칸이야';
    if (s.bld[c])
        return '이미 건물이 있어';
    if (k === 8 && !w.sail[c].length)
        return '항구는 바다에 붙은 땅에만 지을 수 있어';
    const f = full(s, o, k);
    if (f)
        return f;
    return working(s, o) >= crew(p) ? `건설 자리 ${crew(p)}개가 다 찼어` : lack(p, price(s, o, k));
}
export function build(w, s, o, c, k) { if (s.winner >= 0 || why(w, s, o, c, k))
    return false; pay(s.players[o], price(s, o, k)); s.bld[c] = k; s.ready[c] = s.t + span(s, o, k); s.dirty = true; return true; }
/** 성채를 다음 시대로 올린다 */
export function whyEra(s, o) { const p = s.players[o]; if (p.era >= ERAS.length - 1)
    return '마지막 시대야'; if (p.up)
    return '이미 올리는 중이야'; if (p.capital < 0)
    return '성채가 없어'; return lack(p, RULES.era[p.era + 1]); }
export function raiseEra(s, o) { if (s.winner >= 0 || whyEra(s, o))
    return false; const p = s.players[o], c = RULES.era[p.era + 1]; pay(p, c); p.up = s.t + c[3] * RULES.hour; return true; }
/** 금으로 목재(0)나 석재(1)를 산다 */
export function trade(s, o, k, n) { const p = s.players[o]; if (s.winner >= 0 || k !== 0 && k !== 1 || !(n > 0) || p.era < RULES.coin || p.res[2] < n * RULES.buy)
    return false; p.res[2] -= n * RULES.buy; p.res[k] += n; return true; }
/** 이기는 데 필요한 땅 */
export const goalNow = (w, t) => t <= RULES.late ? w.goal : Math.ceil(w.land * Math.max(RULES.floor, RULES.goal - RULES.fade * (t - RULES.late) / (24 * RULES.hour)));
/** 예전 규칙으로 저장된 판에 새 값을 채운다 */
export function mend(s) {
    const up = RULES.unit / (s.unit ?? 1);
    if (up !== 1) {
        s.unit = RULES.unit;
        s.troops = s.troops.map(n => n * up);
        for (const p of s.players) {
            p.pool *= up;
            if (p.res)
                p.res = p.res.map(n => n * up);
        }
        for (const a of s.armies)
            a.n *= up;
        for (const k in s.lent) {
            const l = s.lent[k];
            l.n *= up;
            l.own *= up;
            l.pool *= up;
            l.help *= up;
        }
        s.dirty = true;
    }
    if (!s.ports) {
        s.ports = [];
        s.dirty = true;
    }
    if (!s.miss) {
        s.fields = [];
        s.miss = [];
        s.cool = {};
        s.dirty = true;
    }
    // 난이도가 빠진 채 시작한 온라인 판: AI의 병력을 처음 값으로 되살린다
    if (!(s.level >= 0 && s.level < RULES.level.length)) {
        s.level = 1;
        s.dirty = true;
    }
    for (const p of s.players)
        if (!Number.isFinite(p.pool ?? NaN)) {
            p.pool = RULES.start;
            p.think = 0;
            p.limit = p.rate = p.main = p.each = p.total = 0;
            s.dirty = true;
        }
    s.troops.forEach((n, i) => { if (n === null || !Number.isFinite(n))
        s.troops[i] = 0; });
    s.armies = s.armies.filter(a => Number.isFinite(a.n ?? NaN));
    for (const p of s.players)
        if (!p.res) {
            p.res = [...RULES.stock];
            p.inc = [0, 0, 0];
            p.era = 2;
            p.up = p.horse = 0;
            p.has = ZERO();
            s.dirty = true;
        }
}
export function raze(s, o, c) { if (s.owner[c] !== o || !s.bld[c])
    return false; if (s.lent[c])
    return false; s.players[o].pool += s.troops[c]; s.troops[c] = 0; s.bld[c] = 0; delete s.worn[c]; s.dirty = true; return true; }
/** 다 지은 성벽이 막고 있는 칸인가 */
export const walled = (s, c) => s.bld[c] === 4 && s.owner[c] >= 0 && s.ready[c] <= s.t;
/** 그 칸까지 도와주러 올 수 있는 내 탑. 병력이 제일 많은 곳, 없으면 -1 */
export function helper(w, s, c) { let b = -1; if (!auto(s, s.owner[c]))
    return b; const R = range(s, s.owner[c]); for (const [t, d] of w.ring(c))
    if (d <= R && t !== c && s.bld[t] === 3 && s.owner[t] === s.owner[c] && s.ready[t] <= s.t && s.troops[t] >= 2 && !s.lent[t] && (b < 0 || s.troops[t] > s.troops[b]))
        b = t; return b; }
/** 자동 수비를 켜 뒀나 */
export const auto = (s, o) => o >= 0 && !s.players[o].still;
/** 칸 i에 있는 것이 지키는 거리. 지키는 것이 없으면 -1 */
export function ward(s, i) { const o = s.owner[i], b = s.bld[i]; if (o < 0)
    return -1; const cap = s.players[o].capital === i; if (!cap && (!b || s.ready[i] > s.t))
    return -1; return auto(s, o) ? RULES.ward[cap ? 0 : b === 1 ? 1 : b === 4 ? 2 : 3] : 0; }
/** 나라 병력이 지켜주는 칸을 다시 센다 */
export function cover(w, s) { const l = Array(w.n).fill(false); for (let i = 0; i < w.n; i++) {
    const r = ward(s, i);
    if (r >= 0)
        for (const [j, d] of w.ring(i))
            if (d <= r && s.owner[j] === s.owner[i])
                l[j] = true;
} s.cover = l; }
/** 그 칸이 공격받으면 같이 막는 나라 병력. 지켜주는 거리 안이면 통째로, 밖이면 0 */
export function share(s, c) { const o = s.owner[c]; return o < 0 || !s.cover?.[c] && !s.lent[c]?.wall ? 0 : s.players[o].pool * (s.cut[c] ? RULES.cutHold : 1); }
/** 쳐들어가면 그 칸에서 만날 인원 */
/** 나라 o가 빈 땅을 먹을 때 적힌 병력의 몇 배가 드는지. plus는 가는 길에 먼저 먹을 칸 수 */
export const toll = (s, o, plus = 0) => o < 0 ? 1 : (1 + Math.max(0, s.players[o].lands - 1 + plus) / RULES.toll[0]) ** RULES.toll[1];
export function hold(w, s, c, used, by = -1, plus = 0) {
    const o = s.owner[c];
    if (o < 0)
        return s.troops[c] * toll(s, by, plus);
    let n = s.troops[c];
    if (!s.lent[c]) {
        const t = walled(s, c) ? helper(w, s, c) : -1;
        n += t >= 0 ? s.troops[t] * RULES.share : 0;
    }
    if (!used?.has(-1 - o)) {
        const h = share(s, c);
        n += h;
        if (h)
            used?.add(-1 - o); /* 나라 병력은 한 번 싸우면 없어진다 */
    }
    for (const a of s.armies)
        if (a.o !== o && idle(a) && here(a) === c && friend(s, o, a.o) && !used?.has(a.id)) {
            n += a.n;
            used?.add(a.id);
        }
        else if (a.o === o && idle(a) && !used?.has(a.id) && (here(a) === c || auto(s, o) && beside(w, here(a), c))) {
            n += a.n;
            used?.add(a.id);
        }
    return n;
}
/** 머무는 부대가 지켜주는 옆 칸인가(바다 건너는 아니다) */
const beside = (w, a, c) => a < w.n && w.near[a].includes(c) && w.t[c] !== 2;
function lend(w, s, c) { const t = walled(s, c) ? helper(w, s, c) : -1, own = s.troops[c], a = 0, help = t >= 0 ? s.troops[t] * RULES.share : 0; s.players[s.owner[c]].pool -= a; if (t >= 0)
    s.troops[t] -= help; s.troops[c] = own + a + help; s.lent[c] = { n: s.troops[c], own, pool: a, from: t, help }; }
/** 공격이 끝나면 살아남은 만큼 제자리로 돌려보낸다 */
function home(s, c) { const l = s.lent[c], k = l.n > 0 ? s.troops[c] / l.n : 0, o = s.owner[c]; delete s.lent[c]; s.players[o].pool += l.pool * k; if (l.from >= 0 && s.owner[l.from] === o)
    s.troops[l.from] += l.help * k;
else
    s.players[o].pool += l.help * k; s.troops[c] = l.own * k; if (s.bld[c] !== 3) {
    s.players[o].pool += s.troops[c];
    s.troops[c] = 0;
} }
/** 칸 수, 수도와 이어진 칸, 병력 합계를 다시 센다 */
export function tally(w, s) {
    s.dirty = false;
    cover(w, s);
    for (const p of s.players) {
        p.lands = p.linked = 0;
        p.total = p.pool;
    }
    s.owner.forEach((o, i) => { if (o >= 0) {
        s.players[o].lands++;
        s.players[o].total += s.troops[i];
        s.cut[i] = true;
    } });
    for (const a of s.armies)
        s.players[a.o].total += a.n;
    for (const p of s.players) {
        if (!p.alive)
            continue;
        if (p.capital >= 0 && s.owner[p.capital] === p.id) {
            const st = [p.capital];
            let dock = false;
            s.cut[p.capital] = false;
            while (st.length) {
                const u = st.pop();
                p.linked++;
                if (!dock && s.bld[u] === 8 && s.ready[u] <= s.t) {
                    dock = true;
                    for (const c of w.coast)
                        if (s.owner[c] === p.id && s.bld[c] === 8 && s.ready[c] <= s.t && s.cut[c]) {
                            s.cut[c] = false;
                            st.push(c);
                        }
                }
                for (const v of w.adj[u])
                    if (s.owner[v] === p.id && s.cut[v]) {
                        s.cut[v] = false;
                        st.push(v);
                    }
            }
        }
    }
    s.towers = [];
    s.camps = [];
    s.ports = [];
    s.fields = [];
    for (const p of s.players) {
        p.has = ZERO();
        p.crop = p.horse = 0;
        p.inc = [0, 0, 0];
    }
    s.bld.forEach((b, i) => { if (!b || s.owner[i] < 0 || s.ready[i] > s.t)
        return; if (b === 3) {
        s.towers.push(i);
        s.players[s.owner[i]].has[3]++;
    }
    else if (!s.cut[i]) {
        s.players[s.owner[i]].has[b]++;
        if (b === 1)
            s.camps.push(i);
        if (b === 8)
            s.ports.push(i);
        if (b > 8)
            s.fields.push(i);
        const p = s.players[s.owner[i]];
        if (b === 2)
            p.crop += RULES.farm[w.t[i]] * (got(s, p.id, 4, 2) ? 1.3 : 1);
        if (b === 5)
            p.inc[2] += RULES.work;
        if (b === 6)
            p.inc[0] += RULES.work;
        if (b === 7)
            p.inc[1] += RULES.work;
    } });
    s.owner.forEach((o, i) => { if (o < 0 || s.cut[i])
        return; const p = s.players[o], y = RULES.yield[w.t[i]]; for (let g = 0; g < 3; g++)
        p.inc[g] += y[g]; if (w.city[i])
        p.inc[2] += RULES.town; if (w.horse.has(i))
        p.horse++; });
    for (const p of s.players) {
        if (!p.alive)
            continue;
        if (p.linked)
            for (let g = 0; g < 3; g++)
                p.inc[g] += RULES.keep;
        if (p.era < RULES.coin)
            p.inc[2] = 0;
        for (let g = 0; g < 3; g++)
            p.inc[g] *= 1 + (got(s, p.id, g < 2 ? 1 : 2, 2) ? .2 : 0) + (got(s, p.id, 6, 2) ? .2 : 0);
        const more = 1 + (got(s, p.id, 2, 0) ? .15 : 0) + (got(s, p.id, 7, 2) ? .25 : 0);
        const k = p.kind === 'ai' ? RULES.level[s.level] : 1;
        p.limit = Math.floor((RULES.base + RULES.land * (p.linked + p.crop) ** RULES.curve) * k * (1 + (got(s, p.id, 1, 1) ? .1 : 0) + (got(s, p.id, 6, 1) ? .15 : 0)));
        const room = Math.max(0, Math.min(1, (p.limit - p.total) / p.limit * 2.5));
        p.main = p.linked && s.t >= p.stop ? (RULES.growBase * k + p.limit * RULES.grow) * room * more : 0;
        p.each = (RULES.camp[0] * k + p.limit * RULES.camp[1]) * room * more;
        p.rate = p.main + p.each * p.has[1];
        if (!p.lands && !s.armies.some(a => a.o === p.id)) {
            p.alive = false;
            s.ev.push({ t: s.t, type: 'dead', by: -1, vs: p.id, at: -1 });
        }
        if (p.lands >= goalNow(w, s.t) && s.winner < 0) {
            s.winner = p.id;
            s.ev.push({ t: s.t, type: 'win', by: p.id, vs: -1, at: p.capital });
        }
    }
    const live = s.players.filter(p => p.alive);
    if (live.length === 1 && s.winner < 0 && !s.live) {
        s.winner = live[0].id;
        s.ev.push({ t: s.t, type: 'win', by: live[0].id, vs: -1, at: live[0].capital });
    }
}
function take(w, s, c, o) {
    const was = s.owner[c];
    s.owner[c] = o;
    s.troops[c] = 0;
    s.dirty = true;
    if (was < 0)
        return;
    const v = s.players[was];
    delete s.lent[c];
    delete s.worn[c];
    if (v.capital !== c) {
        s.ev.push({ t: s.t, type: 'lost', by: o, vs: was, at: c });
        return;
    }
    const q = s.players[o];
    for (let g = 0; g < 3; g++) {
        const n = v.res[g] * RULES.loot;
        v.res[g] -= n;
        q.res[g] += n;
    }
    v.up = 0;
    s.ev.push({ t: s.t, type: 'fall', by: o, vs: was, at: c });
    let best = -1, top = -1;
    for (let i = 0; i < w.n; i++)
        if (s.owner[i] === was) {
            const q = (s.bld[i] === 1 ? 20 : 0) + (s.bld[i] === 3 ? s.troops[i] / RULES.unit * .05 : 0) + w.adj[i].filter(j => s.owner[j] === was).length + (s.bld[i] === 0 ? .5 : 0);
            if (q > top) {
                top = q;
                best = i;
            }
        }
    if (best >= 0 && s.bld[best]) {
        s.bld[best] = 0;
        v.pool += s.troops[best];
        s.troops[best] = 0;
    }
    v.capital = best;
    v.stop = s.t + RULES.pause;
    if (best >= 0)
        s.ev.push({ t: s.t, type: 'cap', by: was, vs: -1, at: best });
}
/** 지키는 1명을 없애는 데 드는 인원. 주인 없는 땅은 늘 1(험한 땅은 적힌 숫자에 이미 들어 있다). from은 공격이 들어오는 칸 */
export function guard(w, s, c, from, by = -1) { if (c >= w.n)
    return 1; const k = w.key(c, from), o = s.owner[c]; if (o < 0)
    return 1; return RULES.guard[w.t[c]] * (from >= w.n || w.sea.has(k) ? RULES.seaGuard : w.river.has(k) ? RULES.riverGuard : 1) * (o >= 0 && s.players[o].capital === c ? RULES.capGuard * (got(s, o, 5, 1) ? 1.1 : 1) : 1) * (by >= 0 && s.players[by].era >= 3 ? 1 - RULES.iron : 1) * (got(s, by, 3, 0) ? .95 : 1) * (got(s, o, 3, 1) ? 1.1 : 1); }
/** n명이 m명 지키는 칸(배수 g)을 칠 때 남는 병력. 지면 0 */
export const after = (n, m, g = 1) => Math.max(0, n - m * g);
/** 그 싸움에 걸리는 초 */
const spell = (n, m) => { let t = 0, d = m; for (; d > .01 && t < 200; t += .5)
    d -= (Math.min(n, d) * RULES.hit + RULES.bite) * .5; return t; };
/** 이 길을 n명이 갈 때 걸리는 시간, 남는 병력, 전멸하는 자리(없으면 -1). 성벽 부수는 시간과 화살까지 센다. see가 거짓인 칸은 모르는 땅으로 친다 */
export function forecast(w, s, me, q, n, see) {
    const wall = q.findIndex((c, k) => k > 0 && c < w.n && shut(s, me, s.owner[c]));
    if (wall > 0)
        return { t: 0, left: 0, stop: wall, blind: 0, safe: true };
    let t = 0, m = n, blind = 0, won = 0;
    const air = hop(w, s, me, q);
    const used = new Set(), guns = s.towers.filter(c => s.owner[c] !== me && !friend(s, me, s.owner[c]) && s.troops[c] >= 1 && (!see || see(c)));
    for (let k = 1; k < q.length; k++) {
        const c = q[k];
        if (c >= w.n) {
            const d = leg(w, s, me, q[k - 1], c);
            for (const g of guns)
                if ((w.wide(g).get(q[k - 1]) ?? 9) <= range(s, s.owner[g]))
                    m -= (RULES.arrow[0] + Math.min(s.troops[g], RULES.arrow[2]) * RULES.arrow[1]) * bow(s, g) * d;
            t += d;
            if (m < 1)
                return { t, left: 0, stop: k, blind };
            continue;
        }
        const ok = !see || see(c), o = ok ? s.owner[c] : -1;
        let d = air ? w.far(q[0], c) * RULES.air[1] : leg(w, s, me, q[k - 1], c, o);
        if (o !== me && !friend(s, me, o)) {
            if (!ok)
                blind++;
            const fresh = !used.has(-1 - o), g = ok ? hold(w, s, c, used, me, won++) : (RULES.wild[0] + RULES.wild[1]) / 2, gd = (ok ? guard(w, s, c, q[k - 1], me) : 1) * (air ? RULES.air[2] : 1);
            let f = 0, in2 = g;
            if (ok && walled(s, c)) {
                f = (s.worn[c] ?? tough(s, c)) / (RULES.chip[0] + (m / RULES.unit) ** RULES.chip[1]) / ram(s, me);
                m -= ((g - (fresh ? share(s, c) : 0)) * RULES.shot + RULES.bite) * f;
                in2 = s.troops[c] + (fresh ? share(s, c) : 0);
                if (m < 1)
                    return { t: t + f, left: 0, stop: k, blind };
            }
            if (in2 > 0) {
                f += spell(m, in2);
                m = after(m, in2, gd);
            }
            d += f;
            if (o >= 0)
                m -= Math.max(0, RULES.unit - g * gd);
        }
        for (const g of guns)
            if ((w.wide(g).get(air ? c : q[k - 1]) ?? 9) <= range(s, s.owner[g]))
                m -= (RULES.arrow[0] + Math.min(s.troops[g], RULES.arrow[2]) * RULES.arrow[1]) * bow(s, g) * (air ? d * .4 : d);
        t += d;
        if (m < 1)
            return { t, left: 0, stop: k, blind };
    }
    return { t, left: m, stop: -1, blind };
}
/** 길 끝에 닿은 부대: 내 탑이면 들어가고, 수도나 막사면 나라 병력에 합쳐지고, 아니면 그 자리에 남는다. 먼저 와 있던 내 부대와는 하나가 된다 */
function rest(s, a, c) {
    if (s.owner[c] === a.o && s.bld[c] === 3 && !a.back) {
        s.troops[c] += a.n;
        const l = s.lent[c];
        if (l) {
            const k = l.n > 0 ? (s.troops[c] - a.n) / l.n : 0;
            s.lent[c] = { n: s.troops[c], own: l.own * k + a.n, pool: l.pool * k, from: l.from, help: l.help * k };
        }
        a.n = 0;
        return;
    }
    if (isBase(s, a.o, c)) {
        s.players[a.o].pool += a.n;
        a.n = 0;
        return;
    }
    a.path = [c];
    a.i = 0;
    a.p = 0;
    a.back = false;
    a.fight = false;
    a.air = false;
    const b = s.armies.find(q => q !== a && q.o === a.o && q.n >= 1 && idle(q) && here(q) === c);
    if (b) {
        const [x, y] = b.id < a.id ? [b, a] : [a, b];
        x.n += y.n;
        y.n = 0;
    }
}
export function step(w, s, dt) {
    if (s.winner >= 0)
        return;
    s.t += dt;
    if (!s.cover)
        cover(w, s);
    if (s.pacts?.length)
        for (const p of [...s.pacts])
            if (p.end && s.t >= p.end) {
                part(s, p.a, p.b);
                s.ev.push({ t: s.t, type: 'part', by: p.a, vs: p.b, at: -1 });
            }
    const spot = new Map();
    for (const a of s.armies) {
        a.held = false;
        if (a.air)
            continue;
        const c = here(a);
        spot.has(c) ? spot.get(c).push(a) : spot.set(c, [a]);
    }
    // 1. 전투: 한 칸을 노리는 부대들과 그 칸을 지키는 쪽이 서로 깎는다
    const goal = new Map(), busy = new Set(), guards = new Map(), taken = new Set(), hitWall = new Set();
    for (const a of s.armies) {
        const to = a.path[a.i + 1], was = a.fight;
        a.fight = false;
        if (to === undefined || shut(s, a.o, s.owner[to]))
            continue;
        const v0 = friend(s, a.o, s.owner[to]) ? a.o : s.owner[to], brink = a.air ? .95 : .45, hitting = v0 >= 0 && v0 !== a.o && a.p >= brink;
        if (hitting) {
            if (!s.lent[to])
                lend(w, s, to);
            if (!guards.has(to)) {
                const l = [];
                if (auto(s, v0))
                    for (const j of w.near[to])
                        if (j >= 0)
                            for (const b of spot.get(j) ?? [])
                                if (b.o === v0 && idle(b) && !taken.has(b)) {
                                    l.push(b);
                                    taken.add(b);
                                }
                guards.set(to, l);
            }
            busy.add(to);
            if (walled(s, to)) {
                const e = to;
                s.worn[e] = (s.worn[e] ?? tough(s, e)) - (RULES.chip[0] + (a.n / RULES.unit) ** RULES.chip[1]) * ram(s, a.o) * dt;
                hitWall.add(e);
                if (s.worn[e] <= 0) {
                    delete s.worn[e];
                    s.bld[e] = 0;
                    s.dirty = true;
                    s.ev.push({ t: s.t, type: 'break', by: a.o, vs: v0, at: e });
                    home(s, to);
                    lend(w, s, to);
                    s.lent[to].wall = true; /* 벽이 무너져도 이 싸움이 끝날 때까지는 나라 병력이 막는다 */
                }
                else
                    a.fight = true;
            }
        }
        const foe = v0 !== a.o && (s.troops[to] > .01 || share(s, to) >= 1) || (spot.get(to)?.some(b => b.o !== a.o && !friend(s, a.o, b.o)) ?? false) || hitting && guards.get(to).some(b => b.n >= 1);
        if (foe && a.p >= brink) {
            a.fight = true;
            goal.has(to) ? goal.get(to).push(a) : goal.set(to, [a]);
            const v = v0 !== s.owner[to] ? spot.get(to).find(b => b.o !== a.o && !friend(s, a.o, b.o)).o : s.owner[to];
            if (v >= 0)
                s.players[a.o].safe = 0;
            if (!was && v >= 0)
                s.ev.push({ t: s.t, type: 'hit', by: a.o, vs: v, at: to });
        }
    }
    const loss = new Map(), hurt = new Map(), drain = new Map(), add = (a, n) => loss.set(a, (loss.get(a) ?? 0) + n);
    for (const [c, l] of goal) {
        for (const o of new Set(l.map(a => a.o))) {
            const mine = l.filter(a => a.o === o), ours = s.owner[c] === o || friend(s, o, s.owner[c]), k = s.owner[c] < 0 && c < w.n ? toll(s, o) : 1, home = c < w.n && !ours ? s.troops[c] * k : 0, stay = [...(spot.get(c) ?? []).filter(b => b.o !== o && !friend(s, o, b.o)), ...(!ours ? guards.get(c) ?? [] : [])], sup = c < w.n && !ours ? share(s, c) : 0, D = home + sup + stay.reduce((n, b) => n + b.n, 0), A = mine.reduce((n, a) => n + a.n, 0);
            for (const b of stay)
                b.held = true;
            if (D <= 0)
                continue;
            const g = mine.reduce((n, a) => n + guard(w, s, c, here(a), o) * (a.air ? RULES.air[2] : 1) * a.n, 0) / A, up = c < w.n && !ours && walled(s, c), hit = Math.min((Math.min(A, D) * RULES.hit + RULES.bite) * dt, D, A / g), out = up ? 0 : hit, back = up ? ((D - sup) * RULES.shot + RULES.bite) * dt : hit * g;
            hurt.set(c, (hurt.get(c) ?? 0) + out * home / D / k);
            if (sup)
                drain.set(s.owner[c], (drain.get(s.owner[c]) ?? 0) + out * sup / D);
            for (const b of stay)
                add(b, out * b.n / D);
            for (const a of mine)
                add(a, back * a.n / A);
        }
    }
    for (const [c, n] of hurt)
        if (c < w.n)
            s.troops[c] = s.troops[c] - n < .01 ? 0 : s.troops[c] - n;
    for (const [a, n] of loss)
        a.n -= n;
    for (const [o, n] of drain)
        s.players[o].pool = Math.max(0, s.players[o].pool - n);
    for (const k in s.lent)
        if (!busy.has(+k))
            home(s, +k);
    for (const k in s.worn)
        if (!hitWall.has(+k) && (s.worn[k] += RULES.mendWall * dt) >= tough(s, +k))
            delete s.worn[k];
    // 수비탑: 사거리 안에서 가장 가까운 적 부대를 쏜다. 그 칸의 병력이 많을수록 세다
    s.shots = [];
    for (const c of s.towers) {
        const o = s.owner[c], m = s.troops[c];
        if (o < 0 || m < 1 || guarded(s, o))
            continue;
        const near = w.wide(c), R = range(s, o);
        let b = null, d = 99;
        for (const a of s.armies) {
            if (a.o === o || a.n < 1 || guarded(s, a.o) || friend(s, o, a.o))
                continue;
            if (a.air && a.p < .6)
                continue;
            const e = near.get(a.air ? a.path[a.i + 1] : here(a));
            if (e !== undefined && e <= R && e < d) {
                d = e;
                b = a;
            }
        }
        if (b) {
            b.n -= (RULES.arrow[0] + Math.min(m, RULES.arrow[2]) * RULES.arrow[1]) * bow(s, c) * dt;
            s.shots.push([c, b.id]);
        }
    }
    // 미사일
    if (s.miss.length) {
        for (const m of s.miss)
            if (!m.done && s.t >= m.t1) {
                m.done = true;
                boom(w, s, m);
            }
        s.miss = s.miss.filter(m => s.t < m.t1 + 1);
    }
    // 2. 이동과 점령
    for (const a of s.armies) {
        if (a.n < 1 || a.fight || a.held)
            continue;
        const c = here(a), to = a.path[a.i + 1];
        if (to === undefined) {
            if (a.path.length > 1 || a.back || s.bld[c] === 1 || s.bld[c] === 3 || s.bld[c] === 8 || s.players[a.o].capital === c)
                rest(s, a, c);
            continue;
        }
        if (shut(s, a.o, s.owner[to])) {
            if (c < w.n && !a.air)
                rest(s, a, c);
            else {
                s.players[a.o].pool += a.n;
                a.n = 0;
            }
            continue;
        } // 보호받는 나라 앞에서는 멈춘다
        if (to >= w.n && c < w.n && !a.back && !isPort(s, a.o, c)) {
            rest(s, a, c);
            continue;
        } // 항구가 없어졌으면 그 자리에 남는다
        const o = s.owner[to];
        a.p += dt / stride(w, s, a);
        if (a.p < 1)
            continue;
        if (to >= w.n) {
            if (s.armies.some(b => b.n >= 1 && b.o !== a.o && !friend(s, a.o, b.o) && here(b) === to)) {
                a.p = .5;
                continue;
            }
            a.i++;
            a.p = Math.min(.9, a.p - 1); /* 남은 걸음은 다음 칸으로 넘긴다 */
            continue;
        }
        if (o !== a.o && !friend(s, a.o, o)) {
            const pay = o < 0 ? 0 : Math.max(0, RULES.unit - (s.lent[to]?.n ?? 0));
            if (a.n <= pay) {
                if (c < w.n)
                    rest(s, a, c);
                else
                    a.n = 0;
                continue;
            }
            if (s.armies.some(b => b.n >= 1 && b.o !== a.o && !friend(s, a.o, b.o) && here(b) === to) || s.troops[to] > .01 || o >= 0 && share(s, to) >= 1) {
                a.p = a.air ? .97 : .5;
                continue;
            }
            a.n -= pay;
            take(w, s, to, a.o);
        }
        a.air = false;
        a.i++;
        a.p = Math.min(.9, a.p - 1); /* 남은 걸음은 다음 칸으로 넘긴다 */
        if (a.i === a.path.length - 1)
            rest(s, a, to);
    }
    s.armies = s.armies.filter(a => a.n >= 1);
    // 3. 생산
    if (s.dirty || Math.floor(s.t) !== Math.floor(s.t - dt))
        tally(w, s);
    for (const p of s.players)
        if (p.alive && p.capital >= 0) {
            p.pool += p.rate / 60 * dt;
            for (let g = 0; g < 3; g++)
                p.res[g] += p.inc[g] / RULES.hour * dt;
            if (p.up && s.t >= p.up) {
                p.up = 0;
                p.era++;
                s.dirty = true;
                s.ev.push({ t: s.t, type: 'era', by: p.id, vs: -1, at: p.capital });
            }
        }
    if (s.ev.length > 200)
        s.ev.splice(0, s.ev.length - 200);
}

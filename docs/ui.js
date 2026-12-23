// 화면과 입력. 게임 상태는 engine의 명령으로만 바꾼다.
import { RULES, sendGroup, fronts, gatherFront, setRallyFront, vision, remember, areaMen, areasOf, buildCost, tidy, planned, plannedSlots, queueBlock, order as orderBuild, unqueue, canPay, defence, allied, truce, friend, alliesOf, pactBlock, askWait, join, leave as breakPact, invite, decline, GENERALS, genCap, offer, hire, assign, command, posts, touch, battleOdds, cityCap, cityNext, perk, POLICIES, policyCost, adopt, citiesOf, foundCost, foundBlock, foundCity, dropCity, filled, launch, airlift, airBlock, airRange, samOver, crossMul, forecastGroup, travelTime, battleAt, battleLeft, withdraw, holdRate, ERAS, RES, BUILDINGS, SPECIALS, maxLevel, World, newGame, newMatch, step, send, recall, totals, yields, forecast, guards, cityMax, slots, slotInfo, demolish, muster, musterRate, advanceEra } from './engine.js';
import { Net, SEATS } from './net.js';
import { LEVELS, askHelp, askJoin, runAI } from './ai.js';
import { STEPS, BUNDLE, TIPS, newTutorial, tutorialWorld } from './tutorial.js';
import { Globe, built, cityScale, plotSpots, samSpot, cloudSpots, hazeSprite, hazeAt, MAX_K, swell, around, project } from './globe.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (n) => Math.floor(n).toLocaleString('ko-KR');
const men = (n) => n < 10000 ? num(n) : short(n);
/** 이름 뒤에 붙는 로/으로 */
const ro = (n) => { const c = (n.charCodeAt(n.length - 1) - 0xac00) % 28; return n + (c === 0 || c === 8 ? '로' : '으로'); };
/** 받침이 있으면 a, 없으면 b */
const jo = (n, a, b) => n + ((n.charCodeAt(n.length - 1) - 0xac00) % 28 ? a : b);
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const TERRAIN = { plain: '평지', forest: '숲', mountain: '산' };
const COLORS = ['#e8432b', '#3478e5', '#2b2f86', '#2f9150', '#a9dcf2', '#8f5bd0', '#ee8fb8', '#f0b41f', '#8a6243', '#a3b13c', '#c9895a', '#12a594', '#b3205e', '#7a7f1c', '#ff8a5c', '#6fd08c', '#7b4b6b', '#c7b2ec', '#0f6d7a', '#d8c24a', '#a64b2a', '#5a6b3a', '#e39bd0', '#5f87ff'];
const NEUTRAL = '#e4dbc1';
const SAVE = 'civ-east-asia-3', STEP = 0.25;
const FILES = { east: ['map.json', 'world.json'], earth: ['earth.json', 'earth_bg.json'] };
const packs = {};
const load = (id) => packs[id] ??= (async () => {
    const q = await fetch(FILES[id][0]);
    if (!q.ok)
        throw Error('map ' + q.status);
    const map = await q.json(), paths = map.regions.map(d => new Path2D(d.path));
    return { id, map, whole: new World(map), paths, land: new Path2D(map.land), edges: map.edges.map(e => ({ ...e, p: new Path2D(e.path ?? '') })), glyphs: hillsOf(map, paths), puffs: [] };
})().catch(e => { delete packs[id]; throw e; });
let pack, map, whole, w, R, paths, land, edges, glyphs, puffs;
function plug(p) { pack = p; ({ map, whole, paths, land, edges, glyphs, puffs } = p); w = whole; R = map.regions; project(map); seeKey = ''; }
const need = () => S?.duel ? w.size : w.goal;
/** 내 나라 번호. 혼자 할 땐 항상 0 */
let ME = 0;
/** 멀티 방. 혼자 할 땐 없다 */
let net = null;
let S = null, speed = 1, acc = 0, dragged = false, seen, ended = false;
let sel = -1, from = -1, to = -1, sending = false, amount = 500, pick = -1, tab = 'army';
let aimText = '', dragMode = false, ratio = 1, fixed = 0, pickRally = false, selMarch = -1, selBattle = -1, aim = null, reach = null;
const SITE = { farm: '#d9a520', mill: '#7a5230', mine: '#6d7480', market: '#e08a1e', library: '#3f6fd0', barracks: '#b3352a', wall: '#3b4247', road: '#a08a6a', hall: '#7d4bb5', port: '#1d6fb8', airport: '#4f6272', sam: '#5c7a2e' };
const COST = RES;
const fx = [];
/** 폭발. from이 있으면 사드가 쏜 요격 */
const booms = [];
/** 공항에서 고르는 중인 폭격·공수 */
/** 내정 화면에서 펼친 도시 */
let openCity = -1;
/** 고른 장군과, 보낼 땅을 고르는 중인지 */
let selGen = -1, placing = false;
/** 외교 창에서 보는 나라, 동맹과 같이 칠 땅을 찍는 중이면 그 동맹 */
let dipOf = -1, joining = -1;
const PAL = '#7dffa8';
const pal = (i) => !!S && allied(S, ME, S.regions[i].owner);
// ── 안개 ──
let see = new Set(), seeKey = '', veiled = false;
const foggy = () => !!S && !S.duel && !ended && S.winner < 0 && S.players[ME].alive;
/** 지금 보이는 땅을 다시 계산하고 기억해 둔다 */
function scout() {
    if (!S || veiled)
        return;
    const k = [Math.floor(S.t * 2), S.nextId, S.pacts?.length, foggy(), S.regions.reduce((n, g, i) => n + (g.owner === ME ? i + 1 : 0), 0)].join();
    if (k === seeKey)
        return;
    seeKey = k;
    see = vision(w, S, ME);
    if (!foggy())
        return;
    remember(S, ME, see);
    const met = S.players[ME].met;
    for (const m of S.marches)
        if (m.owner !== ME && seenMarch(m) && !met.includes(m.owner))
            met.push(m.owner);
    for (const b of S.battles)
        if (b.by !== ME && see.has(b.region) && !met.includes(b.by))
            met.push(b.by);
}
const seenMarch = (m) => m.owner === ME || see.has(m.path[m.leg]) || see.has(m.path[m.leg + 1]);
const hid = (i) => foggy() && !see.has(i);
const never = (i) => hid(i) && (S.players[ME].known?.[i]?.o ?? -2) === -2;
const knows = (p) => p < 0 || p === ME || !foggy() || !!S.players[ME].met?.includes(p);
/** f가 도는 동안만 상태를 안개가 낀 모습으로 바꿔치기한다. 그리는 코드는 가려진 정보를 아예 만질 수 없다 */
function veil(f) {
    scout();
    if (!foggy() || veiled)
        return f();
    const real = S, k = real.players[ME].known;
    S = { ...real, regions: real.regions.map((g, i) => see.has(i) ? g : { ...g, owner: Math.max(-1, k[i].o), troops: 0, fresh: 0, def: 0, b: {}, job: null, queue: undefined, city: k[i].c, hold: 1, cut: false }),
        marches: real.marches.filter(seenMarch), battles: real.battles.filter(b => b.by === ME || see.has(b.region)), strikes: real.strikes.filter(m => m.owner === ME || see.has(m.to)) };
    veiled = true;
    try {
        return f();
    }
    finally {
        S = real;
        veiled = false;
    }
}
const GCOL = ['#ffd23f', '#5fe3d0', '#ff9ad5'];
document.querySelectorAll('.gen-only').forEach(e => e.hidden = !RULES.generals);
/** 군대 목록에서 펼친 묶음. 0 이상은 그 나라와의 전선, -1은 빈 땅 쪽, -2는 후방, -3이면 없음 */
let openFront = -3;
/** 빙 둘러 고른 군단들. lasso는 두르기를 기다리는 중, trace는 지금 그리고 있는 선 */
let group = [], lasso = false, trace = null, sure = { to: -1, until: 0 };
/** 목록에서 합쳐진 줄을 골랐으면, 회군도 같은 곳으로 가던 부대 전부에 내린다 */
let together = false;
const gens = () => S?.players[ME].generals ?? [];
const genBy = (id) => gens().find(g => g.id === id);
let airAim = null;
// ── 캔버스 ──
const cv = $('map'), cx = cv.getContext('2d');
const view = { x: 0, y: 0, k: 1 };
let W = 0, H = 0, dpr = 1, dirty = true;
// 화질. auto면 버벅일 때 스스로 한 단계씩 낮춘다
const QUAL = 'civ-quality';
let quality = 'auto', low = 0, stir = 0, gap = 16, slow = 0;
try {
    const v = localStorage.getItem(QUAL);
    if (v === 'high' || v === 'low')
        quality = v;
}
catch { /* 저장이 막힌 환경 */ }
if (quality === 'low')
    low = 2;
function setLow(n) { if (n === low)
    return; low = n; if (globe)
    globe.low = n; slow = 0; resize(); dirty = true; }
function resize() {
    dpr = Math.min([2, 1.5, 1.25][low], devicePixelRatio || 1);
    const ow = W, oh = H;
    W = innerWidth;
    H = innerHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    globe?.resize(W, H, dpr);
    if (ow) {
        view.x += (W - ow) / 2;
        view.y += (H - oh) / 2;
    }
    dirty = true;
}
const small = () => W <= 760;
// 지도는 평면과 입체 두 가지. 아래 함수들만 둘의 차이를 안다.
let globe = null;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const K = () => globe ? globe.k : view.k;
/** 지도 좌표 → 화면. 셋째 값은 보이는지(지구 뒤편이면 false) */
const at = (x, y, h = 0) => globe ? globe.project(x, y, 3.2 + h) : [x * view.k + view.x, (y - h * .6) * view.k + view.y, true];
/** 화면 → 지도 좌표. 우주를 누르면 null */
const back = (px, py) => globe ? globe.unproject(px, py) : [(px - view.x) / view.k, (py - view.y) / view.k];
let looked = false;
function shift(dx, dy) { looked = true; stir = performance.now(); if (globe)
    globe.pan(dx, dy);
else {
    view.x += dx;
    view.y += dy;
} dirty = true; }
function look(x, y, k, px, py, smooth = true) {
    stir = performance.now();
    if (globe)
        globe.look(x, y, k, px, py, smooth && !calm);
    else {
        view.k = Math.min(7, k);
        view.x = px - x * view.k;
        view.y = py - y * view.k;
    }
    dirty = true;
}
const HOME = [1430, -330]; // 세계 맵을 펼칠 때 보는 곳(동아시아)
function fit() {
    const [x0, y0, x1, y1] = map.box, left = small() ? 0 : 390, bottom = small() ? 300 : 0;
    if (globe && map.rad) {
        const t = !$('title').hidden;
        globe.look(...HOME, t ? Math.min(W * 1.25, H) / 1550 : Math.min(W - left, H - bottom) / 1420, t ? W / 2 : left + (W - left) / 2, t ? H / 2 : (H - bottom) / 2 + (small() ? 20 : 0), false);
        dirty = true;
        return;
    }
    if (globe && !$('title').hidden) {
        globe.look((x0 + x1) / 2, (y0 + y1) / 2, Math.min(W * 1.25, H) / 3300, W / 2, H / 2, false);
        dirty = true;
        return;
    }
    look((x0 + x1) / 2, (y0 + y1) / 2, Math.min((W - left) / (x1 - x0), (H - bottom) / (y1 - y0)) * 0.97, left + (W - left) / 2, (H - bottom) / 2);
}
function centre(r, k = K()) { look(R[r].x, R[r].y, k, W * (small() ? .33 : .5), small() ? H * .46 : H / 2); }
/** 건물이 알아볼 만큼 커지도록 도시로 다가간다 */
function visit(r) { const k = Math.min(MAX_K, (small() ? 50 : 84) / cityScale(R[r].r)); if (globe)
    look(R[r].x, R[r].y, k, small() ? W / 2 : W * .6, small() ? H * .345 : H * .5);
else
    centre(r, Math.max(K(), Math.min(7, 40 / R[r].r))); }
function zoom(f, x = W / 2, y = H / 2) {
    stir = performance.now();
    looked = true;
    dirty = true;
    if (globe) {
        globe.zoom(f, x, y);
        return;
    }
    const k = Math.max(map.rad ? .08 : .25, Math.min(7, view.k * f));
    view.x = x - (x - view.x) * k / view.k;
    view.y = y - (y - view.y) * k / view.k;
    view.k = k;
}
// 지형 그림(산, 나무) 위치를 구역 안에서 미리 뽑아 둔다
const hillsOf = (map, paths) => map.regions.map((d, i) => {
    if (d.terrain === 'plain')
        return [];
    const out = [];
    let a = i * 7919 + 13;
    const rnd = () => (a = a * 16807 % 2147483647) / 2147483647;
    const f = map.rad ? Math.cosh(d.y / map.rad) : 1, big = Math.max(18, d.r * 2.1) * f;
    for (let t = 0; t < 90 && out.length < Math.min(12, 3 + d.r / 5); t++) {
        const x = d.x + (rnd() * 2 - 1) * big, y = d.y + (rnd() * 2 - 1) * big;
        if (Math.hypot(x - d.x, (y - d.y) * 1.6) > Math.min(23, d.r * .85) * f && [[0, 0], [5, 0], [-5, 0], [0, -6], [0, 4]].every(([p, q]) => cx.isPointInPath(paths[i], x + p, y + q)) && out.every(o => Math.hypot(o[0] - x, o[1] - y) > 9 * f))
            out.push([x, y]);
    }
    return out.sort((p, q) => p[1] - q[1]);
});
function drawGlyph(t, x, y) {
    const tri = (a, c) => { cx.fillStyle = c; cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(a[2], a[3]); cx.lineTo(a[4], a[5]); cx.fill(); };
    if (t === 'mountain') {
        tri([x - 5, y + 3, x, y - 5, x + 5, y + 3], '#ffffff70');
        tri([x, y - 5, x + 5, y + 3, x + 1, y + 3], '#10262b60');
    }
    else {
        cx.fillStyle = '#10262b45';
        cx.beginPath();
        cx.arc(x, y - 1.5, 2.7, 0, 7);
        cx.fill();
        cx.fillStyle = '#ffffff45';
        cx.beginPath();
        cx.arc(x - .8, y - 2.3, 1.4, 0, 7);
        cx.fill();
        cx.fillStyle = '#10262b60';
        cx.fillRect(x - .4, y + 1, .8, 2.4);
    }
}
/** 어느 자리에 앉든 내 나라는 빨강. 원래 빨강이던 0번이 내 번호 색을 대신 쓴다 */
const color = (o) => o < 0 ? NEUTRAL : COLORS[(o === ME ? 0 : o === 0 ? ME : o) % COLORS.length];
const mix = (a, b, t) => { const p = (h, i) => parseInt(h.slice(i, i + 2), 16); return `rgb(${[1, 3, 5].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t)).join()})`; };
function pill(x, y, txt, size, bg, fg, line) {
    cx.font = `700 ${size}px 'IBM Plex Sans KR',sans-serif`;
    const wd = cx.measureText(txt).width + size * .8, h = size * 1.4;
    cx.beginPath();
    cx.roundRect(x - wd / 2, y - h / 2, wd, h, h * .32);
    cx.fillStyle = bg;
    cx.fill();
    if (line) {
        cx.strokeStyle = line;
        cx.lineWidth = 2;
        cx.stroke();
    }
    cx.fillStyle = fg;
    cx.fillText(txt, x, y + size * .06);
    return wd;
}
const short = (n) => n < 1000 ? String(Math.floor(n)) : n < 10000 ? (Math.floor(n / 100) / 10).toFixed(1) + '천' : (Math.floor(n / 1000) / 10).toFixed(1) + '만';
/** 군단이 지금 지나는 구간의 길. 배는 바닷길을 따라 휜다 */
function legPath(m) {
    const a = m.path[m.leg], b = m.path[m.leg + 1], A = [R[a].x, R[a].y], B = [R[b].x, R[b].y];
    const l = !m.air && !w.adj[a].some(e => e.to === b) ? w.lane(a, b)?.pts ?? [] : [];
    B[0] = w.wrap(B[0], (l.at(-1) ?? A)[0]);
    return [A, ...l, B];
}
function along(p, t) {
    const l = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
    let d = l.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, t));
    for (let i = 0; i < l.length; i++) {
        if (d <= l[i] || i === l.length - 1) {
            const f = l[i] ? Math.min(1, d / l[i]) : 0;
            return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f];
        }
        d -= l[i];
    }
    return p[0];
}
const marchT = (m) => 1 - Math.max(0, m.left) / m.legTime;
const marchPos = (m) => along(legPath(m), marchT(m));
const liftH = (m, t) => Math.sin(Math.PI * Math.max(0, Math.min(1, t))) * Math.min(45, 14 + w.gap(m.path[m.leg], m.path[m.leg + 1]) * .16) + 3;
const shotH = (gap, t) => Math.sin(Math.PI * Math.max(0, Math.min(1, t))) * Math.min(130, 24 + gap * .42) + 1;
const strikeAt = (m, t) => { const a = R[m.from], b = R[m.to]; return [a.x + (w.wrap(b.x, a.x) - a.x) * t, a.y + (b.y - a.y) * t, shotH(w.gap(m.from, m.to), t)]; };
function movers() {
    if (!S)
        return [];
    const o = [], used = new Set(); // 남의 군단이 같은 길에 줄지어 가면 하나로 묶어 그린다
    for (const m of S.marches) {
        if (m.owner !== ME) {
            const k = [m.owner, m.path[m.leg], m.path[m.leg + 1], Math.floor(marchT(m) * 5)].join();
            if (used.has(k))
                continue;
            used.add(k);
        }
        const p = legPath(m), t = marchT(m), [x, y] = along(p, t), [nx, ny] = along(p, t + .02), e = w.adj[m.path[m.leg]].find(q => q.to === m.path[m.leg + 1]), end = t > .975;
        const [bx, by] = end ? along(p, t - .02) : [x, y], hx = end ? 2 * x - bx : nx, hy = end ? 2 * y - by : ny, kind = m.air ? 'plane' : !e || e.kind === 'sea' ? 'ship' : 'army';
        o.push({ kind, x, y, h: kind === 'plane' ? liftH(m, t) : kind === 'ship' ? 1 : 0, nx: hx, ny: hy, nh: kind === 'plane' ? liftH(m, t + .02) : 1, n: m.troops, owner: m.owner });
    }
    for (const m of S.strikes) {
        const t = m.t / m.time, [x, y, h] = strikeAt(m, t), [nx, ny, nh] = strikeAt(m, t + .02);
        o.push({ kind: 'missile', x, y, h, nx, ny, nh, n: 0, owner: m.owner });
    }
    return o;
}
/** 구역 이름표 자리. 입체에서 건물이 커지면 가리지 않게 위로 비킨다. */
function tag(i) {
    const d = R[i], [x, y, ok0] = at(d.x, d.y);
    if (!globe)
        return [x, y, ok0];
    const ok = ok0 && (!map.rad || globe.facing(d.x, d.y) > .22);
    const q = cityScale(d.r) * globe.k;
    return [x, y - Math.min(H * .17, Math.max(0, q - 8) * 2.35), ok];
}
/** 숫자 칸을 펼칠 내 전투들. 서로 겹치면 규모가 큰 쪽만 펼치고 나머지는 아이콘으로 둔다 */
const warBox = new Set();
function warBoxes() {
    warBox.clear();
    const at0 = [], big = (b) => (b.id === selBattle || b.region === sel ? 1e9 : 0) + b.n + guards(S, b.region);
    for (const b of S.battles.filter(myWar).sort((p, q) => big(q) - big(p))) {
        const [x, y, ok] = tag(b.region);
        if (!ok || at0.some(([X, Y]) => Math.abs(X - x) < 80 && Math.abs(Y - y) < 29))
            continue;
        at0.push([x, y]);
        warBox.add(b.id);
    }
}
const myWar = (b) => b.by === ME || S.regions[b.region].owner === ME;
/** 전투 표시. 내 전투는 칼 아이콘과 진행 고리, 남의 전투는 점. 눌러서 고른 전투만 숫자를 편다 */
function drawBattle(b) {
    const [x, y] = tag(b.region), seen = at(R[b.region].x, R[b.region].y)[2];
    if (!seen || x < -80 || y < -80 || x > W + 80 || y > H + 80)
        return;
    const mine = myWar(b), open = b.id === selBattle || (b.region === sel && to < 0), dark = (o) => o < 0 ? '#8a7f62' : mix(color(o), '#10262b', .12), g = S.regions[b.region];
    if (!mine && !open && R[b.region].r * K() <= 26) {
        cx.fillStyle = '#10262b';
        cx.beginPath();
        cx.arc(x, y, 5.5, 0, 7);
        cx.fill();
        cx.fillStyle = Math.floor(S.t * 2) % 2 ? '#ffb23e' : '#ff7a3c';
        cx.beginPath();
        cx.arc(x, y, 3.5, 0, 7);
        cx.fill();
        return;
    }
    if (mine && warBox.has(b.id)) { // 왼쪽이 항상 나. 숫자 아래 막대는 지금 전력 비율
        const me = b.by === ME, foe = me ? g.owner : b.by, a0 = b.n * b.mul, d0 = guards(S, b.region) * defence(w, S, b.region) * b.luck, sh = (me ? a0 : d0) / (a0 + d0 || 1), l = short(me ? b.n : guards(S, b.region)), z = short(me ? guards(S, b.region) : b.n);
        cx.font = "700 12px 'IBM Plex Sans KR',sans-serif";
        const lw = cx.measureText(l).width, rw = cx.measureText(z).width, bw = lw + rw + 30, X = x - bw / 2, Y = y - 13;
        cx.fillStyle = '#10262be8';
        cx.beginPath();
        cx.roundRect(X, Y, bw, 27, 6);
        cx.fill();
        cx.strokeStyle = open ? '#fff' : me ? '#ffd23f' : '#ff5a45';
        cx.lineWidth = open ? 2.5 : 1.8;
        cx.stroke();
        cx.textAlign = 'left';
        cx.fillStyle = '#ffd23f';
        cx.fillText(l, X + 7, y - 3);
        cx.textAlign = 'right';
        cx.fillStyle = '#fff';
        cx.fillText(z, X + bw - 7, y - 3);
        cx.textAlign = 'center';
        const m = X + 7 + lw + 8;
        cx.strokeStyle = '#fff';
        cx.lineWidth = 1.8;
        cx.beginPath();
        cx.moveTo(m - 3.5, y - 6.5);
        cx.lineTo(m + 3.5, y + .5);
        cx.moveTo(m + 3.5, y - 6.5);
        cx.lineTo(m - 3.5, y + .5);
        cx.stroke();
        cx.fillStyle = color(ME);
        cx.fillRect(X + 6, y + 6, (bw - 12) * sh, 4);
        cx.fillStyle = foe < 0 ? '#b8ab86' : color(foe) === '#2b2f86' ? '#7d83e6' : color(foe);
        cx.fillRect(X + 6 + (bw - 12) * sh, y + 6, (bw - 12) * (1 - sh), 4);
        return;
    }
    const q = mine ? 13 : 10, done = b.t / Math.max(.1, b.t + battleLeft(w, S, b)), v = q * .42;
    cx.fillStyle = mine ? '#10262b' : '#10262bb0';
    cx.beginPath();
    cx.arc(x, y, q, 0, 7);
    cx.fill();
    cx.strokeStyle = '#ffffff45';
    cx.lineWidth = 3;
    cx.beginPath();
    cx.arc(x, y, q, 0, 7);
    cx.stroke();
    cx.strokeStyle = !mine ? '#d5d8d0' : b.by === ME ? '#ffd23f' : '#ff5a45';
    cx.beginPath();
    cx.arc(x, y, q, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, done));
    cx.stroke();
    cx.strokeStyle = '#fff';
    cx.lineWidth = 2;
    cx.beginPath();
    cx.moveTo(x - v, y - v);
    cx.lineTo(x + v, y + v);
    cx.moveTo(x + v, y - v);
    cx.lineTo(x - v, y + v);
    cx.stroke();
    if (!open)
        return;
    const a = b.n * b.mul, d = guards(S, b.region) * (forecast(w, S, [b.from, b.region], 1).defMul), sh = a / (a + d || 1), bw = 92, t = y - 58;
    cx.fillStyle = '#10262b';
    cx.beginPath();
    cx.roundRect(x - bw / 2 - 7, t - 14, bw + 14, 36, 7);
    cx.fill();
    cx.font = "700 12px 'IBM Plex Sans KR',sans-serif";
    cx.fillStyle = '#fff';
    cx.textAlign = 'left';
    cx.fillText(short(b.n), x - bw / 2, t - 3);
    cx.textAlign = 'right';
    cx.fillText(short(guards(S, b.region)), x + bw / 2, t - 3);
    cx.textAlign = 'center';
    cx.fillStyle = dark(b.by);
    cx.fillRect(x - bw / 2, t + 8, bw * sh, 8);
    cx.fillStyle = dark(g.owner);
    cx.fillRect(x - bw / 2 + bw * sh, t + 8, bw * (1 - sh), 8);
    cx.fillStyle = '#fff';
    cx.fillRect(x - bw / 2 + bw * sh - 1, t + 6, 2, 12);
}
function gem(x, y) { cx.beginPath(); cx.moveTo(x, y - 5); cx.lineTo(x + 5, y); cx.lineTo(x, y + 5); cx.lineTo(x - 5, y); cx.closePath(); cx.fillStyle = '#12b3a0'; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; cx.stroke(); }
function shield(x, y, txt, size) {
    cx.font = `600 ${size}px 'IBM Plex Sans KR',sans-serif`;
    const tw = cx.measureText(txt).width, w0 = tw + size * 1.7, h = size * 1.35, l = x - w0 / 2;
    cx.beginPath();
    cx.roundRect(l, y - h / 2, w0, h, h * .3);
    cx.fillStyle = '#fbfaf5d8';
    cx.fill();
    const q = l + size * .7, u = size * .36;
    cx.beginPath();
    cx.moveTo(q - u, y - u);
    cx.lineTo(q + u, y - u);
    cx.lineTo(q + u, y + u * .3);
    cx.lineTo(q, y + u * 1.3);
    cx.lineTo(q - u, y + u * .3);
    cx.closePath();
    cx.fillStyle = '#53666a';
    cx.fill();
    cx.fillStyle = '#10262b';
    cx.textAlign = 'left';
    cx.fillText(txt, l + size * 1.25, y + size * .06);
    cx.textAlign = 'center';
}
/** 도시 표시: 성탑 모양 */
function tower(x, y, u, c) {
    cx.beginPath();
    for (const [a, b] of [[-1, 1], [-1, -.9], [-.55, -.9], [-.55, -.45], [-.22, -.45], [-.22, -.9], [.22, -.9], [.22, -.45], [.55, -.45], [.55, -.9], [1, -.9], [1, 1], [.32, 1], [.32, .35], [-.32, .35], [-.32, 1]])
        cx.lineTo(x + a * u, y + b * u);
    cx.closePath();
    cx.fillStyle = c;
    cx.fill();
}
/** 멀리서 볼 때 쓰는 동그란 도시 표시 */
function cityDot(x, y, o) { cx.beginPath(); cx.arc(x, y, 8.5, 0, 7); cx.fillStyle = '#10262b'; cx.fill(); cx.strokeStyle = o < 0 ? '#fff' : mix(color(o), '#ffffff', .35); cx.lineWidth = 2; cx.stroke(); tower(x, y, 4, '#fff'); }
function star(x, y, r) {
    cx.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r;
        cx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    cx.closePath();
    cx.fillStyle = '#ffd23f';
    cx.fill();
    cx.strokeStyle = '#10262b';
    cx.lineWidth = 1.2;
    cx.stroke();
}
/** 입체에선 넓은 면이 너무 쨍하지 않게 조금 눅인다 */
const soft = (i) => { const c = regionColour(i), v = c[0] === '#' ? [1, 3, 5].map(j => parseInt(c.slice(j, j + 2), 16)) : c.slice(4, -1).split(',').map(Number); return `rgb(${v.map((q, j) => Math.round(q + ([239, 232, 211][j] - q) * .14)).join()})`; };
const regionColour = (i) => { if (S && w.live(i) && hid(i)) {
    const o = S.regions[i].owner;
    return never(i) ? '#7f9aa3' : mix(o < 0 ? NEUTRAL : color(o), '#5f747b', .3);
} if (S && !w.live(i))
    return '#94a596'; const g = S?.regions[i]; if (!S && lobbying()) {
    const k = net.lobby.seats.findIndex(q => q.pick === i);
    if (k >= 0)
        return color(k);
} return !S && i === pick ? COLORS[0] : g && g.owner >= 0 ? mix('#efe8d3', color(g.owner), .35 + .65 * Math.round(g.hold * 20) / 20) : NEUTRAL; };
const draw = () => veil(drawAll);
function drawAll() {
    const picked = S ? (aim ? aim.list : sending ? chosen() : []) : [], goals = picked.length ? reachable(picked) : null, marks = [];
    if (goals) {
        for (const i of goals.own)
            marks.push({ i, color: '#7dffa8' });
        for (const [i] of goals.foe)
            marks.push({ i, color: '#ff5a45' });
    }
    if (selGen >= 0 && S)
        for (const [i, g] of posts(w, S, ME))
            if (g.id === selGen)
                marks.push({ i, color: GCOL[(selGen - 1) % 3] });
    if (placing && S)
        S.regions.forEach((g, i) => { if (g.owner === ME && !marks.some(m => m.i === i))
            marks.push({ i, color: '#7dffa8' }); });
    if (joining >= 0 && S)
        S.regions.forEach((g, i) => { if (g.owner !== ME && g.owner !== joining && !friend(S, joining, g.owner) && w.live(i) && !hid(i))
            marks.push({ i, color: '#ff5a45' }); });
    if (S && dipOf >= 0)
        S.regions.forEach((g, i) => { if (g.owner === dipOf)
            marks.push({ i, color: '#ffffff' }); });
    if (S && openFront > -3 && sel < 0 && !dragMode && !sending && !airAim)
        for (const i of groupOf(openFront))
            marks.push({ i, color: '#ffd23f' });
    if (S && sel >= 0 && to < 0 && !dragMode && !sending && !airAim && w.areaOf[sel] >= 0)
        for (const i of w.areas[w.areaOf[sel]].list)
            if (i !== sel)
                marks.push({ i, color: S.regions[i].owner === ME ? '#ffd23f' : '#ffe9a8' });
    for (const [i, c] of [[guide(), '#ffd23f'], ...(airAim ? R.map((_, i) => i).filter(airOk).map(i => [i, S.regions[i].owner === ME || pal(i) ? '#7dffa8' : '#ff5a45']) : []), ...picked.map(i => [i, '#ffffff']), [picked.length ? -1 : sel, '#ffffff'], [aim ? aim.b : -1, '#ffd23f'], [from, '#ffffff'], [to, '#ffd23f']])
        if (i >= 0)
            marks.push({ i, color: c });
    if (globe) {
        globe.sync(S, soft, (a, b) => !!S && S.regions[a].owner !== S.regions[b].owner, color, [...new Map(marks.map(m => [m.i, m])).values()], movers(), i => slots(S, i), i => !S || w.live(i), i => !S || !w.live(i) || !hid(i) ? 0 : never(i) ? 2 : 1);
        globe.render();
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cx.clearRect(0, 0, W, H);
        cx.lineJoin = cx.lineCap = 'round';
    }
    else
        drawFlat(marks);
    overlay(goals);
}
/** 땅 위에 그리는 원. 거리는 지도 좌표 */
function ring(i, rad, line, fill, dash = []) {
    const q = [];
    for (let a = 0; a <= 64; a++)
        q.push(at(...around(R[i].x, R[i].y, rad, a / 32 * Math.PI)));
    cx.beginPath();
    q.forEach(([x, y, ok], j) => ok && j && q[j - 1][2] ? cx.lineTo(x, y) : cx.moveTo(x, y));
    cx.fillStyle = fill;
    cx.fill();
    cx.setLineDash(dash);
    cx.strokeStyle = line;
    cx.lineWidth = 2;
    cx.stroke();
    cx.setLineDash([]);
}
/** 사드 범위와 공항 사거리. 조준 중이면 상대 사드까지 보여 준다 */
function domes() {
    S.regions.forEach((g, i) => { if (!g.b.sam || !(airAim ? g.owner !== ME : i === sel))
        return; const ready = (g.samReady ?? 0) <= S.t, far = RULES.sam.range[g.b.sam - 1]; ring(i, far, g.owner === ME ? '#9be36b' : ready ? '#ff9a3c' : '#b9c2c0', g.owner === ME ? '#9be36b22' : ready ? '#ff9a3c26' : '#b9c2c018', ready ? [] : [6, 6]); });
    if (sel >= 0 && !airAim && tab === 'city' && S.regions[sel].owner === ME && S.regions[sel].job?.id === 'sam')
        ring(sel, RULES.sam.range[S.regions[sel].b.sam ?? 0], '#9be36b', '#9be36b14', [6, 6]);
    if (airAim)
        ring(airAim.from, airRange(S, airAim.from), '#ffffff', '#ffffff14', [10, 6]);
}
/** 조준 중일 때 땅마다 붙는 예상치 */
function airTip(i) {
    if (!airAim || !S || !airOk(i))
        return null;
    const g = S.regions[i], safe = samOver(w, S, i) ? ' (사드)' : '';
    if (airAim.kind === 'missile')
        return [`−${num(g.def * RULES.air.city + g.troops * RULES.air.troops)}${safe}`, safe ? '#8a5a00' : '#b3261e'];
    if (pal(i))
        return ['공수 지원', '#177245'];
    if (g.owner === ME)
        return ['공수 이동', '#177245'];
    const pc = Math.round(forecastGroup(w, S, [{ path: [airAim.from, i], n: liftN(), air: true }]).chance * 100);
    return [`승률 ${pc}%${safe}`, safe ? '#8a5a00' : pc >= 70 ? '#177245' : pc >= 35 ? '#8a5a00' : '#b3261e'];
}
const liftN = () => airAim ? Math.min(RULES.air.lift, quick(airAim.from)) : 0;
const airOk = (i) => !!airAim && !!S && (!friend(S, ME, S.regions[i].owner) || airAim.kind === 'lift' && pal(i)) && i !== airAim.from && w.live(i) && !hid(i) && w.gap(airAim.from, i) <= airRange(S, airAim.from) && (airAim.kind === 'lift' || S.regions[i].owner !== ME);
/** 하늘을 나는 것들의 자취, 떨어질 자리, 폭발 */
function flights() {
    const now = performance.now(), spin = now / 700;
    const trail = (f, t, back, c, lw) => { for (let i = 0; i < 14; i++) {
        const a = t - back * (1 - i / 14), b = t - back * (1 - (i + 1) / 14);
        if (b <= 0)
            continue;
        const p = at(...f(Math.max(0, a))), q = at(...f(b));
        if (!p[2] || !q[2])
            continue;
        cx.globalAlpha = (i + 1) / 15;
        cx.strokeStyle = c;
        cx.lineWidth = lw * (.3 + .7 * i / 14);
        cx.beginPath();
        cx.moveTo(p[0], p[1]);
        cx.lineTo(q[0], q[1]);
        cx.stroke();
    } cx.globalAlpha = 1; };
    for (const m of S.marches)
        if (m.air) {
            const a = R[m.path[0]], b = R[m.path[1]];
            trail(t => [a.x + (w.wrap(b.x, a.x) - a.x) * t, a.y + (b.y - a.y) * t, liftH(m, t)], marchT(m), .22, '#ffffff', 4);
        }
    for (const m of S.strikes) {
        const t = m.t / m.time, [x, y, ok] = at(R[m.to].x, R[m.to].y), hot = m.owner === ME ? '#ffd23f' : S.regions[m.to].owner === ME ? '#ff3b2a' : '#ff9a3c';
        if (ok) { // 떨어질 자리: 조여드는 조준원과 남은 시간
            const rad = 20 + (1 - t) * 26;
            cx.strokeStyle = '#10262b';
            cx.lineWidth = 6;
            cx.beginPath();
            cx.arc(x, y, 18, 0, 7);
            cx.stroke();
            cx.strokeStyle = hot;
            cx.lineWidth = 3;
            cx.beginPath();
            cx.arc(x, y, 18, 0, 7);
            cx.stroke();
            for (let i = 0; i < 4; i++) {
                const a = spin + i * Math.PI / 2;
                cx.beginPath();
                cx.arc(x, y, rad, a, a + .7);
                cx.stroke();
                cx.beginPath();
                cx.moveTo(x + Math.cos(i * Math.PI / 2) * 10, y + Math.sin(i * Math.PI / 2) * 10);
                cx.lineTo(x + Math.cos(i * Math.PI / 2) * 25, y + Math.sin(i * Math.PI / 2) * 25);
                cx.stroke();
            }
            if (K() > .3)
                pill(x, y - 58, `${Math.max(1, Math.ceil(m.time - m.t))}초`, 13, hot === '#ffd23f' ? '#8a5a00' : '#b3261e', '#fff', hot);
        }
        trail(q => strikeAt(m, q), t, .35, '#ffe9b0', 6);
        if (!globe || K() < .4) {
            const p = at(...strikeAt(m, t));
            if (p[2]) {
                cx.fillStyle = '#ff4a34';
                cx.strokeStyle = '#fff';
                cx.lineWidth = 1.5;
                cx.beginPath();
                cx.arc(p[0], p[1], 5, 0, 7);
                cx.fill();
                cx.stroke();
            }
        }
    }
    for (let i = booms.length; i--;) {
        const b = booms[i], t = (now - b.t) / (b.big ? 1300 : 800);
        if (t >= 1) {
            booms.splice(i, 1);
            continue;
        }
        const [x, y, ok] = at(b.x, b.y, b.h);
        if (!ok)
            continue;
        if (b.from !== undefined && t < .55) {
            const d = R[b.from], p = at(d.x, d.y, 4);
            cx.globalAlpha = 1 - t / .55;
            cx.strokeStyle = '#d8ffb8';
            cx.lineWidth = 4;
            cx.beginPath();
            cx.moveTo(p[0], p[1]);
            cx.lineTo(x, y);
            cx.stroke();
        }
        const size = (b.big ? Math.min(120, Math.max(46, 16 * K())) : 34) * (.35 + .65 * (1 - (1 - t) ** 3)), g = cx.createRadialGradient(x, y, 0, x, y, size);
        g.addColorStop(0, `rgba(255,250,220,${1 - t})`);
        g.addColorStop(.35, `rgba(255,190,70,${.95 * (1 - t)})`);
        g.addColorStop(.7, `rgba(235,80,35,${.75 * (1 - t)})`);
        g.addColorStop(1, 'rgba(60,50,45,0)');
        cx.globalAlpha = 1;
        cx.fillStyle = g;
        cx.beginPath();
        cx.arc(x, y, size, 0, 7);
        cx.fill();
        cx.globalAlpha = 1 - t;
        cx.strokeStyle = '#fff3c4';
        cx.lineWidth = 3 * (1 - t) + 1;
        cx.beginPath();
        cx.arc(x, y, size * 1.25 * t + 6, 0, 7);
        cx.stroke();
        for (let j = 0; j < 9; j++) {
            const a = j * .7 + b.t % 6, d0 = size * (.4 + t * .9), d1 = d0 + size * .22;
            cx.strokeStyle = '#ffb23e';
            cx.beginPath();
            cx.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0);
            cx.lineTo(x + Math.cos(a) * d1, y + Math.sin(a) * d1);
            cx.stroke();
        }
        cx.globalAlpha = 1;
    }
}
let haze;
function drawFlat(marks) {
    const k = view.k;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.fillStyle = '#17616f';
    cx.fillRect(0, 0, W, H);
    cx.setTransform(k * dpr, 0, 0, k * dpr, view.x * dpr, view.y * dpr);
    cx.lineJoin = cx.lineCap = 'round';
    cx.strokeStyle = '#2a7a88';
    cx.lineWidth = 9;
    cx.stroke(land);
    for (const p of paths)
        cx.stroke(p);
    cx.fillStyle = '#5f8a88';
    cx.fill(land);
    paths.forEach((p, i) => { cx.fillStyle = regionColour(i); cx.fill(p); });
    if (k > .5)
        R.forEach((d, i) => glyphs[i].forEach(q => drawGlyph(d.terrain, q[0], q[1])));
    if (S && foggy()) {
        const im = haze ??= hazeSprite(), t = performance.now() / 1000;
        R.forEach((d, i) => { if (!hid(i))
            return; const k0 = never(i) ? 1 : .36; (puffs[i] ??= cloudSpots(d.path)).forEach(([x, y, z], j) => { const q = z * 3.3, p = x * .07 + y * .11; cx.globalAlpha = hazeAt(x, y) * k0; cx.drawImage(im, x - q / 2 + Math.sin(t * .22 + p) * q * .09, y - q / 2 + Math.cos(t * .17 + p) * q * .09, q, q); }); });
        cx.globalAlpha = 1;
    }
    for (const e of edges) {
        if (e.kind !== 'sea' && S && never(e.a) && never(e.b))
            continue;
        if (e.kind === 'sea') {
            cx.setLineDash([3, 4]);
            cx.strokeStyle = '#c9ecee';
            cx.lineWidth = 1.3;
            cx.stroke(e.p);
            cx.setLineDash([]);
            continue;
        }
        const diff = S && S.regions[e.a].owner !== S.regions[e.b].owner;
        cx.strokeStyle = diff ? '#10262b' : '#10262b55';
        cx.lineWidth = (diff ? 2 : .8) / Math.max(.7, Math.sqrt(k));
        cx.stroke(e.p);
        if (e.kind === 'river') {
            cx.strokeStyle = '#2f9fc4';
            cx.lineWidth = 2.6 / Math.max(.7, Math.sqrt(k));
            cx.stroke(e.p);
        }
    }
    for (const m of marks) {
        cx.strokeStyle = '#10262b';
        cx.lineWidth = 5 / k;
        cx.stroke(paths[m.i]);
        cx.strokeStyle = m.color;
        cx.lineWidth = 2.6 / k;
        cx.stroke(paths[m.i]);
    }
}
/** 남의 군단 숫자를 보일 땅: 확대했거나, 내 땅과 맞닿았거나, 고르는 중인 곳 */
const showFoe = (i) => R[i].r * K() > 26 || i === sel || i === to || w.adj[i].some(e => S.regions[e.to].owner === ME);
const showMarch = (m) => m.owner === ME || S.regions[m.to].owner === ME || K() > 2.6;
function declutter(goals) {
    const k = K(), rank = (i) => { const g = S.regions[i], b = battleAt(S, i); return i === sel || i === to || i === aim?.b ? 1e9 : b && myWar(b) ? 8e8 : goals?.foe.some(q => q[0] === i) || airAim && airOk(i) ? 7e8 + (goals?.foe.find(q => q[0] === i)?.[1] ?? 0) : g.owner === ME ? 1e8 + (S.players[ME].capital === i ? 1e8 : 0) + (g.city ? 1e6 : 0) + g.troops : g.owner >= 0 && S.players[g.owner].capital === i ? 1e7 : showFoe(i) ? g.troops : -1; };
    const on = new Set(), box = [], l = R.map((_, i) => ({ i, v: rank(i) })).filter(q => w.live(q.i)).sort((a, b) => b.v - a.v);
    for (const { i, v } of l) {
        const [x, y, ok] = tag(i);
        if (!ok || x < -60 || y < -40 || x > W + 60 || y > H + 40)
            continue;
        const room = R[i].r * k, name = room > 17, g = S.regions[i], b = battleAt(S, i);
        if (b && !myWar(b) && room <= 26 && v < 1e9)
            continue;
        const full = g.owner === ME && g.troops >= 1, hw = b && myWar(b) ? 40 : full ? 28 : 22, up = name ? 26 : b ? 14 : 9, dn = b ? 15 : name ? 26 : full ? 9 : 8, c = [x - hw, y - up, x + hw, y + dn];
        if (v < 7e8 && box.some(o => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1]))
            continue;
        on.add(i);
        box.push(c);
    }
    return on;
}
/** 이름표, 군단 인원, 화살표, 전투처럼 지도 위에 얹는 것들 */
function overlay(goals) {
    const k = K();
    if (globe && k < .26) {
        if (S && $('title').hidden) {
            const c = R[S.players[ME].capital], [x, y, ok] = at(c.x, c.y);
            if (ok)
                star(x, y, 9);
        }
        if (S)
            flights();
        return;
    } // 지구 전체를 볼 땐 내 수도만 표시
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    if (S) {
        if (from >= 0 && to >= 0) {
            const p = w.route(S, ME, from, to);
            if (p)
                line(p.map(i => [R[i].x, R[i].y]), '#ffd23f', 3.5);
        }
        for (const m of S.marches) {
            if (m.air || !showMarch(m))
                continue;
            const lp = legPath(m), t0 = marchT(m), rest = [marchPos(m)];
            for (let i = 1; i < 12; i++)
                if (lp.length > 2 && i / 12 > t0)
                    rest.push(along(lp, i / 12));
            line([...rest, ...m.path.slice(m.leg + 1).map(i => [R[i].x, R[i].y])], m.owner === ME ? '#fff' : mix(color(m.owner), '#10262b', .3), m.owner === ME ? 2.5 : 1.8);
        }
    }
    if (S)
        domes();
    const plain = S && $('title').hidden ? declutter(goals) : null, names = new Set();
    if (!S && $('title').hidden) {
        const box = [];
        for (const i of R.map((_, i) => i).sort((a, b) => +(b === pick) - +(a === pick) || R[b].r - R[a].r)) {
            const [x, y, ok] = tag(i), hw = R[i].name.length * 6 + 5;
            if (!ok || box.some(o => x - hw < o[2] && x + hw > o[0] && y - 10 < o[3] && y + 10 > o[1]))
                continue;
            box.push([x - hw, y - 10, x + hw, y + 10]);
            names.add(i);
        }
    }
    if ($('title').hidden)
        R.forEach((d, i) => {
            if (S && !w.live(i))
                return;
            const [x, y, ok] = tag(i);
            if (!ok || x < -60 || y < -40 || x > W + 60 || y > H + 40)
                return;
            const room = d.r * k, g = S?.regions[i];
            const nameOk = (room > 17 || i === sel || i === to || i === pick) && (!!S || names.has(i));
            const war = g && battleAt(S, i);
            if (plain && !plain.has(i)) {
                if (globe && g)
                    plots(i);
                if (!war && g.city) {
                    cityDot(x, y, g.owner);
                    return;
                }
                if (!war && g.owner === ME && g.troops >= 1) {
                    cx.fillStyle = '#fff';
                    cx.beginPath();
                    cx.arc(x, y, 5, 0, 7);
                    cx.fill();
                    cx.fillStyle = mix(color(ME), '#10262b', .3);
                    cx.beginPath();
                    cx.arc(x, y, 3.4, 0, 7);
                    cx.fill();
                }
                return;
            }
            if (S && hid(i)) {
                if (nameOk) {
                    const s = Math.min(15, Math.max(11, room * .45));
                    cx.font = `500 ${s}px 'IBM Plex Sans KR',sans-serif`;
                    const nv = never(i);
                    cx.lineWidth = 3;
                    cx.strokeStyle = nv ? '#ffffff70' : '#10262b90';
                    cx.strokeText(d.name, x, y);
                    cx.fillStyle = nv ? '#5f737ccc' : '#ffffffd8';
                    cx.fillText(d.name, x, y);
                    if (g.city)
                        tower(x, y + s * 1.15, 4.5, '#ffffffe0');
                }
                else if (g.city)
                    tower(x, y, 4.5, '#ffffffe0');
                return;
            }
            if (nameOk) {
                const s = Math.min(16, Math.max(12, room * .5));
                cx.font = `600 ${s}px 'IBM Plex Sans KR',sans-serif`;
                cx.lineWidth = 3;
                cx.strokeStyle = '#fbfaf5e0';
                const ny = war ? y - 15 - s * .7 : g ? y - s * 1.05 : y;
                if (g?.city) { // 도시는 어두운 이름판에 성탑을 붙인다
                    const tw = cx.measureText(d.name).width, bw = tw + s * 1.75, L = x - bw / 2;
                    cx.beginPath();
                    cx.roundRect(L, ny - s * .72, bw, s * 1.42, 5);
                    cx.fillStyle = '#10262be8';
                    cx.fill();
                    cx.lineWidth = 1.8;
                    cx.strokeStyle = g.owner < 0 ? '#fff' : mix(color(g.owner), '#ffffff', .3);
                    cx.stroke();
                    tower(L + s * .72, ny - .5, s * .36, '#ffd23f');
                    cx.fillStyle = '#fff';
                    cx.textAlign = 'left';
                    cx.fillText(d.name, L + s * 1.3, ny + .5);
                    cx.textAlign = 'center';
                }
                else {
                    cx.strokeText(d.name, x, ny);
                    cx.fillStyle = '#10262b';
                    cx.fillText(d.name, x, ny);
                }
            }
            if (!g) {
                if (SPECIALS[d.id] && nameOk)
                    gem(x, y + 13);
                return;
            }
            if (globe)
                plots(i);
            if (war)
                return; // 전투 중인 땅은 전투 표시가 대신한다
            const army = g.troops >= 1 && (g.owner === ME || showFoe(i)), s = Math.min(14, Math.max(10, room * .7));
            let py = nameOk ? y + s * .55 : y;
            if (nameOk && SPECIALS[d.id])
                gem(x, y - s * 2.4);
            const cap = g.owner >= 0 && S.players[g.owner].alive && S.players[g.owner].capital === i;
            if (army) {
                const wd = pill(x, py, (g.owner === ME ? men(g.troops) : short(g.troops)) + '명', s + 1, mix(color(g.owner), '#10262b', .3), '#fff', pal(i) ? PAL : '#fff');
                cx.fillStyle = '#10262b';
                cx.fillRect(x + wd / 2 - 1, py - s * 1.5, 1.8, s * 1.7);
                cx.fillStyle = g.owner === ME ? '#ffd23f' : mix(color(g.owner), '#ffffff', .4);
                cx.beginPath();
                cx.moveTo(x + wd / 2 + .8, py - s * 1.5);
                cx.lineTo(x + wd / 2 + 11, py - s * 1.1);
                cx.lineTo(x + wd / 2 + .8, py - s * .7);
                cx.fill();
                if (cap)
                    star(x - wd / 2 - 3, py - s * .5, 7);
                else if (g.city && !nameOk)
                    cityDot(x - wd / 2 - 5, py, g.owner);
                py += s * 1.45;
            }
            else if (cap)
                star(x - 24, py - 3, 7);
            else if (g.city && !nameOk)
                cityDot(x - 26, py, g.owner);
            const tip = airTip(i), odd = goals?.foe.find(q => q[0] === i);
            if (tip) {
                pill(x, py, tip[0], Math.max(10, s * .85), tip[1], '#fff');
                return;
            }
            if (odd) {
                const pc = Math.round(odd[1] * 100);
                pill(x, py, `승률 ${pc}%`, Math.max(10, s * .85), pc >= 70 ? '#177245' : pc >= 35 ? '#8a5a00' : '#b3261e', '#fff');
            }
            else if (army ? nameOk && room > 13 : room > 7 || k > 1.1)
                shield(x, py, (room > 22 ? '방어 ' : '') + short(g.def), Math.max(9.5, s * .82));
            if (g.hold < 1) {
                cx.fillStyle = '#10262b';
                cx.fillRect(x - 14, py + s * .75, 28, 5);
                cx.fillStyle = '#ffd23f';
                cx.fillRect(x - 13, py + s * .75 + 1, 26 * g.hold, 3);
            }
            if (!globe && nameOk && room > 15) {
                const bs = Object.keys(g.b);
                bs.forEach((id, j) => { cx.fillStyle = SITE[id]; const bx = x + (j - (bs.length - 1) / 2) * 11 - 4, by = py + s * .85 + (g.hold < 1 ? 7 : 0); cx.beginPath(); cx.moveTo(bx - 1, by + 4); cx.lineTo(bx + 4, by); cx.lineTo(bx + 9, by + 4); cx.lineTo(bx + 8, by + 4); cx.lineTo(bx + 8, by + 9); cx.lineTo(bx, by + 9); cx.lineTo(bx, by + 4); cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = .8; cx.stroke(); });
            }
            if (g.cut && g.owner === ME)
                pill(x, y - s * 2.3, '고립', 10, '#b3261e', '#fff');
            if (g.owner === ME && S.players[ME].rally === i)
                pill(x, y - s * (g.cut ? 3.8 : 2.4), '집결지', 11, '#ffd23f', '#10262b');
        });
    const near2 = [];
    if (S)
        for (const m of [...S.marches].sort((a, b) => +(b.id === selMarch) - +(a.id === selMarch) || +(b.owner === ME) - +(a.owner === ME) || b.troops - a.troops)) {
            if (!showMarch(m))
                continue;
            const [x, y, ok] = at(...marchPos(m), m.air ? liftH(m, marchT(m)) : 0);
            if (ok && near2.some(q => Math.abs(q[0] - x) < 42 && Math.abs(q[1] - y) < 18))
                continue;
            near2.push([x, y]);
            if (ok)
                pill(x, y - (globe && k > .5 ? 26 : 0), m.owner === ME ? men(m.troops) + '명' : short(m.troops), m.owner === ME ? 13 : 11, mix(color(m.owner), '#10262b', .22), '#fff', m.owner === ME ? (m.id === selMarch ? '#ffd23f' : '#fff') : undefined);
        }
    if (S)
        for (const q of alliesOf(S, ME)) {
            const c = S.players[q].capital, [x, y, ok] = tag(c);
            if (ok && !battleAt(S, c))
                pill(x, y - (R[c].r * k > 17 ? 40 : 21), '동맹', 11, PAL, '#10262b', '#10262b');
            const t = S.players[q].call;
            if (t) {
                const [X, Y, on] = tag(t.at);
                if (on)
                    pill(X, Y - (R[t.at].r * k > 17 ? 40 : 21), '합동 목표', 11, '#ff5a45', '#fff', '#fff');
            }
        }
    if (S)
        for (const g of gens())
            if (g.at >= 0) {
                const [x, y, ok] = tag(g.at);
                if (ok)
                    pill(x, y - (R[g.at].r * k > 17 ? 40 : 21), `${g.name} ${g.order === 'push' ? '▲' : '■'}`, 12, GCOL[(g.id - 1) % 3], '#10262b', g.id === selGen ? '#fff' : '#10262b');
            }
    if (aim) {
        const ok = aim.b >= 0 && !(aim.list.length === 1 && aim.b === aim.a), src = aim.list.filter(i => i !== aim.b), foe = goals.foe.find(q => q[0] === aim.b), give = aim.b >= 0 && pal(aim.b), mine = (S.regions[aim.b]?.owner === ME || give) && src.length > 0 && src.some(i => striking(i, aim.b)), n = `${src.length > 1 ? `${src.length}개 군단 ` : ''}${men(total(src.length ? src : aim.list))}명`;
        const tip = back(aim.x, aim.y) ?? [R[aim.a].x, R[aim.a].y];
        const c = foe ? '#ff5a45' : mine ? '#7dffa8' : '#fff';
        if (src.length > 1 || aim.list.length > 1)
            for (const i of aim.list)
                if (i !== aim.b)
                    line([[R[i].x, R[i].y], tip], c, 3);
                else
                    continue;
        else
            line([[R[aim.a].x, R[aim.a].y], tip], c, 4.5);
        aimText = !ok ? `${n} 끌어서 놓기` : foe ? `${R[aim.b].name} 공격 ${n} · 승률 ${Math.round(foe[1] * 100)}%` : mine ? give ? `${esc(S.players[S.regions[aim.b].owner].name)}에게 ${n} 지원` : `${ro(R[aim.b].name)} ${n} 이동` : '갈 수 없는 곳';
        cx.font = "700 14px 'IBM Plex Sans KR',sans-serif";
        const hw = cx.measureText(aimText).width / 2 + 12;
        pill(Math.max(hw, Math.min(W - hw, aim.x)), aim.y - 54, aimText, 14, '#10262b', '#fff', c);
    }
    if (trace && trace.length > 1) {
        const f = fence(), { on, off } = caught();
        cx.beginPath();
        f.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y));
        cx.closePath();
        cx.fillStyle = '#ffd23f2e';
        cx.fill();
        cx.strokeStyle = '#10262b';
        cx.lineWidth = 5;
        cx.stroke();
        cx.strokeStyle = '#ffd23f';
        cx.lineWidth = 2.5;
        cx.stroke();
        for (const i of on) {
            const [x, y] = tag(i);
            cx.beginPath();
            cx.arc(x, y - (R[i].r * k > 17 ? 34 : 18), 7, 0, 7);
            cx.fillStyle = '#ffd23f';
            cx.fill();
            cx.strokeStyle = '#10262b';
            cx.lineWidth = 2;
            cx.stroke();
        }
        const [x, y] = trace.at(-1);
        pill(Math.max(90, Math.min(W - 90, x)), y - 46, on.length ? `군단 ${on.length}개 ${men(on.reduce((n, i) => n + S.regions[i].troops, 0))}명` : off ? '싸우거나 점령 중' : '군단을 빙 둘러', 14, '#10262b', '#fff', '#ffd23f');
    }
    if (S) {
        warBoxes();
        for (const b of [...S.battles].sort((p, q) => +warBox.has(p.id) - +warBox.has(q.id)))
            drawBattle(b);
        flights();
    }
    const gd = guide();
    if (gd >= 0 && !aim) {
        const [x, y, ok] = tag(gd), b = calm ? 0 : Math.abs(Math.sin(performance.now() / 260)) * 9;
        if (ok) {
            cx.beginPath();
            const t = x - 46 - b, v = y + 4;
            cx.moveTo(t + 4, v);
            cx.lineTo(t - 12, v - 13);
            cx.lineTo(t - 12, v - 5);
            cx.lineTo(t - 28, v - 5);
            cx.lineTo(t - 28, v + 5);
            cx.lineTo(t - 12, v + 5);
            cx.lineTo(t - 12, v + 13);
            cx.closePath();
            cx.fillStyle = '#ffd23f';
            cx.fill();
            cx.strokeStyle = '#10262b';
            cx.lineWidth = 2;
            cx.stroke();
        }
    }
    const now = performance.now();
    for (let i = fx.length; i--;) {
        const f = fx[i], t = (now - f.t) / 900;
        if (t >= 1) {
            fx.splice(i, 1);
            continue;
        }
        const [fxX, fxY, ok] = at(R[f.r].x, R[f.r].y);
        if (!ok)
            continue;
        cx.globalAlpha = 1 - t;
        cx.strokeStyle = f.c;
        cx.lineWidth = 4 * (1 - t) + 1;
        cx.beginPath();
        cx.arc(fxX, fxY, 10 + 34 * t, 0, 7);
        cx.stroke();
        cx.globalAlpha = 1;
    }
}
/** 건물이 서 있는 화면 위치. 평면 지도에선 구역 가운데 */
function site(i, id) { const d = R[i], j = built(S.regions[i]).indexOf(id), p = globe && j >= 0 ? plotSpots(d.r, Math.min(8, Math.max(slots(S, i), built(S.regions[i]).length)))[j] : undefined; const f = swell(d.y); return at(d.x + (p?.[0] ?? 0) * f, d.y + (p?.[1] ?? 0) * f); }
/** 가까이서 보면 건물마다 이름과 레벨을, 내 땅의 빈칸엔 빈 터라고 적는다 */
function plots(i) {
    const d = R[i], f = swell(d.y), q = cityScale(d.r) * K(), g = S.regions[i];
    if (q < 24 || !g.city)
        return;
    const ids = built(g), n = Math.min(8, Math.max(slots(S, i), ids.length)), sp = plotSpots(d.r, n), size = Math.min(15, 9 + q * .07);
    if (g.b.sam || g.job?.id === 'sam') {
        const [a, b] = samSpot(d.r), [x, y, ok] = at(d.x + a * f, d.y + (b + cityScale(d.r) * .5) * f);
        if (ok)
            pill(x, y, g.job?.id === 'sam' ? `사드 ${Math.ceil(g.job.left)}초` : label('sam', g.b.sam), size, g.job?.id === 'sam' ? '#d99a1c' : SITE.sam, '#fff', '#ffffff');
    }
    sp.forEach(([a, b], j) => {
        const [x, y, ok] = at(d.x + a * f, d.y + (b + cityScale(d.r) * .62) * f), id = ids[j];
        if (!ok)
            return;
        if (!id) {
            if (g.owner === ME)
                pill(x, y, '빈 터', size - 1, '#fbfaf5b0', '#53666a');
            return;
        }
        const job = g.job?.id === id ? g.job : null;
        pill(x, y, job ? `${BUILDINGS[id].name} ${Math.ceil(job.left)}초` : label(id, g.b[id]), size, job ? '#d99a1c' : SITE[id], '#fff', '#ffffff');
    });
}
function line(p0, c, lw) {
    const p = [];
    for (const [x, y] of p0)
        p.push([p.length ? w.wrap(x, p.at(-1)[0]) : x, y]);
    // 입체에선 땅 위를 따라가도록 잘게 나눠 그린다
    const q = [];
    p.forEach(([x, y], i) => { if (!i) {
        q.push(at(x, y));
        return;
    } const [a, b] = p[i - 1], n = globe ? Math.min(12, 1 + Math.floor(Math.hypot(x - a, y - b) / 25)) : 1; for (let j = 1; j <= n; j++)
        q.push(at(a + (x - a) * j / n, b + (y - b) * j / n)); });
    cx.strokeStyle = c;
    cx.lineWidth = lw;
    cx.setLineDash([7, 6]);
    cx.beginPath();
    q.forEach(([x, y, ok], i) => i && ok && q[i - 1][2] ? cx.lineTo(x, y) : cx.moveTo(x, y));
    cx.stroke();
    cx.setLineDash([]);
    const [a, b] = q.slice(-2);
    if (!b?.[2])
        return;
    const an = Math.atan2(b[1] - a[1], b[0] - a[0]), x = b[0] - Math.cos(an) * 14, y = b[1] - Math.sin(an) * 14;
    cx.fillStyle = c;
    cx.beginPath();
    cx.moveTo(x + Math.cos(an) * 7, y + Math.sin(an) * 7);
    cx.lineTo(x + Math.cos(an + 2.4) * 7, y + Math.sin(an + 2.4) * 7);
    cx.lineTo(x + Math.cos(an - 2.4) * 7, y + Math.sin(an - 2.4) * 7);
    cx.fill();
}
// ── 입력 ──
function hit(px, py) {
    // 입체에서 가까이 보면 이름표가 땅 위로 떠 있으므로, 누른 곳이 이름표면 그 땅으로 친다
    if (globe) {
        let t = -1, td = 40;
        R.forEach((d, i) => { if (S && !w.live(i))
            return; const [X, Y, ok] = tag(i), lift = at(d.x, d.y)[1] - Y; if (!ok || lift < 6)
            return; const dx = Math.abs(X - px), dy = py - Y; if (dx < 40 && dy > -26 && dy < 32 && dx + Math.abs(dy) * .4 < td) {
            td = dx + Math.abs(dy) * .4;
            t = i;
        } });
        if (t >= 0)
            return t;
    }
    const m = back(px, py);
    if (!m)
        return -1;
    const [x, y] = m;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    const i = paths.findIndex(p => cx.isPointInPath(p, x, y));
    if (i >= 0)
        return S && !w.live(i) ? -1 : i;
    let b = -1, bd = 22;
    R.forEach((d, j) => { if (S && !w.live(j))
        return; const [X, Y, ok] = at(d.x, d.y), q = Math.hypot(X - px, Y - py); if (ok && q < bd) {
        bd = q;
        b = j;
    } });
    return b;
}
/** 군단 표시를 먼저 보고, 없으면 구역으로 판단 */
function hitArmy(px, py) {
    let b = -1, bd = 26;
    S.regions.forEach((g, i) => { if (g.owner !== ME || g.troops < 1)
        return; const [X, Y, ok] = tag(i), q = Math.hypot(X - px, Y - py); if (ok && q < bd) {
        bd = q;
        b = i;
    } });
    if (b >= 0)
        return b;
    const h = hit(px, py);
    return h >= 0 && S.regions[h].owner === ME && S.regions[h].troops >= 1 ? h : -1;
}
const pts = new Map();
let moved = 0;
cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId);
    if (!pts.size)
        moved = 0;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size > 1) {
        moved = 99;
        aim = null;
        trace = null;
    }
    else if (S && (lasso || e.shiftKey) && e.button === 0 && !airAim && joining < 0 && !placing && !pickRally) {
        trace = [[e.clientX, e.clientY]];
        dirty = true;
    }
    else if (S && dragMode && !airAim && e.button === 0) {
        const a = hitArmy(e.clientX, e.clientY);
        if (a >= 0) {
            const l = group.includes(a) ? group : [a];
            if (l !== group) {
                group = [];
                sending = false;
            }
            aim = { list: l, a, b: -1, x: e.clientX, y: e.clientY, id: e.pointerId };
            dirty = true;
        }
    }
};
cv.onpointermove = e => {
    const p = pts.get(e.pointerId);
    if (!p)
        return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (trace) {
        moved += Math.hypot(dx, dy);
        p.x = e.clientX;
        p.y = e.clientY;
        const q = trace.at(-1);
        if (Math.hypot(p.x - q[0], p.y - q[1]) > 5)
            trace.push([p.x, p.y]);
        dirty = true;
        return;
    }
    if (aim) {
        moved += Math.hypot(dx, dy);
        p.x = aim.x = e.clientX;
        p.y = aim.y = e.clientY;
        aim.b = hit(aim.x, aim.y);
        dirty = true;
        return;
    }
    if (pts.size === 1) {
        moved += Math.hypot(dx, dy);
        if (moved > 6)
            shift(dx, dy);
        p.x = e.clientX;
        p.y = e.clientY;
    }
    else {
        const o = [...pts].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
        shift(dx / 2, dy / 2);
        p.x = e.clientX;
        p.y = e.clientY;
        if (d0 > 0)
            zoom(d1 / d0, (p.x + o.x) / 2, (p.y + o.y) / 2);
    }
};
cv.onpointerup = cv.onpointercancel = e => {
    const had = pts.delete(e.pointerId), d = aim;
    aim = null;
    dirty = true;
    if (trace) {
        if (e.type !== 'pointerup') {
            trace = null;
            return;
        }
        if (moved > 12) {
            endLoop();
            return;
        }
        trace = null;
        const a = hitArmy(e.clientX, e.clientY);
        if (e.shiftKey && a >= 0)
            gather(group.includes(a) ? group.filter(i => i !== a) : [...chosen(), a].filter((x, i, l) => S.regions[x].owner === ME && l.indexOf(x) === i));
        return;
    }
    if (d && moved > 6) {
        if (e.type === 'pointerup' && d.b >= 0) {
            if (d.list.length > 1) {
                dragged = true;
                if (!d.list.includes(d.b) || d.b !== d.a)
                    groupSend(d.b);
            }
            else if (d.b !== d.a) {
                dragged = true;
                quickSend(d.a, d.b);
            }
        }
        return;
    }
    if (had && e.type === 'pointerup' && moved <= 6 && e.button === 0 && !pts.size) {
        const m = S && !sending && !placing && joining < 0 && !airAim && !pickRally ? S.marches.find(q => { const [x, y, ok] = at(...marchPos(q)); return ok && q.owner === ME && Math.hypot(x - e.clientX, y - (globe ? 22 : 0) - e.clientY) < 22; }) : undefined;
        if (m)
            pickMarch(m.id);
        else
            tap(hit(e.clientX, e.clientY));
    }
};
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false });
cv.oncontextmenu = e => { e.preventDefault(); const r = hit(e.clientX, e.clientY); if (S && r >= 0 && group.length) {
    groupSend(r);
    return;
} if (S && r >= 0 && sel >= 0 && r !== sel && S.regions[sel].owner === ME)
    quickSend(sel, r); };
const own = (s, p, r) => s.regions[r]?.owner === p;
const CMD = {
    send: (s, p, a, b, n) => own(s, p, a) && n >= 1 ? !!send(w, s, p, a, b, n) : false,
    group: (s, p, l, b) => sendGroup(w, s, p, l.filter(x => own(s, p, x.r) && x.n >= 1).map(x => ({ r: x.r, n: x.n })), b),
    recall: (s, p, id) => !!recall(s, p, id), withdraw: (s, p, id) => !!withdraw(w, s, p, id),
    build: (s, p, r, id) => own(s, p, r) && Object.hasOwn(BUILDINGS, id) ? orderBuild(w, s, p, r, id) : null, unqueue: (s, p, r, i) => unqueue(s, p, r, i), demolish: (s, p, r, id) => demolish(s, p, r, id),
    found: (s, p, r) => foundCity(s, p, r), drop: (s, p, r) => dropCity(s, p, r), era: (s, p) => advanceEra(s, p), policy: (s, p, id) => adopt(s, p, id),
    rally: (s, p, r) => { s.players[p].rally = r >= 0 && own(s, p, r) ? r : -1; s.players[p].rallyFront = undefined; },
    gather: (s, p, who, q) => gatherFront(w, s, p, who, q), rallyFront: (s, p, who) => setRallyFront(s, p, who < -1 ? undefined : who),
    launch: (s, p, a, b) => launch(w, s, p, a, b), lift: (s, p, a, b, n) => own(s, p, a) && n >= 1 && airlift(w, s, p, a, b, n),
    invite: (s, p, q) => invite(s, p, q), accept: (s, p, q) => s.offers?.some(o => o.from === q && o.to === p) ? join(w, s, q, p) : false, decline: (s, p, q) => decline(s, q, p), breakup: (s, p, q) => breakPact(s, p, q),
    joint: (s, p, q, at) => s.players[q]?.kind === 'human' && !s.players[q].sub ? callFriend(s, p, q, at) : askJoin(w, s, p, q, at), help: (s, p, q, at) => s.players[q]?.kind === 'human' && !s.players[q].sub ? cry(s, p, q, at) : askHelp(w, s, p, q, at ?? undefined),
};
/** 사람 동맹에게는 알림만 간다. 실제로 보낼지는 그 사람이 정한다 */
function cry(s, p, q, at) {
    if (!allied(s, p, q))
        return '동맹이 아니야';
    const r = at ?? s.battles.find(b => s.regions[b.region].owner === p)?.region;
    if (r === undefined)
        return '지금 공격받는 땅이 없어';
    const t = (s.players[q].helped ?? 0) - s.t;
    if (t > 0)
        return `${Math.ceil(t)}초 뒤에 다시 부탁할 수 있어`;
    s.players[q].helped = s.t + 15;
    s.events.push({ t: s.t, type: 'sos', region: r, by: p, vs: q, a: 0, b: 0, left: 0 });
    return { n: 0, at: r };
}
function callFriend(s, p, q, at) {
    if (!allied(s, p, q))
        return '동맹이 아니야';
    const o = s.regions[at]?.owner;
    if (o === undefined || o === p || o === q)
        return '동맹끼리 가진 땅은 칠 수 없어';
    s.players[q].call = { at, until: s.t + 150 };
    s.events.push({ t: s.t, type: 'sos', region: at, by: p, vs: q, a: 1, b: 0, left: 0 });
    return null;
}
/** 명령을 내린다. 멀티에선 복사본에 먼저 해 봐서 결과를 바로 알려 주고, 진짜는 방장이 정한 차례에 모두 같이 한다 */
function act(k, ...a) {
    const f = CMD[k];
    if (!net || !S.net)
        return f(S, ME, ...a);
    const v = f(structuredClone(S), ME, ...a);
    net.order(k, a);
    return v;
}
const FOG = '안개에 가려진 땅이야. 가까이 가거나 항구, 공항, 동맹으로 먼저 봐야 해';
function tap(r) {
    dirty = true;
    scout();
    if (!S) {
        if (r >= 0 && lobbying())
            pickNet(r);
        else if (r >= 0 && !$('start').hidden)
            choose(r);
        return;
    }
    if (r >= 0 && hid(r) && S.regions[r].owner !== ME) {
        if (sending || airAim || joining >= 0 || placing || pickRally)
            say(FOG, 'b');
        else
            select(r);
        return;
    }
    if (airAim) {
        fireAir(r);
        return;
    }
    if (joining >= 0) {
        if (r < 0)
            return;
        const why = act('joint', joining, r), n = S.players[joining].name;
        if (why) {
            say(why, 'b');
            return;
        }
        const was = joining;
        joining = -1;
        say(net && !S.players[was].sub && S.players[was].kind === 'human' ? `${n}에게 ${jo(R[r].name, '을', '를')} 같이 치자고 했어` : `${n}: 좋아, ${ro(R[r].name)} 갈게`, 'g');
        refresh();
        return;
    }
    if (placing) {
        const g = genBy(selGen);
        if (g && r >= 0 && S.regions[r].owner === ME) {
            assign(S, ME, g.id, r);
            placing = false;
            say(`${g.name} 장군이 ${R[r].name} 일대를 맡았어`, 'g');
            refresh();
        }
        else
            say('내 땅을 눌러줘', 'b');
        return;
    }
    if (r < 0)
        return close();
    const mine = S.regions[r].owner === ME, war = S.battles.find(b => b.region === r);
    if (pickRally) {
        if (mine) {
            act('rally', r);
            pickRally = false;
            say(`${R[r].name}에 병력이 모여`, 'g');
            refresh();
        }
        else
            say('내 땅을 눌러줘', 'b');
        return;
    }
    if (sending && group.length) {
        groupSend(r);
        return;
    }
    if (sending && sel >= 0 && r !== sel && S.regions[sel].owner === ME) {
        quickSend(sel, r);
        return;
    }
    if (mine) {
        if (dragMode && S.regions[r].troops >= 1) {
            pickArmy(r);
            return;
        }
        if (dragMode) {
            say('여기엔 병력이 없어. 병영이 있는 땅에서 나와', 'b');
            return;
        }
        select(r);
        if (tab === 'city' && S.regions[r].city)
            visit(r);
        return;
    }
    if (friend(S, ME, S.regions[r].owner)) {
        select(r);
        return;
    }
    if (war && !sending && (war.by === ME || !dragMode)) {
        pickBattle(war.id);
        return;
    }
    const src = sel >= 0 && S.regions[sel].owner === ME && S.regions[sel].troops >= 1 && striking(sel, r) ? sel : sources(r)[0];
    if (src !== undefined)
        order(src, r);
    else
        select(r);
}
const striking = (a, b) => w.route(S, ME, a, b);
/** r을 칠 수 있는 내 군단을 가까운 순으로 */
function sources(r) {
    const o = [];
    S.regions.forEach((g, i) => { if (g.owner === ME && g.troops >= 1) {
        const p = striking(i, r);
        if (p)
            o.push([i, travelTime(w, S, ME, p)]);
    } });
    return o.sort((a, b) => a[1] - b[1]).slice(0, 4).map(x => x[0]);
}
function select(r) { group = []; lasso = pickRally = false; airAim = null; sel = r; from = to = selMarch = selBattle = selGen = joining = -1; placing = false; sending = false; panel(); }
/** 지금 고른 군단과, 25~100%나 직접 입력으로 정한 인원 */
const chosen = () => group.length ? group : sel >= 0 ? [sel] : [];
const amounts = (l) => { const all = l.reduce((n, i) => n + S.regions[i].troops, 0), k = fixed ? Math.min(1, fixed / Math.max(1, all)) : ratio; return l.map(r => ({ r, n: Math.max(1, Math.floor(S.regions[r].troops * k + 1e-6)) })); };
const total = (l) => amounts(l).reduce((n, x) => n + x.n, 0);
/** 군단을 골라 목적지를 기다린다 */
/** 폭격이나 공수할 곳을 고르기 시작한다 */
function aimAir(kind) {
    if (!S || sel < 0)
        return;
    const r = sel, why = airBlock(S, ME, r, kind);
    if (why) {
        say(why, 'b');
        return;
    }
    select(r);
    dragMode = false;
    airAim = { from: r, kind };
    look(R[r].x, R[r].y, Math.max(.35, Math.min(K(), Math.min(W, H * .62) * .46 / airRange(S, r))), W / 2, H * .48);
    refresh();
}
function fireAir(b) {
    if (!S || !airAim)
        return;
    const { from: a, kind } = airAim;
    if (b < 0) {
        close();
        refresh();
        return;
    }
    if (!airOk(b)) {
        say(S.regions[b].owner === ME && kind === 'missile' ? '내 땅은 폭격할 수 없어' : '사거리 밖이야', 'b');
        return;
    }
    if (kind === 'missile')
        act('launch', a, b);
    else {
        const n = liftN();
        if (act('lift', a, b, n)) {
            touch(S, a);
            touch(S, b, 20);
            say(`${R[b].name}에 ${num(n)}명 공수 출발`);
        }
    }
    close();
    refresh();
}
function pickArmy(r) { group = []; lasso = pickRally = false; airAim = null; sel = r; from = to = selMarch = selBattle = selGen = joining = -1; placing = false; sending = true; const k = near(r); if (K() < k)
    centre(r, k);
else
    show(R[r].x, R[r].y); refresh(); }
/** 작은 구역도 글자가 겹치지 않을 만큼의 확대 배율 */
const near = (r) => Math.min(globe ? 4 : 3, Math.max(small() ? 1.5 : 1.7, (globe && !small() ? 30 : 22) / R[r].r));
function pickGen(id, put = false) { const g = genBy(id); if (!g)
    return; close(); selGen = id; placing = put || g.at < 0; if (dragMode && placing)
    dragMode = false; if (g.at >= 0)
    show(R[g.at].x, R[g.at].y); refresh(); }
/** 새 장군 후보 셋을 보여 준다 */
function recruit() {
    if (!S)
        return;
    const l = offer(S, ME);
    if (!l)
        return;
    put('hList', l.map((c, i) => `<button data-h="${i}"><b>${c.name}</b><em>${GENERALS[c.kind].name}</em><span>${GENERALS[c.kind].text}</span></button>`).join(''));
    $('hList').querySelectorAll('[data-h]').forEach(b => b.onclick = () => { const g = S && hire(S, ME, +b.dataset.h); $('hireBox').close(); if (g) {
        say(`${g.name} 장군이 합류했어`, 'g');
        pickGen(g.id, true);
    } });
    $('hireBox').showModal();
}
function pickMarch(id) { close(); selMarch = id; const m = S.marches.find(q => q.id === id); if (m)
    show(...marchPos(m)); refresh(); }
function pickBattle(id) { close(); selBattle = id; const b = S.battles.find(q => q.id === id); if (b)
    show(R[b.region].x, R[b.region].y); refresh(); }
/** 화면 밖이면 그쪽으로 지도를 옮긴다 */
function show(x, y) { const [a, b, ok] = at(x, y), t = $('top').offsetHeight + 60; if (!ok || a < 50 || a > W - (small() ? 160 : 240) || b < t || b > H - 190)
    look(x, y, K(), W * (small() ? .33 : .5), small() ? H * .4 : H / 2); dirty = true; }
const quick = (a) => Math.max(1, Math.floor(fixed ? Math.min(fixed, S.regions[a].troops) : S.regions[a].troops * ratio));
/** 고른 군단이 갈 수 있는 내 땅과 칠 수 있는 땅(승률 포함) */
function reachable(l) {
    const now = performance.now(), id = l.join() + ratio + fixed;
    if (reach && reach.from === id && now - reach.at < 400)
        return reach;
    const own = [], foe = [], am = amounts(l);
    const ways = am.map(x => ({ n: x.n, go: S.regions[x.r].owner === ME ? w.routes(S, ME, x.r) : () => null }));
    R.forEach((_, i) => { if (l.length === 1 && l[0] === i || hid(i))
        return; const parts = ways.map(x => ({ n: x.n, path: x.go(i) })).filter(x => x.path); if (!parts.length)
        return; if (S.regions[i].owner === ME || pal(i))
        own.push(i);
    else if (!friend(S, ME, S.regions[i].owner))
        foe.push([i, forecastGroup(w, S, parts).chance]); });
    return reach = { at: now, from: id, own, foe };
}
/** 정해 둔 비율로 바로 보낸다. 승률이 낮을 때만 확인 창을 띄운다. */
function quickSend(a, b) {
    if (!S || S.regions[a].owner !== ME || S.regions[a].troops < 1) {
        say('여기엔 군단이 없어', 'b');
        return;
    }
    if (hid(b)) {
        say(FOG, 'b');
        return;
    }
    const p = striking(a, b), n = quick(a);
    if (!p) {
        say('그곳까지 이어진 길이 없어', 'b');
        return;
    }
    if (!pal(b) && friend(S, ME, S.regions[b].owner)) {
        say(`동맹을 깬 지 얼마 안 돼서 ${Math.ceil(truce(S, ME, S.regions[b].owner))}초 뒤에 칠 수 있어`, 'b');
        return;
    }
    if (S.regions[b].owner !== ME && !pal(b) && forecast(w, S, p, n).chance < .7) {
        order(a, b);
        amount = n;
        panel();
        say('승률이 낮아. 확인하고 보내줘', 'b');
        return;
    }
    const mine = S.regions[b].owner === ME || pal(b), helpTo = pal(b);
    if (act('send', a, b, n)) {
        handOver(a, b, p);
        say(`${R[a].name} ${num(n)}명, ${R[b].name} ${helpTo ? '지원' : mine ? '이동' : '공격'} 출발`);
        close();
        refresh();
    }
}
/** 둘러 고른 군단을 한꺼번에 보낸다. 공격이면 가장 먼 군단에 맞춰 동시에 도착한다 */
function groupSend(b) {
    if (!S || !group.length)
        return;
    if (hid(b) && S.regions[b].owner !== ME) {
        say(FOG, 'b');
        return;
    }
    const o = S.regions[b].owner, peace = o === ME || pal(b), src = amounts(group.filter(i => i !== b)).map(x => ({ ...x, path: striking(x.r, b) })), go = src.filter(x => x.path);
    if (!src.length)
        return;
    if (!go.length) {
        say('그곳까지 이어진 길이 없어', 'b');
        return;
    }
    if (!peace && friend(S, ME, o)) {
        say(`동맹을 깬 지 얼마 안 돼서 ${Math.ceil(truce(S, ME, o))}초 뒤에 칠 수 있어`, 'b');
        return;
    }
    if (!peace) {
        const pc = forecastGroup(w, S, go.map(x => ({ path: x.path, n: x.n }))).chance, now = performance.now();
        if (pc < .7 && !(sure.to === b && now < sure.until)) {
            sure = { to: b, until: now + 4000 };
            say(`${R[b].name} 승률이 ${Math.round(pc * 100)}%야. 그래도 치려면 한 번 더 눌러`, 'b');
            return;
        }
    }
    const t = Math.max(...go.map(x => travelTime(w, S, ME, x.path))), n = act('group', go.map(x => ({ r: x.r, n: x.n })), b);
    if (!n)
        return;
    for (const x of go)
        handOver(x.r, b, x.path);
    sure.to = -1;
    if (group.length > 1)
        bundled = true;
    say(`군단 ${go.length}개 ${num(n)}명, ${R[b].name} ${pal(b) ? '지원' : peace ? '이동' : `공격 출발. ${Math.ceil(t)}초 뒤 같이 도착해`}${peace ? ' 출발' : ''}${go.length < src.length ? `. ${src.length - go.length}개는 길이 없어서 남았어` : ''}`);
    close();
    refresh();
}
/** 그린 선. 한 바퀴 두르지 않고 쭉 그었으면 그 선을 대각선으로 하는 네모로 본다 */
function fence() {
    const l = trace ?? [], xs = l.map(p => p[0]), ys = l.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let a = 0;
    l.forEach((p, i) => { const q = l[(i + 1) % l.length]; a += p[0] * q[1] - q[0] * p[1]; });
    return Math.abs(a / 2) < (x1 - x0) * (y1 - y0) * .3 ? [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] : l;
}
/** 선 안에 이름표가 들어온 내 군단. 싸우는 땅과 점령 중인 땅은 빼면 안 되니 따로 센다 */
function caught() {
    const f = fence(), on = [];
    let off = 0;
    if (f.length < 3)
        return { on, off };
    S.regions.forEach((g, i) => { if (g.owner !== ME || g.troops < 1 || !w.live(i))
        return; const [x, y, ok] = tag(i); if (!ok)
        return; let c = false; for (let a = 0, b = f.length - 1; a < f.length; b = a++)
        if (f[a][1] > y !== f[b][1] > y && x < (f[b][0] - f[a][0]) * (y - f[a][1]) / (f[b][1] - f[a][1]) + f[a][0])
            c = !c; if (!c)
        return; if (g.hold < 1 || battleAt(S, i))
        off++;
    else
        on.push(i); });
    return { on, off };
}
/** 고른 군단 묶음을 정하고 목적지를 기다린다 */
function gather(l) { const s = l.filter(i => S.regions[i].owner === ME && S.regions[i].troops >= 1).sort((a, b) => S.regions[b].troops - S.regions[a].troops); close(); if (s.length) {
    group = s;
    sel = s[0];
    sending = true;
} refresh(); }
function endLoop() { const { on, off } = caught(), had = group; trace = null; lasso = false; if (!on.length) {
    say(off ? '싸우거나 점령 중인 군단뿐이라 못 골랐어' : '선 안에 내 군단이 없어', 'b');
    refresh();
    return;
} gather([...new Set([...had, ...on])]); if (off)
    say(`싸우거나 점령 중인 ${off}곳은 뺐어`); }
/** 내가 직접 움직인 땅은 장군이 한동안 건드리지 않는다 */
function handOver(a, b, p) { touch(S, a); touch(S, b, p ? travelTime(w, S, ME, p) + 20 : 0); }
function order(a, b) {
    if (!S)
        return;
    if (!striking(a, b)) {
        say('그곳까지 이어진 길이 없어', 'b');
        return;
    }
    if (S.regions[a].troops < 1) {
        say('여기엔 군단이 없어. 병영이 있는 땅에서 나와', 'b');
        return;
    }
    group = [];
    sel = a;
    from = a;
    to = b;
    sending = false;
    const t = Math.floor(S.regions[a].troops);
    amount = t;
    panel();
}
function close() { group = []; trace = null; lasso = pickRally = together = false; airAim = null; sel = from = to = selMarch = selBattle = selGen = joining = -1; placing = false; sending = false; panel(); }
// ── 명령 패널. 구조는 대상이 바뀔 때만 다시 만들고, 숫자는 계속 갱신한다. ──
let key = '';
const put = (id, html) => { const e = $(id); if (e && e.innerHTML !== html)
    e.innerHTML = html; };
/** 이길 확률이 100%가 되는 병력 */
function enough() { const p = w.route(S, ME, from, to); const f = forecast(w, S, p, 1000); return Math.ceil(guards(S, to) * f.defMul / f.atkMul * 1.23 / 10) * 10; }
const travel = (p) => Math.ceil(travelTime(w, S, ME, p));
const panel = () => veil(panelAll);
function panelAll() {
    const el = $('panel');
    dirty = true;
    if (S && to >= 0 && (S.regions[from].owner !== ME || S.regions[from].troops < 1 || !striking(from, to))) {
        to = from = -1;
    }
    if (S && airAim && airBlock(S, ME, airAim.from, airAim.kind))
        airAim = null;
    if (S && group.length) {
        group = group.filter(i => S.regions[i].owner === ME && S.regions[i].troops >= 1);
        if (!group.includes(sel))
            sel = group[0] ?? -1;
    }
    if (S && sending && (S.regions[sel]?.owner !== ME || S.regions[sel].troops < 1)) {
        sending = false;
        sel = -1;
    }
    el.hidden = !S || sel < 0 || sending || !!airAim;
    document.body.classList.toggle('city', !el.hidden && to < 0 && tab === 'city' && S?.regions[sel].owner === ME && S.regions[sel].city);
    document.body.classList.toggle('open', !el.hidden);
    if (!S || sel < 0 || sending || airAim) {
        key = '';
        return;
    }
    const mode = to >= 0 ? (S.regions[to].owner === ME || pal(to) ? 'move' : 'attack') : S.regions[sel].owner === ME ? 'own' : 'info', g = S.regions[sel];
    const hostile = S.regions[sel].owner >= 0 && S.regions[sel].owner !== ME ? relation(S.regions[sel].owner) : '', hot = mode === 'own' && alliesOf(S, ME).length > 0 && S.battles.some(b => b.region === sel);
    const k = [mode, hid(sel), S.players[S.regions[to >= 0 ? to : sel].owner]?.policies?.length, hostile, hot, sel, from, to, sending, mode === 'own' ? [tab, S.players[ME].rally === sel, JSON.stringify([g.b, g.queue]), g.job?.id, g.city, !!foundBlock(S, ME, sel), citiesOf(S, ME).length, g.hold >= 1, !!g.b.airport, S.players[ME].era, gens().map(q => q.id + ':' + q.at).join('|'), slots(S, sel), g.troops >= 1] : ''].join();
    if (k !== key) {
        key = k;
        build(mode);
    }
    live(mode);
}
const owner = (r) => hid(r) ? never(r) ? '아직 못 본 땅' : '마지막으로 봤을 때 ' + whose(r) : whose(r);
const whose = (r) => S.regions[r].owner < 0 ? '주인 없는 땅' : esc(S.players[S.regions[r].owner].name) + (S.players[S.regions[r].owner].kind === 'minor' ? ' (소국)' : '');
const costText = (c) => Object.keys(c).map(k => `${COST[k]} ${c[k]}`).join(' · ');
const label = (id, lv) => maxLevel(id) > 1 ? `${BUILDINGS[id].name} ${lv}` : BUILDINGS[id].name;
/** 그 레벨에서 건물이 실제로 주는 효과 */
function effect(id, lv) {
    const near = '이 도시와 맞닿은 땅의', a = RULES.air, m = RULES.sam;
    switch (id) {
        case 'farm': return `${near} 식량 +${40 * lv}%`;
        case 'mill': return `${near} 목재 +${40 * lv}%`;
        case 'mine': return `${near} 철 +${40 * lv}%`;
        case 'market': return `${near} 금 +${25 * lv}%`;
        case 'library': return `지식 분당 +${RULES.library * lv}`;
        case 'barracks': return `병력 생산 분당 +${RULES.barracksMen * lv}명`;
        case 'wall': return `도시와 주둔 군단 방어 +${15 * lv}%`;
        case 'road': return `${near.replace('의', '에서')} 나가는 군단 속도 +${20 * lv}%`;
        case 'hall': return `이웃까지 점령 속도 +${50 * lv}%, 병력 한도 +${RULES.hallMen * lv}`;
        case 'port': return `${['가까운', '먼', '거의 모든'][lv - 1]} 해안까지 상륙, 상륙 공격력 ${RULES.port.power[lv - 1] * 100}%`;
        case 'airport': return `미사일과 공수, ${a.cool[lv - 1]}초마다${lv > 1 ? ', 사거리 증가' : ''}`;
        case 'sam': return `날아오는 미사일과 수송기 격추, ${m.cool[lv - 1]}초마다${lv > 1 ? ', 범위 증가' : ''}`;
    }
}
/** 지역마다 얼마나 모았는지. all이면 하나도 없는 지역까지 */
function areaList(all) {
    const l = w.areas.map((a, i) => ({ a, i, n: a.list.filter(k => S.regions[k].owner === ME).length })).filter(x => all || x.n).sort((p, q) => q.n / q.a.list.length - p.n / p.a.list.length);
    if (!l.length)
        return '';
    return `<h3>지역 보너스</h3><div class="al">${l.map(({ a, i, n }) => `<button data-see="${a.list.find(k => S.regions[k].owner !== ME) ?? a.list[0]}" class="${n === a.list.length ? 'on' : ''}"><b>${a.name}</b><span>${n}/${a.list.length}</span><small>${n === a.list.length ? '받는 중: ' : ''}병력 분당 +${areaMen(w, i)}명</small></button>`).join('')}</div>`;
}
/** 어떤 건물이 있고 몇 칸인지 한 줄로 */
function siteText(r) { const g = S.regions[r]; if (!g.city)
    return '일반 땅. 건물이 없어'; const i = slotInfo(S, r), l = Object.keys(g.b).map(id => label(id, g.b[id])); const full = citiesOf(S, ME).length >= cityCap(S, ME); return `도시 · 건물 <b>${l.length ? l.join(', ') : '없음'}</b><br>${full ? '내 도시 한도가 차서 빼앗으면 건물이 사라지고 일반 땅이 돼' : '빼앗으면 건물째 내 도시가 돼'}`; }
function cityTab(sel) {
    const g = S.regions[sel], have = Object.keys(g.b), n = slots(S, sel), used = plannedSlots(g), plan = planned(g), wait = g.queue ?? [];
    if (g.hold < 1)
        return '<p class="note">점령도가 100%가 되면 건물을 지을 수 있어.</p>';
    let h = '';
    if (g.job)
        h += `<p class="job"><b>${label(g.job.id, (g.b[g.job.id] ?? 0) + 1)}</b> ${g.b[g.job.id] ? '강화' : '건설'} 중 <span class="jT">${Math.ceil(g.job.left)}초</span><small>${effect(g.job.id, (g.b[g.job.id] ?? 0) + 1)}</small></p><div class="bar"><i class="jB" style="background:#d99a1c;width:${100 - g.job.left / g.job.time * 100}%"></i></div>`;
    if (wait.length) {
        const lv = { ...g.b };
        if (g.job)
            lv[g.job.id] = (lv[g.job.id] ?? 0) + 1;
        h += `<div class="queue"><b>예약 ${wait.length}/${RULES.buildQueue}</b>${wait.map((id, i) => { lv[id] = (lv[id] ?? 0) + 1; return `<button data-q="${i}" aria-label="${BUILDINGS[id].name} 예약 취소"><i style="background:${SITE[id]}"></i>${label(id, lv[id])}<span>✕</span></button>`; }).join('')}<small class="qs"></small></div>`;
    }
    h += `<div class="pips"><b>건물 ${used}/${n}칸</b>${Array.from({ length: n }, (_, i) => `<i${i < used ? ' class="on"' : ''}></i>`).join('')}<span>${slotInfo(S, sel).why.join(' · ')}</span></div>`;
    for (const id of have) {
        const lv = g.b[id], next = plan[id], top = next >= maxLevel(id), lock = next > S.players[ME].era;
        h += `<div class="bld"><i style="background:${SITE[id]}"></i><div><b>${label(id, lv)}</b><span class="eff">${effect(id, lv)}</span><span>${id === 'sam' && (g.samReady ?? 0) > S.t ? `재장전 중 ${Math.ceil(g.samReady - S.t)}초` : top ? next > lv ? '최고 레벨까지 예약했어' : '최고 레벨' : lock ? `${ERAS[next]} 시대에 ${next > lv ? '더 ' : ''}강화 가능` : `${next > lv ? `레벨 ${next + 1}이 되면` : '강화하면'} ${effect(id, next + 1).replace(/^이 도시와 맞닿은 땅(의|에서 나가는) /, '')}<br>${costText(buildCost(id, next + 1))}`}</span></div>${top || lock ? '' : `<button data-b="${id}">강화</button>`}<button data-d="${id}" aria-label="${BUILDINGS[id].name} 철거">철거</button></div>`;
    }
    for (const id of Object.keys(BUILDINGS))
        if (!plan[id] && (used < n || BUILDINGS[id].free) && (!BUILDINGS[id].coast || w.coastal(sel)))
            h += `<div class="bld new"><i style="background:${SITE[id]}"></i><div><b>${BUILDINGS[id].name}</b> ${BUILDINGS[id].text}${BUILDINGS[id].free ? ' <em>칸을 안 써</em>' : ''}<span>${S.players[ME].era < (BUILDINGS[id].era ?? 0) ? `${ERAS[BUILDINGS[id].era]} 시대부터` : costText(buildCost(id, 1))}</span></div><button data-b="${id}">건설</button></div>`;
    return h;
}
/** 바로 지을 수 있으면 건설·강화, 아니면 예약이라고 적는다. 자원과 예약 상태에 따라 계속 바뀐다 */
function labels(el, r) {
    const g = S.regions[r], plan = planned(g);
    el.querySelectorAll('[data-b]').forEach(b => { const id = b.dataset.b, why = queueBlock(w, S, ME, r, id), later = !!g.job || !!g.queue?.length || !canPay(S.players[ME], buildCost(id, (plan[id] ?? 0) + 1)), t = later ? '예약' : g.b[id] ? '강화' : '건설'; b.disabled = !!why; b.title = why ?? (later ? '앞 건물이 끝나고 자원이 모이면 시작해' : ''); if (b.textContent !== t)
        b.textContent = t; });
    const q = el.querySelector('.qs'), id = g.queue?.[0], t = !id ? '' : g.job ? '앞 건물이 끝나면 차례로 시작해' : `자원이 모이면 시작해: ${costText(buildCost(id, (g.b[id] ?? 0) + 1))}`;
    if (q && q.textContent !== t)
        q.textContent = t;
}
/** 건설·강화·철거 버튼에 할 일을 붙인다. 구역 패널과 내정 화면이 같이 쓴다 */
function wire(el, r, after) {
    labels(el, r);
    el.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { if (!S)
        return; const id = b.dataset.b; if (act('build', r, id) === 'queued')
        say(`${R[r].name}에 ${BUILDINGS[id].name} 예약`); after(); });
    el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { if (S) {
        act('unqueue', r, +b.dataset.q);
        after();
    } });
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { if (!S)
        return; if (b.dataset.sure) {
        act('demolish', r, b.dataset.d);
        after();
    }
    else {
        b.dataset.sure = '1';
        b.textContent = '확실해?';
    } });
}
function build(mode) {
    const el = $('panel'), r = mode === 'move' || mode === 'attack' ? to : sel, d = R[r], top = el.dataset.for === String(sel) + tab ? el.scrollTop : 0;
    el.dataset.for = String(sel) + tab;
    let h = `<button class="x" id="pX" aria-label="닫기">✕</button><h2>${d.name}</h2><p class="sub" id="pSub"></p>`;
    if (SPECIALS[d.id] && mode !== 'move')
        h += `<p class="gem">특산물 <b>${SPECIALS[d.id].name}</b>: 금 +3%, ${SPECIALS[d.id].text}</p>`;
    if (mode === 'own' || mode === 'info')
        h += '<div class="facts"><div><span>도시 방어</span><b id="fD"></b></div><div><span>여기 있는 병력</span><b id="fT"></b></div><div><span id="f3">인구</span><b id="fP"></b></div></div>';
    if (mode === 'info')
        h += '<p class="note" id="iN"></p>';
    if ((mode === 'info' || mode === 'attack') && !hid(r) && S.regions[r].owner >= 0 && S.regions[r].owner !== ME && !S.duel)
        h += pal(r) ? '<div class="row"><button id="pDip">동맹 메뉴</button></div>' : `<div class="row"><button id="pAsk">${esc(S.players[S.regions[r].owner].name)}에 동맹 신청</button></div><p class="note" id="asN"></p>`;
    if ((mode === 'info' || mode === 'attack') && !hid(r) && S.players[S.regions[r].owner]?.policies?.length)
        h += `<p class="note">정책: ${S.players[S.regions[r].owner].policies.map(id => `${POLICIES[id].name}(${POLICIES[id].good})`).join(', ')}</p>`;
    if (w.areaOf[r] >= 0 && mode !== 'move')
        h += '<p class="area" id="arN"></p>';
    if (mode === 'own' && alliesOf(S, ME).length && S.battles.some(b => b.region === r))
        h += '<div class="row"><button id="pAid">동맹에게 지원 요청</button></div>';
    if ((mode === 'info' || mode === 'attack') && !hid(r))
        h += `<p class="note">${siteText(r)}</p>`;
    if (mode === 'own') {
        const g = S.regions[sel], n = citiesOf(S, ME).length, cap = cityCap(S, ME), why = foundBlock(S, ME, sel);
        if (g.city)
            h += `<div class="row seg"><button data-t="army" aria-pressed="${tab === 'army'}">군단</button><button data-t="city" data-k="B" aria-pressed="${tab === 'city'}">건물 ${filled(g)}/${slots(S, sel)}</button></div>`;
        else if (g.hold >= 1)
            h += `<div class="found"><p>일반 땅이라 관리할 게 없어. 자원과 병력 한도만 보태 줘.</p><button id="pCity"${why ? ' disabled' : ''}>도시로 키우기 <small>금 ${foundCost(S, ME)}</small></button><small>${why && n >= cap ? why : `내 도시 ${n}/${cap}`}</small></div>`;
        h += tab === 'city' && g.city ? cityTab(sel) + (S.players[ME].capital === sel || g.hold < 1 ? '' : '<div class="row"><button id="pDrop" class="warn">일반 땅으로 되돌리기</button></div>') : S.regions[sel].hold < 1 ? `<p class="note" id="hN"></p>${S.regions[sel].troops >= 1 ? '<div class="row"><button id="pSend" data-k="F">이동·공격</button></div>' : ''}` : `<p class="make" id="lN"></p>${S.regions[sel].b.airport ? '<div class="row"><button id="pMis" data-k="Z">미사일 폭격</button><button id="pLift" data-k="S">공수</button></div><p class="note" id="aN2"></p>' : ''}
      <div class="row"><button id="pRally" aria-pressed="${S.players[ME].rally === sel}">집결지${S.players[ME].rally === sel ? ' 해제' : '로 지정'}</button>${S.regions[sel].troops >= 1 ? `<button id="pSend" data-k="F">이동·공격</button>` : ''}</div>
      ${gens().length ? `<div class="row gens" role="group" aria-label="장군 보내기"><span>장군 보내기</span>${gens().map(q => `<button data-g="${q.id}" aria-pressed="${q.at === sel}">${q.name}</button>`).join('')}</div><p class="note" id="gN"></p>` : ''}
      <p class="note" id="yN"></p>`;
    }
    if (mode === 'move' || mode === 'attack') {
        const srcs = mode === 'attack' ? [...new Set([from, ...sources(to)])].slice(0, 4) : [from];
        h += srcs.length > 1 ? `<div class="row" role="group" aria-label="보낼 군단">${srcs.map(i => `<button data-f="${i}" aria-pressed="${i === from}">${R[i].name}</button>`).join('')}</div>` : `<p class="note">${R[from].name} 군단이 출발해.</p>`;
        h += `<div class="amount"><input type="range" id="aR" min="1" aria-label="보낼 인원"><input type="number" id="aN" min="1" inputmode="numeric" aria-label="보낼 인원 수"></div>
      <div class="row"><button data-p=".25">25%</button><button data-p=".5">50%</button><button data-p=".75">75%</button><button data-p="1">100%</button>${mode === 'attack' ? '<button data-p="win">필승</button>' : ''}</div>`;
        h += mode === 'attack' ? '<div class="odds"><span class="big" id="oC"></span><p id="oP"></p></div><div class="bar"><i id="oB"></i></div>' : '';
        h += `<p class="note" id="oN"></p><button class="go wide" id="pGo" data-k="Enter">${mode === 'attack' ? '공격' : '이동'}</button>`;
    }
    el.innerHTML = h;
    el.scrollTop = top;
    $('pX').onclick = close;
    const on = (q, f) => el.querySelectorAll(q).forEach(b => b.onclick = () => { if (S) {
        f(b);
        refresh();
    } });
    on('[data-t]', b => { tab = b.dataset.t; sending = false; if (tab === 'city')
        visit(sel); });
    wire(el, sel, refresh);
    on('#pDip', () => dip(S.regions[r].owner));
    on('#pAsk', () => { const q = S.regions[r].owner; if (q >= 0 && q !== ME && act('invite', q))
        say(`${S.players[q].name}에 동맹을 신청했어`); });
    on('#pAid', () => help(sel));
    on('#pCity', () => { if (act('found', sel)) {
        say(`${R[sel].name}, 이제 도시야. 건물을 지어 봐`, 'g');
        tab = 'city';
        visit(sel);
    } });
    on('#pDrop', b => { if (b.dataset.sure)
        act('drop', sel);
    else {
        b.dataset.sure = '1';
        b.textContent = '건물이 다 사라져. 확실해?';
    } });
    const troopy = mode === 'own' && (tab === 'army' || !S.regions[sel].city);
    if (troopy && S.regions[sel].hold < 1)
        on('#pSend', () => pickArmy(sel));
    else if (troopy) {
        on('#pMis', () => aimAir('missile'));
        on('#pLift', () => aimAir('lift'));
        on('#pRally', () => { act('rally', S.players[ME].rally === sel ? -1 : sel); });
        on('#pSend', () => pickArmy(sel));
        on('[data-g]', b => { const g = genBy(+b.dataset.g); assign(S, ME, g.id, sel); say(`${g.name} 장군이 ${R[sel].name} 일대를 맡았어`, 'g'); });
    }
    if (to >= 0) {
        const set = (n) => { amount = Math.max(1, Math.min(Math.floor(S.regions[from].troops), Math.floor(n) || 1)); live(mode); };
        $('aR').oninput = e => set(+e.target.value);
        $('aN').oninput = e => { const v = +e.target.value; if (v >= 1)
            set(v); };
        $('aN').onblur = () => live(mode);
        on('[data-p]', b => set(b.dataset.p === 'win' ? enough() : S.regions[from].troops * +b.dataset.p));
        on('[data-f]', b => order(+b.dataset.f, to));
        on('#pGo', () => { const p = striking(from, to); if (act('send', from, to, amount)) {
            handOver(from, to, p);
            if (small() || dragMode)
                close();
            else
                select(from);
        } });
    }
}
function warText(r) { const b = battleAt(S, r); return b ? ` · <b class="warn">전투 중: ${esc(S.players[b.by].name)} ${num(b.n)}명이 공격, 약 ${Math.ceil(battleLeft(w, S, b))}초, ${S.regions[r].owner === ME ? `지킬 확률 ${100 - Math.round(battleOdds(w, S, b) * 100)}%` : `공격 측 승률 ${Math.round(battleOdds(w, S, b) * 100)}%`}</b>` : ''; }
function live(mode) {
    if (!S)
        return;
    const r = to >= 0 ? to : sel, g = S.regions[r], d = R[r];
    put('pSub', `${owner(r)} · ${TERRAIN[d.terrain]}${d.terrain === 'plain' ? '' : ` (방어 ${RULES.terrain[d.terrain]}배)`}${to >= 0 && mode === 'attack' ? ` · 도시 ${num(g.def)}${g.troops >= 1 ? ` + 군단 ${num(g.troops)}` : ''}` : ''}${warText(r)}${g.cut ? ' · <b class="warn">고립: 군단이 서서히 줄어</b>' : ''}`);
    if ($('arN')) {
        const a = w.areaOf[r], l = w.areas[a].list, n = l.filter(i => S.regions[i].owner === ME).length, all = areasOf(w, S, ME).includes(a);
        put('arN', all ? `<b>${w.areas[a].name} 통일!</b> 수도에 병력이 분당 +${areaMen(w, a)}명 더 나와` : `<b>${w.areas[a].name} ${n}/${l.length}</b> · 다 차지하면 병력 분당 +${areaMen(w, a)}명`);
    }
    if ($('pAsk')) {
        const q = g.owner, why = pactBlock(S, ME, q), t = Math.ceil(askWait(S, ME, q)), stop = why ?? (S.offers?.some(o => o.from === ME && o.to === q) ? '답을 기다리는 중이야' : t ? `${t}초 뒤에 다시 신청할 수 있어` : '');
        $('pAsk').disabled = !!stop;
        put('asN', stop || `받아줄지는 그 나라 마음이야. 내 동맹은 ${alliesOf(S, ME).length}/${RULES.pact.max}.`);
    }
    if (mode === 'own' || mode === 'info') {
        put('fD', `${num(g.def)}<small>/${num(cityMax(w, S, r))}</small>`);
        put('fT', g.troops >= 1 ? num(g.troops) : '없음');
        put('f3', g.hold < 1 ? '점령도' : '인구');
        put('fP', g.hold < 1 ? `${Math.floor(g.hold * 100)}%` : num(g.pop));
    }
    const troopy = mode === 'own' && (tab === 'army' || !g.city);
    if (troopy && g.hold < 1) {
        const v = holdRate(w, S, ME, r, g.troops);
        put('hN', v ? `점령 중. 약 <b>${Math.ceil((1 - g.hold) / v)}초</b> 남았어. 병력이 많을수록 빨라. 여기서 바로 다음 땅을 공격할 수도 있는데, 다 보내면 점령이 멈춰.` : '<span class="warn">병력이 없어서 점령이 멈췄어. 군단을 보내줘.</span>');
    }
    if (mode === 'info' && hid(r)) {
        put('fD', '?');
        put('fT', '?');
        put('f3', '인구');
        put('fP', '?');
        put('iN', '안개에 가려져 지금 모습을 알 수 없어. 내 땅에서 두 칸 안이거나 항구, 공항, 동맹 땅 근처면 보여.');
    }
    else if (mode === 'info')
        put('iN', friend(S, ME, g.owner) ? pal(sel) ? '동맹의 땅이야. 지나갈 수 있고, 군단을 보내면 동맹의 병력이 돼.' : `동맹을 깬 지 얼마 안 돼서 ${Math.ceil(truce(S, ME, g.owner))}초 동안 서로 칠 수 없어.` : S.regions.some(q => q.owner === ME && q.troops >= 1) ? '내 군단이 갈 수 있는 길이 없어. 맞닿은 땅부터 넓혀 봐.' : '군단이 없어. 병영에서 나올 때까지 기다려 줘.');
    const slider = (n, max) => { const a = $('aR'), b = $('aN'); a.max = String(max); b.max = String(max); a.value = String(n); if (document.activeElement !== b)
        b.value = String(n); };
    if (troopy && g.hold >= 1) {
        const y = yields(w, S, sel);
        if (gens().length) {
            const q = posts(w, S, ME).get(sel), left = Math.ceil((g.hand ?? 0) - S.t);
            put('gN', !q ? '이 땅은 내가 직접 지휘해.' : left > 0 ? `내가 직접 지휘 중. ${left}초 뒤 ${q.name} 장군에게 돌아가.` : `<b>${q.name}</b> 장군이 맡고 있어. 직접 움직이면 한동안 비켜 줘.`);
        }
        if (g.b.airport) {
            const a = airBlock(S, ME, sel, 'missile'), b = airBlock(S, ME, sel, 'lift');
            $('pMis').disabled = !!a;
            $('pLift').disabled = !!b;
            put('aN2', a || b ? `공항: ${a ?? b}` : `공항 준비됨. 미사일은 ${costText(RULES.air.cost)}, 공수는 ${RULES.air.lift}명까지`);
        }
        put('yN', '분당 ' + Object.keys(RES).map(k => `${RES[k]} ${Math.round(y[k])}`).join(' · '));
        const mr = Math.round(musterRate(w, S, sel)), ms = muster(w, S, ME), lv = g.b.barracks ?? 0;
        put('lN', mr ? `<b>분당 +${mr}명 생산</b>${ms.stop ? `<br><span class="warn">${ms.stop}. 인구를 늘리거나 땅을 넓히면 다시 나와.</span>` : ` · ${lv ? `병영 레벨 ${lv}` : '수도 기본 생산'}`}${S.players[ME].capital === sel && areasOf(w, S, ME).length ? `<br>지역 보너스로 <b>+${areasOf(w, S, ME).reduce((n, a) => n + areaMen(w, a), 0)}명</b> 더` : ''}` : g.city ? `이 도시는 병력을 안 만들어. <b>건물 탭에서 병영을 지으면</b> 분당 ${RULES.barracksMen}명씩 나와.` : `여기선 병력이 안 나와. 대신 땅 하나마다 모든 병영의 생산이 <b>${RULES.landMen * 100}%</b>씩 늘어.`);
    }
    if (mode === 'own' && !troopy) {
        const jt = $('panel').querySelector('.jT'), b = $('panel').querySelector('.jB');
        if (g.job && jt) {
            jt.textContent = `${Math.ceil(g.job.left)}초`;
            if (b)
                b.style.width = `${100 - g.job.left / g.job.time * 100}%`;
        }
        labels($('panel'), sel);
    }
    if (to < 0)
        return;
    const have = Math.floor(S.regions[from].troops);
    amount = Math.min(amount, Math.max(1, have));
    slider(amount, Math.max(1, have));
    const p = w.route(S, ME, from, to), stay = `${travel(p)}초 뒤 도착${have > amount ? ` · ${R[from].name}에 ${num(have - amount)}명 남음` : ''}`;
    $('pGo').disabled = have < 1;
    if (mode === 'move') {
        put('oN', stay + (pal(to) ? '<br>도착하면 동맹의 병력이 돼.' : ''));
        return;
    }
    const f = forecast(w, S, p, amount), pc = Math.round(f.chance * 100), last = p[p.length - 2], kind = w.adj[last].find(e => e.to === to)?.kind ?? 'sea';
    put('oC', `${pc}%`);
    $('oC').style.color = pc >= 70 ? 'var(--good)' : pc >= 35 ? '#8a5a00' : 'var(--bad)';
    $('oB').style.width = pc + '%';
    $('oB').style.background = pc >= 70 ? 'var(--good)' : pc >= 35 ? '#d99a1c' : 'var(--bad)';
    put('oP', f.survivors ? `승률. 이기면 약 <b>${num(f.survivors)}명</b>이 들어가<br>전투 약 ${Math.ceil(f.time)}초, 점령 약 ${Math.ceil(1 / holdRate(w, S, ME, to, f.survivors))}초` : '승률. 병력이 모자라');
    const mods = [perk(S, ME).cross ? '' : kind === 'river' ? '강 건너기 80%' : kind === 'sea' ? `바다 건너기 ${Math.round(crossMul(w, S, ME, last, to) * 100)}%` : '', S.regions[from].cut ? '고립된 군단 80%' : ''].filter(Boolean).join(', ');
    put('oN', stay + (mods ? `<br>공격력 감소: ${mods}` : ''));
}
// ── 상단, 내정, 순위, 소식 ──
// ── 외교 ──
const relation = (q) => allied(S, ME, q) ? '동맹' : truce(S, ME, q) > 0 ? '휴전' : '';
function help(at) { for (const q of alliesOf(S, ME)) {
    const a = act('help', q, at), n = S.players[q].name;
    if (typeof a === 'string')
        say(`${n}: ${a}`, 'b');
    else if (!a.n)
        say(`${n}에게 도와달라고 했어`, 'g');
    else
        say(`${n} 지원군 ${num(a.n)}명이 ${ro(R[a.at].name)} 출발했어`, 'g');
} }
function dip(q) {
    if (!S || S.duel)
        return;
    dipOf = q;
    const p = S.players[q], land = S.regions.filter(g => g.owner === q).length, pals = alliesOf(S, q).filter(i => i !== ME), rel = relation(q), why = pactBlock(S, ME, q), wait = Math.ceil(askWait(S, ME, q)), asked = S.offers?.some(o => o.from === ME && o.to === q), near = S.regions.some((g, i) => g.owner === ME && w.adj[i].some(e => S.regions[e.to].owner === q));
    put('dName', `<i style="background:${color(q)}"></i>${esc(p.name)}`);
    let h = `<p>${p.kind === 'minor' ? '소국' : ERAS[p.era] + ' 시대'} · 땅 ${land}곳${near ? ' · 나와 맞닿아 있어' : ''}</p><p>동맹: ${pals.length ? pals.map(i => esc(S.players[i].name)).join(', ') : '없음'}</p>${p.policies?.length ? `<p>정책: ${p.policies.map(id => POLICIES[id].name).join(', ')}</p>` : ''}`;
    if (rel === '동맹')
        h += `<p class="make"><b>내 동맹이야.</b> 서로 공격하지 못하고, 서로의 땅을 지나갈 수 있어.</p><div class="row"><button data-do="help">도와줘</button><button data-do="join">같이 치자</button></div><p class="note">도와줘: 공격받는 내 땅에 지원군을 보내 줘. 도착하면 내 병력이 돼.<br>같이 치자: 찍어 준 땅을 동맹도 공격해. 먼저 점령한 쪽이 땅을 가져.</p><div class="row"><button data-do="break" class="warn">동맹 깨기</button></div>`;
    else {
        const t = Math.ceil(truce(S, ME, q)), stop = why ?? (asked ? '답을 기다리는 중이야' : wait ? `${wait}초 뒤에 다시 제안할 수 있어` : '');
        h += `${t ? `<p class="note">깬 지 얼마 안 돼서 ${t}초 동안 서로 칠 수 없어.</p>` : ''}<button data-do="ask" class="go wide"${stop ? ' disabled' : ''}>동맹 제안</button><p class="note">${stop || `받아줄지는 그 나라 마음이야. 내 동맹은 ${alliesOf(S, ME).length}/${RULES.pact.max}.`}</p>`;
    }
    put('dBody', h);
    const box = $('dipBox');
    if (!box.open)
        box.showModal();
    $('dBody').querySelectorAll('[data-do]').forEach(b => b.onclick = () => {
        if (!S)
            return;
        const d = b.dataset.do;
        if (d === 'break' && !b.dataset.sure) {
            b.dataset.sure = '1';
            b.textContent = `정말 깰까? ${RULES.pact.truce}초 뒤부터 싸울 수 있어`;
            return;
        }
        box.close();
        if (d === 'ask') {
            if (act('invite', q))
                say(`${p.name}에 동맹을 제안했어`);
        }
        else if (d === 'help')
            help();
        else if (d === 'break')
            act('breakup', q);
        else if (d === 'join') {
            close();
            dragMode = false;
            joining = q;
        }
        refresh();
    });
}
/** 나에게 온 동맹 제안 */
function letter() {
    const o = S.offers?.find(x => x.to === ME);
    $('offer').hidden = !o || S.winner >= 0;
    if (!o)
        return;
    const p = S.players[o.from], full = pactBlock(S, o.from, ME);
    put('ofT', `<b><i style="background:${color(o.from)}"></i>${esc(p.name)}의 동맹 제안</b><small>땅 ${S.regions.filter(g => g.owner === o.from).length}곳 · ${Math.ceil(o.until - S.t)}초 남음${full ? ` · ${full}` : ''}</small>`);
    $('ofY').disabled = !!full;
}
/** 목록에서 고른 땅으로 간다. 내 도시면 건물 탭을 연다 */
function go2(i) { if (S.regions[i].owner === ME && S.regions[i].city) {
    tab = 'city';
    select(i);
    visit(i);
}
else {
    tab = 'army';
    select(i);
    centre(i, Math.max(K(), near(i)));
} }
// ── 오른쪽 목록의 건물 탭 ──
let mineTab = 'army', openTown = -1, townKey = '';
const chips = (i) => { const g = S.regions[i], l = Object.keys(g.b); return l.map(id => `<i style="background:${SITE[id]}">${label(id, g.b[id])}</i>`).join('') + (g.job ? `<i class="wip">${BUILDINGS[g.job.id].name} <span class="jT">${Math.ceil(g.job.left)}초</span></i>` : '') + (g.queue?.length ? `<i class="wait">예약 ${g.queue.length}</i>` : '') + (l.length || g.job ? '' : '아직 건물이 없어'); };
const spare = (i) => { const g = S.regions[i]; return Math.max(0, slots(S, i) - plannedSlots(g)); };
const towns = () => veil(townsAll);
function townsAll() {
    const own = citiesOf(S, ME).sort((a, b) => +(S.players[ME].capital === b) - +(S.players[ME].capital === a) || S.regions[b].pop - S.regions[a].pop), cap = cityCap(S, ME), on = mineTab === 'build';
    $('mine').classList.toggle('wide-list', on);
    $('armies').hidden = $('gens').hidden = on;
    $('towns').hidden = !on;
    put('mTabs', `<button data-mt="army" aria-pressed="${!on}">군대</button><button data-mt="build" data-k="L" aria-pressed="${on}">건물</button>`);
    if (!on) {
        townKey = '';
        return;
    }
    if (!own.includes(openTown))
        openTown = -1;
    const k = JSON.stringify([w.areas.map(a => a.list.filter(i => S.regions[i].owner === ME).length), openTown, cap, S.players[ME].era, own.map(i => [i, S.regions[i].b, S.regions[i].queue, S.regions[i].job?.id, S.regions[i].hold >= 1])]), el = $('towns');
    if (k !== townKey) {
        townKey = k;
        const top = el.scrollTop;
        el.innerHTML = `<p class="sum">도시 ${own.length}/${cap}</p>` + own.map(i => `<section class="town"><button data-c="${i}" aria-expanded="${openTown === i}"><b>${S.players[ME].capital === i ? '★ ' : ''}${R[i].name}</b><span class="${spare(i) ? 'free' : ''}">${spare(i) ? `빈칸 ${spare(i)}` : '꽉 참'}</span><span class="tags">${chips(i)}</span></button>${openTown === i ? `<div class="inner">${cityTab(i)}<div class="row"><button data-see="${i}">지도에서 보기</button></div></div>` : ''}</section>`).join('') + (own.length < cap ? `<p class="note">도시를 ${cap - own.length}개 더 세울 수 있어. 내 땅을 누르고 <b>도시로 키우기</b>를 눌러.</p>` : '') + areaList(false);
        el.scrollTop = top;
        el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const i = +b.dataset.c; openTown = openTown === i ? -1 : i; towns(); el.querySelector('[aria-expanded=true]')?.scrollIntoView({ block: 'nearest' }); });
        const inner = el.querySelector('.inner');
        if (inner)
            wire(inner, openTown, refresh);
        el.querySelectorAll('[data-see]').forEach(b => b.onclick = () => { if (small())
            $('mine').open = false; go2(+b.dataset.see); refresh(); });
    }
    // 숫자만 바뀌는 것들
    own.forEach((i, n) => { const j = S.regions[i].job, box = el.querySelectorAll('.town')[n]; if (j) {
        box.querySelectorAll('.jT').forEach(e => { e.textContent = `${Math.ceil(j.left)}초`; });
        const b = box.querySelector('.jB');
        if (b)
            b.style.width = `${100 - j.left / j.time * 100}%`;
    } });
    if (openTown >= 0)
        labels(el, openTown);
}
const dock = () => veil(dockAll);
function dockAll() {
    if (!S)
        return;
    const post = posts(w, S, ME), care = (i) => post.has(i) && (S.regions[i].hand ?? 0) <= S.t, gn = genBy(selGen);
    if (!gn)
        selGen = -1, placing = false;
    const g = S.regions, m = S.marches.find(q => q.id === selMarch && q.owner === ME);
    if (!m)
        selMarch = -1;
    const all = g.map((x, i) => ({ x, i })).filter(q => q.x.owner === ME && q.x.troops >= 1).sort((a, b) => b.x.troops - a.x.troops), mine = all.filter(q => !care(q.i));
    const goAll = S.marches.filter(q => q.owner === ME), warAll = S.battles.filter(q => q.by === ME), go = goAll.filter(q => q.gen === undefined), wars = warAll.filter(q => q.gen === undefined), hitBy = (i) => S.battles.some(q => q.region === i);
    const bt = S.battles.find(q => q.id === selBattle);
    if (!bt)
        selBattle = -1;
    put('mSum', `${men(all.reduce((n, q) => n + q.x.troops, 0) + goAll.reduce((n, q) => n + q.troops, 0) + warAll.reduce((n, q) => n + q.n, 0))}명`);
    put('gens', gens().map(q => {
        const land = [...post].filter(([, p]) => p === q).map(([i]) => i), n = land.filter(care).reduce((a, i) => a + S.regions[i].troops, 0) + goAll.filter(x => x.gen === q.id).reduce((a, x) => a + x.troops, 0) + warAll.filter(x => x.gen === q.id).reduce((a, x) => a + x.n, 0), f = S.battles.filter(x => x.gen === q.id && x.by === ME || post.get(x.region) === q).length;
        return `<button data-gen="${q.id}" style="--c:${GCOL[(q.id - 1) % 3]}" aria-pressed="${q.id === selGen}"><b>${q.name}</b><b>${men(n)}명</b><small>${q.at < 0 ? '보낼 땅을 정해 줘' : `${R[q.at].name} 일대 · ${q.order === 'push' ? '공격' : '수비'}${f ? ` · 전투 ${f}` : ''}`}</small></button>`;
    }).join(''));
    const warRow = (q) => `<button data-w="${q.id}" class="wr" aria-pressed="${q.id === selBattle}"><b>${R[q.region].name}</b><b>${men(q.n)}명</b><small>공격 전투 중 ${Math.ceil(battleLeft(w, S, q))}초</small></button>`;
    const armyRow = (q) => `<button data-a="${q.i}" aria-pressed="${sending && chosen().includes(q.i)}"><b>${R[q.i].name}</b><b>${men(q.x.troops)}명</b>${hitBy(q.i) ? '<small class="warn">공격받는 중</small>' : q.x.hold < 1 ? '<small>점령 중</small>' : q.x.cut ? '<small>고립됨</small>' : ''}</button>`;
    const goRow = (q) => `<button data-m="${q.id}" class="mv" aria-pressed="${q.id === selMarch}"><b>${R[q.to].name}</b><b>${men(q.troops)}명</b><small>${q.back ? '돌아가는 중' : S.regions[q.to].owner === ME ? '이동 중' : '공격하러 가는 중'}</small></button>`;
    const none = all.length ? '<p>직접 지휘하는 군단은 없어.</p>' : '<p>군단이 없어. 병영에서 나오는 중이야.</p>';
    if (S.tut !== undefined)
        put('armies', wars.map(warRow).join('') + mine.map(armyRow).join('') + go.map(goRow).join('') || none);
    else {
        const F = fronts(w, S, ME), hit = go, rest = mine.filter(q => !F.of.has(q.i) && q.x.hold >= 1), taking = mine.filter(q => !F.of.has(q.i) && q.x.hold < 1), sum = (l) => l.reduce((n, q) => n + q.x.troops, 0);
        if (openFront === -2 ? !rest.length : openFront > -3 && !F.list.some(f => f.who === openFront))
            openFront = -3;
        const at0 = S.players[ME].rallyFront, spareN = sum(rest);
        const orders = (who) => `<div class="ord"><span>${spareN >= 1 ? `후방 ${short(spareN)}명 여기로 보내기` : '후방에 보낼 병력이 없어'}</span>${spareN >= 1 ? `<div>${[25, 50, 75, 100].map(q => `<button data-ga="${who}" data-sh="${q}">${q}%</button>`).join('')}</div>` : ''}<button data-rf="${who}" aria-pressed="${at0 === who}">${at0 === who ? '새 병력 집결 해제' : '새 병력 여기로 모으기'}</button></div>`;
        const row = (f) => {
            const me = f.mine + f.coming, st = f.who < 0 ? '' : f.lands.some(hitBy) ? ['warn', '교전 중'] : me < f.foe * .8 ? ['warn', '위험'] : me > f.foe * 1.3 ? ['good', '우세'] : ['', '비등'], open = f.who === openFront;
            return `<button data-fr="${f.who}" class="fr" aria-expanded="${open}"><b><i style="background:${color(f.who)}"></i>${f.who < 0 ? '빈 땅 쪽' : `${esc(S.players[f.who].name)} 전선`}</b><b>${f.lands.length}곳</b><small>나 ${short(me)}${f.who < 0 ? '명' : ` : 적 ${short(f.foe)}`}${st ? ` <em class="${st[0]}">${st[1]}</em>` : ''}${at0 === f.who ? ' <em class="on">새 병력 집결</em>' : ''}</small></button>`
                + (open ? `<div class="in">${orders(f.who)}${mine.filter(q => F.of.get(q.i) === f).map(armyRow).join('')}</div>` : '');
        };
        // 같은 곳을 치는 전투와 부대는 한 줄로 합친다
        const goal = new Map();
        for (const q of wars)
            goal.set(q.region, { war: q, go: [] });
        for (const q of hit) {
            const k = q.back ? -q.id : q.to;
            if (!goal.has(k))
                goal.set(k, { go: [] });
            goal.get(k).go.push(q);
        }
        const hitRow = (q) => {
            if (q.war && !q.go.length)
                return warRow(q.war);
            if (!q.war && q.go.length === 1)
                return goRow(q.go[0]);
            const l = q.go.sort((a, b) => b.troops - a.troops), n = l.reduce((a, x) => a + x.troops, 0) + (q.war?.n ?? 0);
            return q.war ? `<button data-w="${q.war.id}" class="wr" aria-pressed="${q.war.id === selBattle}"><b>${R[q.war.region].name}</b><b>${men(n)}명</b><small>공격 전투 중 ${Math.ceil(battleLeft(w, S, q.war))}초 · 지원 ${short(n - q.war.n)}</small></button>` : `<button data-m="${l[0].id}" data-all="1" class="mv" aria-pressed="${l.some(x => x.id === selMarch)}"><b>${R[l[0].to].name}</b><b>${men(n)}명</b><small>${S.regions[l[0].to].owner === ME ? '이동 중' : '공격하러 가는 중'} · ${l.length}부대</small></button>`;
        };
        put('armies', F.list.map(row).join('') + (rest.length ? `<button data-fr="-2" class="fr" aria-expanded="${openFront === -2}"><b>후방</b><b>${rest.length}곳</b><small>${short(sum(rest))}명이 전선 밖에 있어</small></button>${openFront === -2 ? `<div class="in">${rest.map(armyRow).join('')}</div>` : ''}` : '') + taking.map(armyRow).join('') + [...goal.values()].map(hitRow).join('') || none);
    }
    put('dHint', aim && moved > 6 ? `<b>${aimText}</b>` : bt ? `<b>${R[bt.region].name} 전투 중</b> ${num(bt.n)}명 대 ${num(guards(S, bt.region))} · 약 ${Math.ceil(battleLeft(w, S, bt))}초<br>${bt.by === ME ? '내' : esc(S.players[bt.by].name) + ' 공격'} 승률 ${Math.round(battleOdds(w, S, bt) * 100)}%` : m ? (m.back ? `${ro(R[m.to].name)} 돌아가는 중` : `${ro(R[m.to].name)} 가는 중인 ${num(together ? S.marches.filter(q => q.owner === ME && q.to === m.to && !q.back && !q.air).reduce((n, q) => n + q.troops, 0) : m.troops)}명`) : gn ? placing ? `<b>${gn.name} 장군</b> 맡길 <b>내 땅</b>을 눌러줘. 거기서 ${RULES.genReach}칸 안을 맡아` : `<b>${gn.name}</b> ${GENERALS[gn.kind].name} · ${R[gn.at].name} 일대 ${[...post.values()].filter(q => q === gn).length}곳<br>${GENERALS[gn.kind].text}` : lasso ? '데려갈 군단들을 <b>빙 둘러</b> 그려줘' : sending && group.length > 1 ? `<b>군단 ${group.length}개 ${num(total(group))}명</b> 목적지를 눌러줘. 초록은 이동, 빨강은 공격` : sending ? `<b>${R[sel].name} ${num(quick(sel))}명</b> 목적지를 눌러줘. 초록은 이동, 빨강은 공격` : airAim ? `<b>${R[airAim.from].name} 공항</b> ${airAim.kind === 'missile' ? `미사일을 쏠 땅을 눌러줘. ${costText(RULES.air.cost)}` : `${num(liftN())}명을 내릴 땅을 눌러줘. 한 번에 ${RULES.air.lift}명까지`}` : pickRally ? '집결지로 쓸 <b>내 땅</b>을 지도에서 눌러줘' : dragMode && !dragged ? '군단을 끌어서 목적지에 놓거나, 군단을 누르고 목적지를 눌러줘' : '');
    if (joining >= 0)
        put('dHint', `<b>${jo(esc(S.players[joining].name), '과', '와')}</b> 같이 칠 땅을 눌러줘`);
    $('dHint').hidden = !$('dHint').innerHTML;
    $('dBack').hidden = bt ? bt.by !== ME : !m || !!m.back;
    put('dBack', bt ? '후퇴' : '회군');
    $('gBar').hidden = !gn || placing;
    if (gn) {
        $('gHold').setAttribute('aria-pressed', String(gn.order === 'hold'));
        $('gPush').setAttribute('aria-pressed', String(gn.order === 'push'));
    }
    $('dStop').hidden = !lasso && joining < 0 && !gn && !bt && !m && !sending && !pickRally && !airAim;
    $('ratio').hidden = !!gn || !!bt || !!m || pickRally || !(dragMode || sending || airAim?.kind === 'lift');
    $('bDrag').hidden = lasso || joining >= 0 || !!gn || !!bt || !!m || pickRally || !!airAim || (sending && !dragMode);
    $('dock').classList.toggle('bare', !(joining >= 0 || gn || bt || m || airAim || pickRally || dragMode || sending || lasso));
    $('bLasso').hidden = S.tut !== undefined && S.tut < BUNDLE || joining >= 0 || !!gn || !!bt || !!m || pickRally || !!airAim || lasso;
    put('bLasso', group.length ? '더 묶기' : '묶기');
    put('bDrag', dragMode ? '공격모드 끄기' : '공격모드');
    $('bDrag').setAttribute('aria-pressed', String(dragMode));
    document.querySelectorAll('#ratio button').forEach(b => b.setAttribute('aria-pressed', String(!fixed && +b.dataset.q === ratio)));
}
const sign = (n) => `${n >= 0 ? '+' : '−'}${Math.abs(Math.round(n))}`;
function refresh() {
    if (!S)
        return;
    const p = S.players[ME], t = totals(w, S, ME);
    put('res', Object.keys(RES).map(k => `<div><dt>${RES[k]}</dt><dd>${short(p.stock[k])}<small${t.net[k] < 0 ? ' class="warn"' : ''}>${sign(t.net[k])}</small></dd></div>`).join(''));
    put('hTroops', `${men(t.troops)}<small>/${men(t.limit)}</small>`);
    put('hLand', `${t.regions}<small>/${need()}</small>`);
    put('hTime', clock(S.t));
    const c = RULES.eraCost[p.era];
    $('bEra').hidden = !p.alive || c === undefined || p.stock.sci < c || S.winner >= 0;
    if (c !== undefined)
        put('bEra', `${ERAS[p.era + 1]} 시대로 발전`);
    $('bPol').hidden = !$('bEra').hidden || !p.alive || S.winner >= 0 || !p.cards?.length || p.stock.sci < policyCost(S, ME);
    put('bPol', '정책 고르기');
    $('bHire').hidden = !$('bEra').hidden || !$('bPol').hidden || S.winner >= 0 || !p.alive || gens().length >= genCap(S, ME);
    put('bHire', '장군 뽑기');
    const cn = S.players.map(q => ({ q, n: 0 }));
    for (const g of S.regions)
        if (g.owner >= 0)
            cn[g.owner].n++;
    cn.sort((a, b) => b.n - a.n);
    put('rankList', cn.filter(({ q }) => knows(q.id) && (q.alive || q.id === ME)).map(({ q, n }) => `<li class="${q.id === ME ? 'me ' : ''}${q.alive ? '' : 'dead'}"><i style="background:${color(q.id)}"></i><span>${esc(q.name)} <small>${S.net && q.kind === 'human' ? (q.sub ? '자리 비움 ' : '사람 ') : ''}${q.kind === 'minor' ? '소국' : ERAS[q.era]}</small>${q.id !== ME && relation(q.id) ? ` <em class="${allied(S, ME, q.id) ? '' : 'off'}">${relation(q.id)}</em>` : ''}</span><span>${n}</span></li>`).join(''));
    const hiddenN = cn.filter(({ q }) => q.alive && !knows(q.id)).length, gone = cn.filter(({ q }) => !q.alive && q.id !== ME).length;
    put('rankTip', S.duel ? '' : `${hiddenN ? `아직 못 만난 나라 ${hiddenN}곳<br>` : ''}${gone ? `멸망한 나라 ${gone}곳<br>` : ''}동맹은 상대 땅을 눌러서 신청해`);
    panel();
    dock();
    towns();
    letter();
    tips();
    coach();
    put('bPause', speed ? '정지' : '계속');
    $('bPause').classList.toggle('go', !speed);
}
/** 고른 정책 목록 */
const taken = (q) => { const l = S.players[q].policies ?? []; return l.length ? `<ul class="pols">${l.map(id => `<li><b>${POLICIES[id].name}</b> ${POLICIES[id].good}, ${POLICIES[id].bad}</li>`).join('')}</ul>` : ''; };
/** 정책 카드 세 장. 지식이 모자라면 미리 보기만 된다 */
let polKey = '';
function policies() {
    if (!S || S.duel || !S.players[ME].alive || S.winner >= 0)
        return;
    const p = S.players[ME];
    if (!p.cards?.length) {
        say(p.era < 1 ? '정책은 중세 시대부터 고를 수 있어' : '정책을 다 골랐어');
        return;
    }
    polKey = '';
    polView();
    if (!modal('polBox').open)
        modal('polBox').showModal();
}
function polView() {
    if (!S)
        return;
    const p = S.players[ME], c = policyCost(S, ME), ok = p.stock.sci >= c, k = [p.cards, ok, ok ? 0 : Math.floor(p.stock.sci)].join();
    if (k === polKey)
        return;
    polKey = k;
    put('poT', `하나를 고르면 이번 판 내내 가. 지식 <b>${num(c)}</b> 필요${ok ? '' : `, 지금 ${num(p.stock.sci)}`}${p.era < 2 ? `<br><small>산업 시대 발전에도 지식 ${RULES.eraCost[1]}이 들어. 무엇을 먼저 할지 네가 정해.</small>` : ''}`);
    put('poL', (p.cards ?? []).map(id => `<button data-po="${id}"${ok ? '' : ' disabled'}><b>${POLICIES[id].name}</b><span class="up">${POLICIES[id].good}</span><span class="dn">${POLICIES[id].bad}</span></button>`).join(''));
    put('poH', p.policies?.length ? `<h3>고른 정책</h3>${taken(ME)}` : '');
    $('poL').querySelectorAll('[data-po]').forEach(b => b.onclick = () => { if (S && act('policy', b.dataset.po)) {
        modal('polBox').close();
        refresh();
    } });
}
const realm = () => veil(realmAll);
function realmAll() {
    if (!S)
        return;
    const p = S.players[ME], t = totals(w, S, ME), use = { food: t.foodUse }, c = RULES.eraCost[p.era];
    const own = citiesOf(S, ME).sort((a, b) => +(p.capital === b) - +(p.capital === a) || S.regions[b].pop - S.regions[a].pop), cap = cityCap(S, ME);
    let h = `<h3>내 도시 ${own.length}/${cap}</h3>${own.map(i => { const g = S.regions[i], n = slots(S, i), l = Object.keys(g.b), left = Math.max(0, n - filled(g) - (g.job && !g.b[g.job.id] && !BUILDINGS[g.job.id].free ? 1 : 0)); return `<section class="town"><button data-c="${i}" aria-expanded="${openCity === i}"><b>${p.capital === i ? '★ ' : ''}${R[i].name}</b><span class="${left ? 'free' : ''}">${left ? `빈칸 ${left}` : '꽉 참'}</span><span class="tags">${l.map(id => `<i style="background:${SITE[id]}">${label(id, g.b[id])}</i>`).join('')}${g.job ? `<i class="wip">${BUILDINGS[g.job.id].name} ${Math.ceil(g.job.left)}초</i>` : ''}${l.length || g.job ? '' : '아직 건물이 없어'}</span></button>${openCity === i ? `<div class="inner">${cityTab(i)}<div class="row"><button data-see="${i}">지도에서 보기</button></div></div>` : ''}</section>`; }).join('')}${own.length < cap ? `<p>도시를 ${cap - own.length}개 더 세울 수 있어. 다음 도시는 금 ${foundCost(S, ME)}. 지도에서 내 땅을 누르고 <b>도시로 키우기</b>를 눌러.</p>` : `<p>도시 한도가 찼어. 땅을 ${cityNext(S, ME)}곳 더 차지하면 하나 늘어나.</p>`}<p>일반 땅 ${t.regions - own.length}곳은 자원과 병력을 알아서 보태고 있어.</p>`;
    h += `<table><tr><th>자원</th><th>보유</th><th>생산</th><th>소비</th></tr>${Object.keys(RES).map(k => `<tr><td>${RES[k]}</td><td>${num(p.stock[k])}</td><td>+${Math.round(t.make[k])}</td><td>${use[k] ? '−' + Math.round(use[k]) : '0'}</td></tr>`).join('')}</table>`;
    h += `<h3>${ERAS[p.era]} 시대</h3>${c === undefined ? '<p>지금 버전의 마지막 시대야.</p>' : `<p>${ERAS[p.era + 1]}까지 지식 ${num(Math.min(c, p.stock.sci))}/${c}. 발전하면 전투력 +10%, 건물 최고 레벨 +1, 도시 한도 +${RULES.cities[p.era + 1] - RULES.cities[p.era]}개.</p><div class="bar"><i style="width:${Math.min(100, p.stock.sci / c * 100)}%"></i></div>`}`;
    if (!S.duel)
        h += `<h3>정책 ${p.policies?.length ?? 0}/${RULES.policy.max}</h3>${taken(ME)}${p.cards?.length ? `<p>다음 정책까지 지식 ${num(Math.min(policyCost(S, ME), p.stock.sci))}/${num(policyCost(S, ME))}</p><div class="bar"><i style="width:${Math.min(100, p.stock.sci / policyCost(S, ME) * 100)}%"></i></div><div class="row"><button id="rPol">카드 보기</button></div>` : p.era < 1 ? '<p>중세 시대가 되면 지식으로 정책을 고를 수 있어.</p>' : ''}`;
    const live = muster(w, S, ME, t), all = [...live.rate].sort((a, b) => b[1] - a[1]);
    h += `<h3>병력 생산</h3><p>${live.stop ? `<b class="warn">${live.stop}.</b> 인구를 늘리거나 땅을 넓히면 다시 나와.` : `분당 <b>${num(live.men)}명</b>: ${all.map(([i, n]) => `${R[i].name} ${Math.round(n)}`).join(', ')}`}</p><p>병력 ${num(t.troops)} / 한도 ${num(t.limit)}명. 한도는 기본 ${RULES.armyBase}명에 인구의 ${RULES.armyPerPop * 100}%, 관청마다 ${RULES.hallMen}명씩 더해져. 땅 하나마다 병영 생산이 ${RULES.landMen * 100}%씩 늘어.</p>
    <p>${p.rallyFront !== undefined ? `새 병력이 <b>${p.rallyFront < 0 ? '빈 땅 쪽' : `${esc(S.players[p.rallyFront].name)} 전선`}</b>으로 가.` : p.rally >= 0 ? `새 병력이 <b>${R[p.rally].name}</b>에 모여.` : '집결지가 없어서 새 병력이 각 땅에 남아.'}</p><div class="row"><button id="rlP">집결지 고르기</button>${p.rally >= 0 || p.rallyFront !== undefined ? '<button id="rlX">집결지 해제</button>' : ''}</div>`;
    const ar = S.regions.map((g, i) => ({ g, i })).filter(x => x.g.owner === ME && x.g.troops >= 1).sort((a, b) => b.g.troops - a.g.troops);
    h += `<h3>군단 ${ar.length}개</h3><div class="row list">${ar.map(x => `<button data-go="${x.i}">${R[x.i].name} ${short(x.g.troops)}${x.g.cut ? ' (고립)' : ''}</button>`).join('') || '<p>서 있는 군단이 없어.</p>'}</div>`;
    h += areaList(true);
    h += `<h3>특산물</h3><p>${R.map((d, i) => ({ x: SPECIALS[d.id], d, mine: S.regions[i].owner === ME && S.regions[i].hold >= 1 })).filter(o => o.x).map(o => o.mine ? `<b>${o.x.name}(${o.d.name}) 보유</b>` : `${o.x.name}(${o.d.name})`).join(', ')}</p>`;
    $('realmBody').innerHTML = h;
    $('realmBody').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const i = +b.dataset.c, top = $('realm').scrollTop; openCity = openCity === i ? -1 : i; realm(); $('realm').scrollTop = top; });
    if (document.getElementById('rPol'))
        $('rPol').onclick = () => { $('realm').close(); policies(); };
    const inner = $('realmBody').querySelector('.inner');
    if (inner)
        wire(inner, openCity, () => { const top = $('realm').scrollTop; realm(); $('realm').scrollTop = top; });
    $('realmBody').querySelectorAll('[data-see]').forEach(b => b.onclick = () => { $('realm').close(); go2(+b.dataset.see); refresh(); });
    $('rlP').onclick = () => { $('realm').close(); close(); dragMode = false; pickRally = true; refresh(); };
    if (p.rally >= 0 || p.rallyFront !== undefined)
        $('rlX').onclick = () => { act('rally', -1); realm(); };
    $('realmBody').querySelectorAll('[data-go]').forEach(b => b.onclick = () => { $('realm').close(); tab = 'army'; select(+b.dataset.go); centre(sel); });
}
function say(txt, cls = '') { const p = document.createElement('p'); p.textContent = txt; p.className = cls; $('log').append(p); while ($('log').children.length > 5)
    $('log').firstChild.remove(); setTimeout(() => p.remove(), 6500); }
function news(e) {
    const nm = (i) => i < 0 ? '중립' : knows(i) ? S.players[i].name : '모르는 나라', mine = e.by === ME || e.vs === ME, seen0 = mine || !hid(e.region), r = R[e.region].name;
    if (e.type === 'area') {
        const a = w.areas[e.a], n = areaMen(w, e.a);
        if (e.by === ME)
            say(e.b ? `${a.name} 통일! 병력이 분당 +${n}명 더 나와` : `${a.name} 보너스를 잃었어`, e.b ? 'g' : 'b');
        else if (e.b && knows(e.by))
            say(`${jo(nm(e.by), '이', '가')} ${jo(a.name, '을', '를')} 통일했어`);
        return;
    }
    if ((e.type === 'era' || e.type === 'policy' || e.type === 'pact') && !knows(e.by) && !(e.type === 'pact' && knows(e.vs)))
        return;
    if ((e.type === 'win' || e.type === 'fail') && seen0)
        fx.push({ r: e.region, t: performance.now(), c: e.type === 'win' ? '#ffd23f' : '#fff' });
    if (e.type === 'pact') {
        if (e.by === ME || e.vs === ME)
            say(`${jo(S.players[e.by === ME ? e.vs : e.by].name, '과', '와')} 동맹을 맺었어!`, 'g');
        else
            say(`${nm(e.by)}, ${nm(e.vs)} 동맹`);
        return;
    }
    if (e.type === 'break') {
        if (e.by === ME)
            say(`${jo(nm(e.vs), '과', '와')} 동맹을 깼어. ${RULES.pact.truce}초 뒤부터 싸울 수 있어`);
        else if (e.vs === ME)
            say(`${jo(nm(e.by), '이', '가')} 동맹을 깼어! ${RULES.pact.truce}초 뒤부터 공격할 수 있으니 조심해`, 'b');
        return;
    }
    if (e.type === 'offer') {
        if (e.a && e.vs === ME)
            say(`${jo(nm(e.by), '이', '가')} 동맹을 거절했어`, 'b');
        return;
    }
    if (e.type === 'sos') {
        if (e.vs === ME) {
            say(e.a ? `${nm(e.by)}: ${jo(r, '을', '를')} 같이 치자!` : `${nm(e.by)}: ${r} 도와줘!`, 'b');
            fx.push({ r: e.region, t: performance.now(), c: '#ffd23f' });
        }
        return;
    }
    if (e.type === 'aid') {
        if (e.vs === ME)
            say(`${r}에 ${nm(e.by)} 지원군 ${num(e.a)}명 도착`, 'g');
        else if (e.by === ME)
            say(`${r}에 지원군 ${num(e.a)}명 도착`);
        return;
    }
    if (e.type === 'launch') {
        if (e.vs === ME)
            say(`${nm(e.by)} 미사일이 ${ro(r)} 날아오는 중!`, 'b');
        return;
    }
    if (e.type === 'drop') {
        if (e.vs === ME)
            say(`${nm(e.by)} 수송기가 ${r}에 접근 중!`, 'b');
        return;
    }
    if (e.type === 'blast') {
        const d = R[e.region];
        if (seen0)
            booms.push({ x: d.x, y: d.y, h: 0, t: performance.now(), big: true });
        if (e.by === ME)
            say(`${r} 명중! 방어 −${num(e.a)}, 병력 −${num(e.b)}`, 'g');
        else if (e.vs === ME)
            say(`${r} 피격! 방어 −${num(e.a)}, 병력 −${num(e.b)}`, 'b');
        return;
    }
    if (e.type === 'shot') {
        if (seen0)
            booms.push({ x: e.x, y: e.y, h: shotH(160, e.h), t: performance.now(), big: false, from: e.region });
        if (e.by === ME)
            say(`${r} 사드가 ${nm(e.vs)}의 공격을 요격했어!`, 'g');
        else if (e.vs === ME)
            say(`${nm(e.by)} 사드에 막혔어`, 'b');
        return;
    }
    const boss = e.gen !== undefined && e.by === ME ? genBy(e.gen)?.name : undefined;
    if (e.type === 'siege') {
        if (boss || e.vs === ME && posts(w, S, ME).has(e.region) && S.players[ME].capital !== e.region)
            return;
        if (e.vs === ME)
            say(`${nm(e.by)} ${num(e.a)}명이 ${r} 공격!`, 'b');
        else if (e.by === ME)
            say(`${r} 전투 시작`);
        return;
    }
    if (e.type === 'win' && e.by === ME)
        say(`${boss ? `${boss} 장군, ` : ''}${r} 점령! ${num(e.left)}명 입성${e.city === 'kept' ? '. 도시를 건물째 얻었어' : e.city === 'lost' ? '. 도시 한도가 차서 일반 땅이 됐어' : ''}`, 'g');
    else if (e.type === 'win' && e.vs === ME)
        say(`${r} 구역을 ${nm(e.by)}에 빼앗겼어`, 'b');
    else if (e.type === 'fail' && boss)
        return;
    else if (e.type === 'fail' && e.vs === ME && posts(w, S, ME).has(e.region))
        return;
    else if (e.type === 'fail' && e.by === ME)
        say(`${r} 공격 실패. 남은 방어 ${num(e.left)}`, 'b');
    else if (e.type === 'fail' && e.vs === ME)
        say(`${r} 방어 성공! ${nm(e.by)} 격퇴`, 'g');
    else if (e.type === 'policy') {
        const o = Object.values(POLICIES)[e.a];
        if (e.by === ME)
            say(`${o.name} 채택! ${o.good}`, 'g');
        else if (S.players[e.by].kind === 'human')
            say(`${nm(e.by)}, ${o.name} 정책 채택`);
    }
    else if (e.type === 'era')
        say(e.by === ME ? `${ERAS[e.a]} 시대 개막! 전투력 +10%, 도시 한도 ${cityCap(S, ME)}개` : `${nm(e.by)}, ${ERAS[e.a]} 시대 진입`, e.by === ME ? 'g' : '');
    else if (e.type === 'built' && e.by === ME)
        say(`${r} ${label(Object.keys(BUILDINGS)[e.a], e.b)} 완공`);
    else if (e.type === 'dead') {
        say(knows(e.vs) ? `${nm(e.vs)} 멸망` : '못 만난 나라 하나가 멸망했어');
        if (e.vs === ME)
            finish('나라가 멸망했어', `${clock(S.t)} 동안 버텼어. 최대한 초반에 산이나 숲을 끼고 시작해 봐.`);
    }
    else if (e.type === 'end') {
        if (e.by === ME)
            finish(map.rad ? '세계 정복!' : '동아시아 통일!', `${clock(S.t)} 만에 ${e.a}구역을 차지했어. 점령 ${S.players[ME].taken}번, 상실 ${S.players[ME].lost}번.`);
        else if (!ended)
            finish(`${nm(e.by)}의 승리`, `${clock(S.t)}에 ${e.a}구역을 차지했어.`);
        else
            say(`${nm(e.by)} 승리`);
    }
}
function finish(t, p) {
    if (S.tut !== undefined) {
        const won = S.players[ME].alive;
        if (won)
            try {
                localStorage.setItem(TUT, '1');
            }
            catch { /* 저장이 막힌 환경 */ }
        t = won ? '튜토리얼 완료!' : '다시 해보자';
        p = won ? `${clock(S.t)} 만에 한반도를 통일했어. 이제 싱글플레이에서 AI 나라들과 겨뤄 봐.` : '땅을 전부 빼앗겼어. 병력을 한 땅에 모아서 지키면 훨씬 쉬워.';
        $('coach').hidden = true;
    }
    put('eNew', S.tut === undefined ? '새 판 시작' : S.players[ME].alive ? '싱글플레이' : '튜토리얼 다시');
    ended = true;
    $('eNew').hidden = !!S.net;
    $('eT').textContent = t;
    $('eP').textContent = p;
    $('eWatch').hidden = S.winner >= 0;
    close();
    $('end').showModal();
    store();
}
// ── 저장 ──
const dump = () => S ? { s: S, speed, ended } : null;
function store() { if (S?.tut !== undefined)
    return; try {
    if (S?.net)
        return;
    if (S && S.winner < 0 && !ended)
        localStorage.setItem(SAVE, JSON.stringify(dump()));
    else if (S)
        localStorage.removeItem(SAVE);
}
catch { /* 저장이 막힌 환경 */ } }
const mapOf = (d) => d.s.map === 'earth' ? 'earth' : 'east';
const valid = (d) => d?.s?.v === 3 && d.s.regions?.length === (d.s.map === 'earth' ? 176 : 65);
let saved = null;
try {
    const d = JSON.parse(localStorage.getItem(SAVE) ?? 'null');
    if (valid(d))
        saved = d;
}
catch { /* 없음 */ }
function begin(d, home = true) {
    if (!d.s.net)
        ME = 0;
    tidy(d.s);
    d.s.battles ??= [];
    d.s.strikes ??= [];
    d.s.level ??= 1;
    d.s.pacts ??= [];
    d.s.truces ??= [];
    d.s.offers ??= [];
    joining = dipOf = openTown = -1;
    openFront = -3;
    for (const p of d.s.players) {
        delete p.front;
        delete p.pins;
    }
    seeKey = '';
    mineTab = 'army';
    townKey = '';
    d.s.players[ME].generals = (d.s.players[ME].generals ?? []).slice(0, RULES.generals); // 장군이 셋이던 저장 파일은 첫 장군만 남긴다
    if (d.s.players[ME].generals.length)
        d.s.players[ME].offer = undefined;
    for (const m of [...d.s.marches, ...d.s.battles])
        if (m.gen !== undefined && m.gen > RULES.generals)
            m.gen = undefined;
    for (const g of d.s.regions) {
        g.fresh ??= 0;
        if (g.owner === ME)
            g.focus = 'none';
    }
    d.s.players[ME].newFocus = 'none'; // 건설은 항상 직접
    pickRally = false;
    S = d.s;
    document.body.classList.toggle('net', !!S.net);
    w = S.tut !== undefined ? tutorialWorld(map) : whole;
    document.body.classList.toggle('tut', S.tut !== undefined);
    reach = null;
    ended = d.ended;
    speed = d.speed ? 1 : 0; // 배속이 있던 저장 파일도 보통 속도로
    levels();
    seen = S.events.at(-1);
    acc = 0;
    $('start').hidden = $('title').hidden = true;
    $('top').hidden = $('rank').hidden = $('mine').hidden = $('zHome').hidden = $('dock').hidden = false;
    $('rank').open = !small();
    if (home)
        centre(S.players[ME].capital, near(S.players[ME].capital));
    close();
    refresh();
}
/** 시작 화면으로 */
function setup() {
    if (net) {
        net.leave();
        net = null;
    }
    ME = 0;
    $('lobby').hidden = $('netBar').hidden = true;
    document.body.classList.remove('net');
    S = null;
    w = whole;
    document.body.classList.remove('tut');
    $('coach').hidden = true;
    ended = false;
    dragMode = false;
    pick = -1;
    close();
    document.querySelectorAll('dialog').forEach(d => d.close());
    document.body.classList.remove('open');
    $('title').hidden = false;
    $('start').hidden = true;
    $('top').hidden = $('rank').hidden = $('mine').hidden = $('zHome').hidden = $('bEra').hidden = $('bPol').hidden = $('tip').hidden = $('offer').hidden = $('bHire').hidden = $('dock').hidden = true;
    $('bTut').classList.toggle('go', !learned() && !saved);
    $('bStart').classList.toggle('go', learned() || !!saved);
    $('bCont').hidden = !saved;
    if (saved) {
        const q = saved.s;
        put('bCont', `이어하기 <small>${esc(q.players[ME].name)} · ${clock(q.t)} · ${q.map === 'earth' ? '세계 ' : ''}${q.regions.filter(g => g.owner === ME).length}구역</small>`);
    }
    $('log').textContent = '';
    fit();
}
// ── 튜토리얼 ──
const TUT = 'civ-tutorial';
let shown = -1, bundled = false;
const learned = () => { try {
    return !!localStorage.getItem(TUT);
}
catch {
    return false;
} };
const step0 = () => S?.tut === undefined || ended ? undefined : STEPS[S.tut];
/** 지금 단계에서 가리킬 땅. 없으면 -1 */
function guide() { const id = step0()?.region; return id ? R.findIndex(d => d.id === id) : -1; }
async function tutorial() { if (!await swap('east'))
    return; looked = false; shown = -1; begin({ s: newTutorial(tutorialWorld(map)), speed: 1, ended: false }, false); const c = R[S.players[ME].capital]; look(c.x + 3, c.y + 9, small() ? 3.6 : 4.6, W * (small() ? .4 : .5), H * .54, false); looked = false; }
function coach() {
    let st = step0();
    $('coach').hidden = !st;
    if (!st)
        return;
    const of = (id) => S.regions[R.findIndex(d => d.id === id)];
    if (shown === S.tut && st.done(S, of, { attack: dragMode, looked, bundled })) {
        S.tut++;
        st = step0();
    }
    if (shown !== S.tut) {
        shown = S.tut;
        bundled = false;
        st.enter?.(S);
        put('cBody', `<small>튜토리얼 ${shown + 1}/${STEPS.length}</small><b>${st.title}</b><p>${st.text}</p>`);
        $('cNext').hidden = !st.next;
        dirty = true;
    }
    const want = (st.hint ?? []).map(q => document.querySelector(q)).find(e => e && e.offsetParent) ?? null;
    document.querySelectorAll('.glow').forEach(e => { if (e !== want)
        e.classList.remove('glow'); });
    if (want && !want.classList.contains('glow')) {
        want.classList.add('glow');
        if ($('panel').contains(want))
            want.scrollIntoView({ block: 'center' });
    }
}
// ── 처음 마주칠 때 한 번만 뜨는 도움말 ──
const TIPKEY = 'civ-tips';
let tipOn = true, told = new Set(), tip = null, tipAt = 0;
try {
    const v = JSON.parse(localStorage.getItem(TIPKEY) ?? 'null');
    if (v) {
        tipOn = v.on !== false;
        told = new Set(v.told ?? []);
    }
}
catch { /* 저장이 막힌 환경 */ }
const keepTips = () => { try {
    localStorage.setItem(TIPKEY, JSON.stringify({ on: tipOn, told: [...told] }));
}
catch { /* 저장이 막힌 환경 */ } };
function tips() {
    const now = performance.now(), ok = !!S && S.tut === undefined && !ended && S.winner < 0 && S.players[ME].alive && tipOn;
    if (!ok) {
        tip = null;
        $('tip').hidden = true;
        return;
    }
    const look = { w, s: S, seen: (i) => !hid(i), learned: learned(), me: ME };
    // 하나를 닫은 뒤 25초는 쉬고, 뭔가 고르거나 끄는 중엔 새로 띄우지 않는다
    if (!tip && now - tipAt > 25000 && S.t > 5 && speed && sel < 0 && !aim && !lasso && !trace && !sending && !airAim) {
        tip = TIPS.find(t => !told.has(t.id) && t.when(look)) ?? null;
        if (tip) {
            put('tT', tip.title);
            put('tP', tip.text);
        }
    }
    $('tip').hidden = !tip || !$('offer').hidden;
    if (tip)
        $('tSee').hidden = !tip.at || tip.at(look) < 0;
}
function tipDone() { if (tip) {
    told.add(tip.id);
    keepTips();
} tip = null; tipAt = performance.now(); $('tip').hidden = true; }
$('tOk').onclick = tipDone;
$('tSee').onclick = () => { if (!S || !tip?.at)
    return; const i = tip.at({ w, s: S, seen: j => !hid(j), learned: learned(), me: ME }), city = tip.id === 'port'; tipDone(); if (i < 0)
    return; dragMode = false; close(); if (city)
    tab = 'city'; select(i); if (city)
    visit(i);
else
    centre(i, Math.max(K(), near(i))); refresh(); };
/** 메뉴의 도움말 켜고 끄기. 다시 켜면 처음부터 알려 준다 */
const tipMenu = () => { const e = $('mTips'); e.innerHTML = `<span>도움말</span><div class="row">${[true, false].map(v => `<button data-tip="${+v}" aria-pressed="${v === tipOn}">${v ? '켜기' : '끄기'}</button>`).join('')}</div><small>${tipOn ? '새로운 걸 처음 만나면 한 번씩 알려 줘' : '안 뜨게 해 뒀어. 다시 켜면 처음부터 알려 줘'}</small>`; e.querySelectorAll('[data-tip]').forEach(b => b.onclick = () => { const v = b.dataset.tip === '1'; if (v === tipOn)
    return; tipOn = v; if (v) {
    told.clear();
    tipAt = 0;
} keepTips(); tipMenu(); tips(); }); };
$('cNext').onclick = () => { looked = true; coach(); };
/** 시작할 땅을 고르는 화면으로 */
function choosing() { $('title').hidden = true; $('start').hidden = false; levels(); maps(); pick = -1; $('bGo').disabled = true; put('pick', '지도에서 시작할 구역을 눌러줘.' + (saved ? '<br>새로 건국하면 저장된 판은 지워져.' : '')); fit(); }
function leave(keep) { if (S?.tut !== undefined || S?.net) {
    setup();
    return;
} if (keep && S && S.winner < 0 && !ended) {
    store();
    saved = structuredClone(dump());
}
else {
    saved = null;
    try {
        localStorage.removeItem(SAVE);
    }
    catch { /* 저장이 막힌 환경 */ }
} setup(); }
// ── 시작 화면 ──
function choose(r) {
    const d = R[r];
    pick = r;
    dirty = true;
    $('bGo').disabled = w.adj[r].length < 1;
    const n = w.adj[r].length;
    put('pick', `<b>${d.name}</b> · ${TERRAIN[d.terrain]}(${d.terrain === 'plain' ? '식량' : d.terrain === 'forest' ? '목재' : '철'} 많음)${SPECIALS[d.id] ? ` · 특산물 ${SPECIALS[d.id].name}` : ''}<br> 맞닿은 구역 ${n}곳. ${n <= 2 ? '지키기 쉽지만 뻗을 길이 좁아.' : n >= 6 ? '뻗을 곳이 많지만 사방에서 공격받아.' : '공격과 수비가 무난해.'}`);
}
$('bRand').onclick = () => { const o = R.map((_, i) => i).filter(i => w.adj[i].length > 2); choose(o[Math.floor(Math.random() * o.length)]); };
$('bGo').onclick = () => { begin({ s: newGame(w, pick, $('nm').value.trim() || '새벽국', Math.floor(Math.random() * 2 ** 31)), speed: 1, ended: false }); S.level = level; pick = -1; say('군단이 준비됐어. 공격모드를 켜고 옆 땅으로 끌어 봐'); if (genCap(S, ME))
    recruit(); };
/** 난이도 고르기. 시작 화면과 메뉴가 같이 쓴다 */
let level = 1;
try {
    const v = localStorage.getItem('civ-level');
    if (v !== null && LEVELS[+v])
        level = +v;
}
catch { /* 저장이 막힌 환경 */ }
function levels() { document.querySelectorAll('[data-lv]').forEach(e => { const now = S?.level ?? level; e.innerHTML = `<span>AI 난이도</span><div class="row">${LEVELS.map((l, i) => `<button data-l="${i}" aria-pressed="${i === now}">${l.name}</button>`).join('')}</div><small>${LEVELS[now].text.replace(/병력 생산은.*/, w.aiMen[now] === 1 ? '병력 생산은 너와 같아' : `병력 생산은 너의 ${Math.round(w.aiMen[now] * 100)}%`)}</small>`; e.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { level = +b.dataset.l; if (S)
    S.level = level; try {
    localStorage.setItem('civ-level', String(level));
}
catch { /* 저장이 막힌 환경 */ } levels(); }); }); }
$('bCont').onclick = async () => { const d = saved; if (d && await swap(mapOf(d)))
    begin({ ...d, speed: 0 }); };
/** 맵 고르기. 처음 고를 때만 지도를 내려받는다 */
const MAPS = [['east', '동아시아', '65구역에 나라 11개. 60%를 차지하면 이기는 짧은 판이야'], ['earth', '세계', '176구역에 나라 20개. 35%를 차지하면 이기는 긴 판이야']];
function maps(wait) {
    const now = wait ?? pack.id, e = $('maps');
    e.innerHTML = `<span>맵</span><div class="row">${MAPS.map(([id, n]) => `<button data-map="${id}" aria-pressed="${id === now}">${n}</button>`).join('')}</div><small>${wait ? '지도를 불러오는 중이야' : MAPS.find(m => m[0] === now)[2]}</small>`;
    e.querySelectorAll('[data-map]').forEach(b => b.onclick = async () => { const id = b.dataset.map; if (id === pack.id || wait)
        return; pick = -1; $('bGo').disabled = $('bRand').disabled = true; maps(id); const ok = await swap(id); levels(); if (ok)
        try {
            localStorage.setItem(MAPKEY, id);
        }
        catch { /* 저장이 막힌 환경 */ } $('bRand').disabled = false; if (!S) {
        choosing();
    } });
}
const modal = (id) => $(id);
$('bStart').onclick = choosing;
$('bTut').onclick = tutorial;
$('bBack').onclick = setup;
$('bHelp').onclick = () => modal('help').showModal();
$('ofY').onclick = () => { const o = S?.offers?.find(x => x.to === ME); if (S && o) {
    act('accept', o.from);
    o.until = 0;
} refresh(); };
$('ofN').onclick = () => { const o = S?.offers?.find(x => x.to === ME); if (S && o) {
    act('decline', o.from);
    o.until = 0;
    say(`${S.players[o.from].name}의 제안을 거절했어`);
} refresh(); };
$('dClose').onclick = () => modal('dipBox').close();
$('dipBox').addEventListener('close', () => { dipOf = -1; dirty = true; });
$('mTabs').onclick = e => { const b = e.target.closest('button'); if (b && S) {
    mineTab = b.dataset.mt;
    towns();
} };
$('bHire').onclick = recruit;
$('hNo').onclick = () => modal('hireBox').close();
$('gHold').onclick = () => { if (S)
    command(S, ME, selGen, 'hold'); refresh(); };
$('gPush').onclick = () => { if (S)
    command(S, ME, selGen, 'push'); refresh(); };
$('gMove').onclick = () => { placing = true; refresh(); };
$('gens').onpointerdown = e => { const b = e.target.closest('button'); pressed = b ? { ...b.dataset } : null; };
$('gens').onclick = e => { const d = e.target.closest('button')?.dataset ?? pressed; pressed = null; if (d?.gen && S) {
    if (selGen === +d.gen) {
        close();
        refresh();
    }
    else
        pickGen(+d.gen);
} };
const quals = () => { const e = $('mQual'); e.innerHTML = `<span>화질</span><div class="row">${[['auto', '자동'], ['high', '높음'], ['low', '낮음']].map(([q, n]) => `<button data-q2="${q}" aria-pressed="${q === quality}">${n}</button>`).join('')}</div><small>${quality === 'auto' ? `버벅이면 알아서 낮춰${low ? '. 지금은 낮춘 상태야' : ''}` : quality === 'high' ? '항상 가장 선명하게' : '항상 가장 가볍게. 렉이 있으면 이걸로'}</small>`; e.querySelectorAll('[data-q2]').forEach(b => b.onclick = () => { quality = b.dataset.q2; gap = 16; setLow(quality === 'low' ? 2 : 0); try {
    localStorage.setItem(QUAL, quality);
}
catch { /* 저장이 막힌 환경 */ } quals(); }); };
$('bMenu').onclick = () => { levels(); quals(); tipMenu(); $('mSure').hidden = true; modal('menu').showModal(); };
$('mGo').onclick = () => modal('menu').close();
$('mHelp').onclick = () => modal('help').showModal();
$('mQuitT').onclick = () => leave(false);
$('mSave').onclick = () => leave(true);
// ── 멀티플레이 ──
const MYID = 'civ-id', MYNAME = 'civ-name', ROOM = 'civ-room';
const stash = (k, v) => { try {
    if (v === undefined)
        return localStorage.getItem(k);
    localStorage.setItem(k, v);
}
catch { /* 저장이 막힌 환경 */ } return v ?? null; };
/** 끊겼다 돌아와도 같은 자리에 앉게 기기마다 하나씩 갖는 번호 */
const myId = (() => { let v = new URLSearchParams(location.search).get('as') ?? stash(MYID); if (!v) {
    v = Array.from(crypto.getRandomValues(new Uint8Array(9)), x => x.toString(36).padStart(2, '0')).join('');
    stash(MYID, v);
} return v; })();
const SITE_URL = 'https://kimseokjun.github.io/world-war/';
const lobbying = () => !!net && net.phase === 'lobby' && !$('lobby').hidden;
let joiningRoom = false;
/** 멀티 첫 화면: 방 만들기나 코드 입력 */
function hall(msg = '') {
    $('title').hidden = true;
    $('start').hidden = true;
    $('lobby').hidden = false;
    pick = -1;
    fit();
    // 클로드 안에서 연 화면은 바깥 서버에 붙을 수 없어서 되는 주소로 안내한다
    if (!/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname)) {
        $('lobby').innerHTML = `<h2>멀티플레이</h2><p>이 화면에서는 멀티 서버에 접속할 수 없어. 아래 주소로 열면 방을 만들 수 있어.</p><a class="go wide" id="nWeb" href="${SITE_URL}" target="_blank" rel="noopener">웹에서 열기</a><p class="note">안 열리면 이 주소를 브라우저에 넣어 줘<br><b style="user-select:all;-webkit-user-select:all;word-break:break-all">${SITE_URL}</b></p><button id="nBack" class="wide">처음으로</button>`;
        $('nBack').onclick = setup;
        return;
    }
    const code = new URLSearchParams(location.search).get('room') ?? stash(ROOM) ?? '';
    $('lobby').innerHTML = `<h2>멀티플레이</h2><label for="nNm">나라 이름</label><input id="nNm" maxlength="10" autocomplete="off" value="${esc(stash(MYNAME) ?? '새벽국')}"><button id="nMake" class="go wide">방 만들기</button><div class="or">또는</div><label for="nCode">방 코드</label><div class="row join"><input id="nCode" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4자리" value="${esc(code.replace(/\D/g, '').slice(0, 4))}"><button id="nJoin">입장</button></div><p class="note" id="nMsg" aria-live="polite">${esc(msg)}</p><button id="nBack" class="wide">처음으로</button>`;
    $('nMake').onclick = () => enter(null);
    $('nJoin').onclick = () => { const c = $('nCode').value.trim(); if (/^\d{4}$/.test(c))
        enter(c);
    else
        put('nMsg', '숫자 4자리를 입력해 줘'); };
    $('nBack').onclick = setup;
    $('nCode').onkeydown = e => { if (e.key === 'Enter')
        $('nJoin').click(); };
}
function enter(code, tries = 0) {
    if (joiningRoom && !tries)
        return;
    const name = ($('nNm')?.value.trim() || stash(MYNAME) || '새벽국').slice(0, 10);
    stash(MYNAME, name);
    joiningRoom = true;
    const c = code ?? String(1000 + Math.floor(Math.random() * 9000));
    put('nMsg', code ? '방을 찾는 중이야' : '방을 만드는 중이야');
    document.querySelectorAll('#nMake,#nJoin').forEach(b => b.disabled = true);
    net?.leave();
    net = new Net(myId, name, c, code ? null : { map: pack.id, level, seats: [] }, {
        create: l => { S = newMatch(whole, l.seats, Math.floor(Math.random() * 2 ** 31), l.level); },
        apply: ([p, k, a]) => {
            const q = S.players[p];
            if (!q)
                return;
            if (k === '~sub') {
                const off = !!a[0];
                if (!!q.sub === off)
                    return;
                q.sub = off;
                if (!off) {
                    q.newFocus = 'none';
                    for (const g of S.regions)
                        if (g.owner === p)
                            g.focus = 'none';
                }
                if (p !== ME)
                    say(off ? `${jo(q.name, '이', '가')} 자리를 비워서 AI가 맡았어` : `${jo(q.name, '이', '가')} 돌아왔어`);
                return;
            }
            if (!q.alive || S.winner >= 0 || !Object.hasOwn(CMD, k))
                return;
            try {
                CMD[k](S, p, ...a);
            }
            catch (e) {
                console.error('명령 실패', k, e);
            }
        },
        step: () => { if (S.winner >= 0)
            return; step(w, S, STEP); runAI(w, S, STEP); const fresh = S.events.slice(S.events.indexOf(seen) + 1); seen = S.events.at(-1); fresh.forEach(news); },
        // 기기마다 소수점 끝자리가 조금 다를 수 있어서 크게만 견준다
        hash: () => { let h = 2166136261; const put = (n) => { h = Math.imul(h ^ (n | 0), 16777619); }; for (const g of S.regions) {
            put(g.owner);
            put(Math.round(g.troops / 4));
            put(+g.city);
        } put(S.marches.length); put(S.battles.length); for (const p of S.players)
            put(Math.round(p.stock.gold / 20)); return h; },
        save: () => JSON.stringify(S, (k, v) => k === 'known' || k === 'met' ? undefined : v),
        load: arrive,
        absent: i => !!S?.players[i]?.sub, changed: () => { if (!S?.net)
            lobbyView();
        else
            netBar(); }, say: (t, bad) => say(t, bad ? 'b' : ''),
        closed: why => { net = null; joiningRoom = false; if (why === 'taken' && tries < 5) {
            enter(null, tries + 1);
            return;
        } const from = S?.net; if (from)
            setup(); hall(why === 'taken' ? '빈 방을 찾지 못했어. 다시 눌러 줘' : why.startsWith('서버에') && !/github\.io$|^localhost$/.test(location.hostname) ? '이 화면에선 멀티 서버에 연결할 수 없어. kimseokjun.github.io/world-war 에서 열어 줘' : why); },
    }, relay());
}
/** 시험할 때만 다른 중계 서버를 쓴다 */
const relay = () => location.hostname === 'localhost' ? new URLSearchParams(location.search).get('relay') ?? undefined : undefined;
/** 방장의 상태를 받아 게임을 시작하거나 맞춘다 */
async function arrive(json, l, seat) {
    const me = net, first = !S?.net || $('top').hidden, s = JSON.parse(json);
    joiningRoom = false;
    if (first) {
        S = null;
        if (!await swap(l.map === 'earth' ? 'earth' : 'east') || net !== me)
            return;
        ME = seat;
        $('lobby').hidden = true;
        begin({ s, speed: 1, ended: !s.players[seat].alive || s.winner >= 0 });
        stash(ROOM, net.code);
        say(s.t < 1 ? '시작! 공격모드를 켜고 옆 땅으로 끌어 봐' : '다시 들어왔어', 'g');
        return;
    }
    const old = S.players[ME];
    s.players[ME].known = old.known;
    s.players[ME].met = old.met;
    S = s;
    seen = s.events.at(-1);
    seeKey = '';
    key = townKey = '';
    reach = null;
    refresh();
}
function pickNet(r) { if (!net)
    return; const by = net.lobby.seats.findIndex(q => q.pick === r); if (by >= 0 && by !== net.seat) {
    put('nPick', `<b>${R[r].name}</b>는 ${esc(net.lobby.seats[by].name)}이 골랐어`.replace(/<\/b>는/, `</b>${jo(R[r].name, '은', '는')}`));
    return;
} pick = r; net.pick(r); dirty = true; }
let lobbyKey = '';
function lobbyView() {
    if (!net || net.phase !== 'lobby')
        return;
    const l = net.lobby, host = net.isHost;
    ME = Math.max(0, net.seat);
    dirty = true;
    $('title').hidden = $('start').hidden = true;
    $('lobby').hidden = false;
    joiningRoom = false;
    if (l.map !== pack.id) {
        void swap(l.map === 'earth' ? 'earth' : 'east').then(ok => { if (ok) {
            pick = -1;
            fit();
            lobbyView();
        } });
    }
    pick = l.seats[net.seat]?.pick ?? -1;
    const k = JSON.stringify([l, host, net.online, pack.id, net.code]);
    if (k === lobbyKey && $('nPick'))
        return;
    lobbyKey = k;
    const top = $('lobby').scrollTop, mine = pick >= 0 && R[pick];
    $('lobby').innerHTML = `<div class="code"><span>방 코드</span><b>${net.code}</b><button id="nCopy">초대 링크 복사</button></div><ul class="seats">${l.seats.map((s, i) => `<li><i style="background:${color(i)}"></i><b>${esc(s.name)}</b><span>${s.id === net.host ? '방장 · ' : ''}${i === net.seat ? '나 · ' : ''}${l.map === pack.id && s.pick >= 0 && R[s.pick] ? R[s.pick].name : '아무 데나'}</span></li>`).join('')}</ul><p class="note">${l.seats.length}/${SEATS}명. 남는 자리는 AI 나라가 채워.</p>
<div class="lv"><span>맵</span><div class="row">${MAPS.map(([id, n]) => `<button data-nm="${id}" aria-pressed="${id === l.map}"${host ? '' : ' disabled'}>${n}</button>`).join('')}</div></div><div class="lv"><span>AI 난이도</span><div class="row">${LEVELS.map((q, i) => `<button data-nl="${i}" aria-pressed="${i === l.level}"${host ? '' : ' disabled'}>${q.name}</button>`).join('')}</div></div>
<div id="nPick" class="pick">${mine ? `<b>${mine.name}</b>에서 시작할게. 다른 땅을 누르면 바뀌어.` : '지도에서 시작할 땅을 눌러줘. 안 고르면 아무 데나 잡아 줘.'}</div><div class="row"><button id="nOut">나가기</button>${host ? '<button id="nGo" class="go">시작하기</button>' : '<button class="go" disabled>방장을 기다리는 중</button>'}</div>${net.online ? '' : '<p class="note warn">연결이 끊겼어. 다시 붙는 중이야.</p>'}`;
    $('lobby').scrollTop = top;
    $('nOut').onclick = () => { net?.leave(); net = null; ME = 0; hall(); };
    if (host)
        $('nGo').onclick = () => { if (net && pack.id === net.lobby.map)
            net.start(); };
    $('nCopy').onclick = async () => { const u = `${location.origin}${location.pathname}?room=${net.code}`; try {
        await navigator.clipboard.writeText(u);
        $('nCopy').textContent = '복사했어';
    }
    catch {
        $('nCopy').textContent = `코드 ${net.code}를 알려 줘`;
    } };
    $('lobby').querySelectorAll('[data-nm]').forEach(b => b.onclick = () => net?.set({ map: b.dataset.nm }));
    $('lobby').querySelectorAll('[data-nl]').forEach(b => b.onclick = () => net?.set({ level: +b.dataset.nl }));
}
function netBar() { const on = !!net && !!S?.net && S.winner < 0 && net.waiting; $('netBar').hidden = !on; if (on)
    put('netBar', net.online ? net.isHost ? '이어받는 중이야' : '방장 소식을 기다리는 중이야' : '연결이 끊겼어. 다시 붙는 중이야'); }
$('bNet').onclick = () => hall();
addEventListener('pagehide', () => { if (net?.phase === 'lobby')
    net.leave(); });
$('mQuit').onclick = () => { $('mSure').hidden = false; $('mSure').scrollIntoView({ block: 'nearest' }); };
$('mNo').onclick = () => { $('mSure').hidden = true; };
$('mYes').onclick = () => leave(false);
$('eHome').onclick = () => leave(false);
// 목록은 계속 새로 그려지므로, 누르기 시작한 줄을 기억해 두고 처리한다
let pressed = null;
$('armies').onpointerdown = e => { const b = e.target.closest('button'); pressed = b ? { ...b.dataset } : null; };
$('armies').onclick = e => {
    const d = e.target.closest('button')?.dataset ?? pressed;
    pressed = null;
    if (!d || !S)
        return;
    if (d.w)
        pickBattle(+d.w);
    else if (d.m) {
        pickMarch(+d.m);
        together = !!d.all;
        dock();
    }
    else if (d.ga) {
        const n = act('gather', +d.ga, +d.sh / 100);
        say(n ? `후방에서 ${num(n)}명이 출발했어` : '그 전선까지 갈 수 있는 후방 병력이 없어', n ? 'g' : 'b');
        refresh();
    }
    else if (d.rf) {
        const on = S.players[ME].rallyFront === +d.rf;
        act('rallyFront', on ? -2 : +d.rf);
        say(on ? '새 병력이 각자 나온 땅에 남아' : `새 병력은 ${+d.rf < 0 ? '빈 땅 쪽' : `${S.players[+d.rf].name} 전선`}으로 가`, on ? '' : 'g');
        refresh();
    }
    else if (d.fr)
        toFront(+d.fr);
    else if (d.a) {
        if (sending && sel === +d.a) {
            close();
            refresh();
        }
        else
            pickArmy(+d.a);
    }
};
/** 그 묶음에 든 땅. 후방은 병력이 있는 땅만 */
function groupOf(who) { const F = fronts(w, S, ME); return who === -2 ? S.regions.map((_, i) => i).filter(i => S.regions[i].owner === ME && S.regions[i].troops >= 1 && S.regions[i].hold >= 1 && !F.of.has(i)) : F.list.find(f => f.who === who)?.lands ?? []; }
/** 전선을 펼치고 그쪽으로 화면을 옮긴다 */
function toFront(who) {
    if (!S)
        return;
    close();
    if (openFront === who) {
        openFront = -3;
        refresh();
        return;
    }
    openFront = who;
    const F = fronts(w, S, ME), l = groupOf(who);
    if (!l.length) {
        refresh();
        return;
    }
    const c = [...l].sort((a, b) => (F.threat.get(b) ?? S.regions[b].troops) - (F.threat.get(a) ?? S.regions[a].troops))[0], far = Math.max(60, ...l.map(i => w.gap(c, i)).filter(d => d < 200));
    centre(c, Math.max(.45, Math.min(near(c), Math.min(W, H) * .42 / far)));
    refresh();
}
$('bLasso').onclick = () => { if (!S)
    return; const g = chosen().filter(() => sending); close(); group = g; if (g.length) {
    sel = g[0];
    sending = true;
} lasso = true; if (small())
    $('mine').open = false; refresh(); };
$('bDrag').onclick = () => { dragMode = !dragMode; if (small())
    $('mine').open = !dragMode; close(); refresh(); };
$('dBack').onclick = () => { if (S && selBattle >= 0) {
    if (act('withdraw', selBattle))
        say('후퇴했어. 병력 10%를 잃었어', 'b');
}
else if (S) {
    const m = S.marches.find(q => q.id === selMarch), l = m && together ? S.marches.filter(q => q.owner === ME && q.to === m.to && !q.back && !q.air).map(q => q.id) : [selMarch], n = l.filter(id => act('recall', id)).length;
    if (n)
        say(n > 1 ? `${n}부대가 되돌아와` : '군단이 되돌아와');
} close(); refresh(); };
$('dStop').onclick = () => { close(); refresh(); };
document.querySelectorAll('#ratio button').forEach(b => b.onclick = () => { ratio = +b.dataset.q; fixed = 0; $('nQuick').value = ''; reach = null; dirty = true; refresh(); });
$('nQuick').oninput = e => { fixed = Math.max(0, Math.floor(+e.target.value) || 0); reach = null; dirty = true; refresh(); };
$('nQuick').onkeydown = e => { if (e.key === 'Enter')
    $('nQuick').blur(); };
$('bPol').onclick = policies;
$('poNo').onclick = () => modal('polBox').close();
$('bEra').onclick = () => { if (S) {
    act('era');
    refresh();
} };
$('bRealm').onclick = () => { openCity = -1; realm(); $('realm').showModal(); };
$('rClose').onclick = () => { $('realm').close(); refresh(); };
$('bClose').onclick = () => modal('help').close();
$('eNew').onclick = () => { const again = S?.tut !== undefined && !S.players[ME].alive; leave(false); if (again)
    tutorial();
else
    choosing(); };
$('eWatch').onclick = () => $('end').close();
$('zIn').onclick = () => zoom(1.4);
$('zOut').onclick = () => zoom(1 / 1.4);
$('zHome').onclick = () => S && centre(S.players[ME].capital);
const pause = () => { if (S?.net)
    return; speed = speed ? 0 : 1; refresh(); };
$('bPause').onclick = pause;
// 단축키. e.code를 써서 한글 입력 상태에서도 같은 자리의 키가 먹힌다.
const press = (id) => { const b = document.getElementById(id); if (!b || b.disabled || !b.offsetParent && getComputedStyle(b).position !== 'fixed' || b.hidden)
    return false; b.click(); return true; };
const pan = shift;
const setRatio = (q) => { document.querySelector(to >= 0 ? `#panel [data-p="${q === '0.25' ? '.25' : q === '0.5' ? '.5' : q === '0.75' ? '.75' : '1'}"]` : `#ratio [data-q="${q}"]`)?.click(); };
/** 군단을 많은 순으로 하나씩 돌아가며 고른다 */
function nextArmy() {
    const l = S.regions.map((g, i) => ({ i, n: g.owner === ME ? g.troops : 0 })).filter(x => x.n >= 1).sort((p, q) => q.n - p.n).map(x => x.i);
    if (!l.length)
        return;
    const r = l[(l.indexOf(sel) + 1) % l.length];
    if (dragMode)
        pickArmy(r);
    else {
        select(r);
        show(R[r].x, R[r].y);
        refresh();
    }
}
/** 고른 땅에 공항이 없으면 준비된 공항을 찾아 쓴다 */
function airKey(kind) { if (airAim) {
    close();
    refresh();
    return;
} const l = S.regions.map((_, i) => i).filter(i => !airBlock(S, ME, i, kind)); const r = l.includes(sel) ? sel : l[0]; if (r === undefined) {
    say('지금 쓸 수 있는 공항이 없어', 'b');
    return;
} select(r); aimAir(kind); }
const KEYS = {
    Space: pause,
    KeyQ: () => setRatio('0.25'), KeyW: () => setRatio('0.5'), KeyE: () => setRatio('0.75'), KeyR: () => setRatio('1'),
    KeyT: () => { const f = $(to >= 0 ? 'aN' : 'nQuick'); f?.focus(); f?.select(); },
    KeyA: () => press('bDrag'), KeyD: () => press('bLasso'),
    KeyF: () => press('pSend'), KeyB: () => { if (sel >= 0 && !sending && S.regions[sel].owner === ME && S.regions[sel].city) {
        tab = tab === 'city' ? 'army' : 'city';
        if (tab === 'city')
            visit(sel);
        refresh();
    } },
    KeyX: () => press('dBack'), KeyZ: () => airKey('missile'), KeyS: () => airKey('lift'), KeyN: nextArmy, KeyL: () => { const m = $('mine'); mineTab = m.open && mineTab === 'build' ? 'army' : 'build'; m.open = true; towns(); }, KeyJ: () => press('bHire'), Digit1: () => pickGen(1), KeyC: () => press('zHome'), KeyG: () => press('bEra'), KeyP: policies, KeyV: () => press('bRealm'), KeyM: () => press('bMenu'), KeyH: () => press('bHelp'),
    Enter: () => { press('pGo'); }, Escape: () => { if (lasso || joining >= 0 || airAim || sel >= 0 || to >= 0 || sending || pickRally || selMarch >= 0 || selBattle >= 0 || selGen >= 0) {
        close();
        refresh();
    }
    else if (dragMode)
        press('bDrag');
    else
        press('bMenu'); },
    Equal: () => zoom(1.25), NumpadAdd: () => zoom(1.25), Minus: () => zoom(.8), NumpadSubtract: () => zoom(.8),
    ArrowLeft: () => pan(80, 0), ArrowRight: () => pan(-80, 0), ArrowUp: () => pan(0, 80), ArrowDown: () => pan(0, -80),
};
KEYS.KeyH = () => modal('help').showModal();
addEventListener('keydown', e => {
    const t = e.target;
    if (!S || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]'))
        return;
    if (t instanceof HTMLInputElement && t.type !== 'range') {
        if (e.key === 'Enter' && !e.isComposing) {
            t.blur();
            if (to >= 0)
                press('pGo');
            e.preventDefault();
        }
        else if (e.key === 'Escape')
            t.blur();
        return;
    }
    if (t instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter'))
        return; // 탭으로 버튼을 고른 사람은 원래 동작대로
    const f = KEYS[e.code];
    if (!f || e.repeat && !/Arrow|Equal|Minus|Numpad/.test(e.code))
        return;
    e.preventDefault();
    f();
});
// 마우스로 누른 버튼에 초점이 남으면 스페이스가 그 버튼을 다시 누르므로 풀어 준다
addEventListener('click', e => { if (e.detail > 0 && document.activeElement instanceof HTMLButtonElement)
    document.activeElement.blur(); });
addEventListener('resize', () => { resize(); if (!S)
    fit(); });
document.addEventListener('visibilitychange', () => { if (document.hidden)
    store(); });
// ── 반복 ──
let last = performance.now(), ui = 0, frame = 0, saveAt = 0;
/** 화면이 실제로 얼마나 자주 갱신되는지 보고, 3초 넘게 버벅이면 화질을 낮춘다 */
let beat = 0;
function watch(now) {
    const d = now - beat;
    beat = now;
    if (quality !== 'auto' || !S || d > 400 || document.hidden)
        return;
    gap += (d - gap) * .06;
    if (gap > 38)
        slow += d;
    else
        slow = Math.max(0, slow - d);
    if (slow > 3000 && low < 2) {
        setLow(low + 1);
        gap = 16;
    }
}
function loop(now) {
    requestAnimationFrame(loop);
    watch(now);
    // 화면을 움직이거나 뭔가 날아갈 때만 자주 그리고, 가만히 볼 땐 덜 그린다
    const busy = now - stir < 500 || !!aim || pts.size > 0 || !!globe?.moving || booms.length > 0 || fx.length > 0 || (S?.strikes.length ?? 0) > 0 || !S;
    if (now - frame < (busy ? 30 : [48, 64, 80][low]))
        return;
    frame = now;
    const dt = Math.min(.5, (now - last) / 1000);
    last = now;
    const online = !!net && !!S?.net, run = !!S && S.winner < 0 && (online || speed > 0 && !document.querySelector('dialog[open]'));
    if (online) {
        net.pump();
        if (now - ui > 280) {
            ui = now;
            netBar();
            if (S && !document.querySelector('dialog[open]'))
                refresh();
            else if (S && modal('polBox').open)
                polView();
        }
    }
    else if (run) {
        acc += dt;
        while (acc >= STEP && S.winner < 0) {
            acc -= STEP;
            step(w, S, STEP);
            runAI(w, S, STEP);
            const fresh = S.events.slice(S.events.indexOf(seen) + 1);
            seen = S.events.at(-1);
            fresh.forEach(news);
        }
        if (now - ui > 280) {
            ui = now;
            refresh();
        }
        if (now - saveAt > 10000) {
            saveAt = now;
            store();
        }
    }
    if (aim && moved > 6) {
        const ex = aim.x < 36 ? 7 : aim.x > W - 36 ? -7 : 0, ey = aim.y < $('top').offsetHeight + 30 ? 7 : aim.y > H - $('dock').offsetHeight - 20 ? -7 : 0;
        if (ex || ey) {
            shift(ex, ey);
            aim.b = hit(aim.x, aim.y);
            dirty = true;
        }
    }
    if (aim && !run && now - ui > 120) {
        ui = now;
        dock();
    }
    if (S?.tut !== undefined && !run && now - ui > 250) {
        ui = now;
        coach();
    }
    const idle = globe && !$('title').hidden && !calm;
    if (idle)
        globe.spin(.0016);
    if (run || dirty || fx.length || booms.length || airAim || idle || guide() >= 0 || globe?.moving) {
        dirty = false;
        draw();
    }
}
new ResizeObserver(() => document.documentElement.style.setProperty('--th', `${$('top').offsetHeight + 20}px`)).observe($('top'));
new ResizeObserver(() => document.documentElement.style.setProperty('--ch', `${$('coach').offsetHeight}px`)).observe($('coach'));
new ResizeObserver(() => document.documentElement.style.setProperty('--dh', `${$('dock').offsetHeight}px`)).observe($('dock'));
// ── 입체 지도. 불러오는 동안은 평면으로 시작하고, 안 되는 기기에선 평면으로 남는다. ──
const VIEW = 'civ-view';
let kit = null;
const backs = {};
const flatMode = () => { try {
    return localStorage.getItem(VIEW) === 'flat';
}
catch {
    return false;
} };
/** 지구본을 지금 맵으로 새로 세운다. 기다리는 사이 맵이 바뀌었으면 그만둔다 */
async function raise() {
    const p = pack;
    // @ts-ignore 라이브러리는 타입 없이 쓴다
    kit ??= import('./three.module.min.js');
    backs[p.id] ??= fetch(FILES[p.id][1]).then(q => q.json());
    const three = await kit, back = await backs[p.id];
    if (pack !== p || globe)
        return;
    const c = document.createElement('canvas');
    c.id = 'globe';
    $('globe').replaceWith(c);
    const g = new Globe(three, c, map, back, glyphs);
    g.low = low;
    g.resize(W, H, dpr);
    globe = g;
    c.addEventListener('webglcontextlost', () => { if (globe === g) {
        setView(false, false);
        say('입체 지도를 그릴 수 없어서 평면으로 바꿨어');
    } });
}
function sink() { const old = globe; globe = null; old?.dispose(); $('globe').hidden = true; }
/** 다른 맵으로 갈아 끼운다. 못 불러오면 지금 맵에 그대로 있는다 */
async function swap(id) {
    if (pack.id === id)
        return true;
    let p;
    try {
        p = await load(id);
    }
    catch (e) {
        console.error(e);
        say('지도를 불러오지 못했어. 잠시 뒤에 다시 눌러 줘', 'b');
        return false;
    }
    const solid = !!globe;
    S = null;
    sink();
    plug(p);
    fx.length = booms.length = 0;
    dirty = true;
    if (solid)
        await setView(true, false);
    else
        fit();
    return true;
}
async function setView(solid, keep = true) {
    if (keep)
        try {
            localStorage.setItem(VIEW, solid ? 'globe' : 'flat');
        }
        catch { /* 저장이 막힌 환경 */ }
    if (!solid)
        sink();
    else if (!globe)
        try {
            await raise();
        }
        catch (e) {
            console.error(e);
            kit = null;
            delete backs[pack.id];
            sink();
            if (keep)
                say('이 기기에선 입체 지도를 쓸 수 없어', 'b');
        }
    document.body.classList.toggle('solid', !!globe);
    put('mView', globe ? '평면 지도로 보기' : '입체 지도로 보기');
    const home = S ? S.players[ME].capital : -1;
    if (home >= 0)
        centre(home, near(home));
    else
        fit();
    dirty = true;
}
$('mView').onclick = async () => { modal('menu').close(); await setView(!globe); };
const MAPKEY = 'civ-map';
const lastMap = () => { try {
    return localStorage.getItem(MAPKEY) === 'earth' ? 'earth' : 'east';
}
catch {
    return 'east';
} };
try {
    plug(await load(lastMap()));
}
catch {
    plug(await load('east'));
}
resize();
setup();
if (!flatMode())
    setView(true, false);
document.fonts?.ready.then(() => dirty = true);
const hot = window.claude?.hot;
hot?.snapshot(dump);
const boot = async (d) => { if (valid(d) && await swap(mapOf(d)))
    begin(d); requestAnimationFrame(loop); };
hot?.ready ? hot.ready(boot) : boot(hot?.data);
if (/^\d{4}$/.test(new URLSearchParams(location.search).get('room') ?? ''))
    hall('초대받은 방 코드를 넣어 뒀어. 입장을 눌러 줘');

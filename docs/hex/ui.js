import { World, RULES, newGame, step, send, recall, reroute, route, here, tally, bases, why, price, raze, empty, forecast, hold, guard, helper, BUILD, ERAS, GOODS, lack, tough, goalNow, whyEra, raiseEra, trade, mend, idle, isBase, split, soon, crew, working, count, full, ports, isPort, fields, hop, stride, fire, whyFire, guarded, friend, pact, CARDS, owed, choose, reachAir, reachShell, span as term, MAPS, toll, auto, ward, cover } from './engine.js';
import { View } from './view.js';
import { runAI } from './ai.js';
import { unpack, act, orders } from './online.js';
import { ask as call, sign, signed, reachable, WEB } from './net.js';
const $ = (id) => document.getElementById(id);
const cv = $('map'), g = cv.getContext('2d'), KEY = 'hex-east-4';
const COL = ['#e8432b', '#3b78e0', '#e6b422', '#8a57c9', '#23a07a', '#e07fb0', '#4a5568', '#d9772b', '#5cb7d6', '#93a81e', '#a8593a', '#c0398a', '#6b7fd1', '#2f7d3b', '#b08968', '#7a8a99', '#0f7f8c', '#b5d334', '#7c2d5e', '#f2a07b', '#1f3a7a', '#c9b7f0', '#5e4a1e', '#8fd6b4'];
const SHAPE = ['평지', '언덕', '높은 산', '숲', '사막'];
let w, S = null, W = 0, H = 0, dpr = 1, cam = { x: 0, y: 0, z: .3 }, level = 1, pickAt = -1, running = false, sel = -1, selArmy = -1, ratio = 1, draw = null, mode2 = 0, menu = false, lastHit = new Map(), last = 0, seen = new Set(), met = new Set(), evAt = 0, lostN = 0, lostAt = -1, lostT = 0, view, coach = 0, dirty = true;
const num = (n) => Math.floor(n).toLocaleString('ko-KR'), esc = (t) => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const small = () => W < 760, R0 = () => w.d.size / Math.sqrt(3);
/** 칸 i의 화면 위치. up은 땅에서 띄울 높이(km) */
const pt = (i, up = 0) => view.pt(w.x[i], w.y[i], view.hgt[i] + up);
function put(id, h) { const e = $(id); if (e.dataset.h !== h) {
    e.dataset.h = h;
    e.innerHTML = h;
} }
function say(t, c = '') { const d = document.createElement('p'); d.textContent = t; d.className = c; $('log').append(d); while ($('log').children.length > (small() ? 2 : 3))
    $('log').firstChild.remove(); setTimeout(() => d.remove(), 4200); }
function mix(a, b, t) { const p = (h) => h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).map(Number), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join()})`; }
const memo = new Map(), paint = (k, f) => { let v = memo.get(k); if (!v)
    memo.set(k, v = f()); return v; };
/* ---------- 지도 그리기 ---------- */
let marks = { path: [], sel: -1, near: [] };
let hopFrom = -1, fireFrom = -1, ringOf = '', ringL = [];
/** c에서 r칸 안의 땅 */
function circle(c, r) { const k = c + ':' + r; if (k !== ringOf) {
    ringOf = k;
    ringL = [];
    for (let i = 0; i < w.n; i++)
        if (i !== c && w.t[i] !== 2 && w.far(c, i) <= r)
            ringL.push(i);
} return ringL; }
function render(now) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const r = R0() * cam.z, fog = false, path = draw ?? ways.flat();
    const tip = draw ? draw[draw.length - 1] : -1;
    marks = { path: path && path.length > 1 ? path : [], sel: S && !pick ? sel : pickAt, near: S && hopFrom >= 0 ? circle(hopFrom, reachAir(S, 0)) : S && fireFrom >= 0 ? circle(fireFrom, reachShell(S, 0)) : S && mode2 && mode2 !== 8 ? S.owner.map((_, i) => i).filter(i => S.owner[i] === 0 && S.cover?.[i]) : S && !pick && sel >= 0 && ward(S, sel) > 0 && !ways.length && !draw ? [...w.ring(sel)].filter(([i, d]) => d && d <= ward(S, sel) && S.owner[i] === 0).map(q => q[0]) : S && mode2 === 8 ? w.coast.filter(i => S.owner[i] === 0 && !S.bld[i] && i !== S.players[0].capital) : S && tip >= 0 && tip < w.n ? w.adj[tip].filter(i => !path?.includes(i)) : [] };
    view.draw(S, cam, fog, seen, marks, now / 1000);
    const on = (x, y) => x > -60 && x < W + 60 && y > -60 && y < H + 60;
    g.strokeStyle = '#fff8';
    g.lineWidth = Math.max(1.5, r * .05);
    g.setLineDash([Math.max(4, r * .2), Math.max(4, r * .2)]);
    for (const [a, b] of w.d.sea)
        if (!fog || seen.has(a) || seen.has(b)) {
            g.beginPath();
            g.moveTo(...pt(a));
            g.lineTo(...pt(b));
            g.stroke();
        }
    g.setLineDash([]);
    const font = (n, b = 700) => g.font = `${b} ${n}px "IBM Plex Sans KR",sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const box = [], fit = (x, y, a, b) => { if (box.some(q => Math.abs(q[0] - x) < (q[2] + a) / 2 && Math.abs(q[1] - y) < (q[3] + b) / 2))
        return false; box.push([x, y, a, b]); return true; };
    if (S) {
        for (const a of S.armies)
            if (a.o === 0)
                line(a.path.slice(a.i), a.id === selArmy ? '#ffd23f' : '#ffffffcc', r, a);
        for (const l of draw ? [draw] : ways)
            if (l.length > 1)
                line(l, '#f4ffd8', r);
        works(r, on, now);
        for (const p of S.players)
            if (p.alive && p.capital >= 0 && seen.has(p.capital)) {
                const [x, y] = pt(p.capital, 16 * Math.min(1.7, Math.max(1, 1.15 / cam.z)));
                if (on(x, y))
                    star(x, y - 9, Math.max(7, Math.min(13, r * .2)));
                if (on(x, y) && friend(S, 0, p.id)) {
                    font(13);
                    const a = g.measureText('동맹').width;
                    pill(x, y - 30, a + 8, 20, '#1d6b4f');
                    g.fillStyle = '#fff';
                    g.fillText('동맹', x, y - 29);
                }
            }
        if (r > 8)
            for (const i of S.camps)
                if (S.owner[i] === 0) {
                    const [x, y] = pt(i, 16);
                    if (on(x, y))
                        flag(x, y, Math.max(9, Math.min(17, r * .26)));
                }
        for (const a of S.armies) {
            if (a.o !== 0 && !seen.has(here(a)))
                continue;
            const [x, y] = spot(a);
            if (!on(x, y))
                continue;
            token(a, x, y, r, now);
            const q = Math.max(26, Math.min(48, r * .6));
            box.push([x, y, q, q * .7]);
        }
        if (r > 9)
            for (const i of w.horse) {
                const [x, y] = pt(i), X = x + r * .5, Y = y - r * .36;
                if (!on(X, Y))
                    continue;
                const z = Math.max(8, Math.min(15, r * .24)), f = seen.has(i);
                g.globalAlpha = f ? 1 : .55;
                g.beginPath();
                g.arc(X, Y, z, 0, 7);
                g.fillStyle = '#5b3a1c';
                g.fill();
                g.strokeStyle = '#ffe9b0';
                g.lineWidth = 1.5;
                g.stroke();
                g.save();
                g.translate(X - z * .72, Y - z * .74);
                g.scale(z / 16, z / 16);
                g.fillStyle = '#ffe9b0';
                g.fill(HORSE);
                g.restore();
                g.globalAlpha = 1;
            }
        const pools = new Map(S.players.filter(p => p.alive && p.capital >= 0).map(p => [p.capital, p.pool])), wild = toll(S, S.players[0].lands ? 0 : -1), foe = (i) => S.owner[i] > 0 && !pools.has(i) && !friend(S, 0, S.owner[i]), many = (i) => pools.get(i) ?? (foe(i) ? toBreak(i) : S.owner[i] < 0 ? Math.ceil(S.troops[i] * wild - .05) : S.troops[i]), by = S.owner.map((_, i) => i).filter(i => (many(i) >= 1 || pools.has(i)) && seen.has(i)).sort((a, b) => +pools.has(b) - +pools.has(a) || +(S.owner[b] >= 0) - +(S.owner[a] >= 0) || S.troops[b] - S.troops[a]);
        for (const i of by) {
            const n = many(i), own = S.owner[i] >= 0 && (!foe(i) || S.troops[i] >= 1);
            if (!own && r < 20 || own && n < 10 * RULES.unit && r < 20 && i !== sel && !pools.has(i))
                continue;
            const cap = own && S.players[S.owner[i]].capital === i, [x, y] = pt(i, 0), Y = y + (own ? r * (cap ? .7 : .5) : r * .3);
            if (!on(x, Y))
                continue;
            const f = own ? Math.max(12, Math.min(19, r * .34)) : Math.max(11, Math.min(17, r * .28));
            font(f, own ? 700 : 600);
            const t = num(n), a = g.measureText(t).width + (own ? 14 : 4);
            if (!fit(x, Y, a, f + 6) && i !== sel)
                continue;
            if (own) {
                pill(x, Y, a, f + 7, S.owner[i] === 0 ? '#a11f0d' : paint('p' + S.owner[i], () => mix(COL[S.owner[i]], '#000000', .45)), i === sel);
                g.fillStyle = '#fff';
                g.fillText(t, x, Y + 1);
            }
            else {
                g.lineWidth = 3;
                g.lineJoin = 'round';
                g.strokeStyle = '#1d2a1acc';
                g.strokeText(t, x, Y);
                g.fillStyle = '#fff6d8';
                g.fillText(t, x, Y);
            }
        }
    }
    if (pickAt >= 0 && (pick || !S)) {
        const [x, y] = pt(pickAt, 16);
        if (on(x, y))
            flag(x, y, Math.max(17, r * .3));
    }
    if (r > 11)
        for (let i = 0; i < w.n; i++)
            if (w.city[i]) {
                const [x, y] = pt(i), Y = y - r * .74;
                if (!on(x, Y))
                    continue;
                const known = !fog || seen.has(i), f = Math.max(12, Math.min(20, r * .27));
                font(f, 600);
                const a = g.measureText(w.name[i]).width;
                if (!fit(x, Y, a + 6, f + 2))
                    continue;
                g.lineWidth = 3.5;
                g.lineJoin = 'round';
                g.strokeStyle = known ? '#0e2016cc' : '#e9d9b0cc';
                g.strokeText(w.name[i], x, Y);
                g.fillStyle = known ? '#fff' : '#5b4527';
                g.fillText(w.name[i], x, Y);
            }
}
function tri(a, b, c, d, e, f) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.fill(); }
function pill(x, y, a, b, c, on = false) { const l = x - a / 2, r = x + a / 2, t = y - b / 2, d = y + b / 2, k = b * .32; g.beginPath(); g.moveTo(l, t); g.lineTo(r, t); g.lineTo(r + k, y); g.lineTo(r, d); g.lineTo(l, d); g.lineTo(l - k, y); g.closePath(); g.lineJoin = 'miter'; g.lineWidth = on ? 6 : 4.5; g.strokeStyle = '#27100e'; g.stroke(); g.fillStyle = c; g.fill(); g.lineWidth = on ? 3 : 1.8; g.strokeStyle = on ? '#fff3b0' : '#e2b04a'; g.stroke(); }
/** 말 머리 */
const HORSE = new Path2D('M6 22 C6 16 9 14 9 11 L4 12 L2 9 C5 7 7 4 11 3 L12 0 L14 3 C19 5 21 11 20 22 Z');
/** 부대가 떠날 수 있는 막사의 깃발. (x, y)는 깃대 아래 */
function flag(x, y, z) { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#10262b'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - z * 1.7); g.stroke(); g.beginPath(); g.moveTo(x, y - z * 1.7); g.lineTo(x + z * 1.15, y - z * 1.3); g.lineTo(x, y - z * .85); g.closePath(); g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = '#fff6d8'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - z * 1.7); g.stroke(); }
function star(x, y, r) { g.beginPath(); for (let k = 0; k < 10; k++) {
    const a = Math.PI / 5 * k, q = k % 2 ? r * .45 : r;
    g.lineTo(x + q * Math.sin(a), y - q * Math.cos(a));
} g.closePath(); g.fillStyle = '#ffd23f'; g.strokeStyle = '#10262b'; g.lineWidth = 1.5; g.fill(); g.stroke(); }
/** 짓는 중, 금 간 성벽, 수비탑의 화살 */
function works(r, on, now) {
    if (!S || cam.z < .26)
        return;
    const bar = (i, k, c) => { const [x, y] = pt(i, 14), a = Math.max(22, r * .9); if (!on(x, y))
        return; g.fillStyle = '#10262bcc'; g.fillRect(x - a / 2 - 1, y - 4, a + 2, 7); g.fillStyle = c; g.fillRect(x - a / 2, y - 3, a * Math.max(0, Math.min(1, k)), 5); };
    for (const i of seen)
        if (S.bld[i] && S.ready[i] > S.t)
            bar(i, 1 - (S.ready[i] - S.t) / term(S, S.owner[i], S.bld[i]), '#ffd23f');
    for (const k in S.worn)
        if (seen.has(+k))
            bar(+k, S.worn[k] / tough(S, +k), '#ff7a5c');
    for (const q of plans())
        if (q.k === 'build') {
            const [x, y] = pt(q.c, 10);
            if (!on(x, y))
                continue;
            g.font = '700 13px "IBM Plex Sans KR",sans-serif';
            const t = `${BUILD[q.b]} 예약`;
            pill(x, y, g.measureText(t).width + 12, 20, '#10262bcc');
            g.fillStyle = '#ffe9b0';
            g.fillText(t, x, y + 1);
        }
    g.lineCap = 'round';
    for (const [c, id] of S.shots) {
        const a = S.armies.find(q => q.id === id);
        if (!a || !seen.has(c) && !seen.has(here(a)))
            continue;
        const [x0, y0] = pt(c, 24), [x1, y1] = spot(a), up = Math.min(60, Math.hypot(x1 - x0, y1 - y0) * .3) + 8, at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * up];
        for (let j = 0; j < 3; j++) {
            const k = (now / 700 + j / 3 + c * .13) % 1, [x, y] = at(k), [u, v] = at(Math.max(0, k - .1));
            if (S.owner[c] >= 0 && S.players[S.owner[c]].era >= 5) {
                if (j)
                    continue;
                g.beginPath();
                g.arc(x, y, Math.max(3, r * .07), 0, 7);
                g.fillStyle = '#1b1b1d';
                g.fill();
                g.strokeStyle = '#ffb347';
                g.lineWidth = 1.5;
                g.stroke();
                continue;
            }
            g.strokeStyle = '#2a1c10';
            g.lineWidth = 3.5;
            g.beginPath();
            g.moveTo(u, v);
            g.lineTo(x, y);
            g.stroke();
            g.strokeStyle = '#ffe9b0';
            g.lineWidth = 1.6;
            g.stroke();
        }
    }
}
function spot(a) { const c = here(a), n = a.path[a.i + 1] ?? c, p = Math.min(1, a.p), x = w.x[c] + (w.x[n] - w.x[c]) * p, y = w.y[c] + (w.y[n] - w.y[c]) * p, [X, Y] = view.pt(x, y, a.air ? view.lift(p, 60) : c >= w.n || n >= w.n ? 10 : view.high(x, y)); return [X, Y + Math.min(26, R0() * cam.z * .42) * (c >= w.n && n >= w.n ? 1.7 : 1)]; }
function line(p, c, r, a) { if (p.length < 2)
    return; g.strokeStyle = c; g.lineWidth = Math.max(2.5, Math.min(6, r * .1)); g.lineCap = g.lineJoin = 'round'; g.setLineDash([1, Math.max(7, Math.min(16, r * .24))]); g.beginPath(); p.forEach((i, k) => { if (k || !a)
    g.lineTo(...pt(i));
else
    g.moveTo(...spot(a)); }); g.stroke(); g.setLineDash([]); const e = p[p.length - 1], q = p[p.length - 2], [X, Y] = pt(e), [X0, Y0] = pt(q), d = Math.atan2(Y - Y0, X - X0), s = Math.max(7, Math.min(16, r * .26)); g.fillStyle = c; tri(X + Math.cos(d) * s, Y + Math.sin(d) * s, X + Math.cos(d + 2.4) * s, Y + Math.sin(d + 2.4) * s, X + Math.cos(d - 2.4) * s, Y + Math.sin(d - 2.4) * s); }
function token(a, x, y, r, now) {
    const f = Math.max(12, Math.min(19, r * .34));
    g.font = `700 ${f}px "IBM Plex Sans KR",sans-serif`;
    const t = num(a.n), b = g.measureText(t).width + 16;
    if (a.fight) {
        const k = 1 + Math.sin(now / 90) * .12;
        g.beginPath();
        g.arc(x, y, (b / 2 + 6) * k, 0, 7);
        g.fillStyle = '#ffd23f66';
        g.fill();
        g.strokeStyle = '#b3261e';
        g.lineWidth = 2;
        g.stroke();
    }
    g.beginPath();
    g.roundRect(x - b / 2, y - f * .75, b, f * 1.5, f * .75);
    g.fillStyle = COL[a.o];
    g.fill();
    g.lineWidth = a.id === selArmy ? 3 : 2;
    g.strokeStyle = a.id === selArmy ? '#ffd23f' : '#10262b';
    g.stroke();
    g.fillStyle = '#fff';
    g.strokeStyle = '#10262b90';
    g.lineWidth = 2.5;
    g.strokeText(t, x, y + 1);
    g.fillText(t, x, y + 1);
}
function look() { if (!S)
    return; if (!seen.size)
    seen = new Set(w.grid.map((_, i) => i)); view.stale(); for (const p of S.players)
    if (p.id && p.alive)
        met.add(p.id); }
/* ---------- 온라인 ---------- */
/** 지금 펼친 지도. 다른 지도의 서버에 들어가면 그 지도로 바꾼다 */
let mapId = '';
async function useMap(id) {
    if (id === mapId || !MAPS[id])
        return;
    const d = await (await fetch(MAPS[id][1])).json(), old = $('gl');
    S = null;
    clear();
    pickAt = -1;
    w = new World(d);
    mapId = id;
    seen = new Set();
    ringOf = '';
    if (view) {
        view.kill();
        const c = old.cloneNode();
        old.replaceWith(c);
    }
    view = new View($('gl'), w, COL);
    lim = { a: Math.min(...w.x.slice(0, w.n)), b: Math.max(...w.x.slice(0, w.n)), c: Math.min(...w.y.slice(0, w.n)), d: Math.max(...w.y.slice(0, w.n)) };
    put('mapN', `<b>${MAPS[id][0]}</b> <small>땅 ${num(w.land)}칸</small>`);
    size();
    whole();
}
async function ask(a, more = {}) { const r = await call(a, more); if (r.map)
    try {
        await useMap(r.map);
    }
    catch {
        return { ok: false, why: '지도를 못 불러왔어. 인터넷을 확인해줘' };
    } return r; }
/** 들어갈 서버를 구경하며 시작할 땅을 고르는 중 */
let pick = null;
let net = null, room = null, busy = false, touched = 0, late = false;
const asked = new Set();
/** 게임 시간 t초를 실제 시간 글로 */
const wait = (t) => { const v = net ? t * net.speed : t; return v < 90 ? `${Math.ceil(v)}초` : v < 5400 ? `${Math.round(v / 60)}분` : v < 172800 ? `${(v / 3600).toFixed(v < 36000 ? 1 : 0).replace('.0', '')}시간` : `${(v / 86400).toFixed(1).replace('.0', '')}일`; };
/** 실제 시간 ms를 글로: 11일 4시간, 5시간 20분, 3분 */
const left = (ms) => { const m = Math.max(1, Math.ceil(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d}일${h ? ` ${h}시간` : ''}` : h ? `${h}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`; };
/** 실제 시각을 글로(한국 시각): 1월 9일 토요일 저녁 8시 */
const when = (ms) => { const d = new Date(ms + 9 * 36e5), h = d.getUTCHours(); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${'일월화수목금토'[d.getUTCDay()]}요일 ${h >= 18 ? '저녁' : h >= 12 ? '오후' : '오전'} ${h % 12 || 12}시`; };
/** 서버 이름: 여는 날과 번호 */
const nick = (open, no, map = mapId) => { const d = new Date(open + 9 * 36e5); return `${MAPS[map]?.[0] ?? ''} ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${no}서버`; };
/** 걸어둔 예약. 혼자 할 때는 내 판에 바로 들어 있다 */
const plans = () => net ? net.view.orders : S?.orders?.[0] ?? [];
const jail = () => S.players[0];
/** 서버가 준 상태로 바꾼다 */
function take(r, first = false) {
    if (!r.ok || !r.view || !r.g) {
        if (r.why)
            say(r.why, 'b');
        if (!signed() || r.why?.includes('들어가 있지 않은'))
            out();
        return;
    }
    if (net && net.g === r.g && r.now < net.now)
        return;
    const v = r.view, had = net?.g === r.g ? net.news : r.seen, on = selArmy;
    S = unpack(w, v);
    net = { g: r.g, speed: r.speed, no: r.no, open: r.open, till: r.till, now: r.now, got: performance.now(), news: Math.max(had, ...v.news.map(n => n.t)), view: v };
    met = new Set(v.players.filter(p => p.known && p.id).map(p => p.id));
    if (!S.armies.some(a => a.id === on))
        selArmy = -1;
    const fresh = v.news.filter(n => n.t > had);
    if (r.why)
        say(r.why, 'b');
    if (first) {
        const away = (v.t - r.seen) * net.speed;
        if (fresh.length && away > 600 && v.winner < 0) {
            put('awayB', `<p class="note">${wait(v.t - r.seen)} 동안 있었던 일이야</p><ul>${fresh.slice(-20).reverse().map(n => `<li>${tale(n)} <small>${wait(v.t - n.t)} 전</small></li>`).join('')}</ul>`);
            $('away').showModal();
        }
    }
    else
        for (const n of fresh.slice(-3))
            say(tale(n), 'hit lost crack fall fail stay boom nope bye apart'.includes(n.k) ? 'b' : 'g');
    if (!first && fresh.some(n => 'hit lost crack fall boom ask bye apart'.includes(n.k)))
        ring(tale(fresh.find(n => 'hit lost crack fall boom ask bye apart'.includes(n.k))));
    look();
    dirty = true;
    if (v.winner >= 0) {
        S.winner = v.winner;
        over();
    }
    else if (!v.players[0].alive)
        over();
    board();
}
function tale(n) { const at = n.at >= 0 ? w.place(n.at) : '', who = esc(n.who || '모르는 나라'); return { hit: `${who}, ${at} 공격 중!`, lost: `${who}에게 ${at}${n.n > 1 ? ` 등 ${n.n}칸을` : ' 땅을'} 뺏겼어`, gain: `${who}의 땅 ${n.n}칸을 뺏었어`, crack: `${at} 성벽이 무너졌어!`, break: '적의 성벽을 부쉈어', fall: `성채를 ${who}에게 뺏겼어! 모아둔 자원의 절반도 잃었어 (${at})`, took: `${who}의 성채를 뺏고 자원 절반을 가져왔어!`, cap: `성채를 옮겼어 (${at})`, dead: `${who}, 멸망`, win: `${who}의 승리로 끝났어`, boom: `${who}의 미사일이 ${at}에 떨어졌어!`, bang: `미사일이 ${at}에 떨어졌어`, era: `${ERAS[n.b ?? 0]} 시대가 됐어! ${NEWS[n.b ?? 0]}`, rise: `${who}, ${ERAS[n.b ?? 0]} 시대로 갔어`, built: `예약한 ${BUILD[n.b ?? 0]}, ${at}에 짓기 시작했어`, sent: `예약한 부대가 떠났어 (${at})`, stay: `예약한 부대가 못 떠났어 (${at})`, fail: `${at}에 예약한 ${BUILD[n.b ?? 0]}, 지을 수 없게 됐어`, ask: `${who}, 동맹을 신청했어`, ally: `${who}, 이제 동맹이야! 서로 못 치고, 서로 땅을 지나갈 수 있어`, nope: `${who}, 동맹 신청을 거절했어`, bye: `${who}, 동맹을 깼어! ${wait(RULES.pact[1])} 뒤에 끝나`, apart: `${who}, 동맹이 끝났어. 이제 서로 공격할 수 있어` }[n.k] ?? ''; }
/** 폰 알림: 게임을 꺼놔도 온다. 이 기기에서 켰는지는 브라우저가 기억한다 */
const canBell = reachable && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, apple = /iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;
let belled = false;
const bellT = () => `폰 알림: ${belled ? '켬' : '끔'}`;
const mine = async () => { const g = await navigator.serviceWorker.getRegistration(); return await g?.pushManager.getSubscription() ?? null; }, flat = (q) => { const j = q.toJSON(); return { endpoint: q.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }; };
if (canBell)
    mine().then(q => { belled = !!q && Notification.permission === 'granted'; for (const b of document.querySelectorAll('[data-bell]'))
        lab(b, bellT()); }).catch(() => { });
async function bell() {
    if (busy)
        return;
    if (!canBell) {
        say(apple ? '아이폰은 공유 단추에서 홈 화면에 추가하고, 거기서 열어야 켤 수 있어' : '이 브라우저에서는 폰 알림을 못 켜. 크롬에서 열어 봐', 'b');
        return;
    }
    busy = true;
    try {
        if (belled) {
            const q = await mine();
            if (q) {
                await ask('unbell', { sub: flat(q) });
                await q.unsubscribe();
            }
            belled = false;
            say('폰 알림을 껐어. 이 기기로는 이제 안 가', 'g');
        }
        else if (await Notification.requestPermission() !== 'granted')
            say('브라우저 설정에서 이 사이트의 알림을 허용해줘', 'b');
        else {
            const k = await ask('pushkey');
            if (!k.ok) {
                say(k.why, 'b');
                return;
            }
            await navigator.serviceWorker.register('sw.js');
            const g = await navigator.serviceWorker.ready, old = await g.pushManager.getSubscription(), q = old ?? await g.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k.pub }), a = await ask('bell', { sub: flat(q) });
            if (!a.ok) {
                await q.unsubscribe();
                say(a.why, 'b');
                return;
            }
            belled = true;
            say('폰 알림을 켰어. 확인 알림이 곧 올 거야', 'g');
        }
    }
    catch {
        say('이 브라우저에서는 알림을 못 켰어. 크롬에서 다시 해봐', 'b');
    }
    finally {
        busy = false;
        for (const b of document.querySelectorAll('[data-bell]'))
            lab(b, bellT());
    }
}
/** 다른 창을 보고 있을 때 알린다 */
function ring(t) { if (!document.hidden)
    return; document.title = '⚔ ' + t; try {
    if (!belled && Notification.permission === 'granted')
        new Notification('육각형 쟁탈전', { body: t });
}
catch { /* 알림을 못 띄우는 기기 */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) {
    document.title = '육각형 쟁탈전';
    if (net)
        pull();
} });
async function pull(first = false, g = net?.g) { if (busy || !g)
    return; busy = true; const r = await ask('view', { g }); busy = false; if (first || net?.g === g)
    take(r, first); }
async function order(cmd) { if (!net)
    return; touched = performance.now(); const g = net.g, r = await ask('do', { g, cmd }); if (net?.g === g)
    take(r); }
/** 얼마나 자주 새로 받을까(ms). 만지는 중이면 자주, 가려져 있으면 드물게 */
const often = () => { const k = net.speed < 100 ? 4 : 1; return document.hidden ? 240000 / k : performance.now() - touched < 120000 ? 20000 / k : 60000 / k; };
/** 다음 소식이 오기 전까지 부대를 제 속도로 움직이고, 병력과 자원을 올려 보여준다 */
function glide(dt) { if (!S || !net)
    return; const d = dt / net.speed, me = S.players[0]; S.t += d; for (let k = 0; k < 3; k++)
    me.res[k] += me.inc[k] / RULES.hour * d; const more = Math.max(0, Math.min(me.limit - me.total, me.rate / 60 * d)); me.pool += more; me.total += more; for (const a of S.armies) {
    const to = a.path[a.i + 1];
    if (a.fight || a.held || to === undefined)
        continue;
    const o = S.owner[to], q = a.p + d / stride(w, S, a);
    a.p = o === a.o || friend(S, a.o, o) || o < 0 && S.troops[to] < 1 ? Math.min(.99, q) : Math.min(Math.max(a.p, a.air ? .95 : .45), q);
} }
function out() { net = null; room = null; document.body.classList.remove('live'); title(); lobbyView(); }
/** 온라인 첫 화면: 로그인, 판 목록, 대기실 */
async function lobbyView(r) {
    document.body.classList.add('net');
    if (!reachable) {
        put('netB', `<p>온라인은 웹 주소에서만 돼.</p><a class="bar go" href="${WEB}" target="_blank" rel="noopener"><span>웹에서 열기</span></a>`);
        return;
    }
    if (!signed()) {
        room = null;
        put('netB', '<p class="note">이 게임 전용 이름과 비밀번호야. 다른 곳에서 쓰는 비밀번호는 넣지 마.</p><form id="lf"><input id="ln" placeholder="이름 (2~10글자)" autocomplete="username" maxlength="10"><input id="lp" type="password" placeholder="비밀번호 (6글자 이상)" autocomplete="current-password" maxlength="60"><div class="row"><button class="bar go" data-a="login"><span>로그인</span></button><button type="button" class="bar " data-a="join"><span>처음이야, 가입</span></button></div></form>');
        return;
    }
    if (pick) {
        put('netB', `<p class="big">${nick(pick.open, pick.no)}</p><p>${pickAt < 0 ? '<b>지도에서 시작할 땅을 눌러줘.</b> 빈 땅이면 어디든 돼' : `<b>${w.place(pickAt)}</b> · ${SHAPE[w.t[pickAt]]}`}</p><p class="note">고른 땅 한 칸에서 시작해. <b>${left(RULES.safe * pick.speed * 1000)}</b> 동안 아무도 못 쳐들어와. 먼저 공격하면 바로 풀려</p><button class="bar go wide" data-a="spawn"${pickAt < 0 ? ' disabled' : ''}><span>여기서 시작하기</span></button><button class="bar wide" data-a="again"><span>서버 목록</span></button>`);
        return;
    }
    if (r?.people && !r.on)
        room = r;
    if (room) {
        const p = room.people, me = p.find(x => x.me);
        pickAt = me.c;
        dirty = true;
        put('netB', `<p class="big">${nick(room.open, room.no)}</p><p><b>${room.left > 0 ? `${left(room.left)} 뒤 열려` : '여는 중이야'}</b></p><p class="note">신청한 사람 ${p.length}명. 열린 뒤에도 들어올 수 있어</p><ul class="who">${p.map(x => `<li><b>${esc(x.name)}</b><span>${x.c >= 0 ? w.place(x.c) : '시작 땅 고르는 중'}</span></li>`).join('')}</ul><p>${me.c < 0 ? '<b>지도에서 시작할 땅을 눌러줘.</b> 안 고르면 아무 데나 잡아 줘' : '다른 땅을 누르면 바꿀 수 있어. 이 창은 닫아도 돼'}</p><div class="row"><button class="bar" data-a="again"><span>서버 목록</span></button><button class="bar" data-a="quit"><span>신청 취소</span></button></div>`);
        return;
    }
    const l = await ask('list');
    if (!l.ok) {
        if (!signed()) {
            lobbyView();
            return;
        }
        put('netB', `<p>${esc(l.why ?? '')}</p><button class="bar " data-a="again"><span>다시 해보기</span></button>`);
        return;
    }
    const now = l.now;
    put('netB', `<p><b>${esc(l.name)}</b>, 어서 와</p>${l.games.length ? `<ul class="who">${l.games.map(g => { const wait = g.status === 'open', done = g.status === 'done', can = g.mine || !done && g.people < l.most; return `<li><div><b>${nick(g.open, g.no, g.map)}</b><span>${done ? `끝났어. ${g.win ? '내가 이겼어!' : g.won ? `${esc(g.won)} 승리` : ''}` : wait ? `${left(g.open - now)} 뒤 열려` : `${left(g.till - now)} 뒤 끝나`}</span>${done ? '' : `<span>${wait ? '신청' : '사람'} ${g.people}/${l.most}명${g.mine ? wait ? ', 신청했어' : ', 하는 중이야' : ''}</span>`}</div>${can ? `<button class="bar ${done ? '' : 'go'}" data-a="${g.mine && !wait ? 'open' : wait ? 'enter' : 'scout'}" data-g="${g.id}"><span>${done ? '결과 보기' : wait ? g.mine ? '땅 고르기' : '신청하기' : '들어가기'}</span></button>` : done ? '' : '<span>다 찼어</span>'}</li>`; }).join('')}</ul>` : '<p class="note">지금은 열린 서버가 없어. 새 서버가 열리면 여기에 나와</p><button class="bar wide" data-a="again"><span>새로고침</span></button>'}<button class="bar wide" data-a="bell" data-bell><span>${bellT()}</span></button><button class="bar wide" data-a="logout"><span>로그아웃</span></button>`);
}
$('net').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b)
        return;
    e.preventDefault();
    if (busy)
        return;
    const a = b.dataset.a, val = (i) => $(i).value;
    if (a === 'bell') {
        bell();
        return;
    }
    if (a === 'close' || a === 'again') {
        if (pick) {
            pick = null;
            S = null;
            whole();
        }
    }
    if (a === 'close') {
        document.body.classList.remove('net');
        room = null;
        pickAt = -1;
        dirty = true;
        return;
    }
    if (a === 'again') {
        room = null;
        pickAt = -1;
        dirty = true;
        lobbyView();
        return;
    }
    busy = true;
    b.setAttribute('disabled', '');
    const r = a === 'login' || a === 'join' ? await ask(a, { name: val('ln'), pw: val('lp') }) : a === 'enter' || a === 'scout' ? await ask(a, { g: +b.dataset.g }) : a === 'spawn' ? await ask('enter', { g: pick.g, c: pickAt }) : a === 'open' ? { ok: true, g: +b.dataset.g, on: true } : a === 'quit' ? await ask(a, { g: room.g }) : (a === 'logout' && canBell && await mine().then(async (q) => { if (q) {
        await ask('unbell', { sub: flat(q) });
        await q.unsubscribe();
    } }).catch(() => 0), await ask(a));
    busy = false;
    b.removeAttribute('disabled');
    if (!r.ok) {
        say(r.why, 'b');
        if (!signed() || a === 'enter')
            lobbyView();
        return;
    }
    if (r.key)
        sign(r.key);
    if (a === 'logout') {
        sign('');
        belled = false;
    }
    if (a === 'quit') {
        room = null;
        pickAt = -1;
        dirty = true;
    }
    if (r.scout) {
        pick = r;
        pickAt = -1;
        S = unpack(w, r.scout);
        look();
        dirty = true;
    }
    if (r.on && r.g) {
        pick = null;
        join(r.g);
        return;
    }
    lobbyView(r);
});
async function join(g) { room = null; pick = null; pickAt = -1; clear(); net = null; await pull(true, g); if (!net)
    return; coach = 9; document.body.classList.remove('title', 'net'); document.body.classList.add('live'); running = true; touched = performance.now(); if (jail().capital >= 0)
    centre(jail().capital, small() ? 1.15 : 1.5); board(); if (S && (S.winner >= 0 || !jail().alive))
    over(); }
let polled = 0;
setInterval(async () => { if (net && S && S.winner < 0) {
    if (performance.now() - net.got > often())
        pull();
}
else if (room && !busy && document.body.classList.contains('net') && performance.now() - polled > (room.left > 3e5 ? 1e4 : 2500)) {
    polled = performance.now();
    const r = await ask('lobby', { g: room.g });
    if (!room)
        return;
    if (r.ok && r.on)
        join(r.g);
    else if (r.ok)
        lobbyView(r);
    else {
        room = null;
        say(r.why, 'b');
        lobbyView();
    }
} }, 3000);
/* ---------- 정보판 ---------- */
/** 아이콘, 단추 글, 띠에 들어갈 짧은 숫자(1만부터는 1.2만) */
const ico = (n, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`, lab = (b, t) => { const q = b.querySelector('span'); if (q.textContent !== t)
    q.textContent = t; }, brief = (n) => n < 10000 ? num(n) : `${(Math.floor(n / 1000) / 10).toFixed(n < 1e6 ? 1 : 0).replace('.0', '')}만`;
const per = (n) => speed(n).replace(/\+(.+)\/(.+)/, '1$2에 $1씩');
/** 길 끝까지 남은 게임 시간(싸우는 시간은 빼고) */
const eta = (a) => { let t = 0; for (let k = a.i + 1; k < a.path.length; k++)
    t += stride(w, S, a, k) * (k === a.i + 1 ? 1 - a.p : 1); return t; };
function board() {
    if (!S)
        return;
    tags.clear();
    const p = S.players[0], full = p.total >= p.limit * .995, ct = (i, c, n, sp, t) => `<button class="ct" data-t="${t}" aria-label="${t}">${ico(i, c)}<b>${brief(n)}</b><small>${sp}</small></button>`, res = (k) => ct(['wood', 'stone', 'gold'][k], 'g' + k, p.res[k], speed(p.inc[k] / RULES.hour), `${GOODS[k]} ${num(p.res[k])}개, ${per(p.inc[k] / RULES.hour)} 늘어`);
    put('stL', ct('troop', 'tr', p.pool, full ? '꽉 참' : speed(p.rate / 60), `보낼 수 있는 병력 ${num(p.pool)}명${full ? '. 전체 병력이 최대라서 지금은 안 늘어' : `, ${per(p.rate / 60)} 늘어`}`));
    put('stR', res(0) + res(1) + (p.era < RULES.coin ? '' : res(2)));
    put('tagL', `전체 병력 <b>${brief(p.total)}/${brief(p.limit)}</b>`);
    put('tagR', `내 땅 <b>${num(p.lands)}/${num(goalNow(w, S.t))}</b>`);
    const c = $('cit'), up = p.up ? RULES.era[p.era + 1][3] * RULES.hour : 0;
    put('cit', `${ico('castle')}<span>${ERAS[p.era]}</span>${p.up ? `<small>${wait(Math.max(0, p.up - S.t))}</small>` : ''}`);
    c.setAttribute('aria-label', `성채. 지금 ${ERAS[p.era]} 시대`);
    c.classList.toggle('go', !whyEra(S, 0));
    c.style.setProperty('--k', String(up ? Math.round(100 * (1 - (p.up - S.t) / up)) : 0));
    if ($('castle').open)
        castle();
    const due = owed(p);
    $('card').hidden = !due.length;
    put('cardN', `카드 ${due.length}`);
    if ($('cards').open)
        deck();
    const l = S.players.filter(q => q.alive).sort((a, b) => b.lands - a.lands);
    put('rankT', `나라 순위 · ${net ? wait(S.t) + '째' : clock(S.t)}`);
    put('rankL', l.filter((q, k) => k < (small() ? 6 : 9) || !q.id).map(q => `<li><i style="background:${COL[q.id]}"></i><span>${q.id ? esc(q.name) : `<b>${esc(q.name)}</b>`} <small>${ERAS[q.era]}${guarded(S, q.id) ? ', 보호 중' : ''}${pact(S, 0, q.id) ? pact(S, 0, q.id).end ? `, 동맹 ${wait(Math.max(0, pact(S, 0, q.id).end - S.t))} 뒤 끝나` : ', 동맹' : ''}</small></span><b>${q.lands}</b></li>`).join('') + (guarded(S, 0) ? `<li class="note">${wait(S.players[0].safe - S.t)} 동안 아무도 못 쳐들어와. 먼저 공격하면 바로 풀려</li>` : '') + (net?.till && S.winner < 0 ? `<li class="note">${left(net.till - net.now)} 뒤에 끝나. 그때 땅이 제일 많으면 이겨</li>` : ''));
    const st = S.towers.filter(i => S.owner[i] === 0).sort((a, b) => S.troops[b] - S.troops[a]).slice(0, 12), ar = S.armies.filter(a => a.o === 0 && a.n >= 1).sort((a, b) => b.n - a.n).slice(0, 12);
    put('mineL', (ar.map(a => `<button data-m="${a.id}" aria-pressed="${selArmy === a.id}">${ico('flag')}<span>${w.place(a.path[a.path.length - 1])}</span><b>${num(a.n)}</b><small>${a.fight || a.held ? S.worn[a.path[a.i + 1]] !== undefined ? '성벽 부수는 중' : '전투 중' : a.back ? `돌아오는 중, ${wait(eta(a))} 남음` : idle(a) ? '머무는 중' : `${wait(eta(a))} 뒤 도착`}</small></button>`).join('') + st.map(i => `<button data-c="${i}" aria-pressed="${sel === i}">${ico('tower')}<span>${w.place(i)} 수비탑</span><b>${num(S.troops[i])}</b>${S.cut[i] ? '<small>고립</small>' : ''}</button>`).join('')) + plans().map(q => `<button data-x="${q.id}" aria-label="예약 취소">${ico('clock')}<span>예약 · ${q.k === 'build' ? BUILD[q.b] : `부대 ${Math.round(q.q * 100)}%`}</span><b>✕</b><small>${w.place(q.c)} · ${q.k === 'build' ? '차례가 오면' : wait(q.at - S.t) + ' 뒤'}</small></button>`).join('') || '<p class="note">나가 있는 부대가 없어</p>');
    put('nearL', (net?.view.near ?? []).map(q => `<button data-c="${q.at}"><span>${esc(S.players[q.by].name || '모르는 나라')} <b>${num(q.n)}명</b></span><small>${w.place(q.at)}까지 ${wait(q.eta)}</small></button>`).join(''));
    $('near').hidden = !net?.view.near.length;
    const q = net?.view.asks;
    put('asksL', (q?.in ?? []).map(i => `<div><span><b>${esc(S.players[i].name)}</b>, 동맹을 신청했어</span><button class="bar go" data-al="ally:${i}"><span>받기</span></button><button class="bar" data-al="deny:${i}"><span>거절</span></button></div>`).join('') + (q?.out ?? []).map(i => `<div><span><b>${esc(S.players[i].name)}</b>의 답을 기다리는 중</span><button class="bar" data-al="deny:${i}"><span>신청 취소</span></button></div>`).join(''));
    $('asks').hidden = !q || !q.in.length && !q.out.length;
    put('mineN', ar.length ? `부대 ${ar.length}` : '부대');
    put('pause', running ? ico('pause') + '<span>멈춤</span>' : ico('play') + '<span>계속</span>');
    $('pause').classList.toggle('onp', !running);
    dockView();
}
/** 성채 창: 지금 시대, 다음 시대 값, 금으로 사기 */
const NEWS = ['막사, 벌목장, 채석장을 지을 수 있어', '농장과 성벽(나무 울타리)을 지을 수 있어', '땅에서 금이 나오고, 시장과 수비탑을 지을 수 있어', '철제 무기: 쳐들어갈 때 병력을 10% 덜 잃어. 항구를 지어서 배도 띄울 수 있어', '돌 성벽: 성벽이 2배 튼튼해져', '대포: 수비탑이 4칸까지 쏴', '철도: 내 땅에서 부대가 2배 빨라. 비행장을 지어서 병력을 하늘로 보낼 수 있어', '전차. 미사일 기지를 지어서 멀리 있는 적을 때릴 수 있어'];
let chosen = '';
/** 정책 카드 창: 고를 수 있는 시대는 맨 위에, 고른 것과 앞으로 나올 것은 아래에 */
function deck() {
    if (!S)
        return;
    const p = S.players[0], due = owed(p), face = (e, k) => `<b>${CARDS[e][k][0]}</b><span>${CARDS[e][k][1]}</span>`, now = due[0];
    if (chosen && +chosen.split(':')[0] !== now)
        chosen = '';
    put('cardsB', (now ? `<p><b>${ERAS[now]} 카드</b>를 하나 골라줘. 한 번 정하면 못 바꿔${due.length > 1 ? `. ${due.length}번 고를 수 있어` : ''}</p><div class="hand">${CARDS[now].map((_, k) => `<button data-card="${now}:${k}" aria-pressed="${chosen === `${now}:${k}`}">${face(now, k)}</button>`).join('')}</div>` : `<p>${p.era ? '고를 카드가 없어. 다음 시대가 되면 또 골라' : '신석기 시대가 되면 첫 카드를 고를 수 있어'}</p>`)
        + `<ul class="deck">${CARDS.map((c, e) => !e || e === now ? '' : due.includes(e) ? `<li><i>${ERAS[e]}</i><div><b>이번 것 다음에 골라</b></div></li>` : e <= p.era ? `<li class="mine"><i>${ERAS[e]}</i><div>${face(e, p.cards[e])}</div></li>` : `<li><i>${ERAS[e]}</i><div>${c.map(q => `<span><b>${q[0]}</b> ${q[1]}</span>`).join('')}</div></li>`).join('')}</ul>`);
    const b = $('kGo');
    b.hidden = !now;
    b.disabled = !chosen;
    lab(b, chosen ? `${CARDS[now][+chosen.split(':')[1]][0]}, 이걸로 정하기` : '카드를 골라줘');
}
function castle() {
    if (!S)
        return;
    const p = S.players[0], n = p.era + 1, c = RULES.era[n], e = whyEra(S, 0);
    put('castleB', `<ol class="eras">${ERAS.map((q, k) => `<li class="${k < p.era ? 'old' : k === p.era ? 'now' : ''}">${q}</li>`).join('')}</ol>${c ? `<h3>다음은 ${ERAS[n]} 시대</h3><p>${NEWS[n]}</p><p class="more"><b>더 지을 수 있어</b> ${[6, 7, 1, 2, 3, 4, 5, 8, 9, 10].filter(k => RULES.max[k][n] > RULES.max[k][p.era]).map(k => `<span>${BUILD[k]} ${RULES.max[k][p.era] ? RULES.max[k][p.era] + '→' : ''}${RULES.max[k][n]}</span>`).join(' ')}</p><ul class="cost">${GOODS.map((g, k) => c[k] ? `<li class="${p.res[k] < c[k] ? '' : 'full'}" style="--k:${Math.min(100, Math.floor(p.res[k] / c[k] * 100))}">${ico(['wood', 'stone', 'gold'][k])}<span>${g}</span><b>${num(p.res[k])} / ${num(c[k])}</b></li>` : '').join('')}<li style="--k:0">${ico('clock')}<span>걸리는 시간</span><b>${wait(c[3] * RULES.hour)}</b></li></ul>${p.up ? `<p><b>올리는 중이야.</b> ${wait(Math.max(0, p.up - S.t))} 남았어. 그 전에 성채를 뺏기면 취소돼</p>` : ''}` : '<p>마지막 시대까지 왔어</p>'}<p class="note">${GOODS.map((g, k) => k === 2 && p.era < RULES.coin ? '' : `${g} ${speed(p.inc[k] / RULES.hour)}`).filter(q => q).join(' · ')}${p.horse ? ` · 말 ${p.horse}칸: 부대가 ${Math.round(Math.min(RULES.horseMax, p.horse * RULES.horse) * 100)}% 빨라` : ''}</p>`);
    const b = $('cUp');
    b.hidden = !c || !!p.up;
    b.disabled = !!e;
    lab(b, e || `${ERAS[n]} 시대로 올리기`);
    $('cBuy').hidden = p.era < RULES.coin;
    const m = p.res[2] / RULES.buy, lot = [10000, 1000, 100].find(q => m >= q * 1.5) ?? 100;
    for (const k of [0, 1]) {
        const q = $('cB' + k);
        q.dataset.n = String(lot);
        lab(q, `${GOODS[k]} ${num(lot)} 사기 (금 ${num(lot * RULES.buy)})`);
        q.disabled = m < lot;
    }
}
/** 게임 시간 1초에 n씩 느는 것을 실제 1초에 얼마인지로. 온라인은 느려서 소수로 나온다 */
function speed(n) { const v = n / (net ? net.speed : 1); return `+${v >= 10 || v === 0 ? num(v) : v >= 1 ? v.toFixed(1) : +v.toPrecision(2)}/초`; }
const INFO = ['', '나라 병력이 더 빨리 늘고, 부대가 여기서도 출발해. 둘레 3칸을 나라 병력이 지켜', '병력이 더 많이, 빨리 나와. 평지는 땅 8칸 몫, 숲 6, 언덕 5, 사막 3', '병력을 넣으면 3칸 안의 적을 화살로 쏴', '적이 부술 때까지 못 지나가고, 그동안 안쪽은 안 다쳐. 둘레 2칸을 나라 병력이 지켜', '금이 #씩 더 나와', '목재가 #씩 더 나와', '석재가 #씩 더 나와', '바다 건너로 배를 보내는 곳이야. 밝은 칸에 지을 수 있어. 항구끼리는 이어진 땅으로 쳐', '20칸 안이면 산이든 바다든 넘어서 병력을 떨어뜨려', '30칸 안을 때려. 맞은 칸 건물이 부서지고 그 칸과 옆 칸 병력이 줄어'];
const cost2 = (c) => c.map((n, k) => n ? `${GOODS[k]} ${num(n)}` : '').filter(q => q).join(', ');
/** 남의 땅을 골랐을 때 힌트에 붙는 동맹 단추 */
function bond(o) { if (!S || !net || o <= 0)
    return ''; const p = pact(S, 0, o), q = net.view.asks, b = (k, t) => `<button data-al="${k}:${o}">${t}</button>`, nm = `<b>${esc(S.players[o].name)}</b> 땅`; return `<br>${nm} ${p ? p.end ? `· 동맹이 ${wait(Math.max(0, p.end - S.t))} 뒤에 끝나` : `· 동맹 ${b('part', '동맹 깨기')}` : q.in.includes(o) ? b('ally', '동맹 신청 받기') : q.out.includes(o) ? b('deny', '신청 취소') : b('ally', '동맹 신청')}`; }
function dockView() {
    if (!S)
        return;
    const p = S.players[0], a = S.armies.find(q => q.id === selArmy);
    if (!a)
        selArmy = -1;
    if (sel >= 0 && S.owner[sel] !== 0)
        sel = -1;
    ways = ways.filter(l => S.owner[l[0]] === 0 || a);
    if (a)
        ways = ways.map(l => l[0] === here(a) ? l : fast(here(a), l[l.length - 1]) ?? []).filter(l => l.length > 1);
    const way = ways.length > 0;
    const lines = draw && draw.length > 1 ? [draw] : ways, src = Math.floor((a ? a.n : p.pool) * ratio / Math.max(1, lines.length)), path = lines[0], b = sel >= 0 ? S.bld[sel] : 0;
    let h = '';
    if (fireFrom >= 0 && (S.owner[fireFrom] !== 0 || S.bld[fireFrom] !== 10))
        fireFrom = -1;
    if (hopFrom >= 0 && (S.owner[hopFrom] !== 0 || S.bld[hopFrom] !== 9))
        hopFrom = -1;
    const shoot = fireFrom >= 0;
    if (shoot) {
        const c = ways[0]?.[1], e = c === undefined ? '' : whyFire(w, S, 0, fireFrom, c);
        h = c === undefined ? `<b>미사일로 때릴 곳을 눌러줘.</b> 밝은 칸까지 닿아<br><small>한 발에 ${cost2(RULES.shot1)}</small>` : `<b>${w.place(c)}</b>${seen.has(c) && S.bld[c] ? ` ${BUILD[S.bld[c]]}` : ''} · ${e ? `<em>${e}</em>` : `${wait(RULES.shell[1])} 뒤에 떨어져`}<br><small>이 칸 병력 70%, 옆 6칸 병력 35%가 사라져. 내 병력도 다쳐. ${cost2(RULES.shot1)}</small>`;
    }
    else if (hopFrom >= 0 && !ways.length)
        h = `<b>병력을 떨어뜨릴 곳을 눌러줘.</b> 밝은 칸까지 닿아<br><small>내리는 곳 가까이에 적 수비탑이 있으면 맞아</small>`;
    else if (mode2)
        h = `<b>${BUILD[mode2]} ${count(S, 0, mode2)}/${RULES.max[mode2][p.era]}</b> 지을 내 땅을 눌러줘${mode2 === 4 ? '. 끌면 이어서 지어' : ''} · <b>${cost2(price(S, 0, mode2))}</b>. 짓는 중 ${working(S, 0)}/${crew(p)}<br><small>${INFO[mode2].replace('#', speed(RULES.work / RULES.hour))}</small>`;
    else if (menu)
        h = `무엇을 지을까? 짓는 중 <b>${working(S, 0)}/${crew(p)}</b> · 더 누르면 예약돼`;
    else if (lines.length && src < 1)
        h = `보낼 병력이 없어${a ? '' : '. 나가 있는 부대를 누르면 그 부대를 움직일 수 있어'}${bond(S.owner[lines[0][lines[0].length - 1]])}`;
    else if (eye > 0 && !lines.length)
        h = bond(eye).slice(4);
    else if (lines.length > 1) {
        const f = lines.map(l => ({ l, q: forecast(w, S, 0, l, src, i => seen.has(i)) })), bad = f.filter(x => x.q.stop > 0);
        h = `<b>${lines.length}곳으로 ${num(src)}명씩</b> · 제일 먼 곳 약 ${wait(Math.max(...f.map(x => x.q.t)))}${bad.length ? `<br><em>${bad.slice(0, 2).map(x => w.place(x.l[x.l.length - 1])).join(', ')}${bad.length > 2 ? ` 등 ${bad.length}곳` : ''}에서는 전멸할 것 같아</em>` : ''}<br><small>같은 곳을 다시 누르면 빠져</small>`;
    }
    else if (path) {
        const q = forecast(w, S, 0, path, src, i => seen.has(i)), e = path[path.length - 1], mine = S.owner[e] === 0;
        h = `<b>${num(src)}명</b> ${hop(w, S, 0, path) ? w.far(path[0], path[1]) : path.length - 1}칸${hop(w, S, 0, path) ? '(비행기로)' : path.some(i => i >= w.n) ? '(배로)' : ''} · ${q.safe ? '<em>새로 들어와서 보호받는 나라야. 지금은 못 들어가</em>' : q.stop > 0 ? `<em>${q.stop}번째 칸에서 전멸할 것 같아</em>` : `약 ${wait(q.t)} · 도착하면 약 <b>${num(q.left)}명</b> 남아`}${q.safe || q.stop > 0 ? '' : mine && S.bld[e] === 3 ? '. 탑에 들어가' : mine && isBase(S, 0, e) ? '. 나라 병력에 합쳐져' : friend(S, 0, S.owner[e]) ? ', 동맹 땅에 머물러' : ', 거기 머물러'}${bond(S.owner[e])}${way && !draw ? '<br><small>다른 곳도 누르면 똑같이 나눠서 보내</small>' : ''}`;
    }
    else if (a)
        h = `<b>${w.place(here(a))}</b> 부대 <b>${num(a.n)}명</b> · ${a.fight || a.held ? '전투 중' : a.back ? '돌아오는 중' : idle(a) ? '이 칸과 옆 6칸을 지켜' : '이동 중'}<br><small>갈 곳을 누르면 움직여. 비율을 낮추면 일부만 보내</small>`;
    else if (sel >= 0) {
        const k = sel === p.capital ? '성채' : b ? BUILD[b] : '빈 땅', n = hold(w, S, sel);
        h = `<b>${w.place(sel)}</b> · ${k}${b && S.ready[sel] > S.t ? ` 짓는 중 (${wait(S.ready[sel] - S.t)})` : ''}${b === 3 ? ` · 넣은 병력 <b>${num(S.troops[sel])}명</b>` : ''}${w.horse.has(sel) ? ' · 말' : ''}${b === 1 && S.ready[sel] <= S.t || sel === p.capital ? S.cut[sel] ? '<br>수도와 길이 끊겨서 부대를 못 보내' : `<br>여기서 나라 병력 <b>${num(p.pool)}명</b>을 보낼 수 있어` : ''}${b === 10 && (S.cool[sel] ?? 0) > S.t ? ` · 다음 발까지 ${wait(S.cool[sel] - S.t)}` : ''}${b === 2 ? ` · 땅 ${RULES.farm[w.t[sel]]}칸 몫` : ''}<br><small>${n >= 1 ? `쳐들어오면 ${num(n)}명이 지켜` : `지키는 병력이 없어. ${RULES.unit}명이면 뺏겨`}${ward(S, sel) > 0 ? `. 둘레 ${ward(S, sel)}칸까지 나라 병력이 지켜` : ward(S, sel) === 0 ? '. 자동 수비를 꺼서 이 칸만 지켜' : ''}${b === 4 ? helper(w, S, sel) >= 0 ? '. 성벽이 서 있는 동안 안 다쳐. 탑도 도와줘' : '. 성벽이 서 있는 동안 안 다쳐. 3칸 안에 병력 넣은 탑이 있으면 도와줘' : ''}</small>`;
    }
    else if ((coach < 1 && running || net && p.lands === 1) && p.pool < 8 * RULES.unit && !p.has[6] && !p.has[7] && !working(S, 0))
        h = '병력은 0명에서 시작해. <b>모이는 동안 건설</b>에서 벌목장과 채석장부터 지어봐';
    else if (coach < 1 && running)
        h = '<b>수도(★)에서 옆 땅으로 끌어봐.</b> 갈 곳을 눌러도 돼. 아래에서 보낼 비율을 골라';
    else if (coach === 1 && S.t < 150)
        h = '갈 곳을 여러 군데 누르면 나눠서 한 번에 보내. 도착한 부대를 누르면 거기서 또 움직일 수 있어. <b>건설</b>에서 벌목장과 채석장부터 지어봐';
    else if (coach === 2 && S.t < 400 && !p.era && !p.up)
        h = '자원이 모이면 위에 있는 <b>구석기</b>를 눌러서 성채를 올려봐. 새 시대가 열려';
    put('hint', h);
    $('hint').hidden = !h;
    const show = (id, on) => $(id).hidden = !on, calm = !menu && !mode2;
    show('ratio', calm && !shoot);
    show('fly', calm && !!ratio && !way && !a && fields(S, 0, 9).includes(sel) && hopFrom < 0);
    show('fire', calm && !way && !a && fields(S, 0, 10).includes(sel) && !shoot);
    lab($('go'), shoot ? '발사' : '보내기');
    document.querySelectorAll('#ratio button').forEach(q => q.setAttribute('aria-pressed', String(+q.dataset.q === ratio)));
    if (!way || a)
        late = false;
    show('go', calm && !!way && !draw && !late);
    show('late', calm && !shoot && !!net && !a && !!way && !draw && !late);
    show('hours', calm && late);
    show('back', calm && !!a && !a.back && !way);
    show('put', calm && !!ratio && !way && !a && sel >= 0 && !isBase(S, 0, sel) && (b !== 3 || S.ready[sel] <= S.t));
    lab($('put'), b === 3 ? '넣기' : '보내기');
    show('pull', calm && !way && !a && b === 3 && S.troops[sel] >= 1);
    show('raze', calm && !way && !a && b > 0);
    show('open', calm && !shoot && hopFrom < 0 && !way && !a && !b && sel !== p.capital);
    show('toCit', calm && !way && !a && sel === p.capital);
    show('kinds', !calm && !(mode2 && small()));
    document.body.classList.toggle('building', !calm);
    show('none', !calm || shoot || hopFrom >= 0 || sel >= 0 || !!a || !!way || eye > 0);
    document.querySelectorAll('#kinds button').forEach(q => { const k = +q.dataset.k, m = price(S, 0, k), no = p.era < RULES.need[k], have = count(S, 0, k), most = RULES.max[k][p.era], done = !no && have >= most, em = q.querySelector('em'), ct = no ? '' : `${have}/${most}`; if (em.textContent !== ct)
        em.textContent = ct; q.classList.toggle('done', done); const cs = no ? ERAS[RULES.need[k]] + '부터' : done ? '꽉 참' : m.map((n, g) => n ? `<span class="g${g}"${m.every(q => q) ? ` style="margin:0 .5px;--g:${['#f0a869', '#cfdae6', '#ffd23f'][g]}"` : ''}>${m.every(q => q) ? '' : '<i></i>'}<u>${n < 1000 || n >= 10000 ? brief(n) : (n / 1000).toFixed(1).replace('.0', '') + '천'}</u></span>` : '').join(''), sm = q.querySelector('small'); if (sm.dataset.h !== cs) {
        sm.dataset.h = cs;
        sm.innerHTML = cs;
    } q.setAttribute('aria-label', `${BUILD[k]}, ${no ? cs : `${have}/${most}개, ${done ? cs : cost2(m)}`}`); q.disabled = no; q.setAttribute('aria-pressed', String(mode2 === k)); q.classList.toggle('poor', !done && !!lack(p, m)); });
    $('zm').style.bottom = small() ? $('dock').offsetHeight + 24 + 'px' : '';
    $('log').style.bottom = small() ? $('dock').offsetHeight + 26 + 'px' : '';
}
/** 옆 칸에서 쳐들어가 뺏을 때 잃는 인원 */
/** 화면에 적을 남의 땅 값. 반 초마다 새로 센다 */
const tags = new Map(), toBreak = (c) => { let v = tags.get(c); if (v === undefined)
    tags.set(c, v = cost(c)); return v; };
const cost = (c) => { const l = w.adj[c].filter(j => S.owner[j] !== S.owner[c]), a = l.length ? l : w.adj[c]; return Math.ceil(Math.max(RULES.unit, (hold(w, S, c, undefined, 0) - .05) * Math.min(...a.map(j => guard(w, S, c, j))))); };
/** 한 번에 보낼 곳마다의 길. 처음 칸은 모두 막사나 수도, 또는 고른 부대가 있는 칸 */
let ways = [];
/** 갈 길이 없는 남의 땅을 눌렀을 때 그 나라. 동맹은 신청할 수 있게 */
let eye = -1;
const clear = () => { late = false; eye = -1; sel = selArmy = -1; draw = null; ways = []; mode2 = 0; menu = false; hopFrom = fireFrom = -1; };
/** 그 칸에 고른 건물을 짓는다 */
function place(c, quiet = false) { if (!S || c < 0 || !mode2)
    return; if (net) {
    if (asked.has(c))
        return;
    const e = why(w, S, 0, c, mode2);
    if (e && !soon(e)) {
        if (!quiet)
            say(e, 'b');
        return;
    }
    asked.add(c);
    order({ k: 'build', c, b: mode2 });
    return;
} const o = S; o.orders ??= {}; o.oid ??= 1; const n = plans().length, e = act(w, o, 0, { k: 'build', c, b: mode2 }); if (e) {
    if (!quiet)
        say(e, 'b');
    return;
} if (plans().length > n && !quiet)
    say('예약했어. 자리와 자원이 나면 지어'); coach = Math.max(coach, 2); view.stale(); dirty = true; }
/** c로 가는 제일 가까운 수도나 막사에서 떠나는 길 */
function reach(c) { const l = bases(S, 0).filter(b => b !== c).sort((a, b) => Math.hypot(w.x[a] - w.x[c], w.y[a] - w.y[c]) - Math.hypot(w.x[b] - w.x[c], w.y[b] - w.y[c])).slice(0, 4); let best = null, d = Infinity; const far = ports(S, 0).filter(b => b !== c).sort((a, b) => Math.hypot(w.x[a] - w.x[c], w.y[a] - w.y[c]) - Math.hypot(w.x[b] - w.x[c], w.y[b] - w.y[c])).slice(0, 3); for (const b of [...l, ...far]) {
    const q = far.includes(b) ? voyage(b, c) : fast(b, c);
    if (!q || far.includes(b) && best && q.filter(i => i >= w.n).length < 3)
        continue; /* 옆 해안에 잠깐 내리는 배는 걷는 길이 없을 때만 */
    let t = 0;
    for (let k = 1; k < q.length; k++)
        t += w.cost(q[k - 1], q[k]) * (S.owner[q[k]] === 0 ? RULES.own : 1) + (q[k - 1] >= w.n && S.owner[q[k]] > 0 ? 3 : 0);
    if (t < d) {
        d = t;
        best = q;
    }
} return best; }
function events() {
    if (!S || net)
        return;
    for (const e of S.ev) {
        if (e.t <= evAt)
            continue;
        const nm = (i) => S.players[i]?.name ?? '';
        if (e.type === 'hit' && e.vs === 0) {
            if (e.t - (lastHit.get(e.by) ?? -99) > 25)
                say(`${nm(e.by)}, ${w.place(e.at)} 공격 중!`, 'b');
            lastHit.set(e.by, e.t);
        }
        else if (e.type === 'break') {
            if (e.vs === 0)
                say(`${w.place(e.at)} 성벽이 무너졌어!`, 'b');
            else if (e.by === 0)
                say('성벽을 부쉈어!', 'g');
        }
        else if (e.type === 'lost' && e.vs === 0) {
            lostN++;
            lostAt = e.at;
            if (!lostT)
                lostT = S.t;
        }
        else if (e.type === 'boom') {
            if (e.vs === 0 && e.by)
                say(`${nm(e.by)}의 미사일이 ${w.place(e.at)}에 떨어졌어!`, 'b');
            else if (e.by === 0)
                say(`미사일이 ${w.place(e.at)}에 떨어졌어`, 'g');
        }
        else if (e.type === 'fall') {
            if (e.vs === 0)
                say(`성채를 뺏겼어! 모아둔 자원의 절반도 잃었어 (${w.place(e.at)})`, 'b');
            else if (e.by === 0)
                say(`${nm(e.vs)}의 성채를 뺏고 자원 절반을 가져왔어!`, 'g');
        }
        else if (e.type === 'era') {
            if (e.by === 0)
                say(`${ERAS[S.players[0].era]} 시대가 됐어! ${NEWS[S.players[0].era]}`, 'g');
            else if (met.has(e.by))
                say(`${nm(e.by)}, ${ERAS[S.players[e.by].era]} 시대로 갔어`);
        }
        else if (e.type === 'cap' && e.by === 0)
            say(`성채를 옮겼어 (${w.place(e.at)})`);
        else if (e.type === 'dead' && e.vs) {
            if (met.has(e.vs))
                say(`${nm(e.vs)}, 멸망`);
        }
    }
    if (S.ev.length)
        evAt = S.ev[S.ev.length - 1].t;
    if (lostN && S.t - lostT > 2.5) {
        say(`${w.place(lostAt)}${lostN > 1 ? ` 등 ${lostN}칸을` : ' 땅을'} 뺏겼어`, 'b');
        lostN = 0;
        lostT = 0;
    }
    const p = S.players[0];
    if (S.winner >= 0 || !p.alive)
        over();
}
const span = () => net ? wait(S.t) : clock(S.t);
function over() { if (!running)
    return; running = false; if (!net)
    localStorage.removeItem(KEY); const p = S.players[0], win = S.winner === 0; put('endT', win ? '승리!' : p.alive ? '패배' : '멸망'); const q = S.players[S.winner] ?? p, end = !!net?.till && q.lands < goalNow(w, S.t); put('endB', S.players[S.winner] && end ? `서버가 끝날 때 ${win ? '내' : `${esc(q.name)}의`} 땅이 ${num(q.lands)}칸으로 제일 많았어.` : win ? `${span()} 만에 땅 ${p.lands}칸을 차지했어.` : S.winner > 0 ? `${esc(q.name)}이 땅 ${q.lands}칸을 차지했어.` : `${span()} 동안 버텼어.`); lab($('eNew'), net ? '서버 목록으로' : '새 판'); $('end').showModal(); }
/* ---------- 조작 ---------- */
function cellAt(px, py) { let k = view.cellOf(...view.land(px, py)); if (k < 0)
    return -1; let i = view.at[k]; if (i >= 0 && view.hgt[i] > 3) {
    k = view.cellOf(...view.land(px, py, view.hgt[i]));
    if (k >= 0 && view.at[k] >= 0)
        i = view.at[k];
} return i; }
function armyAt(px, py) { if (!S)
    return; let b, d = small() ? 26 : 20; for (const a of S.armies)
    if (a.o === 0) {
        const [x, y] = spot(a), q = Math.hypot(x - px, y - py);
        if (q < d) {
            d = q;
            b = a;
        }
    } return b; }
function zoom(k, px = W / 2, py = H / 2) { const [x, y] = view.land(px, py); cam.z = Math.max(Math.min(W / 5600, .15), .05, Math.min(5, cam.z * k)); view.aim(cam); const [a, b] = view.land(px, py); cam.x += x - a; cam.y += y - b; bound(); }
/** 땅을 손가락에 붙여서 끈다 */
function pan(px, py, dx, dy) { const [a, b] = view.land(px - dx, py - dy), [x, y] = view.land(px, py); cam.x -= x - a; cam.y -= y - b; bound(); }
let lim = { a: 0, b: 0, c: 0, d: 0 };
function bound() { cam.x = Math.max(lim.a, Math.min(lim.b, cam.x)); cam.y = Math.max(lim.c, Math.min(lim.d, cam.y)); view.aim(cam); dirty = true; }
function centre(i, z = cam.z) { cam.x = w.x[i]; cam.y = w.y[i]; cam.z = z; bound(); }
/** 지금 고른 병력으로 to까지 길을 이어 그린다 */
function extend(to) { if (!draw || to < 0 || w.t[to] === 2)
    return; if (fields(S, 0, 9).includes(draw[0]) && pend.c === draw[0]) {
    if (hop(w, S, 0, [draw[0], to]))
        draw = [draw[0], to];
    return;
} const e = draw[draw.length - 1]; if (to === e)
    return; const k = draw.indexOf(to); if (k >= 0) {
    draw.length = k + 1;
    return;
} if (w.adj[e].includes(to) && !(draw.length === 1 && isPort(S, 0, e))) {
    draw.push(to);
    return;
} const q = draw.length === 1 && isPort(S, 0, e) ? voyage(e, to) : fast(e, to); if (q && q.length < (q.some(i => i >= w.n) ? 120 : 16))
    for (const i of q.slice(1)) {
        const j = draw.indexOf(i);
        if (j >= 0)
            draw.length = j + 1;
        else
            draw.push(i);
    } }
const fast = (a, b, skip = -1) => route(w, a, b, i => i !== skip, i => { const o = seen.has(i) ? S.owner[i] : -1; return o === 0 ? -.3 * RULES.step[w.t[i]] : o > 0 && !friend(S, 0, o) ? .6 + S.troops[i] / RULES.unit * .03 + (S.bld[i] === 4 ? 8 : 0) : 0; }, i => isPort(S, 0, i)), voyage = (p, to) => { const v = [...w.sail[p]].sort((a, b) => Math.hypot(w.x[a] - w.x[to], w.y[a] - w.y[to]) - Math.hypot(w.x[b] - w.x[to], w.y[b] - w.y[to]))[0], q = v === undefined ? null : fast(v, to, p); return q && [p, ...q]; };
/** 길마다 똑같이 나눠서 보낸다. 부대를 골랐으면 그 부대에서, 아니면 나라 병력에서 */
function go(list) {
    if (!S || !list.length)
        return;
    if (fireFrom >= 0) {
        const [f, c] = list[0], e = whyFire(w, S, 0, f, c);
        if (e)
            say(e, 'b');
        else if (net)
            order({ k: 'fire', path: [f, c] });
        else {
            fire(w, S, 0, f, c);
            say('미사일을 쐈어!', 'g');
        }
        clear();
        dirty = true;
        return;
    }
    const a = S.armies.find(q => q.id === selArmy), all = a ? a.n : S.players[0].pool, n = Math.floor(all * ratio / list.length), whole = !!a && list.length === 1 && ratio === 1;
    if (n < 1)
        say(list.length > 1 ? '나눠 보내기엔 병력이 모자라' : '보낼 병력이 없어', 'b');
    else if (net) {
        const l = list.map(path => whole ? { k: 'reroute', id: a.id, path } : a ? { k: 'split', id: a.id, path, n } : { k: 'send', path, n });
        order(l.length > 1 ? { k: 'many', list: l } : l[0]);
    }
    else {
        let ok = 0;
        const id = a?.id ?? -1;
        for (const path of list)
            if (whole ? reroute(w, S, 0, id, path) : a ? split(w, S, 0, id, path, n) : send(w, S, 0, path, n))
                ok++;
        if (!ok)
            say(a?.fight || a?.held ? '싸우는 중에는 못 나눠. 100%로 보내거나 회군해' : '지금은 보낼 수 없어', 'b');
        else {
            coach = Math.max(coach, 1);
            if (S.armies.filter(q => q.o === 0).length > 2)
                coach = Math.max(coach, 2);
        }
    }
    ways = [];
    sel = selArmy = hopFrom = -1;
    dirty = true;
}
/** 남의 땅이나 빈 땅을 한 줄로 */
function land(c) { if (!S)
    return ''; const o = S.owner[c]; return `${w.place(c)} · ${SHAPE[w.t[c]]} · ${o > 0 ? S.players[o].name + (S.bld[c] ? ' ' + BUILD[S.bld[c]] : '') : '주인 없음'} · ${friend(S, 0, o) ? '동맹이라 그냥 지나가' : guarded(S, o) ? '새로 들어와서 보호받는 중' : `뺏으려면 ${cost(c)}명`}`; }
/** 보낼 비율을 고른다. 고른 것을 또 누르면 풀린다(0). 풀린 동안은 지도를 눌러도 부대가 안 움직이고 건물과 땅만 골라진다 */
let held = 1;
function rate(q) { if (q === ratio) {
    held = q;
    ratio = 0;
    clear();
    say('부대 보내기를 껐어. 비율을 누르면 다시 켜져');
}
else
    ratio = q; dirty = true; board(); }
/** 갈 곳을 더하거나, 이미 고른 곳이면 뺀다 */
function aim(c) {
    if (!S || c < 0)
        return;
    if (fireFrom >= 0) {
        if (c === fireFrom)
            return;
        if (w.t[c] === 2 || w.far(fireFrom, c) > reachShell(S, 0))
            say(`${reachShell(S, 0)}칸 안의 땅만 쏠 수 있어`, 'b');
        else
            ways = [[fireFrom, c]];
        return;
    }
    if (w.t[c] === 2) {
        say('높은 산은 지나갈 수 없어', 'b');
        return;
    }
    const k = ways.findIndex(l => l[l.length - 1] === c);
    if (k >= 0) {
        ways.splice(k, 1);
        return;
    }
    if (ways.length >= 12) {
        say('한 번에 12곳까지야', 'b');
        return;
    }
    const a = S.armies.find(q => q.id === selArmy);
    if (a && here(a) === c)
        return;
    if (hopFrom >= 0 && !hop(w, S, 0, [hopFrom, c])) {
        say(`${reachAir(S, 0)}칸 안에만 내릴 수 있어`, 'b');
        return;
    }
    const l = hopFrom >= 0 ? [hopFrom, c] : a ? fast(here(a), c) : reach(c);
    if (!l || l.length < 2) {
        say('그쪽으로 가는 길이 없어', 'b');
        eye = net && !ways.length ? S.owner[c] : -1;
        return;
    }
    eye = -1;
    ways.push(l);
    const o = seen.has(c) ? S.owner[c] : -1;
    if (small())
        $('log').textContent = '';
    if (o !== 0)
        say(land(c));
}
const pts = new Map();
let mode = '', from = { x: 0, y: 0 }, moved = 0, gap = 0;
cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    touched = performance.now();
    asked.clear();
    if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        gap = Math.hypot(a.x - b.x, a.y - b.y);
        mode = 'pinch';
        draw = null;
        return;
    }
    moved = 0;
    from = { x: e.clientX, y: e.clientY };
    mode = 'pan';
    if (!S || pick || menu && !mode2)
        return;
    const a = armyAt(e.clientX, e.clientY), c = cellAt(e.clientX, e.clientY);
    if (mode2) {
        if (mode2 === 4 && c >= 0 && S.owner[c] === 0)
            mode = 'lay';
        return;
    }
    if (!ratio)
        return;
    if (a) {
        mode = 'draw';
        draw = [here(a)];
        pend = { a: a.id, c: -1 };
    }
    else if (c >= 0 && (bases(S, 0).includes(c) || isPort(S, 0, c) || fields(S, 0, 9).includes(c)) && fireFrom < 0) {
        mode = 'draw';
        draw = [c];
        pend = { a: -1, c };
    }
};
let pend = { a: -1, c: -1 };
cv.onpointermove = e => {
    const p = pts.get(e.pointerId);
    if (!p)
        return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (mode === 'pinch' && pts.size >= 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        pan((a.x + b.x) / 2, (a.y + b.y) / 2, dx / 2, dy / 2);
        if (gap)
            zoom(d / gap, (a.x + b.x) / 2, (a.y + b.y) / 2);
        gap = d;
        return;
    }
    moved = Math.max(moved, Math.hypot(e.clientX - from.x, e.clientY - from.y));
    if (moved < 7)
        return;
    if (mode === 'lay') {
        place(cellAt(from.x, from.y), true);
        place(cellAt(e.clientX, e.clientY), true);
        dockView();
        return;
    }
    if (mode === 'draw' && draw) {
        if (pend.a >= 0) {
            if (selArmy !== pend.a)
                ways = [];
            selArmy = pend.a;
            sel = -1;
            const a = S.armies.find(q => q.id === pend.a);
            if (!a) {
                draw = null;
                mode = 'pan';
                return;
            }
            if (here(a) !== draw[0])
                draw = [here(a)];
        }
        else {
            sel = selArmy = -1;
            ways = [];
        }
        extend(cellAt(e.clientX, e.clientY));
        dirty = true;
        dockView();
    }
    else if (mode === 'pan')
        pan(e.clientX, e.clientY, dx, dy);
};
cv.onpointerup = cv.onpointercancel = e => {
    pts.delete(e.pointerId);
    if (mode === 'pinch') {
        if (!pts.size)
            mode = '';
        return;
    }
    const tap = moved < 7 && e.type === 'pointerup', d = draw, m = mode;
    draw = null;
    mode = '';
    dirty = true;
    if (!tap && pick)
        return;
    if (!tap) {
        if (m === 'draw' && d && d.length > 1 && e.type === 'pointerup') {
            ways = [];
            go([d]);
        }
        board();
        return;
    }
    const c = cellAt(e.clientX, e.clientY);
    if (!S || pick) {
        if (c >= 0) {
            if (w.t[c] === 2 || !w.adj[c].length)
                say('높은 산에서는 시작할 수 없어', 'b');
            else if (pick) {
                const o = S.owner[c];
                if (o > 0)
                    say(`${S.players[o].name}의 땅이야. 다른 데를 골라줘`, 'b');
                else {
                    pickAt = c;
                    lobbyView();
                }
            }
            else if (room) {
                busy = true;
                ask('pick', { g: room.g, c }).then(r => { busy = false; if (r.ok)
                    lobbyView(r);
                else
                    say(r.why, 'b'); });
            }
            else {
                pickAt = c;
                put('pick', `<b>${w.place(c)}</b> · ${SHAPE[w.t[c]]}`);
            }
        }
        return;
    }
    if (menu && !mode2) {
        menu = false;
        board();
        return;
    }
    if (mode2) {
        place(c);
        board();
        return;
    }
    const a = armyAt(e.clientX, e.clientY);
    if (c < 0) {
        clear();
        board();
        return;
    }
    if (hopFrom >= 0 || fireFrom >= 0) {
        aim(c);
        board();
        return;
    }
    if (!ratio) {
        const on = sel === c, o = S.owner[c];
        clear();
        if (o === 0) {
            if (!on)
                sel = c;
        }
        else {
            eye = net && o > 0 ? o : -1;
            if (w.t[c] !== 2)
                say(land(c));
        }
        board();
        return;
    }
    if (a && !ways.length) {
        const on = selArmy === a.id;
        clear();
        if (!on)
            selArmy = a.id;
        board();
        return;
    }
    if (selArmy < 0 && !ways.length && S.owner[c] === 0) {
        const on = sel === c;
        clear();
        if (!on)
            sel = c;
        board();
        return;
    }
    sel = -1;
    aim(c);
    board();
};
cv.onwheel = e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0014), e.clientX, e.clientY); };
$('zi').onclick = () => zoom(1.35);
$('zo').onclick = () => zoom(1 / 1.35);
$('zc').onclick = () => { if (S && S.players[0].capital >= 0)
    centre(S.players[0].capital); };
document.querySelectorAll('#ratio button').forEach(b => b.onclick = () => rate(+b.dataset.q));
$('back').onclick = () => { if (net) {
    order({ k: 'recall', id: selArmy });
    selArmy = -1;
    board();
    return;
} if (S) {
    if (recall(w, S, 0, selArmy))
        say('가까운 수도나 막사, 항구로 돌아가');
    else
        say('돌아갈 길이 없어. 이어진 내 땅이나 항구가 있어야 해', 'b');
} selArmy = -1; board(); };
$('fly').onclick = () => { hopFrom = sel; sel = -1; dirty = true; board(); };
$('fire').onclick = () => { fireFrom = sel; sel = -1; dirty = true; board(); };
document.addEventListener('click', e => { const d = e.target.closest('[data-al]')?.dataset.al; if (!d || !S || !net)
    return; const [k, i] = d.split(':'), nm = S.players[+i].name; if (k === 'part' && !confirm(`${nm}, 동맹을 깰까? ${wait(RULES.pact[1])} 뒤에 끝나고, 그때부터 서로 공격할 수 있어. 그때 상대 땅에 있는 부대는 나라 병력으로 돌아와.`))
    return; const had = net.view.asks.in.includes(+i); order({ k, id: +i }).then(() => { if (!net)
    return; if (k === 'ally' && !had && net.view.asks.out.includes(+i))
    say(`${nm}에게 동맹을 신청했어`, 'g'); if (k === 'part' && pact(S, 0, +i)?.end)
    say(`동맹을 깼어. ${wait(RULES.pact[1])} 뒤에 끝나`); }); clear(); dirty = true; board(); });
$('go').onclick = () => { go(ways); board(); };
$('late').onclick = () => { late = true; board(); };
document.querySelectorAll('#hours button').forEach(b => b.onclick = () => { if (net && ways.length) {
    const l = ways.map(path => ({ k: 'later', path, q: ratio / ways.length, wait: +b.dataset.h * 3600 / net.speed }));
    order(l.length > 1 ? { k: 'many', list: l } : l[0]);
    say(`${b.dataset.h}시간 뒤 보내기로 예약했어`, 'g');
} ways = []; late = false; dirty = true; board(); });
$('nearL').onclick = e => { const d = e.target.closest('button')?.dataset.c; if (d) {
    centre(+d, Math.max(cam.z, .9));
    board();
} };
const drawer = (id, on) => { $(id).classList.toggle('on', on); $(id + 'B').setAttribute('aria-expanded', String(on)); };
for (const id of ['rank', 'mine'])
    $(id + 'B').onclick = () => { const on = !$(id).classList.contains('on'); if (small())
        for (const q of ['rank', 'mine'])
            drawer(q, false); drawer(id, on); };
if (innerWidth >= 760)
    for (const id of ['rank', 'mine'])
        drawer(id, true);
$('map').addEventListener('pointerdown', () => { if (small())
    for (const q of ['rank', 'mine'])
        drawer(q, false); });
$('strip').onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (t) {
    $('log').textContent = '';
    say(t);
} };
$('cit').onclick = $('toCit').onclick = () => { castle(); $('castle').showModal(); };
$('cNo').onclick = () => $('castle').close();
$('card').onclick = $('cCard').onclick = () => { $('castle').close(); chosen = ''; deck(); $('cards').showModal(); };
$('kNo').onclick = () => $('cards').close();
$('cardsB').onclick = e => { const d = e.target.closest('[data-card]')?.dataset.card; if (d) {
    chosen = d;
    deck();
} };
$('kGo').onclick = () => { if (!S || !chosen)
    return; const [e, k] = chosen.split(':').map(Number), nm = CARDS[e][k]; chosen = ''; if (net)
    order({ k: 'card', b: e, n: k }).then(() => { if (S?.players[0].cards?.[e] === k)
        say(`${nm[0]}: ${nm[1]}`, 'g'); });
else {
    const q = choose(S, 0, e, k);
    say(q || `${nm[0]}: ${nm[1]}`, q ? 'b' : 'g');
    tally(w, S);
} if (owed(S.players[0]).length <= (net ? 1 : 0))
    $('cards').close(); dirty = true; board(); };
$('cUp').onclick = () => { if (!S)
    return; if (net)
    order({ k: 'era' });
else if (raiseEra(S, 0))
    say(`${ERAS[S.players[0].era + 1]} 시대로 올리기 시작했어`, 'g'); board(); };
for (const k of [0, 1])
    $('cB' + k).onclick = e => { if (!S)
        return; const n = +e.currentTarget.dataset.n; if (net)
        order({ k: 'buy', b: k, n });
    else
        trade(S, 0, k, n); board(); };
$('open').onclick = () => { menu = true; ways = []; board(); };
document.querySelectorAll('#kinds button').forEach(b => b.onclick = () => { const f = S && full(S, 0, +b.dataset.k); if (f) {
    say(f, 'b');
    return;
} mode2 = +b.dataset.k; if (sel >= 0)
    place(sel); sel = -1; dirty = true; board(); });
$('put').onclick = () => { if (!S)
    return; const q = reach(sel); if (q && S.bld[sel] !== 3) {
    ways = [q];
    sel = -1;
}
else if (q)
    go([q]);
else
    say('탑까지 가는 길이 없어', 'b'); board(); };
$('pull').onclick = () => { if (!S)
    return; if (net) {
    order({ k: 'empty', c: sel });
    return;
} say(empty(S, 0, sel) ? '탑의 병력이 나라 병력으로 돌아왔어' : '싸우는 중에는 못 빼'); dirty = true; board(); };
$('raze').onclick = () => { if (!S)
    return; if (net) {
    order({ k: 'raze', c: sel });
    return;
} const k = BUILD[S.bld[sel]]; say(raze(S, 0, sel) ? `${k}, 없앴어` : '싸우는 중에는 못 없애'); view.stale(); dirty = true; board(); };
$('none').onclick = () => { clear(); dirty = true; board(); };
$('mineL').onclick = e => { const d = e.target.closest('button')?.dataset; if (!d || !S)
    return; if (d.x) {
    if (net)
        order({ k: 'cancel', id: +d.x });
    else {
        act(w, S, 0, { k: 'cancel', id: +d.x });
        board();
    }
    return;
} clear(); if (d.c) {
    sel = +d.c;
    centre(sel, Math.max(cam.z, .8));
}
else {
    if (!ratio)
        ratio = held;
    selArmy = +d.m;
    const a = S.armies.find(q => q.id === selArmy);
    if (a)
        centre(here(a), Math.max(cam.z, .8));
} if (small())
    drawer('mine', false); board(); };
$('pause').onclick = () => { if (net || !S || S.winner >= 0)
    return; running = !running; dirty = true; board(); };
$('menu').onclick = () => { if (!net)
    running = false; board(); put('mCode', net?.till ? `${nick(net.open, net.no)}. ${when(net.till)}에 끝나` : ''); $('mBell').hidden = !signed() || !reachable; lab($('mBell'), bellT()); $('mQuit').hidden = !net; lab($('mAuto'), `자동 수비: ${auto(S, 0) ? '켬' : '끔'}`); lab($('mNew'), net ? '서버 목록으로' : '그만두고 새로 하기'); $('mn').showModal(); };
$('mAuto').onclick = () => { if (!S)
    return; const on = auto(S, 0) ? 0 : 1, done = () => { if (!S)
    return; lab($('mAuto'), `자동 수비: ${auto(S, 0) ? '켬' : '끔'}`); say(auto(S, 0) ? '자동 수비를 켰어. 건물과 부대가 둘레까지 지켜' : '자동 수비를 껐어. 건물과 부대가 제자리 한 칸만 지켜', 'g'); dirty = true; board(); }; if (net)
    order({ k: 'auto', n: on }).then(done);
else {
    S.players[0].still = !on;
    cover(w, S);
    done();
} };
$('mGo').onclick = () => { $('mn').close(); running = true; board(); };
$('mBell').onclick = () => bell();
$('mQuit').onclick = async () => { if (!net || !confirm('정말 이 서버에서 나갈까? 내 나라는 사라지고 땅은 빈 땅이 돼. 이 서버에는 다시 못 들어와.'))
    return; const r = await ask('quit', { g: net.g }); $('mn').close(); if (r.ok)
    out();
else
    say(r.why, 'b'); };
$('tNet').onclick = () => { pickAt = -1; lobbyView(); };
$('aNo').onclick = () => $('away').close();
$('mNew').onclick = $('eNew').onclick = () => { if (net) {
    $('mn').close();
    $('end').close();
    out();
    return;
} $('mn').close(); $('end').close(); localStorage.removeItem(KEY); title(); };
$('mRule').onclick = $('tRule').onclick = () => $('rule').showModal();
$('rNo').onclick = () => $('rule').close();
document.onkeydown = e => { if (document.querySelector('dialog[open]') || !S || pick)
    return; if (e.code === 'Space') {
    e.preventDefault();
    $('pause').click();
}
else if (e.code === 'Escape')
    $('none').click();
else if (e.code === 'KeyC')
    $('zc').click();
else if (e.code === 'KeyB')
    $('open').click();
else if (e.code === 'KeyE')
    $('cit').click();
else if (e.code === 'Enter' && ways.length)
    $('go').click();
else if (/^Digit[1-4]$/.test(e.code))
    rate(+e.code[5] / 4); };
document.querySelectorAll('#lv button').forEach(b => b.onclick = () => { level = +b.dataset.l; document.querySelectorAll('#lv button').forEach(q => q.setAttribute('aria-pressed', String(q === b))); });
function title() { S = null; pick = null; running = false; clear(); met.clear(); pickAt = -1; coach = 0; document.body.classList.add('title'); put('pick', '지도에서 시작할 땅을 눌러줘. 안 고르면 아무 데나 잡아 줘'); $('tCont').hidden = !saved(); whole(); }
function whole() { cam.x = (lim.a + lim.b) / 2; cam.y = (lim.c + lim.d) / 2; cam.z = Math.min((W - (small() ? 0 : 380)) / (lim.b - lim.a + 300), H / (lim.d - lim.c + 300)); if (!small())
    cam.x -= 190 / cam.z;
else
    cam.y += H * .22 / cam.z; view.aim(cam); dirty = true; }
function start() { let c = pickAt; if (c < 0)
    do
        c = Math.floor(Math.random() * w.n);
    while (w.t[c] === 2 || w.adj[c].length < 4); S = newGame(w, c, '내 나라', Math.floor(Math.random() * 1e9), level); S.map = mapId; play(); }
function play() { document.body.classList.remove('title'); evAt = S.ev.length ? S.ev[S.ev.length - 1].t : 0; lostN = 0; running = true; look(); centre(S.players[0].capital, small() ? 1.15 : 1.5); board(); }
/** 지난번에 고른 지도 */
function near0() { try {
    return localStorage.getItem('hex-map') ?? 'asia';
}
catch {
    return 'asia';
} }
let turning = false;
for (const [id, d] of [['mapL', -1], ['mapR', 1]])
    $(id).onclick = async () => { if (turning)
        return; turning = true; const l = Object.keys(MAPS), n = l[(l.indexOf(mapId) + d + l.length) % l.length]; put('mapN', `<b>${MAPS[n][0]}</b> <small>펼치는 중</small>`); try {
        await useMap(n);
        try {
            localStorage.setItem('hex-map', n);
        }
        catch { /* 기억 못 해도 계속 */ }
        title();
    }
    catch {
        say('지도를 못 불러왔어. 인터넷을 확인해줘', 'b');
        put('mapN', `<b>${MAPS[mapId][0]}</b> <small>땅 ${num(w.land)}칸</small>`);
    } turning = false; };
const saved = () => { try {
    return localStorage.getItem(KEY);
}
catch {
    return null;
} };
$('tGo').onclick = start;
$('tCont').onclick = async () => { try {
    const t = JSON.parse(saved());
    await useMap(t.map ?? 'asia');
    S = t;
    mend(S);
    tally(w, S);
    coach = 2;
    play();
}
catch {
    say('저장된 판을 못 열었어', 'b');
} };
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(small() ? 1.6 : 2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; if (view) {
    q = Math.min(q, best());
    view.resize(W, H, q);
    view.aim(cam);
} dirty = true; }
addEventListener('resize', size);
/** 기기가 버거워하면 입체 화면의 화질을 낮추고, 여유가 있으면 다시 올린다 */
let q = 1.25, slow = 0, quick = 0, cap = 0;
const best = () => Math.min(devicePixelRatio || 1, small() ? 1.6 : 1.5);
function tune(d) { if (d > 200)
    return; if (d > 22) {
    slow++;
    quick = 0;
}
else {
    quick++;
    slow = Math.max(0, slow - .5);
} if (slow > 14) {
    slow = 0;
    if (q > .7) {
        view.quality(q = Math.max(.7, q * .82));
        dirty = true;
    }
    else
        cap = 32;
}
else if (quick > 600 && q < best()) {
    quick = 0;
    view.quality(q = Math.min(best(), q * 1.12));
    dirty = true;
} }
let acc = 0, tb = 0, ts = 0, tr = 0;
let wasDrawn = false;
function frame(now) {
    requestAnimationFrame(frame);
    const gap0 = now - last, dt = Math.min(.5, gap0 / 1000);
    last = now;
    if (wasDrawn)
        tune(gap0);
    wasDrawn = false;
    if (S && net && !document.hidden) {
        glide(dt);
        if (now - tb > 500) {
            tb = now;
            board();
            view.stale();
        }
        if (now - tr >= cap)
            dirty = true;
    }
    if (S && !net && running && !document.hidden) {
        acc += dt;
        while (acc >= .1) {
            acc -= .1;
            step(w, S, .1);
            orders(w, S);
            runAI(w, S, .1);
        }
        if (now - tb > 250) {
            tb = now;
            look();
            events();
            board();
        }
        if (now - ts > 8000) {
            ts = now;
            try {
                localStorage.setItem(KEY, JSON.stringify(S));
            }
            catch { /* 저장 못 해도 계속 */ }
        }
        if (now - tr >= cap)
            dirty = true;
    }
    if (view.busy() && now - tr >= cap)
        dirty = true;
    if (dirty) {
        dirty = false;
        tr = now;
        render(now);
        wasDrawn = true;
    }
}
size();
useMap(MAPS[near0()] ? near0() : 'asia').then(() => { title(); $('load').remove(); requestAnimationFrame(frame); document.fonts?.ready.then(() => dirty = true); }).catch(() => { $('load').textContent = '이 기기에서는 입체 지도를 열 수 없어. 다른 브라우저로 열어 줘'; });

// 멀티플레이. 게임 규칙은 모르고, "누가 어떤 명령을 몇 번째 차례에 내렸는지"만 모두에게 똑같이 돌린다.
//
// 방장이 0.5초마다 프레임(그동안 모인 명령)을 돌리고, 모두가 같은 프레임을 같은 순서로 실행한다. 게임 계산은 각자 한다.
// 10초마다 결과를 견줘서 어긋난 사람은 방장의 상태를 통째로 받아 맞춘다. 방장이 사라지면 다음 자리 사람이 이어받는다.
/** 중계 서버. 실시간 중계(broadcast)만 쓰고 데이터베이스는 건드리지 않는다. 공개용 키라 페이지에 있어도 된다 */
const RELAY = 'wss://jchkcapuukwuurclchid.supabase.co/realtime/v1/websocket?vsn=1.0.0&apikey=sb_publishable_xHEkhPTXooT5HSNMTedm2g_mVTC8wAd';
export const SEATS = 8;
const FRAME = 500, STEPS = 2, HI = 4000, GONE = 12000, SILENT = 4500, CHECK = 20;
// ── 압축 ──
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192)
    s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const pipe = async (d, z) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(z)).arrayBuffer());
async function pack(s) { return typeof CompressionStream === 'undefined' ? 'j' + s : 'z' + b64(await pipe(s, new CompressionStream('gzip'))); }
async function unpack(s) { return s[0] === 'j' ? s.slice(1) : new TextDecoder().decode(await pipe(Uint8Array.from(atob(s.slice(1)), c => c.charCodeAt(0)), new DecompressionStream('gzip'))); }
/** 탭이 뒤로 가도 느려지지 않는 시계 */
function ticker(f) {
    try {
        const u = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),100)'])), k = new Worker(u);
        k.onmessage = f;
        return () => { k.terminate(); URL.revokeObjectURL(u); };
    }
    catch {
        const n = setInterval(f, 100);
        return () => clearInterval(n);
    }
}
export class Net {
    id;
    name;
    code;
    making;
    g;
    url;
    phase = 'join';
    host = '';
    lobby = { map: 'east', level: 1, seats: [] };
    /** 중계 서버에 붙어 있는지 */
    online = false;
    ws = null;
    ref = 1;
    stop;
    dead = false;
    retry = 0;
    beat = 0;
    alive = 0;
    e = 0;
    k = 0;
    half = 0;
    out = 0;
    frames = new Map();
    orders = [];
    heard = new Map();
    lastHost = 0;
    hiAt = 0;
    nextAt = 0;
    hold = 0;
    tickAt = 0;
    born = performance.now();
    mine = new Map();
    theirs = new Map();
    need = false;
    askAt = 0;
    owe = false;
    acc = 0;
    pumpAt = 0;
    snapping = false;
    /** 받은 상태를 화면에 올리는 동안은 게임을 돌리지 않는다 */
    busy = false;
    constructor(id, name, code, making, g, url = RELAY) {
        this.id = id;
        this.name = name;
        this.code = code;
        this.making = making;
        this.g = g;
        this.url = url;
        if (making)
            this.lobby = making;
        this.stop = ticker(() => this.tick());
        this.connect();
    }
    get isHost() { return this.host === this.id; }
    get seat() { return this.lobby.seats.findIndex(s => s.id === this.id); }
    /** 방장 소식이 끊겨서 게임이 멈춰 있는지 */
    get waiting() { return this.phase === 'play' && (!this.online || this.need || !this.isHost && performance.now() - this.lastHost > 2500); }
    // ── 연결 ──
    connect() {
        if (this.dead)
            return;
        const ws = this.ws = new WebSocket(this.url), topic = `realtime:civ-${this.code}`, join = String(this.ref++);
        ws.onopen = () => { this.alive = performance.now(); ws.send(JSON.stringify({ topic, event: 'phx_join', ref: join, join_ref: join, payload: { config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false } } })); };
        ws.onmessage = q => {
            if (this.ws !== ws)
                return;
            this.alive = performance.now();
            let m;
            try {
                m = JSON.parse(q.data);
            }
            catch {
                return;
            }
            if (m.event === 'phx_reply' && m.ref === join) {
                if (m.payload?.status === 'ok')
                    this.opened();
                else {
                    console.error('방에 들어가지 못함', m.payload);
                    ws.close();
                }
            }
            else if (m.event === 'broadcast' && m.payload?.event === 'm')
                this.hear(m.payload.payload);
            else if ((m.event === 'phx_error' || m.event === 'phx_close') && m.topic === topic)
                ws.close();
        };
        ws.onclose = () => { if (this.ws !== ws || this.dead)
            return; this.ws = null; this.online = false; this.g.changed(); if (this.phase === 'join' && this.retry > 2) {
            this.quit('서버에 연결하지 못했어. 인터넷 상태를 확인해 줘');
            return;
        } setTimeout(() => this.connect(), Math.min(8000, 700 * 2 ** this.retry++)); };
    }
    opened() {
        this.online = true;
        this.retry = 0;
        const now = performance.now();
        this.lastHost = now;
        this.hold = now + 1500;
        this.hiAt = 0;
        if (this.phase === 'join')
            this.born = now;
        if (this.phase === 'play' && !this.isHost)
            this.need = true;
        this.hi(true);
        this.g.changed();
    }
    send(m) { if (this.ws?.readyState === 1 && this.online)
        this.ws.send(JSON.stringify({ topic: `realtime:civ-${this.code}`, event: 'broadcast', ref: String(this.ref++), payload: { type: 'broadcast', event: 'm', payload: { ...m, i: this.id } } })); }
    hi(fresh = false) { this.hiAt = performance.now(); if (this.making) {
        this.send({ t: 'ask' });
        return;
    } this.send({ t: 'hi', n: this.name, p: this.lobby.seats[this.seat]?.pick ?? -1, fresh }); }
    tell() { this.send({ t: 'lob', e: this.e, l: this.lobby, play: this.phase === 'play' }); }
    quit(why) { this.leave(); this.g.closed(why); }
    leave() { if (this.dead)
        return; this.send({ t: 'bye' }); this.dead = true; this.stop(); const ws = this.ws; this.ws = null; setTimeout(() => ws?.close(), 200); }
    // ── 받은 말 ──
    hear(m) {
        if (!m || typeof m.i !== 'string' || m.i === this.id)
            return;
        const now = performance.now();
        if (m.i.length > 40)
            return;
        if (m.t !== 'bye')
            this.heard.set(m.i, now);
        switch (m.t) {
            case 'hi': {
                if (this.phase === 'join')
                    return;
                if (!this.isHost)
                    return;
                const n = String(m.n ?? '').trim().slice(0, 10) || '이름 없음', at = this.lobby.seats.find(s => s.id === m.i);
                if (this.phase === 'play') {
                    if (m.fresh) {
                        if (at)
                            this.tell();
                        else
                            this.send({ t: 'no', to: m.i, why: '이미 시작한 방이야' });
                    }
                    return;
                }
                if (!at) {
                    if (this.lobby.seats.length >= SEATS) {
                        this.send({ t: 'no', to: m.i, why: '방이 꽉 찼어' });
                        return;
                    }
                    this.lobby.seats.push({ id: m.i, name: n, pick: -1 });
                    this.g.say(`${n} 입장`);
                }
                else {
                    at.name = n;
                    let p = Number.isInteger(m.p) ? m.p : -1;
                    if (this.lobby.seats.some(s => s !== at && s.pick === p))
                        p = -1; /* 거의 동시에 고르면 먼저 닿은 쪽이 갖는다 */
                    if (at.pick === p && !m.fresh)
                        return;
                    at.pick = p;
                }
                this.tell();
                this.g.changed();
                return;
            }
            case 'ask':
                if (this.isHost)
                    this.tell();
                return;
            case 'lob': {
                if (m.e < this.e) {
                    if (this.isHost)
                        this.tell();
                    return;
                }
                if (this.making) {
                    this.making = null;
                    this.quit('taken');
                    return;
                } // 만들려던 코드를 이미 누가 쓰고 있다
                if (this.isHost && m.e === this.e && this.id < m.i) {
                    this.tell();
                    return;
                }
                const moved = this.host && this.host !== m.i, my = this.lobby.seats[this.seat]?.pick, map = this.lobby.map;
                this.e = m.e;
                this.host = m.i;
                this.lastHost = now;
                if (!m.l?.seats?.some((s) => s.id === this.id)) {
                    if (m.play)
                        this.quit('이미 시작한 방이야');
                    else if (this.phase === 'lobby')
                        this.hi(true);
                    return;
                }
                if (m.play) {
                    this.lobby = m.l;
                    if (this.phase !== 'play') {
                        this.phase = 'play';
                        this.need = true;
                    }
                    this.ask();
                    this.g.changed();
                    return;
                }
                this.lobby = m.l;
                if (this.phase === 'join')
                    this.phase = 'lobby';
                else if (my !== undefined && my >= 0 && this.lobby.map === map && this.lobby.seats[this.seat].pick !== my && !this.lobby.seats.some(s => s.pick === my))
                    this.lobby.seats[this.seat].pick = my; // 아직 방장에게 안 닿은 내 선택은 지키되, 남이 먼저 골랐으면 놓는다
                if (moved)
                    this.g.say(`${this.nameOf(m.i)} 님이 방장이 됐어`);
                this.g.changed();
                return;
            }
            case 'no':
                if (m.to === this.id)
                    this.quit(String(m.why));
                return;
            case 'bye': {
                this.heard.delete(m.i);
                if (m.i === this.host)
                    this.lastHost = now - SILENT;
                const n = this.nameOf(m.i);
                if (this.phase === 'lobby' && this.isHost) {
                    const i = this.lobby.seats.findIndex(s => s.id === m.i);
                    if (i >= 0) {
                        this.lobby.seats.splice(i, 1);
                        this.g.say(`${n} 퇴장`);
                        this.tell();
                        this.g.changed();
                    }
                }
                return;
            }
            case 'o':
                if (this.isHost && this.phase === 'play') {
                    const s = this.lobby.seats.findIndex(x => x.id === m.i);
                    if (s >= 0 && typeof m.c === 'string' && Array.isArray(m.a) && this.orders.length < 200)
                        this.orders.push([s, m.c, m.a]);
                }
                return;
            case 'f':
                this.frame(m);
                return;
            case 'sync':
                if (this.isHost && this.phase === 'play')
                    this.owe = true;
                return;
            case 'snap':
                void this.snap(m);
                return;
        }
    }
    nameOf(id) { return this.lobby.seats.find(s => s.id === id)?.name ?? '누군가'; }
    /** 남이 방장으로 말하고 있다. 내가 알던 것보다 새 방장이면 따른다 */
    follow(e, i) {
        if (e < this.e || e === this.e && this.host && i !== this.host && !(i < this.host)) {
            if (this.isHost)
                this.tell();
            return false;
        }
        if (i !== this.host) {
            const was = this.isHost;
            this.host = i;
            if (this.phase === 'play') {
                this.need = true;
                this.g.say(was ? '연결이 끊긴 사이 방장이 바뀌었어' : `${this.nameOf(i)} 님이 방장을 이어받았어`);
            }
        }
        this.e = e;
        this.lastHost = performance.now();
        return true;
    }
    frame(f) {
        if (this.phase !== 'play' || !this.follow(f.e, f.i) || f.k < this.k)
            return;
        if (!this.need && f.k > this.k && !this.frames.has(f.k - 1))
            this.need = true; // 중간이 빠졌다
        this.frames.set(f.k, f);
        if (f.h)
            this.judge(f.h[0], f.h[1], this.theirs, this.mine);
        if (this.need)
            this.ask();
    }
    ask() { const now = performance.now(); if (this.need && now - this.askAt > 3000) {
        this.askAt = now;
        this.send({ t: 'sync' });
    } }
    async snap(m) {
        if (this.busy || this.isHost && m.e <= this.e || m.e < this.e || this.phase === 'join' && !m.l?.seats?.some((s) => s.id === this.id))
            return;
        const newer = m.e > this.e || m.first || this.phase !== 'play';
        if (!newer && !this.need)
            return;
        const json = await unpack(m.z);
        if (this.dead || this.busy || m.e < this.e)
            return;
        if (this.host && this.host !== m.i && this.phase === 'play')
            this.g.say(`${this.nameOf(m.i)} 님이 방장을 이어받았어`);
        this.e = m.e;
        this.host = m.i;
        this.lastHost = performance.now();
        this.lobby = m.l;
        this.phase = 'play';
        const late = [...this.frames.values()].filter(f => f.k >= m.k && f.e === m.e);
        this.frames.clear();
        for (const f of [...m.f, ...late])
            this.frames.set(f.k, f);
        this.k = m.k;
        this.half = 0;
        this.acc = 0;
        this.mine.clear();
        this.theirs.clear();
        this.need = false;
        this.busy = true;
        try {
            await this.g.load(json, this.lobby, this.seat);
        }
        finally {
            this.busy = false;
        }
        this.g.changed();
    }
    async give(first = false) {
        this.owe = false;
        if (this.snapping) {
            this.owe = true;
            return;
        }
        this.snapping = true;
        try {
            const k = this.k, f = [...this.frames.values()].filter(x => x.k >= k), z = await pack(this.g.save());
            if (this.isHost)
                this.send({ t: 'snap', e: this.e, l: this.lobby, k, f, z, first });
        }
        finally {
            this.snapping = false;
        }
    }
    judge(k, h, mineMap, other) {
        const o = other.get(k);
        if (o === undefined) {
            mineMap.set(k, h);
            if (mineMap.size > 6)
                mineMap.delete(mineMap.keys().next().value);
            return;
        }
        other.delete(k);
        if (o !== h && !this.isHost) {
            console.warn('어긋남', k);
            this.need = true;
            this.ask();
        }
    }
    // ── 시계 ──
    tick() {
        const now = performance.now();
        if (this.dead)
            return;
        if (this.tickAt && now - this.tickAt > 3000) {
            this.hold = now + 1500;
            this.lastHost = Math.max(this.lastHost, now - 1000);
        }
        this.tickAt = now; // 잠들었다 깨면 그새 방장이 바뀌었는지부터 듣는다
        if (this.ws?.readyState === 1 && now - this.beat > 10000) {
            if (this.beat && now - this.alive > 21000) {
                this.ws.close();
                return;
            }
            this.beat = now;
            this.ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(this.ref++) }));
        }
        if (!this.online)
            return;
        if (this.phase === 'join') {
            if (this.making) {
                if (now - this.born > 1300) {
                    this.lobby = { ...this.making, seats: [{ id: this.id, name: this.name, pick: -1 }] };
                    this.making = null;
                    this.host = this.id;
                    this.phase = 'lobby';
                    this.tell();
                    this.g.changed();
                }
            }
            else if (now - this.born > 6000)
                this.quit('그런 방이 없어. 코드를 다시 확인해 줘');
            else if (now - this.hiAt > 1500)
                this.hi(true);
            return;
        }
        if (now - this.hiAt > (this.phase === 'lobby' && this.isHost ? 2000 : HI)) {
            if (this.isHost) {
                this.hiAt = now;
                if (this.phase === 'lobby')
                    this.tell();
            }
            else
                this.hi();
        }
        if (this.isHost)
            this.lead(now);
        else if (now > this.hold)
            this.inherit(now);
        if (this.phase === 'play') {
            if (this.need)
                this.ask();
            if (document.hidden)
                this.pump();
        }
    }
    lead(now) {
        const lost = (id) => id !== this.id && now - (this.heard.get(id) ?? 0) > GONE;
        if (this.phase === 'lobby') {
            const n = this.lobby.seats.length;
            this.lobby.seats = this.lobby.seats.filter(s => !lost(s.id));
            if (this.lobby.seats.length !== n) {
                this.tell();
                this.g.changed();
            }
            return;
        }
        if (now < this.hold) {
            this.nextAt = now;
            return;
        }
        if (now - this.nextAt > 2000)
            this.nextAt = now;
        while (now >= this.nextAt) {
            this.nextAt += FRAME;
            this.lobby.seats.forEach((s, i) => { const off = lost(s.id); if (off !== this.g.absent(i) && !this.orders.some(o => o[1] === '~sub' && o[0] === i))
                this.orders.push([i, '~sub', [off]]); });
            const f = { e: this.e, i: this.id, k: this.out++, c: this.orders };
            this.orders = [];
            const h = [...this.mine].pop();
            if (h) {
                f.h = h;
                this.mine.clear();
            }
            this.frames.set(f.k, f);
            this.send({ t: 'f', ...f });
        }
        if (this.owe && this.half === 0)
            void this.give();
    }
    /** 방장이 조용하면 앞자리 사람부터 차례로 이어받는다 */
    inherit(now) {
        if (now - this.lastHost < SILENT)
            return;
        const l = this.lobby.seats.filter(s => s.id !== this.host && (s.id === this.id || now - (this.heard.get(s.id) ?? 0) < 9000)), r = l.findIndex(s => s.id === this.id);
        if (r < 0 || now - this.lastHost < SILENT + r * 1500)
            return;
        if (this.phase === 'play' && this.need && !this.frames.size && this.k === 0)
            return;
        const old = this.host;
        this.e++;
        this.host = this.id;
        this.lastHost = now;
        this.need = false;
        if (this.phase === 'lobby') {
            this.lobby.seats = this.lobby.seats.filter(s => s.id !== old);
            this.tell();
        }
        else {
            let k = this.k;
            while (this.frames.has(k))
                k++;
            for (const x of this.frames.keys())
                if (x >= k)
                    this.frames.delete(x);
            this.out = k;
            this.nextAt = now;
            this.mine.clear();
            this.theirs.clear();
            if (this.half) {
                this.owe = true;
            }
            else
                void this.give();
            this.tell();
        }
        this.g.say('네가 방장이 됐어');
        this.g.changed();
    }
    // ── 게임 돌리기 ──
    /** 받은 프레임을 실제 시간에 맞춰 실행한다. 많이 밀렸으면 빨리 감는다 */
    pump() {
        const now = performance.now(), dt = Math.min(2, (now - (this.pumpAt || now)) / 1000);
        this.pumpAt = now;
        if (this.phase !== 'play' || this.need || this.dead || this.busy)
            return;
        let have = 0;
        while (this.frames.has(this.k + have))
            have++;
        let left = have * STEPS - this.half;
        this.acc += dt;
        let n = Math.floor(this.acc / .25);
        this.acc -= n * .25;
        if (left > 8)
            n = Math.max(n, Math.min(60, left - 4));
        if (n > left) {
            n = left;
            this.acc = Math.min(this.acc, .25);
        }
        for (; n > 0; n--, left--) {
            if (!this.half)
                for (const o of this.frames.get(this.k).c)
                    this.g.apply(o);
            this.g.step();
            if (++this.half < STEPS)
                continue;
            this.half = 0;
            this.frames.delete(this.k++);
            if (this.k % CHECK === 0) {
                const h = this.g.hash();
                if (this.isHost)
                    this.mine.set(this.k, h);
                else
                    this.judge(this.k, h, this.mine, this.theirs);
            }
            if (this.owe && this.isHost)
                void this.give();
        }
    }
    // ── 방에서 하는 일 ──
    order(c, a) { if (this.isHost)
        this.orders.push([this.seat, c, a]);
    else
        this.send({ t: 'o', c, a }); }
    pick(r) { const s = this.lobby.seats[this.seat]; if (!s)
        return; s.pick = r; if (this.isHost)
        this.tell();
    else
        this.hi(); this.g.changed(); }
    set(l) { if (!this.isHost || this.phase !== 'lobby')
        return; if (l.map && l.map !== this.lobby.map)
        for (const s of this.lobby.seats)
            s.pick = -1; Object.assign(this.lobby, l); this.tell(); this.g.changed(); }
    start() {
        if (!this.isHost || this.phase !== 'lobby')
            return;
        this.g.create(this.lobby);
        this.phase = 'play';
        this.k = this.out = this.half = 0;
        this.frames.clear();
        this.orders = [];
        this.hold = 0;
        this.nextAt = performance.now() + 400;
        const now = performance.now();
        for (const s of this.lobby.seats)
            this.heard.set(s.id, now);
        void this.give(true);
        this.busy = true;
        void this.g.load(this.g.save(), this.lobby, this.seat).then(() => { this.busy = false; this.g.changed(); });
    }
}

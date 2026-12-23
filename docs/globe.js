// 입체 지구본. 게임 상태를 읽어 그리기만 하고, 규칙은 전혀 모른다.
// 길이 단위는 지도 좌표 1과 같다(지구 반지름 1450).
import { BUILDINGS } from './engine.js';
const TOP = 3.2, FOV = 38, D2R = Math.PI / 180;
export const MAX_K = 16;
const MIN_K = .1;
// ── 지도 좌표 ↔ 경위도. 동아시아는 람베르트 도법, 세계는 메르카토르 도법이고 반지름도 다르다 ──
let RAD = 1450, merc = false;
export function project(m) { merc = !!m.rad; RAD = m.rad ?? 1450; }
/** 가장 멀리 물러났을 때의 배율 */
export const minK = () => MIN_K * 1450 / RAD;
/** 그 자리에서 지도 좌표가 실제보다 몇 배로 늘어나 있는지 */
export const swell = (y) => merc ? Math.cosh(y / RAD) : 1;
const [n1, n2, p0, l0] = [28, 48, 36, 122].map(d => d * D2R), tq = (p) => Math.tan(Math.PI / 4 + p / 2), SEAM = -169.5 * D2R;
const N = Math.log(Math.cos(n1) / Math.cos(n2)) / Math.log(tq(n2) / tq(n1)), C = Math.cos(n1) * tq(n1) ** N / N, R0 = C / tq(p0) ** N;
export function toMap(lon, lat) {
    if (merc) {
        const l = lon - Math.floor((lon - SEAM) / (2 * Math.PI)) * 2 * Math.PI;
        return [RAD * l, -RAD * Math.log(tq(Math.max(-1.5, Math.min(1.5, lat))))];
    }
    let d = lon - l0;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const r = C / tq(lat) ** N, t = N * d;
    return [RAD * r * Math.sin(t), -RAD * (R0 - r * Math.cos(t))];
}
export function toGeo(x, y) {
    if (merc)
        return [x / RAD, 2 * Math.atan(Math.exp(-y / RAD)) - Math.PI / 2];
    const a = x / RAD, b = R0 + y / RAD, r = Math.hypot(a, b);
    return [l0 + Math.atan2(a, b) / N, 2 * Math.atan((C / r) ** (1 / N)) - Math.PI / 2];
}
/** 한 점에서 거리 d만큼 떨어진 원 위의 점. 각도 0은 동쪽 */
export function around(x, y, d, a) {
    if (!merc)
        return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    const [lon, lat] = toGeo(x, y), q = d / RAD, z = Math.PI / 2 + a, la = Math.asin(Math.sin(lat) * Math.cos(q) + Math.cos(lat) * Math.sin(q) * Math.cos(z)), dl = Math.atan2(Math.sin(z) * Math.sin(q) * Math.cos(lat), Math.cos(q) - Math.sin(lat) * Math.sin(la));
    return [x + dl * RAD, -RAD * Math.log(tq(Math.max(-1.5, Math.min(1.5, la))))];
}
const vec = (lon, lat, r = 1) => [r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.cos(lon)];
const at = (x, y, h = 0) => { const [a, b] = toGeo(x, y); return vec(a, b, RAD + h); };
export const cityScale = (r) => Math.min(12, Math.max(1.8, r * .62));
/** 건물 자리. 도시 중심 기준, 지도 좌표(아래가 남쪽) */
export function plotSpots(r, n) {
    const q = cityScale(r) * (n > 5 ? 1.18 : 1.22);
    return { 2: [[-.72, .2], [.72, .2]], 3: [[-.85, -.05], [.85, -.05], [0, .85]], 4: [[-.9, -.15], [.9, -.15], [-.52, .85], [.52, .85]], 5: [[-1, -.25], [1, -.25], [-1, .75], [0, 1], [1, .75]],
        6: [[-1.05, -.3], [1.05, -.3], [-1.05, .65], [1.05, .65], [-.37, 1.15], [.37, 1.15]], 7: [[-1.05, -.65], [1.05, -.65], [-1.1, .25], [1.1, .25], [-.78, 1.12], [0, 1.2], [.78, 1.12]],
        8: [[-1.05, -.65], [1.05, -.65], [-1.1, .22], [1.1, .22], [-1.1, 1.09], [-.37, 1.2], [.37, 1.2], [1.1, 1.09]] }[n].map(([a, b]) => [a * q, b * q]);
}
const VERT = `attribute vec3 off; attribute float on; uniform float w; uniform float lift; void main(){ vec3 p = position * (1.0 + lift) + off * w * on; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); if (on < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`;
const FRAG = `uniform vec3 c; uniform float a; void main(){ gl_FragColor = vec4(c, a); }`;
/** 사드는 칸을 쓰지 않고 도시 뒤쪽 전용 자리에 선다 */
export const samSpot = (r) => [cityScale(r) * .85, -cityScale(r) * 1.3];
/** 구역 안에 고르게 흩어 둔 구름 자리. 셋째 값은 크기 */
export function cloudSpots(path) {
    const rings = path.split('M').slice(1).map(s => s.replace('Z', '').split('L').map(p => p.trim().split(' ').map(Number))), all = rings.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]), o = [];
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), inside = (x, y) => { let c = false; for (const q of rings)
        for (let i = 0, j = q.length - 1; i < q.length; j = i++)
            if (q[i][1] > y !== q[j][1] > y && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0])
                c = !c; return c; };
    const f = swell((y0 + y1) / 2), g = Math.max(4.6, Math.min(15 * f, Math.sqrt((x1 - x0) * (y1 - y0)) / 4.2));
    let n = Math.round(x0 * 7 + y0 * 13) & 0xffff;
    const rnd = () => (n = (n * 16807 + 11) % 2147483647) / 2147483647;
    for (let y = y0 + g * .3, row = 0; y < y1 + g * .3; y += g * .82, row++)
        for (let x = x0 + (row % 2 ? g * .5 : 0); x < x1 + g * .3; x += g) {
            const a = x + (rnd() - .5) * g * .4, b = y + (rnd() - .5) * g * .4;
            if (inside(a, b))
                o.push([a, b, g * (.92 + rnd() * .35)]);
        }
    if (!o.length)
        o.push([(x0 + x1) / 2, (y0 + y1) / 2, Math.max(2.4, Math.min(x1 - x0, y1 - y0))]);
    return o;
}
/** 가장자리가 부드럽게 사라지는 안개 한 조각 */
export function hazeSprite() {
    const n = 128, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = n;
    const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (let i = 0; i <= 12; i++) {
        const r = i / 12, a = r >= 1 ? 0 : Math.exp(-r * r * 4.2) * (1 - r ** 6);
        g.addColorStop(r, `rgba(226,236,241,${(a * .62).toFixed(3)})`);
    }
    x.fillStyle = g;
    x.fillRect(0, 0, n, n);
    return c;
}
/** 안개 농도. 넓은 물결처럼 짙었다 옅었다 한다 */
export const hazeAt = (x, y) => { const u = x + 14 * Math.sin(y * .05), v = y + 12 * Math.sin(x * .043), n = Math.sin(u * .058 + v * .031) * .5 + Math.sin(v * .083 - u * .027) * .3 + Math.sin(u * .15 + v * .12) * .2; return .2 + .62 * Math.max(0, Math.min(1, .5 + n * .85)); };
export class Globe {
    map;
    hills;
    lon = 122 * D2R;
    lat = 36 * D2R;
    k = .3;
    w = 1;
    h = 1;
    top = MIN_K;
    three;
    gl;
    scene;
    cam;
    eye = [0, 0, 1];
    land;
    shade;
    ranges = [];
    tint = [];
    lines = [];
    front;
    edgeR = [];
    frontKey = '';
    rims = new Map();
    marks = [];
    kinds = new Map();
    cityKey = '';
    cloudKey = '';
    haze;
    puffs = [];
    fly = null;
    constructor(three, canvas, map, world, hills) {
        this.map = map;
        this.hills = hills;
        project(map);
        this.top = minK();
        this.three = three;
        const T = three;
        this.gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
        this.scene = new T.Scene();
        this.cam = new T.PerspectiveCamera(FOV, 1, 1, 9000);
        this.cam.matrixAutoUpdate = true;
        this.scene.add(new T.HemisphereLight('#ffffff', '#55707a', 2.1));
        const sun = new T.DirectionalLight('#fff3da', 2.2);
        this.scene.add(sun, sun.target);
        this.sun = sun;
        this.scene.add(new T.Mesh(new T.SphereGeometry(RAD, 128, 80), new T.MeshPhongMaterial({ color: '#1a6675', specular: '#2c6f7c', shininess: 18 })));
        const air = new T.Mesh(new T.SphereGeometry(RAD * 1.045, 64, 40), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.0); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float f = pow(clamp(-dot(n, v) * 2.6, 0.0, 1.0), 1.6); gl_FragColor = vec4(0.45, 0.85, 0.92, f * 0.55); }' }));
        this.scene.add(air);
        this.buildWorld(world);
        this.buildLand();
        this.buildNature();
        this.buildModels();
    }
    sun;
    // ── 땅 ──
    rings(path) { return path.split('M').slice(1).map(s => s.replace('Z', '').split('L').map(p => p.trim().split(' ').map(Number))); }
    /** 다각형(바깥 고리와 구멍)을 삼각형으로 나누고, 큰 삼각형은 둥근 면을 따라가도록 잘게 쪼갠다 */
    fill(outer, holes, max, put, down = false) {
        const T = this.three, v = (l) => l.map(p => new T.Vector2(p[0], p[1])), all = [outer, ...holes].flat();
        const cut = (a, b, c, d) => {
            const e = [[a, b, c], [b, c, a], [c, a, b]], l = e.map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])), i = l.indexOf(Math.max(...l));
            if (l[i] <= max || d > 14) {
                put(a);
                put(b);
                put(c);
                return;
            }
            const [p, q, r] = e[i], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
            cut(p, m, r, d + 1);
            cut(m, q, r, d + 1);
        };
        for (const f of T.ShapeUtils.triangulateShape(v(outer), holes.map(v))) {
            let [a, b, c] = f.map(i => all[i]);
            if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0 !== down)
                [b, c] = [c, b];
            cut(a, b, c, 0);
        }
    }
    group(rs) {
        const inside = (p, r) => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++)
            if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0])
                o = !o; return o; };
        const out = [];
        const mid = (r) => [(r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2];
        const depth = rs.map((r, i) => rs.filter((q, j) => j !== i && inside(mid(r), q)).length);
        rs.forEach((r, i) => { if (depth[i] % 2 === 0)
            out.push({ outer: r, holes: rs.filter((q, j) => depth[j] % 2 === 1 && inside(mid(q), r)) }); });
        return out;
    }
    mesh(pos, nor, col, mat) {
        const T = this.three, g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        if (nor)
            g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
        if (col)
            g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        const m = new T.Mesh(g, mat);
        m.frustumCulled = false;
        this.scene.add(m);
        return m;
    }
    buildWorld(world) {
        const T = this.three, pos = [], nor = [], col = [], green = new T.Color('#7fa08f'), sand = new T.Color('#b9b48f'), ice = new T.Color('#e8f0f0'), c = new T.Color();
        for (const p of world) {
            const [outer, ...holes] = p.map(r => { const o = []; for (let i = 0; i < r.length; i += 2)
                o.push([r[i], r[i + 1]]); return o; });
            this.fill(outer, holes, 4, ([a, b]) => { const v = vec(a * D2R, b * D2R); pos.push(...v.map(q => q * (RAD + 2.6))); nor.push(...v); const s = Math.abs(b); c.copy(green).lerp(sand, Math.max(0, 1 - Math.abs(s - 23) / 13)).lerp(ice, Math.min(1, Math.max(0, (s - 62) / 10))); col.push(c.r, c.g, c.b); });
        }
        this.mesh(pos, nor, col, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    }
    buildLand() {
        const T = this.three, pos = [], nor = [], shade = [];
        this.map.regions.forEach(d => {
            const from = pos.length / 3, rs = this.rings(d.path);
            for (const g of this.group(rs))
                this.fill(g.outer, g.holes, 45, ([x, y]) => { const v = at(x, y, TOP); pos.push(...v); nor.push(...v.map(q => q / RAD)); shade.push(1); }, true);
            for (const r of rs)
                r.forEach((a, i) => {
                    const b = r[(i + 1) % r.length], [p, q, s, t] = [at(...a, TOP), at(...b, TOP), at(...a, -1), at(...b, -1)];
                    const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], u = p.map(v => v / RAD), n = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], l = Math.hypot(...n) || 1;
                    for (const v of [p, s, q, q, s, t]) {
                        pos.push(...v);
                        nor.push(...n.map(m => m / l));
                        shade.push(.62);
                    }
                });
            this.ranges.push({ from, count: pos.length / 3 - from });
            this.tint.push('');
        });
        this.shade = new Float32Array(shade);
        this.land = this.mesh(pos, nor, new Array(pos.length).fill(1), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
        // 해안의 얕은 물, 국경, 강, 뱃길
        const e = this.map.edges, open = (p) => this.rings(p ?? '');
        this.lines.push({ m: this.strip(this.map.regions.flatMap(d => this.rings(d.path).map(r => [...r, r[0]])), '#2b8492', 1, .5).mesh });
        this.lines[0].m.material.uniforms.w.value = 3.6;
        const inner = e.filter(x => x.kind !== 'sea');
        this.lines.push({ m: this.strip(inner.flatMap(x => open(x.path)), '#10262b', .4, TOP + .35).mesh, px: .9 });
        this.lines.push({ m: this.strip(e.filter(x => x.kind === 'river').flatMap(x => open(x.path)), '#35a9d0', 1, TOP + .5).mesh, px: 2.2 });
        const dash = [];
        for (const x of e)
            if (x.kind === 'sea')
                for (const [a, b] of open(x.path)) {
                    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 6));
                    for (let i = 0; i < n; i++)
                        dash.push([[i / n, 0], [(i + .55) / n, 0]].map(([t]) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
                }
        this.lines.push({ m: this.strip(dash, '#d8f4f4', .9, 2).mesh, px: 1.6 });
        const f = this.strip([], '#10262b', 1, 0, inner.map(x => open(x.path)), TOP + .7);
        this.front = f.mesh;
        this.edgeR = f.ranges;
        this.lines.push({ m: this.front, px: 2.6 });
        this.inner = inner.map(x => [x.a, x.b]);
    }
    inner = [];
    /** 화면 두께를 셰이더에서 정하는 띠 */
    strip(paths, color, alpha, h, sets, h2 = h) {
        const T = this.three, pos = [], off = [], on = [], ranges = [];
        const add = (l, hh) => {
            for (let i = 1; i < l.length; i++) {
                const p = at(...l[i - 1], hh), q = at(...l[i], hh), u = p.map(v => v / RAD), d = q.map((v, j) => v - p[j]), L = Math.hypot(...d) || 1, s = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]].map(v => v / L), f = d.map(v => v / L * .8);
                const o = (a, b) => s.map((v, j) => v * a + f[j] * b), A = o(1, -1), B = o(-1, -1), E = o(1, 1), F = o(-1, 1);
                for (const [v, x] of [[p, A], [p, B], [q, E], [q, E], [p, B], [q, F]]) {
                    pos.push(...v);
                    off.push(...x);
                    on.push(1);
                }
            }
        };
        for (const l of paths)
            add(l, h);
        for (const s of sets ?? []) {
            const from = on.length;
            for (const l of s)
                add(l, h2);
            ranges.push({ from, count: on.length - from });
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('off', new T.Float32BufferAttribute(off, 3));
        g.setAttribute('on', new T.Float32BufferAttribute(on, 1));
        const m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: alpha < 1, side: T.DoubleSide, uniforms: { w: { value: 1 }, lift: { value: 0 }, c: { value: new T.Color(color).convertLinearToSRGB() }, a: { value: alpha } } }));
        m.frustumCulled = false;
        this.scene.add(m);
        return { mesh: m, ranges };
    }
    // ── 모형 ──
    /** 부품을 색칠해 하나로 합친다 */
    merge(parts) {
        const T = this.three, pos = [], nor = [], col = [], c = new T.Color();
        for (const [g0, hex] of parts) {
            const g = g0.index ? g0.toNonIndexed() : g0;
            g.computeVertexNormals();
            c.set(hex);
            const p = g.attributes.position.array, n = g.attributes.normal.array;
            for (let i = 0; i < p.length; i += 3) {
                pos.push(p[i], p[i + 1], p[i + 2]);
                nor.push(n[i], n[i + 1], n[i + 2]);
                col.push(c.r, c.g, c.b);
            }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        return g;
    }
    kind(id, parts, n, ghost = false) {
        const T = this.three, m = new T.InstancedMesh(this.merge(parts), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, transparent: ghost, opacity: ghost ? .8 : 1 }), n);
        m.count = 0;
        m.frustumCulled = false;
        this.scene.add(m);
        this.kinds.set(id, m);
        return m;
    }
    /** 지도 위 한 점에 세우는 행렬. X는 동쪽, Y는 위, Z는 남쪽 */
    stand(x, y, s, h = TOP, turn = 0, tall = s) {
        const T = this.three, [lon, lat] = toGeo(x, y), n = vec(lon, lat), e = [Math.cos(lon), 0, -Math.sin(lon)], z = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]];
        const c = Math.cos(turn) * s, i = Math.sin(turn) * s, a = e.map((v, j) => v * c - z[j] * i), b = e.map((v, j) => v * i + z[j] * c), m = new T.Matrix4();
        m.set(a[0], n[0] * tall, b[0], n[0] * (RAD + h), a[1], n[1] * tall, b[1], n[1] * (RAD + h), a[2], n[2] * tall, b[2], n[2] * (RAD + h), 0, 0, 0, 1);
        return m;
    }
    /** 진행 방향으로 머리를 향하는 행렬. X가 앞, Y가 위 */
    aimed(m, s) {
        const p = at(m.x, m.y, m.h), q = at(m.nx, m.ny, m.nh), norm = (v) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const f = norm(q.map((v, i) => v - p[i])), z = norm(x(f, p)), u = x(z, f), M = new this.three.Matrix4();
        M.set(f[0] * s, u[0] * s, z[0] * s, p[0], f[1] * s, u[1] * s, z[1] * s, p[1], f[2] * s, u[2] * s, z[2] * s, p[2], 0, 0, 0, 1);
        return M;
    }
    buildNature() {
        const T = this.three, cone = (r, h, y, s = 5, x = 0, z = 0) => new T.ConeGeometry(r, h, s).translate(x, y + h / 2, z);
        const peak = this.kind('peak', [[cone(1, 1.7, 0, 6), '#a9a593'], [cone(.42, .72, .99, 6), '#ffffff'], [cone(.62, 1, 0, 5, .75, .35), '#96937f']], 1100);
        const tree = this.kind('tree', [[new T.CylinderGeometry(.09, .12, .4, 5).translate(0, .2, 0), '#6b4a2f'], [cone(.42, .75, .3, 6), '#2f6f46'], [cone(.32, .6, .72, 6), '#3b8455']], 5200);
        let a = 7;
        const rnd = () => (a = a * 16807 % 2147483647) / 2147483647;
        const P = [], Q = [];
        this.map.regions.forEach((d, i) => this.hills[i].forEach(([x, y]) => {
            const s = Math.min(1, d.r / 16);
            if (d.terrain === 'mountain')
                P.push(this.stand(x, y, (4 + rnd() * 2.6) * s, TOP, rnd() * 6, (4.2 + rnd() * 3.6) * s));
            else
                for (let j = 0; j < (merc ? 3 : 6); j++) {
                    const g = (1.7 + rnd() * 1.3) * s;
                    Q.push(this.stand(x + (rnd() - .5) * 8 * s * swell(y), y + (rnd() - .5) * 7 * s * swell(y), g * 1.2, TOP, rnd() * 6, g * 1.5));
                }
        }));
        for (const [m, l] of [[peak, P], [tree, Q]]) {
            l.slice(0, m.instanceMatrix.count).forEach((q, i) => m.setMatrixAt(i, q));
            m.count = Math.min(l.length, m.instanceMatrix.count);
            m.instanceMatrix.needsUpdate = true;
        }
    }
    buildModels() {
        const T = this.three;
        const box = (w, h, d, x = 0, y = 0, z = 0, turn = 0) => new T.BoxGeometry(w, h, d).rotateY(turn).translate(x, y + h / 2, z);
        const cyl = (a, b, h, s, x = 0, y = 0, z = 0) => new T.CylinderGeometry(a, b, h, s).translate(x, y + h / 2, z);
        const lie = (r, l, x, y, z) => new T.CylinderGeometry(r, r, l, 7).rotateZ(Math.PI / 2).translate(x, y, z);
        const roof = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BufferGeometry(), a = w / 2, b = d / 2, v = [[-a, 0, b], [a, 0, b], [0, h, b], [-a, 0, -b], [a, 0, -b], [0, h, -b]], f = [0, 1, 2, 4, 3, 5, 0, 2, 5, 0, 5, 3, 1, 4, 5, 1, 5, 2]; g.setAttribute('position', new T.Float32BufferAttribute(f.flatMap(i => v[i]), 3)); return g.translate(x, y, z); };
        const hip = (w, h, x = 0, y = 0, z = 0, top = .02) => new T.CylinderGeometry(w * top, w * .707, h, 4).rotateY(Math.PI / 4).translate(x, y + h / 2, z);
        const ball = (r, x, y, z) => new T.SphereGeometry(r, 9, 6).translate(x, y, z);
        const n = this.map.regions.length + 5, wood = '#8a5a34', wall = '#f3ead6', stone = '#b9bcb8', dark = '#3a3f45';
        this.kind('farm', [[box(1, .04, 1), '#c9a13b'], ...[-.38, -.2, -.02].map(z => [box(.92, .09, .07, 0, .03, z + .5 - .4), '#f0cf4e']), [box(.42, .34, .36, -.2, .03, -.26), '#c23b2c'], [roof(.5, .2, .42, -.2, .37, -.26), '#f5efe2'], [cyl(.12, .12, .52, 8, .24, .03, -.28), '#d9dcd8'], [ball(.125, .24, .55, -.28), '#b3352a']], n);
        this.kind('mill', [[box(.95, .05, .95), '#a98a5c'], [box(.5, .3, .42, -.16, .05, -.2), wood], [roof(.6, .22, .52, -.16, .35, -.2), '#4f7d4a'], ...[[-.02, .1], [.16, .1], [.07, .24]].map(([z, y]) => [lie(.09, .62, .12, y + .05, z + .24), '#c98b4e']), [new T.CylinderGeometry(.2, .2, .04, 14).rotateX(Math.PI / 2).translate(.3, .3, -.02), '#dfe5e6'], [box(.08, .3, .08, .3, .05, -.1), dark]], n);
        this.kind('mine', [[new T.ConeGeometry(.56, .72, 6).translate(-.08, .36, -.12), '#777d84'], [box(.3, .3, .2, -.08, 0, .32), '#15181b'], [box(.4, .07, .24, -.08, .3, .32), wood], [box(.06, .32, .24, -.27, 0, .32), wood], [box(.06, .32, .24, .11, 0, .32), wood], [box(.26, .14, .2, .32, .06, .34), '#5a3d28'], [ball(.1, .28, .23, .34), '#ffb23e'], [ball(.08, .38, .21, .3), '#8fd3ff']], n);
        this.kind('market', [[box(1, .05, .9), '#d8c6a0'], ...[-.32, 0, .32].flatMap((x, i) => [[box(.26, .2, .3, x, .05, .12), wood], [box(.3, .05, .42, x, .42, .12), ['#e08a1e', '#ffffff', '#e08a1e'][i]], [box(.03, .4, .03, x - .12, .05, .3), dark], [box(.03, .4, .03, x + .12, .05, .3), dark], [ball(.06, x, .29, .12), ['#d8362a', '#f2c230', '#4c9a48'][i]]]), [box(.9, .42, .26, 0, .05, -.28), wall], [roof(.98, .2, .36, 0, .47, -.28), '#e08a1e']], n);
        this.kind('library', [[box(1, .08, .8), stone], [box(.9, .06, .7, 0, .08), '#d5d7d2'], [box(.7, .4, .46, 0, .14, -.06), '#f7f3e8'], ...[-.36, -.12, .12, .36].map(x => [cyl(.045, .05, .4, 8, x, .14, .26), '#ffffff']), [box(.92, .08, .72, 0, .54), '#dfe3ea'], [new T.SphereGeometry(.27, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, .62, 0), '#3f6fd0'], [ball(.045, 0, .92, 0), '#ffd23f']], n);
        this.kind('barracks', [[box(1, .04, .9), '#b7a27a'], [box(.86, .3, .34, 0, .04, -.2), wall], [roof(.4, .2, .94, 0, 0, 0).rotateY(Math.PI / 2).translate(0, .34, -.2), '#b3352a'], [cyl(.018, .018, .72, 5, .38, .04, .22), dark], [box(.24, .15, .02, .26, .58, .22), '#e8432b'], ...[-.3, -.08].map(x => [new T.ConeGeometry(.1, .2, 6).translate(x, .3, .22), '#c9a25a']), ...[-.3, -.08].map(x => [cyl(.02, .02, .22, 5, x, .04, .22), wood])], n);
        this.kind('wall', [[box(.7, .42, .22, 0, 0, .1), '#8f969a'], [box(.22, .26, .24, 0, 0, .1), '#2a2420'], ...[-.42, .42].flatMap(x => [[cyl(.17, .19, .62, 8, x, 0, .1), '#a3aaad'], [cyl(.2, .2, .09, 8, x, .62, .1), '#6d7478'], [new T.ConeGeometry(.2, .22, 8).translate(x, .82, .1), '#3b4247']]), ...[-.24, 0, .24].map(x => [box(.12, .1, .22, x, .42, .1), '#7c8488']), [box(.12, .3, .5, -.42, 0, -.2), '#8f969a'], [box(.12, .3, .5, .42, 0, -.2), '#8f969a']], n);
        this.kind('road', [[box(1, .035, .26, 0, 0, .28), '#cbb489'], [box(.42, .28, .34, -.22, .02, -.16), wood], [roof(.52, .2, .44, -.22, .3, -.16), '#d9b45a'], [box(.26, .13, .1, .24, .17, .08), '#5b3a22'], [box(.08, .2, .08, .38, .22, .08), '#5b3a22'], [box(.05, .17, .08, .15, 0, .08), '#3d2716'], [box(.05, .17, .08, .33, 0, .08), '#3d2716'], [cyl(.02, .02, .6, 5, .42, 0, -.3), dark], [box(.2, .1, .02, .34, .46, -.3), '#3478e5']], n);
        this.kind('hall', [[box(1, .08, 1), stone], [box(.68, .26, .68, 0, .08), '#8f2f2a'], [hip(1, .18, 0, .34, 0, .42), '#5c4a8e'], [box(.44, .2, .44, 0, .5), '#8f2f2a'], [hip(.74, .16, 0, .7, 0, .3), '#5c4a8e'], [box(.24, .14, .24, 0, .84), '#8f2f2a'], [hip(.48, .26, 0, .96, 0), '#7d4bb5'], [ball(.05, 0, 1.24, 0), '#ffd23f'], [box(.18, .2, .05, 0, .08, .35), '#ffd98a']], n);
        this.kind('port', [[box(1, .06, .5, 0, 0, -.2), '#a9aeab'], [box(.2, .05, .5, -.26, .01, .26), wood], [box(.2, .05, .5, .24, .01, .26), wood], [box(.42, .26, .28, -.24, .06, -.26), wall], [roof(.5, .16, .36, -.24, .32, -.26), '#1d6fb8'], [box(.06, .7, .06, .24, .06, -.2), '#d8483a'], [box(.62, .05, .06, .14, .74, -.2), '#d8483a'], [box(.02, .3, .02, -.1, .44, -.2), dark], [box(.14, .1, .14, .36, .06, -.32), '#e08a1e'], [box(.14, .1, .14, .36, .16, -.32), '#3478e5'], [box(.5, .1, .15, 0, 0, .38), '#5b3a22'], [box(.03, .4, .03, 0, .1, .38), wood], [new T.ConeGeometry(.16, .34, 4).translate(.04, .34, .38), '#ffffff']], n);
        this.kind('airport', [[box(1, .04, 1), '#7f8b86'], [box(.96, .02, .26, 0, .04, .26), '#3a4247'], ...[-.36, -.12, .12, .36].map(x => [box(.12, .012, .03, x, .06, .26), '#ffffff']), [box(.46, .2, .28, -.22, .04, -.26), '#dfe5e6'], [cyl(.14, .14, .46, 10, 0, 0, 0).rotateZ(Math.PI / 2).translate(.01, .24, -.26), '#5b6b78'], [cyl(.06, .08, .5, 8, .32, .04, -.28), '#e9eef0'], [cyl(.13, .09, .14, 8, .32, .54, -.28), '#2f9fc4'], [cyl(.14, .14, .03, 8, .32, .68, -.28), '#e9eef0'], [box(.34, .06, .06, .08, .08, .26), '#ffffff'], [box(.08, .02, .34, .1, .1, .26), '#ffffff'], [box(.05, .1, .02, -.07, .1, .26), '#d8483a']], n);
        this.kind('sam', [[cyl(.5, .54, .06, 12), '#9aa08a'], [box(.62, .14, .32, 0, .1, .05), '#55663a'], ...[-.2, .02, .22].map(x => [new T.CylinderGeometry(.06, .06, .34, 8).rotateX(Math.PI / 2).translate(x, .1, .05), '#23282b']), ...[-.1, .06].flatMap(z => [0, .13].map(y => [new T.CylinderGeometry(.055, .055, .66, 8).rotateZ(-Math.PI / 3.2).translate(.02 - y * .5, .46 + y, z + .06), y ? '#6d8048' : '#7d9154'])), [box(.18, .16, .3, .28, .22, .05), '#6d8048'], [cyl(.03, .03, .4, 6, -.36, .06, -.26), dark], [box(.3, .22, .04, -.36, .42, -.26, .5), '#dfe5e6']], n);
        this.kind('ship', [[box(.78, .16, .34, -.06, 0, 0), '#6b4527'], [new T.ConeGeometry(.2, .34, 4).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2).scale(1, .62, 1.1).translate(.48, .08, 0), '#6b4527'], [box(.8, .03, .36, -.06, .16, 0), '#c9a06a'], [box(.2, .16, .24, -.3, .19, 0), '#f3ead6'], [cyl(.02, .02, .66, 5, .1, .16, 0), dark], [box(.04, .4, .44, .12, .36, 0), '#ffffff'], [cyl(.016, .016, .44, 5, -.3, .3, 0), dark], [box(.03, .2, .26, -.29, .5, 0), '#ffffff']], 160);
        this.kind('plane', [[new T.CylinderGeometry(.09, .07, .8, 9).rotateZ(-Math.PI / 2), '#ffffff'], [new T.SphereGeometry(.09, 9, 6).translate(.4, 0, 0), '#dfe9ee'], [new T.ConeGeometry(.07, .22, 9).rotateZ(Math.PI / 2).translate(-.5, 0, 0), '#ffffff'], [box(.2, .025, 1.1, .06, .02, 0), '#e4ebee'], [box(.12, .02, .4, -.46, .02, 0), '#e4ebee'], [box(.14, .2, .02, -.48, .03, 0), '#ffffff'], ...[-.32, .32].map(z => [new T.CylinderGeometry(.05, .05, .2, 8).rotateZ(Math.PI / 2).translate(.12, -.04, z), '#4a555b'])], 60);
        this.kind('missile', [[new T.CylinderGeometry(.08, .08, .7, 9).rotateZ(-Math.PI / 2), '#f4f6f6'], [new T.ConeGeometry(.08, .22, 9).rotateZ(-Math.PI / 2).translate(.46, 0, 0), '#ff4a34'], [box(.16, .02, .36, -.3, -.01, 0), '#5b666b'], [box(.16, .36, .02, -.3, -.18, 0), '#5b666b'], [new T.ConeGeometry(.08, .4, 8).rotateZ(Math.PI / 2).translate(-.54, 0, 0), '#ffb23e'], [new T.ConeGeometry(.045, .22, 8).rotateZ(Math.PI / 2).translate(-.46, 0, 0), '#fff3c4']], 60);
        // 안개: 땅에 눕힌 부드러운 조각들. 깊이를 보지 않으므로 지구 뒤편은 직접 숨긴다
        const flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), most = 4200;
        flat.setAttribute('al', new T.InstancedBufferAttribute(new Float32Array(most), 1));
        this.haze = new T.InstancedMesh(flat, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { map: { value: new T.CanvasTexture(hazeSprite()) }, t: { value: 0 } },
            vertexShader: 'attribute float al; varying vec2 u; varying float a; uniform float t; void main(){ u = uv; vec4 o = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float p = dot(o.xyz, vec3(0.07, 0.11, 0.05)); vec3 q = position + vec3(sin(t * 0.22 + p) * 0.09, 0.0, cos(t * 0.17 + p * 1.7) * 0.09); vec4 w = instanceMatrix * vec4(q * (1.0 + 0.09 * sin(t * 0.3 + p * 2.0)), 1.0); a = al * smoothstep(0.02, 0.22, dot(normalize(cameraPosition - o.xyz), normalize(o.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }',
            fragmentShader: 'uniform sampler2D map; varying vec2 u; varying float a; void main(){ vec4 c = texture2D(map, u); gl_FragColor = vec4(c.rgb, c.a * a); }' }), most);
        this.haze.count = 0;
        this.haze.frustumCulled = false;
        this.haze.renderOrder = 1;
        this.scene.add(this.haze);
        this.kind('house', [[box(.3, .2, .24, -.24, 0, .1), wall], [roof(.36, .15, .3, -.24, .2, .1), '#a5583c'], [box(.26, .26, .26, .14, 0, -.12), '#e9dcc2'], [roof(.32, .16, .32, .14, .26, -.12), '#7c6a5a'], [box(.22, .16, .2, .26, 0, .26), wall], [roof(.28, .12, .26, .26, .16, .26), '#b56a45'], [box(.2, .18, .2, -.1, 0, -.3), wall], [roof(.26, .12, .26, -.1, .18, -.3), '#8a5a44']], n * 3);
        this.kind('palace', [[box(1.1, .1, 1.1), '#a9aeab'], ...[[-.46, -.46], [.46, -.46], [-.46, .46], [.46, .46]].flatMap(([x, z]) => [[cyl(.12, .13, .52, 8, x, .1, z), '#c9cdc9'], [new T.ConeGeometry(.17, .22, 8).translate(x, .73, z), '#e0a81e']]), [box(.6, .46, .6, 0, .1), '#f6efdf'], [hip(.86, .2, 0, .56, 0, .4), '#e0a81e'], [box(.36, .26, .36, 0, .74), '#f6efdf'], [hip(.6, .34, 0, 1, 0), '#ffc93c'], [cyl(.02, .02, .34, 5, 0, 1.28, 0), dark], [box(.24, .14, .02, .13, 1.46, 0), '#e8432b']], n);
        this.kind('plot', [[box(.94, .05, .94), '#cdbd97'], [box(.8, .06, .8), '#b5a27a'], ...[[-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]].map(([x, z]) => [box(.06, .2, .06, x, 0, z), wood])], n * 4);
        this.kind('frame', [...[[-.46, -.46], [.46, -.46], [-.46, .46], [.46, .46]].map(([x, z]) => [box(.05, .9, .05, x, 0, z), '#d99a1c']), ...[.4, .86].flatMap(y => [[box(.96, .04, .04, 0, y, .46), '#d99a1c'], [box(.96, .04, .04, 0, y, -.46), '#d99a1c'], [box(.04, .04, .96, .46, y, 0), '#d99a1c'], [box(.04, .04, .96, -.46, y, 0), '#d99a1c']])], n);
        const pawn = (x, z) => [[new T.CylinderGeometry(.07, .15, .36, 5, 1, true).translate(x, .18, z), '#ffffff'], [new T.SphereGeometry(.1, 6, 4).translate(x, .43, z), '#f3d2ae'], [new T.ConeGeometry(.12, .1, 5).translate(x, .54, z), '#ffffff'], [cyl(.013, .013, .7, 3, x + .14, 0, z + .05), '#dddddd']];
        this.kind('army', [...pawn(0, .12), ...pawn(-.26, -.1), ...pawn(.26, -.1)], 460);
    }
    // ── 상태 반영 ──
    sync(S, colour, frontOf, nation, marks, movers, slotsOf, live, fog) {
        const T = this.three, c = new T.Color(), arr = this.land.geometry.attributes.color;
        let touched = false;
        this.map.regions.forEach((_, i) => { const t = colour(i); if (t === this.tint[i])
            return; this.tint[i] = t; c.set(t); const { from, count } = this.ranges[i]; for (let j = from; j < from + count; j++)
            arr.setXYZ(j, c.r * this.shade[j], c.g * this.shade[j], c.b * this.shade[j]); touched = true; });
        if (touched)
            arr.needsUpdate = true;
        const fk = this.inner.map(([a, b]) => frontOf(a, b) ? 1 : 0).join('');
        if (fk !== this.frontKey) {
            this.frontKey = fk;
            const on = this.front.geometry.attributes.on;
            this.edgeR.forEach((r, i) => { for (let j = r.from; j < r.from + r.count; j++)
                on.setX(j, +fk[i]); });
            on.needsUpdate = true;
        }
        // 고른 구역 테두리
        for (const m of this.marks)
            m.visible = false;
        this.marks = [];
        marks.forEach((q, n) => { let m = this.rims.get(q.i); if (!m) {
            m = this.strip(this.rings(this.map.regions[q.i].path).map(r => [...r, r[0]]), '#fff', 1, TOP + 1).mesh;
            this.rims.set(q.i, m);
        } m.visible = true; m.renderOrder = 2 + n; m.material.uniforms.c.value.set(q.color).convertLinearToSRGB(); m.material.uniforms.w.value = 1.7 / this.k; this.marks.push(m); });
        this.cities(S, slotsOf, live, fog);
        this.clouds(fog);
        // 군단, 배, 비행기, 미사일
        const cnt = { army: 0, ship: 0, plane: 0, missile: 0 };
        const put = (id, m, o) => { const q = this.kinds.get(id); if (cnt[id] >= q.instanceMatrix.count)
            return; q.setMatrixAt(cnt[id], m); q.setColorAt(cnt[id]++, c.set(nation(o))); };
        // 지구 뒤편과 화면 밖은 아예 그리지 않는다
        const seen = (x, y) => { const [a, b, ok] = this.project(x, y), z = 30 + 14 * this.k; return ok && a > -z && b > -z && a < this.w + z && b < this.h + z; };
        if (S)
            S.regions.forEach((g, i) => { if (g.owner < 0 || g.troops < 1 || this.k < (this.low ? 1 : .5))
                return; const d = this.map.regions[i]; if (!seen(d.x, d.y))
                return; const q = cityScale(d.r); put('army', this.stand(d.x, d.y + q * .5 * swell(d.y), q * (.75 + Math.min(.5, g.troops / 6000))), g.owner); });
        for (const m of movers) {
            if (m.kind !== 'missile' && !seen(m.x, m.y))
                continue;
            const big = 1 + Math.min(.5, m.n / 5000);
            if (m.kind === 'army')
                put('army', this.stand(m.x, m.y, Math.max(4.2, 15 / this.k) * big), m.owner);
            else
                put(m.kind, this.aimed(m, (m.kind === 'missile' ? Math.max(5, 30 / this.k) : m.kind === 'plane' ? Math.max(8, 40 / this.k) : Math.max(6, 26 / this.k)) * (m.kind === 'missile' ? 1 : big)), m.owner);
        }
        for (const id in cnt) {
            const q = this.kinds.get(id);
            q.count = cnt[id];
            q.instanceMatrix.needsUpdate = true;
            if (q.instanceColor)
                q.instanceColor.needsUpdate = true;
        }
    }
    /** 2는 처음 보는 땅이라 빈틈없이, 1은 봤던 땅이라 드문드문 덮는다 */
    clouds(fog) {
        const lv = this.map.regions.map((_, i) => fog(i)), key = lv.join('') + this.low;
        if (key === this.cloudKey)
            return;
        this.cloudKey = key;
        const m = this.haze, al = m.geometry.attributes.al;
        let n = 0;
        lv.forEach((f, i) => { if (!f)
            return; (this.puffs[i] ??= cloudSpots(this.map.regions[i].path)).forEach(([x, y, z], j) => { if (n >= m.instanceMatrix.count || this.low && j % 2)
            return; const thin = this.low ? 1.45 : 1; al.array[n] = Math.min(1, hazeAt(x, y) * (f === 2 ? 1 : .36) * thin); m.setMatrixAt(n++, this.stand(x, y, z * 3.3 / swell(y), TOP + 1, j * 2.4 % 6.28)); }); });
        m.count = n;
        m.instanceMatrix.needsUpdate = al.needsUpdate = true;
    }
    cities(S, slotsOf, live, fog) {
        const key = S ? S.regions.map((g, i) => `${JSON.stringify(g.b)}${g.job ? g.job.id + Math.floor(g.job.left * 4) : ''}${slotsOf(i)}${g.city}`).join() + S.players.map(p => p.alive ? p.capital : -1).join() + live(0) + this.map.regions.map((_, i) => fog(i) === 2 ? 1 : 0).join('') : 'none';
        if (key === this.cityKey)
            return;
        this.cityKey = key;
        const list = new Map(), add = (id, m) => { if (!list.has(id))
            list.set(id, []); list.get(id).push(m); };
        const caps = new Set(S?.players.filter(p => p.alive).map(p => p.capital));
        this.map.regions.forEach((d, i) => {
            if (!live(i) || fog(i) === 2)
                return;
            const q = cityScale(d.r), f = swell(d.y), g = S?.regions[i];
            const small = !g?.city;
            add(caps.has(i) ? 'palace' : 'house', this.stand(d.x, d.y - q * f * (small ? .25 : .6), q * (caps.has(i) ? 1.05 : small ? .7 : 1.1)));
            if (!g || small)
                return;
            if (!caps.has(i)) {
                add('house', this.stand(d.x - q * f * .5, d.y - q * f * .95, q * .8, TOP, .8));
                add('house', this.stand(d.x + q * f * .45, d.y - q * f * 1.05, q * .75, TOP, 2.1));
            }
            const spots = plotSpots(d.r, Math.min(8, Math.max(2, slotsOf(i), built(g).length))), ids = built(g), sj = g.job?.id === 'sam' && !g.b.sam ? g.job : null;
            if (g.b.sam || sj) {
                const [a, b] = samSpot(d.r), z = q * .9;
                add('sam', this.stand(d.x + a * f, d.y + b * f, z, TOP, 0, sj ? z * Math.max(.08, 1 - sj.left / sj.time) : z));
            }
            spots.forEach(([a, b], j) => {
                const x = d.x + a * f, y = d.y + b * f, id = ids[j];
                add('plot', this.stand(x, y, q));
                if (!id)
                    return;
                const lv = g.b[id] ?? 0, job = g.job?.id === id ? g.job : null, s = q * [.7, .82, .95, 1.08][lv || 1];
                add(id, this.stand(x, y, s, TOP + .05 * q, 0, lv ? s * (1 + .1 * (lv - 1)) : s * Math.max(.06, 1 - job.left / job.time)));
                if (job)
                    add('frame', this.stand(x, y, q));
            });
        });
        for (const [id, m] of this.kinds) {
            if (['army', 'peak', 'tree', 'ship', 'plane', 'missile'].includes(id))
                continue;
            const l = list.get(id) ?? [];
            m.count = Math.min(l.length, m.instanceMatrix.count);
            for (let i = 0; i < m.count; i++)
                m.setMatrixAt(i, l[i]);
            m.instanceMatrix.needsUpdate = true;
        }
    }
    // ── 카메라 ──
    /** 0이 가장 곱고 2가 가장 가볍다 */
    low = 0;
    resize(w, h, dpr) { this.w = w; this.h = h; this.gl.setPixelRatio(Math.min([1.75, 1.25, 1][this.low], dpr)); this.gl.setSize(w, h, false); this.aim(); }
    /** 멀리선 바로 위에서, 가까이선 비스듬히 본다 */
    tilt() { const t = Math.min(1, Math.max(0, Math.log(this.k / .45) / Math.log(4 / .45))); return t * t * (3 - 2 * t) * 50 * D2R; }
    aim() {
        const T = this.three, t = this.tilt(), n = vec(this.lon, this.lat), north = [-Math.sin(this.lat) * Math.sin(this.lon), Math.cos(this.lat), -Math.sin(this.lat) * Math.cos(this.lon)], D = this.h / 2 / Math.tan(FOV * D2R / 2) / this.k, c = Math.cos(t), s = Math.sin(t);
        const base = n.map(v => v * (RAD + TOP)), p = base.map((v, i) => v + (c * n[i] - s * north[i]) * D);
        this.eye = p;
        this.cam.aspect = this.w / this.h;
        this.cam.near = D * .15;
        this.cam.far = D + RAD * 2.2;
        this.cam.position.set(...p);
        this.cam.up.set(...north.map((v, i) => c * v + s * n[i]));
        this.cam.lookAt(...base);
        this.cam.updateProjectionMatrix();
        this.cam.updateMatrixWorld();
        const e = [Math.cos(this.lon), 0, -Math.sin(this.lon)];
        this.sun.position.set(...n.map((v, i) => (v * 1.1 - e[i] * .9 + north[i] * .55) * 4000));
        this.sun.target.position.set(0, 0, 0);
        this.sun.target.updateMatrixWorld();
        this.v = new T.Vector3();
    }
    v;
    /** 지도 좌표 → 화면. 지구 뒤편이면 셋째 값이 false */
    project(x, y, h = TOP) { return this.screen(at(x, y, h)); }
    /** 지구 가장자리로 갈수록 0에 가까워진다 */
    facing(x, y) { const p = at(x, y, TOP), d = this.eye.map((v, i) => v - p[i]); return (d[0] * p[0] + d[1] * p[1] + d[2] * p[2]) / Math.hypot(...d) / RAD; }
    screen(p) { const d = this.eye.map((v, i) => v - p[i]), front = d[0] * p[0] + d[1] * p[1] + d[2] * p[2] > 0; this.v.set(...p).project(this.cam); return [(this.v.x + 1) / 2 * this.w, (1 - this.v.y) / 2 * this.h, front]; }
    geo(px, py) {
        this.v.set(px / this.w * 2 - 1, 1 - py / this.h * 2, .5).unproject(this.cam);
        const e = this.eye, d = [this.v.x - e[0], this.v.y - e[1], this.v.z - e[2]], l = Math.hypot(...d), u = d.map(q => q / l), r = RAD + TOP, b = u[0] * e[0] + u[1] * e[1] + u[2] * e[2], q = b * b - (e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - r * r);
        if (q < 0)
            return null;
        const t = -b - Math.sqrt(q), p = e.map((v, i) => v + u[i] * t);
        return [Math.atan2(p[0], p[2]), Math.asin(p[1] / r)];
    }
    unproject(px, py) { const g = this.geo(px, py); return g && toMap(...g); }
    pan(dx, dy) {
        this.fly = null;
        this.slide(dx, dy);
        this.aim();
    }
    slide(dx, dy) {
        const lim = RAD * .9, a = Math.max(-lim, Math.min(lim, -dx / this.k)), b = Math.max(-lim, Math.min(lim, dy / this.k / Math.cos(this.tilt())));
        this.lon += a / RAD / Math.max(.2, Math.cos(this.lat));
        this.lat = Math.max(-80 * D2R, Math.min(80 * D2R, this.lat + b / RAD));
    }
    zoom(f, px, py) {
        this.fly = null;
        const g = this.geo(px, py);
        this.k = Math.max(this.top, Math.min(MAX_K, this.k * f));
        this.aim();
        if (g && this.k > .22)
            this.pin(g, px, py);
    }
    pin(g, px, py) { for (let i = 0; i < 3; i++) {
        const [x, y] = this.screen(vec(g[0], g[1], RAD + TOP));
        this.slide(px - x, py - y);
        this.aim();
    } }
    /** 지도의 한 점이 화면의 (px, py)에 오도록 본다. smooth면 날아간다. */
    look(x, y, k, px, py, smooth) {
        const a = [this.lon, this.lat, this.k], g = toGeo(x, y);
        this.k = Math.max(this.top, Math.min(MAX_K, k));
        [this.lon, this.lat] = g;
        this.aim();
        this.pin(g, px, py);
        if (!smooth) {
            this.fly = null;
            return;
        }
        const b = [this.lon, this.lat, this.k];
        [this.lon, this.lat, this.k] = a;
        let d = b[0] - a[0];
        b[0] = a[0] + Math.atan2(Math.sin(d), Math.cos(d));
        this.fly = { t: performance.now(), a, b };
        this.aim();
    }
    spin(d) { this.lon += d; this.aim(); }
    get moving() { return !!this.fly; }
    render() {
        if (this.fly) {
            const t = Math.min(1, (performance.now() - this.fly.t) / 450), e = 1 - (1 - t) ** 3, { a, b } = this.fly;
            this.lon = a[0] + (b[0] - a[0]) * e;
            this.lat = a[1] + (b[1] - a[1]) * e;
            this.k = a[2] * (b[2] / a[2]) ** e;
            if (t >= 1)
                this.fly = null;
            this.aim();
        }
        for (const l of this.lines)
            if (l.px)
                l.m.material.uniforms.w.value = l.px / 2 / this.k * Math.min(1, Math.max(.45, this.k));
        this.kinds.get('tree').visible = this.k > [.45, .8, 1.6][this.low];
        this.kinds.get('peak').visible = this.k > .3;
        const far = this.k > .55;
        for (const [id, m] of this.kinds)
            if (!['tree', 'peak', 'army', 'ship', 'plane', 'missile'].includes(id))
                m.visible = far;
        this.kinds.get('army').visible = this.k > .5;
        this.haze.material.uniforms.t.value = performance.now() / 1000 % 10000;
        this.gl.render(this.scene, this.cam);
    }
    dispose() { this.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.gl.dispose(); this.gl.forceContextLoss(); }
}
/** 건물이 놓이는 순서. 짓는 중인 새 건물은 맨 뒤 */
export function built(g) { const l = Object.keys(g.b).filter(id => !BUILDINGS[id].free); if (g.job && !g.b[g.job.id] && !BUILDINGS[g.job.id].free)
    l.push(g.job.id); return l; }

// 입체 지형. 게임 상태를 읽어 그리기만 하고 규칙은 모른다. 길이 단위는 km (x 동쪽, y 남쪽, h 위쪽)
// @ts-ignore 타입 없는 라이브러리
import * as T3 from './three.module.min.js';
import { RULES, here, span } from './engine.js';
const THREE = T3;
THREE.ColorManagement.enabled = false;
const FOV = 32, RAD = Math.PI / 180;
const SUN = [-.62, .74, .3];
/** 자리마다 늘 같은 값이 나오는 잡음 0~1 */
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; }
const VERT = `attribute float land; varying vec3 vP; varying vec3 vN; varying vec3 vC; varying float vL;
void main(){ vP=position; vN=normal; vC=color; vL=land; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FRAG = `precision highp float; varying vec3 vP; varying vec3 vN; varying vec3 vC; varying float vL;
uniform sampler2D uD,uS; uniform vec4 uG; uniform float uSize,uPx,uT; uniform vec3 uPal[25]; uniform vec3 uSun; uniform float uFog;
uniform sampler2D uN;
float ns(vec2 p){ return texture2D(uN,p/64.).g; }
float fb(vec2 p){ return texture2D(uN,p/64.).r; }
vec2 mid(vec2 c){ return vec2(c.x+.5*mod(c.y,2.),c.y*.8660254)*uSize; }
vec4 at(sampler2D t,vec2 c){ return texture2D(t,(c-uG.xy+.5)/uG.zw); }
vec2 nb(vec2 c,float k){ float o=mod(c.y,2.); if(k<.5)return c+vec2(1,0); if(k<1.5)return c+vec2(o,1); if(k<2.5)return c+vec2(o-1.,1); if(k<3.5)return c-vec2(1,0); if(k<4.5)return c+vec2(o-1.,-1); return c+vec2(o,-1); }
void main(){
  vec2 p=vP.xz; float ry=p.y/(uSize*.8660254); vec2 c,bc; float bd=1e9;
  for(int i=0;i<2;i++){ float r=floor(ry)+float(i); c=vec2(floor(p.x/uSize-.5*mod(r,2.)+.5),r); float d=distance(p,mid(c)); if(d<bd){bd=d;bc=c;} } c=bc;
  vec2 q=p-mid(c); float k=mod(floor((atan(q.y,q.x)+.5235988)/1.0471976),6.); float an=k*1.0471976; float ed=uSize*.5-dot(q,vec2(cos(an),sin(an)));
  vec2 n=nb(c,k); vec4 A=at(uD,c),B=at(uD,n),SA=at(uS,c); float oA=floor(A.r*255.+.5),oB=floor(B.r*255.+.5),fl=floor(A.b*255.+.5),flB=floor(B.b*255.+.5);
  float far=smoothstep(.95,3.6,uPx); vec3 N=normalize(vN); float li=.52+.62*max(0.,dot(N,uSun));
  float s; if(uFog<.5)s=1.-step(.5,SA.b); else { s=mix(A.g,(A.g+B.g)*.5,1.-smoothstep(0.,16.,ed)); if(abs(A.g-B.g)>.01)s+=(fb(p*.07+50.)-.5)*.5; s=smoothstep(.36,.64,s); }
  float L=vL; vec3 col=vec3(0.); if(vL<.08)L+=(ns(p*.11)-.5)*.05; float sea=smoothstep(.012,-.012,L);
  if(s>.004){
    float g=fb(p*.09); 
    if(sea<.999){ float g2=far<.98?fb(p*.45+20.):.5; col=vC*(.8+.26*g+.18*g2*(1.-far))*li; }
    if(sea>.001){ vec3 wc=mix(vec3(.22,.62,.66),vec3(.075,.33,.47),smoothstep(-.03,-.42,L)); if(far<.98){ float n1=ns(p*.05); wc+=.03*sin(p.x*.16+uT*.9+n1*9.)*sin(p.y*.21-uT*.7+(1.-n1)*8.)*(1.-far); } wc+=.05*(g-.5); wc+=smoothstep(.055,.0,abs(L+.02))*vec3(.32,.33,.28)*(.55+.45*g); col=mix(col,wc,sea); }
    float bit=floor(SA.g*255.+.5); if(bit>.5&&ed<9.+uPx*3.){ float rv=mod(floor(bit/pow(2.,k)+.001),2.); if(rv>.5){ float wob=(ns(p*.14)-.5)*5.+(ns(p*.5)-.5)*1.6, rw=max(2.6,uPx*1.3), e=abs(ed+wob*.55); col=mix(col,vec3(.62,.60,.42),(1.-smoothstep(rw,rw+1.6,e))*.6*(1.-far)); col=mix(col,vec3(.17,.48,.61)*(.88+.24*g),1.-smoothstep(rw*.72,rw*.72+.9,e)); } }
    col*=1.-.13*(1.-smoothstep(.35,.9+uPx*.6,ed))*(1.-far)*(1.-sea);
    float pa=1.-sea*.55; if(oA>.5){ vec3 o=uPal[int(oA)-1]; float cut=mod(floor(fl/4.),2.); if(cut>.5)o=mix(o,vec3(.45),.6); col=mix(col,o*(.75+.35*li),mix(.1,.62,far)*pa); float eb=1e3; if(bd>uSize*.5-16.-uPx*3.)for(int e=0;e<6;e++){ float f=float(e),a=f*1.0471976,d=uSize*.5-dot(q,vec2(cos(a),sin(a))); if(d<eb&&d<16.+uPx*3.){ if(abs(floor(at(uD,nb(c,f)).r*255.+.5)-oA)>.5)eb=d; } }
      if(eb<100.){ float lw=max(1.5,uPx*1.5); col=mix(col,o,.78*pow(1.-clamp(eb/16.,0.,1.),1.7)); vec3 lc=oA<1.5?vec3(1.):mix(o,vec3(1.),.45); col=mix(col,lc,1.-smoothstep(lw,lw+uPx,eb)); } if(cut>.5&&mod(p.x+p.y,12.)<2.4)col*=.72; }
    else if(oB>.5){ col=mix(col,uPal[int(oB)-1]*.5,.4*(1.-smoothstep(0.,5.,ed))); }
  }
  if(s<.996){ vec3 pp=vec3(.83,.75,.58)*(.86+.2*mix(fb(p*.035),.5,far*.6)+.035); pp=mix(pp,pp*vec3(.86,.86,.84),sea); float ink=1.-smoothstep(.006,.02+uPx*.004,abs(L)); pp=mix(pp,vec3(.36,.27,.17),ink*.7*step(SA.b,.5)); pp*=.82+.24*li*(1.-sea)+.24*sea; col=mix(pp,col,s); }
  if(fl>.5){ if(mod(fl,2.)>.5){ col=mix(col,vec3(.45,.95,.12),.42); float x=1.-smoothstep(max(1.6,uPx*1.6),max(1.6,uPx*1.6)+uPx+.4,ed); col=mix(col,vec3(.78,1.,.45),x); }
    else if(mod(floor(fl/8.),2.)>.5){ col=mix(col,vec3(.5,.95,.2),.16); if(mod(floor(flB/8.),2.)<.5)col=mix(col,vec3(.6,1.,.3),.8*(1.-smoothstep(1.2,1.2+uPx+.4,ed))); }
    if(mod(floor(fl/2.),2.)>.5){ float x=1.-smoothstep(max(2.2,uPx*2.),max(2.2,uPx*2.)+uPx,ed); col=mix(col,vec3(1.,.83,.2),x); } }
  gl_FragColor=vec4(col,1.);
}`;
/** 이어 붙는 잡음 그림. r은 세 겹을 섞은 것, g는 한 겹 */
function grain() {
    const N = 512, a = new Uint8Array(N * N * 4), L = (p) => { const g = Float32Array.from({ length: p * p }, (_, i) => hash(i % p + p, Math.floor(i / p) * 1.7)); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), G = (q, w) => g[(w % p) * p + q % p]; return (G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t; }; }, one = L(64), two = L(128), four = L(256);
    for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
            const u = x / N, v = y / N, o = (y * N + x) * 4, n = one(u * 64, v * 64);
            a[o] = 255 * (n * .55 + two(u * 128, v * 128) * .28 + four(u * 256, v * 256) * .17);
            a[o + 1] = 255 * n;
            a[o + 3] = 255;
        }
    const t = new THREE.DataTexture(a, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
}
export class View {
    w;
    r;
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(FOV, 1, 10, 30000);
    u;
    d1;
    tex1;
    W = 1;
    H = 1;
    dpr = 1;
    q0;
    r0;
    cols;
    rows;
    at;
    kind;
    hgt;
    seen;
    units = [];
    forts = [];
    works = [];
    ships = [];
    jets;
    rockets;
    booms;
    wet;
    redo = true;
    v = new THREE.Vector3();
    ray = new THREE.Vector3();
    D;
    /** 지도를 바꿀 때 그림 자리를 비운다 */
    kill() { this.r.dispose(); this.r.forceContextLoss(); }
    constructor(cv, w, pal) {
        this.w = w;
        this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: devicePixelRatio < 1.6, powerPreference: 'high-performance' });
        this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
        this.r.setClearColor(0xcbb88f);
        const d = w.d, [q0, r0, cols, rows] = d.grid;
        this.q0 = q0;
        this.r0 = r0;
        this.cols = cols;
        this.rows = rows;
        this.kind = d.kind;
        this.D = d.size;
        this.at = new Int32Array(cols * rows).fill(-1);
        this.seen = new Uint8Array(cols * rows);
        this.hgt = new Float32Array(w.all).fill(.6);
        d.cells.forEach(([q, r], i) => this.at[this.gi(q, r)] = i);
        this.wet = new Int32Array(cols * rows).fill(-1);
        for (let i = w.n; i < w.all; i++)
            this.wet[w.grid[i]] = i;
        this.d1 = new Uint8Array(cols * rows * 4);
        const d2 = new Uint8Array(cols * rows * 4), tex = (a) => { const t = new THREE.DataTexture(a, cols, rows, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
        for (let k = 0; k < cols * rows; k++) {
            const i = this.at[k];
            d2[k * 4 + 2] = this.kind[k] === '2' ? 255 : 0;
            if (i < 0)
                continue;
            let b = 0;
            w.around(i).forEach((j, e) => { if (j >= 0 && w.river.has(w.key(i, j)))
                b |= 1 << e; });
            d2[k * 4 + 1] = b;
        }
        this.tex1 = tex(this.d1);
        this.u = { uN: { value: grain() }, uD: { value: this.tex1 }, uS: { value: tex(d2) }, uG: { value: new THREE.Vector4(q0, r0, cols, rows) }, uSize: { value: this.D }, uPx: { value: 1 }, uT: { value: 0 }, uFog: { value: 0 }, uSun: { value: new THREE.Vector3(...SUN).normalize() }, uPal: { value: Array.from({ length: 25 }, (_, i) => { const c = pal[i % pal.length]; return new THREE.Vector3(...[1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255)); }) } };
        this.ground();
        this.props();
        this.scene.add(new THREE.HemisphereLight(0xe8f1ff, 0x6b5a3a, 1.75));
        const s = new THREE.DirectionalLight(0xfff0d2, 2.3);
        s.position.set(...SUN).multiplyScalar(1000);
        this.scene.add(s);
    }
    gi(q, r) { return (r - this.r0) * this.cols + q - this.q0; }
    /** 그 점이 든 격자 칸 번호 */
    cellOf(x, y) { const s = this.D * .8660254, ry = y / s; let b = -1, bd = Infinity; for (let k = 0; k < 2; k++) {
        const r = Math.floor(ry) + k, o = r & 1 ? .5 : 0, q = Math.round(x / this.D - o), e = Math.hypot(x - (q + o) * this.D, y - r * s);
        if (e < bd) {
            bd = e;
            b = q < this.q0 || q >= this.q0 + this.cols || r < this.r0 || r >= this.r0 + this.rows ? -1 : this.gi(q, r);
        }
    } return b; }
    /** 하나로 이어진 땅. 칸 가운데 값들을 부드럽게 섞어서 높이와 색을 만든다 */
    ground() {
        const w = this.w, D = this.D, S = D * .8660254, M = 4, st = D / M, sv = S / M, x0 = (this.q0 - .5) * D, y0 = (this.r0 - .5) * S, nx = this.cols * M, ny = this.rows * M, n = nx * ny, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), land = new Float32Array(n);
        // 평지, 언덕, 높은 산, 숲, 사막 / 북쪽 초원과 메마른 땅은 따로
        const C = { green: [.42, .56, .25], dry: [.66, .62, .34], hill: [.52, .52, .29], rock: [.47, .45, .41], wood: [.27, .43, .21], sand: [.87, .73, .46], beach: [.86, .78, .56] };
        const kindOf = (i) => { const t = w.t[i]; if (t === 1)
            return C.hill; if (t === 2)
            return C.rock; if (t === 3)
            return C.wood; if (t === 4)
            return C.sand; const k = Math.max(0, Math.min(1, (-w.y[i] - w.x[i] * .35 + 100) / 900 + (noise(w.x[i] * .004, w.y[i] * .004) - .5) * .9)); return C.green.map((a, j) => a + (C.dry[j] - a) * k); };
        const cc = Array.from({ length: w.n }, (_, i) => kindOf(i));
        for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
                const v = j * nx + i, x = x0 + i * st, y = y0 + j * sv, jx = x + (noise(x * .03, y * .03) - .5) * D * .7, jy = y + (noise(x * .03 + 40, y * .03) - .5) * D * .7, r = Math.round(y / S);
                let all = 0, on = 0, up = 0, rug = 0, cw = 0;
                const c = [0, 0, 0];
                for (let a = r - 1; a <= r + 1; a++) {
                    const o = a & 1 ? .5 : 0, q = Math.round(x / D - o);
                    for (let b = q - 1; b <= q + 1; b++) {
                        const X = (b + o) * D, Y = a * S, e = (x - X) ** 2 + (y - Y) ** 2, k = Math.exp(-e / (D * D * .16)), f = Math.exp(-((jx - X) ** 2 + (jy - Y) ** 2) / (D * D * .1));
                        all += k;
                        if (b < this.q0 || b >= this.q0 + this.cols || a < this.r0 || a >= this.r0 + this.rows)
                            continue;
                        const g = this.gi(b, a), id = this.at[g];
                        if (id < 0) {
                            if (this.kind[g] === '2')
                                on += k * .5;
                            continue;
                        }
                        on += k;
                        const t = w.t[id];
                        up += k * (t === 2 ? 1 : 0);
                        rug += k * (t === 1 ? 1 : t === 2 ? .8 : t === 3 ? .18 : 0);
                        cw += f;
                        for (let m = 0; m < 3; m++)
                            c[m] += f * cc[id][m];
                    }
                }
                const L = on / all - .5 + (noise(x * .05, y * .05) - .5) * .16 + (noise(x * .14, y * .14) - .5) * .06;
                up /= all;
                rug /= all;
                const shore = Math.max(0, Math.min(1, L * 5)), h = L <= 0 ? 0 : shore * (1 + noise(x * .02, y * .02) * 2.2 + rug * (noise(x * .055, y * .055) ** 1.4 * 17 + noise(x * .12, y * .12) * 5) + up * (8 + noise(x * .09, y * .09) * 15));
                const s = Math.max(0, 1 - shore * 1.7), ri = cw || 1, rock = Math.max(0, Math.min(.7, (h - 14) / 16));
                pos[v * 3] = x;
                pos[v * 3 + 1] = h;
                pos[v * 3 + 2] = y;
                land[v] = L;
                for (let m = 0; m < 3; m++) {
                    let k = cw ? c[m] / ri : C.beach[m];
                    k += (C.rock[m] - k) * rock;
                    col[v * 3 + m] = k + (C.beach[m] - k) * s;
                }
            }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        g.setAttribute('land', new THREE.BufferAttribute(land, 1));
        const all = new Uint32Array((nx - 1) * (ny - 1) * 6);
        let k = 0;
        for (let j = 0; j < ny - 1; j++)
            for (let i = 0; i < nx - 1; i++) {
                const a = j * nx + i;
                all.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], k);
                k += 6;
            }
        g.setIndex(new THREE.BufferAttribute(all, 1));
        g.computeVertexNormals();
        // 가까이서 볼 조각과, 멀리서 볼 성긴 조각(점 두 칸에 하나)
        const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.u, vertexColors: true }), P = 48;
        for (const hop of [1, 3])
            for (let J = 0; J < ny - 1; J += P)
                for (let I = 0; I < nx - 1; I += P) {
                    const l = [], X = Math.min(nx - 1, I + P), Y = Math.min(ny - 1, J + P);
                    for (let j = J; j < Y; j += hop)
                        for (let i = I; i < X; i += hop) {
                            const i2 = Math.min(X, i + hop), j2 = Math.min(Y, j + hop), a = j * nx + i, b = j * nx + i2, c = j2 * nx + i, d = j2 * nx + i2;
                            l.push(a, c, b, b, c, d);
                        }
                    const q = new THREE.BufferGeometry();
                    for (const n of ['position', 'color', 'land', 'normal'])
                        q.setAttribute(n, g.attributes[n]);
                    q.setIndex(new THREE.BufferAttribute(new Uint32Array(l), 1));
                    const cx = x0 + (I + X) / 2 * st, cy = y0 + (J + Y) / 2 * sv;
                    q.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 10, cy), Math.hypot((X - I) * st, (Y - J) * sv) / 2 + 40);
                    const m = new THREE.Mesh(q, mat);
                    m.matrixAutoUpdate = false;
                    (hop === 1 ? this.fine : this.rough).push(m);
                    this.scene.add(m);
                }
        const H = (x, y) => { const i = Math.max(0, Math.min(nx - 1, Math.round((x - x0) / st))), j = Math.max(0, Math.min(ny - 1, Math.round((y - y0) / sv))); return pos[(j * nx + i) * 3 + 1]; };
        this.high = H;
        for (let i = 0; i < w.n; i++)
            this.hgt[i] = H(w.x[i], w.y[i]);
    }
    fine = [];
    rough = [];
    trees = [];
    small = [];
    high = () => 0;
    /** 안 보이는 칸의 물건은 숨긴다 */
    mat(flat = true) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: flat }); m.onBeforeCompile = (s) => { s.uniforms.uD = this.u.uD; s.uniforms.uFog = this.u.uFog; s.vertexShader = 'attribute vec2 aC; uniform sampler2D uD; uniform float uFog;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n if(uFog>.5 && texture2D(uD,aC).g<.5) transformed*=0.;'); }; return m; }
    many(geo, l, into) {
        const box = new Map(), Z = 700, mat = this.mat(), o = new THREE.Object3D(), c = new THREE.Color();
        for (const q of l) {
            const k = Math.floor(q.x / Z) + ',' + Math.floor(q.y / Z);
            box.has(k) ? box.get(k).push(q) : box.set(k, [q]);
        }
        for (const [key, p] of box) {
            const g = new THREE.BufferGeometry();
            for (const n of ['position', 'normal', 'color'])
                g.setAttribute(n, geo.attributes[n]);
            const m = new THREE.InstancedMesh(g, mat, p.length), uv = new Float32Array(p.length * 2);
            p.forEach((q, i) => { o.position.set(q.x, q.h, q.y); o.scale.set(q.s, q.sy, q.s); o.rotation.y = q.a; o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(...q.c)); const k = this.cellOf(q.x, q.y); uv[i * 2] = ((k < 0 ? 0 : k % this.cols) + .5) / this.cols; uv[i * 2 + 1] = ((k < 0 ? 0 : Math.floor(k / this.cols)) + .5) / this.rows; });
            g.setAttribute('aC', new THREE.InstancedBufferAttribute(uv, 2));
            const [a, b] = key.split(',').map(Number);
            m.boundingSphere = new THREE.Sphere(new THREE.Vector3((a + .5) * Z, 10, (b + .5) * Z), Z * .72 + 30);
            m.matrixAutoUpdate = false;
            m.userData.n = p.length;
            into?.push(m);
            this.scene.add(m);
        }
    }
    props() {
        const w = this.w, trees = [], peaks = [], homes = [], keeps = [];
        for (let i = 0; i < w.n; i++) {
            const t = w.t[i], X = w.x[i], Y = w.y[i], rn = (k) => hash(i * 3.7 + k * 11.3, k * 5.1 + i), put = (k, lo, hi) => { const a = rn(k) * 6.283, d = lo + Math.sqrt(rn(k + 50)) * (hi - lo); return [X + Math.cos(a) * d, Y + Math.sin(a) * d]; };
            if (t === 2)
                for (let k = 0; k < 4; k++) {
                    const [x, y] = put(k, k ? 9 : 0, k ? 22 : 5), s = (k ? 9 : 14) + rn(k + 9) * 6;
                    peaks.push({ x, y, h: this.high(x, y) - 6, s, sy: s * (1.35 + rn(k + 20) * .5), a: rn(k + 30) * 6, c: [1, 1, 1] });
                }
            const n = t === 3 ? 22 : t === 1 ? (Y > 200 || rn(1) > .6 ? 9 : 4) : t === 0 && rn(2) > .6 ? 5 : 0;
            for (let k = 0; k < n; k++) {
                const [x, y] = put(k + 100, 9, 25), g = .8 + rn(k + 200) * .45, b = rn(i) * .12;
                if (this.high(x, y) < 1.2)
                    continue;
                trees.push({ x, y, h: this.high(x, y) - .3, s: 2.6 + rn(k + 300) * 1.6, sy: 3.6 + rn(k + 400) * 2.4, a: k, c: [g * (.9 + b), g, g * .85] });
            }
            if (w.city[i]) {
                for (let k = 0; k < 13; k++) {
                    const [x, y] = put(k + 500, 8, 21);
                    if (this.high(x, y) < 1)
                        continue;
                    const g = .85 + rn(k + 600) * .3;
                    homes.push({ x, y, h: this.high(x, y) - .4, s: 2.7 + rn(k + 700) * 1.5, sy: 2.7 + rn(k + 800) * 1.6, a: rn(k + 900) * 3, c: [g, g, g] });
                }
                keeps.push({ x: X + 1, y: Y - 8, h: this.high(X, Y - 8) - .4, s: 5, sy: 5.2, a: .4, c: [1, 1, 1] });
            }
        }
        const paint = (g, f) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++)
            c.set(f(p.getX(i), p.getY(i), p.getZ(i), Math.floor(i / 3)), i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
        const tree = this.merge([paint(new THREE.ConeGeometry(.95, 1.35, 5, 1, true).translate(0, .85, 0), () => [.22, .42, .17]), paint(new THREE.ConeGeometry(.68, 1.1, 5, 1, true).translate(0, 1.62, 0), () => [.27, .5, .2])]);
        const pk = new THREE.ConeGeometry(1, 1.9, 7, 3, true);
        {
            const p = pk.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const y = p.getY(i), k = .75 + hash(Math.round(p.getX(i) * 50) / 50, Math.round(p.getZ(i) * 50) / 50 + y) * .5;
                if (y < .9) {
                    p.setX(i, p.getX(i) * k);
                    p.setZ(i, p.getZ(i) * k);
                }
            }
            pk.translate(0, .95, 0);
        }
        const peak = paint(pk, (_x, y, _z, k) => y > 1.02 + hash(k, 3) * .22 ? [1, 1, 1] : y > .6 ? [.66, .61, .55] : [.52, .52, .38]);
        const home = this.merge([paint(new THREE.BoxGeometry(1.3, .8, 1).translate(0, .4, 0), () => [.89, .82, .68]), paint(new THREE.ConeGeometry(1.08, .7, 4).rotateY(Math.PI / 4).translate(0, 1.12, 0), () => [.63, .29, .2])]);
        const keep = this.merge([paint(new THREE.CylinderGeometry(1.9, 2.1, .5, 8).translate(0, .25, 0), () => [.7, .67, .6]), paint(new THREE.BoxGeometry(2, 1.3, 1.6).translate(0, 1.1, 0), () => [.92, .88, .78]), paint(new THREE.ConeGeometry(1.75, .75, 4).rotateY(Math.PI / 4).translate(0, 2.1, 0), () => [.25, .36, .42]), paint(new THREE.BoxGeometry(1.1, .7, .9).translate(0, 2.5, 0), () => [.92, .88, .78]), paint(new THREE.ConeGeometry(1.05, .65, 4).rotateY(Math.PI / 4).translate(0, 3.1, 0), () => [.25, .36, .42])]);
        trees.sort((a, b) => hash(a.x, a.y) - hash(b.x, b.y));
        this.many(tree, trees, this.trees);
        this.many(peak, peaks);
        this.many(home, homes, this.small);
        this.many(keep, keeps);
        // 병사와 수도 성
        const man = this.merge([paint(new THREE.CylinderGeometry(.34, .5, 1.1, 6, 1, true).translate(0, .55, 0), () => [1, 1, 1]), paint(new THREE.IcosahedronGeometry(.3, 0).translate(0, 1.35, 0), () => [.94, .77, .6]), paint(new THREE.ConeGeometry(.36, .34, 7).translate(0, 1.62, 0), () => [.5, .5, .55]), paint(new THREE.CylinderGeometry(.045, .045, 2.3, 4).translate(.52, 1.1, .1), () => [.35, .24, .14]), paint(new THREE.ConeGeometry(.12, .36, 4).translate(.52, 2.4, .1), () => [.85, .87, .9]), paint(new THREE.CylinderGeometry(.38, .38, .1, 6).rotateX(Math.PI / 2).translate(-.2, .75, .46), () => [.93, .86, .62])]);
        const box = (x, y, z, a, h, b, c) => paint(new THREE.BoxGeometry(a, h, b).translate(x, y + h / 2, z), () => c), pole = (r, l, c, x, y, z, tilt = 0, side = false) => paint((side ? new THREE.CylinderGeometry(r, r, l, 6).rotateX(Math.PI / 2 - tilt) : new THREE.CylinderGeometry(r, r, l, 5)).translate(x, y, z), () => c);
        const body = (hat) => [paint(new THREE.CylinderGeometry(.34, .5, 1.1, 6, 1, true).translate(0, .55, 0), () => [1, 1, 1]), paint(new THREE.IcosahedronGeometry(.3, 0).translate(0, 1.35, 0), () => [.94, .77, .6]), ...hat];
        const cave = this.merge([...body([paint(new THREE.IcosahedronGeometry(.31, 0).translate(0, 1.5, -.08), () => [.25, .17, .1])]), paint(new THREE.CylinderGeometry(.17, .07, 1.2, 5).translate(.52, 1.25, .1), () => [.45, .31, .18])]);
        const gunner = this.merge([...body([paint(new THREE.CylinderGeometry(.3, .33, .42, 7).translate(0, 1.72, 0), () => [.16, .17, .2]), box(0, 1.52, .14, .56, .07, .5, [.16, .17, .2])]), pole(.06, 1.7, [.3, .2, .13], .42, 1.05, .55, .25, true)]);
        const tank = this.merge([box(-.75, 0, 0, .5, .62, 2.9, [.2, .21, .2]), box(.75, 0, 0, .5, .62, 2.9, [.2, .21, .2]), box(0, .3, 0, 1.3, .6, 2.6, [1, 1, 1]), paint(new THREE.CylinderGeometry(.6, .72, .5, 8).translate(0, 1.15, -.15), () => [.92, .92, .92]), pole(.1, 1.9, [.3, .32, .3], 0, 1.2, 1.2, 0, true)]);
        this.units = [cave, man, gunner, tank].map(q => this.crowd(q, 1500));
        const tw = (x, z) => [paint(new THREE.CylinderGeometry(.38, .44, 1.5, 7).translate(x, .75, z), () => [.8, .77, .7]), paint(new THREE.ConeGeometry(.52, .6, 7).translate(x, 1.8, z), () => [1, 1, 1])], wl = (x, z, a, b) => paint(new THREE.BoxGeometry(a, .9, b).translate(x, .45, z), () => [.76, .73, .66]);
        const fort = this.merge([...tw(-1.8, -1.8), ...tw(1.8, -1.8), ...tw(-1.8, 1.8), ...tw(1.8, 1.8), wl(0, -1.8, 3.4, .3), wl(0, 1.8, 3.4, .3), wl(-1.8, 0, .3, 3.4), wl(1.8, 0, .3, 3.4), paint(new THREE.BoxGeometry(1.7, 1.9, 1.5).translate(0, .95, 0), () => [.88, .84, .75]), paint(new THREE.ConeGeometry(1.5, 1, 4).rotateY(Math.PI / 4).translate(0, 2.4, 0), () => [1, 1, 1])]);
        const hut = (x, z, k) => paint(new THREE.ConeGeometry(.95 * k, 1.35 * k, 7).translate(x, .67 * k, z), (_x, y) => y > .85 * k ? [1, 1, 1] : [.66, .5, .32]), stake = Array.from({ length: 18 }, (_, k) => pole(.13, 1.05, [.5, .36, .22], Math.cos(k * .349) * 2.5, .52, Math.sin(k * .349) * 2.5));
        const first = this.merge([hut(0, -.2, 1.5), hut(-1.5, .9, .85), hut(1.45, 1, .9), hut(.2, 1.7, .75), ...stake]);
        const base = this.merge([paint(new THREE.CylinderGeometry(2.7, 3, .7, 5).translate(0, .35, 0), () => [.68, .64, .56]), box(0, .7, 0, 2.6, 1.5, 1.9, [.93, .89, .8]), box(0, 2.2, 0, 1.2, 1.1, 1.2, [.93, .89, .8]), paint(new THREE.ConeGeometry(1, .9, 8).translate(0, 3.75, 0), () => [1, 1, 1]), ...[-1.15, 1.15].map(x => paint(new THREE.CylinderGeometry(.13, .19, 1.1, 6).translate(x, 2.7, -.5), () => [.5, .3, .24])), ...[0, 1, 2, 3, 4].map(k => pole(.13, .9, [.18, .19, .2], Math.sin(k * 1.257) * 2.5, .9, Math.cos(k * 1.257) * 2.5, 0, true))]);
        const now = this.merge([paint(new THREE.CylinderGeometry(3, 3.1, .3, 8).translate(0, .15, 0), () => [.55, .56, .56]), box(-.2, .3, -.3, 1.3, 4.2, 1.3, [.62, .74, .82]), box(1.25, .3, .4, 1, 2.6, 1.1, [.82, .84, .85]), box(-1.6, .3, .6, 1, 1.9, 1.2, [.8, .8, .78]), box(-.2, 4.5, -.3, 1.4, .22, 1.4, [1, 1, 1]), box(1.25, 2.9, .4, 1.1, .18, 1.2, [1, 1, 1]), pole(.04, 1.4, [.8, .8, .8], -.2, 5.4, -.3), paint(new THREE.SphereGeometry(.45, 7, 4, 0, 7, 0, 1.4).rotateX(-1).translate(-1.6, 2.4, .6), () => [.95, .95, .95])]);
        this.forts = [first, fort, base, now].map(q => this.crowd(q, 20));
        // 막사, 농장, 수비탑, 성벽
        const B = (x, y, z, a, h, b, c, t = 0) => paint(new THREE.BoxGeometry(a, h, b).rotateY(t).translate(x, y + h / 2, z), () => c);
        const tent = (x, z, k) => [paint(new THREE.ConeGeometry(1.15 * k, 1.35 * k, 4).rotateY(Math.PI / 4).translate(x, .68 * k, z), (_x, y) => y > .75 * k ? [1, 1, 1] : [.97, .93, .82]), B(x, 0, z + .72 * k, .34 * k, .62 * k, .3 * k, [.3, .22, .15])];
        const camp = this.merge([...tent(-1.5, -.7, 1.25), ...tent(1.35, -1, 1.1), ...tent(.1, 1.35, 1.2), B(-.1, 0, -.4, .1, 3.2, .1, [.35, .25, .15]), B(.5, 2.4, -.4, 1.1, .7, .06, [1, 1, 1]), paint(new THREE.CylinderGeometry(3.1, 3.2, .14, 10).translate(0, .06, 0), () => [.72, .6, .4])]);
        const farm = this.merge([...[-2.1, 0, 2.1].flatMap((z, j) => [-1.9, 1.9].flatMap((x, i) => { const c = [[.9, .74, .3], [.5, .66, .25], [.82, .62, .24], [.62, .74, .32], [.93, .8, .4], [.44, .6, .22]][j * 2 + i]; return [B(x, 0, z, 3.5, .22, 1.85, [.5, .37, .22]), ...[-.6, 0, .6].map(d => B(x, .2, z + d, 3.2, .3, .32, c))]; })), B(4.3, 0, 0, 1.1, .9, 1.4, [.86, .74, .55]), paint(new THREE.ConeGeometry(1.15, .8, 4).rotateY(Math.PI / 4).translate(4.3, 1.3, 0), () => [1, 1, 1])]);
        const tower = this.merge([paint(new THREE.CylinderGeometry(1.75, 2.1, .6, 8).translate(0, .3, 0), () => [.66, .63, .57]), paint(new THREE.CylinderGeometry(1.05, 1.35, 3.6, 8).translate(0, 2.3, 0), () => [.86, .82, .73]), paint(new THREE.CylinderGeometry(1.5, 1.2, .6, 8).translate(0, 4.3, 0), () => [.72, .68, .6]), ...Array.from({ length: 6 }, (_, k) => B(Math.cos(k * 1.047) * 1.3, 4.6, Math.sin(k * 1.047) * 1.3, .42, .5, .42, [.8, .76, .68])), paint(new THREE.ConeGeometry(1.15, 1.3, 8).translate(0, 5.5, 0), () => [1, 1, 1])]);
        const ring = this.merge(Array.from({ length: 6 }, (_, k) => { const a = k * 1.0471976, t = a + .5235988, C = Math.cos(a), N = Math.sin(a), R = 4.55; return [B(C * R, 0, N * R, .7, 1.7, 5.1, [.8, .77, .7], -a), B(C * (R + .22), 1.7, N * (R + .22), .24, .4, 5.1, [.9, .87, .8], -a), paint(new THREE.CylinderGeometry(.62, .74, 2.5, 6).translate(Math.cos(t) * 5.25, 1.25, Math.sin(t) * 5.25), (_x, y) => y > 2 ? [1, 1, 1] : [.72, .69, .62])]; }).flat());
        const log = (x, y, z) => paint(new THREE.CylinderGeometry(.34, .34, 2.6, 7).rotateX(Math.PI / 2).translate(x, y, z), (_x, _y, k) => Math.abs(k - z) > 1.25 ? [.86, .7, .46] : [.45, .3, .18]);
        const shop = (x, z, c) => [B(x, 0, z, 1.5, .8, 1, [.6, .43, .27]), B(x - .7, .8, z - .45, .1, .9, .1, [.4, .28, .18]), B(x + .7, .8, z - .45, .1, .9, .1, [.4, .28, .18]), B(x, 1.65, z, 1.8, .16, 1.4, c)];
        const market = this.merge([paint(new THREE.CylinderGeometry(3.2, 3.3, .14, 10).translate(0, .06, 0), () => [.8, .7, .52]), ...shop(-1.4, -1, [1, 1, 1]), ...shop(1.4, -1, [.95, .75, .25]), ...shop(-1.4, 1.3, [.95, .75, .25]), ...shop(1.4, 1.3, [1, 1, 1]), paint(new THREE.CylinderGeometry(.4, .5, .5, 8).translate(0, .3, .1), () => [.72, .72, .7])]);
        const lumber = this.merge([B(-1.6, 0, -.4, 2, 1.1, 1.7, [.55, .38, .23]), paint(new THREE.ConeGeometry(1.75, 1, 4).rotateY(Math.PI / 4).translate(-1.6, 1.6, -.4), () => [1, 1, 1]), log(.6, .34, 0), log(1.3, .34, 0), log(2, .34, 0), log(.95, .92, 0), log(1.65, .92, 0), log(1.3, 1.5, 0), ...[[-.4, 1.9], [-1.6, 1.7], [-2.6, 1.5]].map(([x, z]) => paint(new THREE.CylinderGeometry(.24, .3, .4, 6).translate(x, .2, z), () => [.8, .62, .4]))]);
        const quarry = this.merge([paint(new THREE.CylinderGeometry(3, 2.6, .24, 9).translate(0, .1, 0), () => [.6, .58, .53]), B(-1.2, .2, -.9, 1.5, 1.2, 1.2, [.78, .77, .73], .2), B(.4, .2, -1.3, 1.2, .8, 1, [.7, .69, .65], -.3), B(-1.3, 1.4, -.9, 1, .7, .8, [.84, .83, .8], .5), B(1.5, .2, .6, .9, .6, .9, [.76, .75, .71], .4), B(-.6, .2, 1.3, 1, .5, .8, [.82, .81, .77], .1), B(.9, .2, -.1, .16, 2.9, .16, [.42, .29, .18]), B(1.5, 2.9, -.1, 1.6, .14, .14, [.42, .29, .18]), B(.9, 3.05, -.1, .5, .3, .05, [1, 1, 1])]);
        const guns = this.merge([paint(new THREE.CylinderGeometry(2, 2.3, 1.9, 8).translate(0, .95, 0), () => [.72, .7, .64]), paint(new THREE.CylinderGeometry(2.25, 2.05, .45, 8).translate(0, 2.1, 0), () => [.62, .6, .55]), ...Array.from({ length: 6 }, (_, k) => paint(new THREE.CylinderGeometry(.18, .24, 1.7, 7).rotateX(Math.PI / 2 - .18).translate(0, 2.65, 1.7).rotateY(k * 1.047), () => [.17, .18, .2])), paint(new THREE.CylinderGeometry(.9, 1, 1.4, 8).translate(0, 3, 0), () => [.8, .77, .7]), paint(new THREE.ConeGeometry(1.15, .9, 8).translate(0, 4.1, 0), () => [1, 1, 1])]);
        const fence = this.merge(Array.from({ length: 6 }, (_, k) => { const a = k * 1.0471976, C = Math.cos(a), N = Math.sin(a), R = 4.55; return [...Array.from({ length: 9 }, (_, j) => { const d = (j - 4) * .6, h = 1.5 + (j * 7 + k) % 3 * .16; return paint(new THREE.CylinderGeometry(.05, .27, h, 5).translate(C * R - N * d, h / 2, N * R + C * d), (_x, y) => y > h * .8 ? [.78, .62, .4] : [.48, .34, .2]); }), B(C * (R - .25), .7, N * (R - .25), .14, .2, 5, [.4, .28, .17], -a), paint(new THREE.CylinderGeometry(.34, .4, 2.1, 6).translate(Math.cos(a + .5235988) * 5.25, 1.05, Math.sin(a + .5235988) * 5.25), (_x, y) => y > 1.7 ? [1, 1, 1] : [.42, .3, .18])]; }).flat());
        // 항구: +z 쪽이 바다. 창고, 부두, 기중기
        const W1 = [.62, .45, .28], W2 = [.45, .31, .19], port = this.merge([B(0, .1, 3.2, 1.7, .26, 5.2, W1), B(0, .1, 5.5, 4.2, .26, 1, W1), ...[-.7, .7].flatMap(x => [1.8, 3.4, 5].map(z => B(x, -1.2, z, .22, 1.7, .22, W2))), ...[-1.9, 1.9].map(x => B(x, -1.2, 5.5, .22, 1.9, .22, W2)), B(-1.7, 0, -.6, 2.1, 1.3, 2.4, [.86, .79, .66]), paint(new THREE.ConeGeometry(1.95, 1, 4).rotateY(Math.PI / 4).translate(-1.7, 1.8, -.6), () => [1, 1, 1]), B(1.4, 0, .3, .24, 3, .24, W2), B(1.4, 2.8, 1.2, .18, .18, 2.4, W2), B(1.4, 1.9, 2.3, .05, .95, .05, [.8, .75, .6]), B(1.4, 1.4, 2.3, .6, .5, .6, [.72, .52, .3]), B(1.7, 0, -1.2, .7, .6, .7, [.72, .52, .3]), B(2.4, 0, -.8, .6, .5, .6, [.62, .44, .26])]);
        // 배: 돛배, 큰 돛배, 쇠배. 돛과 깃발에 나라 색이 든다
        const hull = (a, h, l, c) => [B(0, 0, -.1 * l, a, h, l * .72, c), paint(new THREE.CylinderGeometry(a * .62, a * .3, h, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1.5).translate(0, h / 2, l * .27), () => c), B(0, h, -.36 * l, a * .92, h * .55, l * .2, c)];
        const sail = (z, y, a, h) => [B(0, .3, z, .1, y + h - .2, .1, W2), B(0, y, z + .08, a, h, .09, [1, 1, 1]), B(0, y + h, z + .05, a + .16, .08, .1, W2)];
        this.ships = [this.merge([...hull(.95, .5, 2.8, W1), ...sail(.15, .95, 1.5, 1.35)]), this.merge([...hull(1.15, .75, 3.6, W2), B(0, .5, -.3, 1.22, .13, 2.5, [.86, .68, .3]), ...sail(.85, 1.25, 1.6, 1.1), ...sail(-.35, 1.25, 1.9, 1.3), ...sail(-.35, 2.65, 1.3, .8)]), this.merge([...hull(1.05, .55, 4, [.5, .54, .57]), B(0, .55, -.3, .7, .55, 1.3, [.82, .84, .85]), B(0, 1.1, -.1, .5, .4, .5, [1, 1, 1]), paint(new THREE.CylinderGeometry(.17, .2, .8, 7).translate(0, 1.45, -.7), () => [1, 1, 1]), B(0, .55, .85, .5, .26, .5, [.4, .43, .46]), pole(.06, 1, [.25, .27, .29], 0, .72, 1.4, 0, true)])].map(q => this.crowd(q, 400));
        // 비행장: 활주로, 격납고, 관제탑. 미사일 기지: 받침과 세워 둔 미사일
        const G1 = [.42, .44, .46], G2 = [.62, .64, .66], cone = (r, h, y, c, n = 9) => paint(new THREE.ConeGeometry(r, h, n).translate(0, y + h / 2, 0), () => c), tube = (r, h, y, c, n = 9) => paint(new THREE.CylinderGeometry(r, r, h, n).translate(0, y + h / 2, 0), () => c);
        const strip = this.merge([B(.9, 0, .2, 2.3, .16, 8.4, G1), ...[-3, -1.500, 0, 1.500, 3].map(z => B(.9, .16, z + .2, .18, .03, .8, [.96, .95, .88])), paint(new THREE.CylinderGeometry(1.35, 1.35, 2.6, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI).rotateX(-Math.PI / 2).translate(-2.2, .1, -1.6), () => [1, 1, 1]), B(-2.1, 0, 1.900, .8, 2.3, .8, G2), B(-2.1, 2.3, 1.900, 1.3, .7, 1.3, [.35, .55, .65]), B(-2.1, 3, 1.900, 1.4, .16, 1.4, [1, 1, 1])]);
        const mis = (k) => [tube(.34 * k, 2.6 * k, .7, [.93, .93, .9]), cone(.34 * k, .8 * k, .7 + 2.6 * k, [.85, .2, .15]), tube(.36 * k, .3 * k, 1.500, [1, 1, 1]), B(0, .7, 0, 1.3 * k, .7 * k, .08, G1), B(0, .7, 0, .08, .7 * k, 1.3 * k, G1)];
        const silo = this.merge([paint(new THREE.CylinderGeometry(3.1, 3.4, .5, 6).translate(0, .25, 0), () => G2), paint(new THREE.CylinderGeometry(1.4, 1.4, .3, 12).translate(0, .62, 0), () => G1), ...mis(1.25), B(1.1, .5, 0, .3, 3.6, .3, [.75, .3, .2]), B(.7, 3, 0, .9, .18, .18, [.75, .3, .2]), B(-2.2, .5, -1.2, 1, .9, 1.4, [1, 1, 1])]);
        this.jets = this.crowd(this.merge([paint(new THREE.CylinderGeometry(.42, .3, 3.6, 8).rotateX(Math.PI / 2), () => [.88, .9, .92]), paint(new THREE.SphereGeometry(.42, 8, 6).translate(0, 0, 1.8), () => [.35, .5, .6]), B(0, .05, .25, 5.4, .12, .95, [1, 1, 1]), B(0, .1, -1.6, 1.9, .1, .55, [1, 1, 1]), B(0, .1, -1.6, .12, 1, .6, [1, 1, 1]), ...[-1.4, 1.4].map(x => paint(new THREE.CylinderGeometry(.2, .2, .9, 7).rotateX(Math.PI / 2).translate(x, -.1, .5), () => G1))]), 200);
        this.rockets = this.crowd(this.merge([...mis(1), cone(.3, 1.1, -.5, [1, .75, .2])]), 100);
        this.booms = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8, depthWrite: false }), 60);
        this.booms.count = 0;
        this.booms.setColorAt(0, new THREE.Color());
        this.booms.frustumCulled = false;
        this.scene.add(this.booms);
        // 번호 순서: 막사, 농장, 탑, 돌 성벽, 시장, 벌목장, 채석장, 대포 탑, 나무 울타리, 항구, 비행장, 미사일 기지
        this.works = [camp, farm, tower, ring, market, lumber, quarry, guns, fence, port, strip, silo].map(q => this.crowd(q, this.w.n));
    }
    crowd(g, n) { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), n); m.count = 0; m.setColorAt(0, new THREE.Color()); m.frustumCulled = false; this.scene.add(m); return m; }
    merge(l) { const n = l.reduce((a, g) => a + g.attributes.position.count, 0), g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) {
        const a = new Float32Array(n * 3);
        let o = 0;
        for (const q of l) {
            a.set(q.attributes[k].array, o);
            o += q.attributes[k].array.length;
        }
        g.setAttribute(k, new THREE.BufferAttribute(a, 3));
    } return g; }
    resize(W, H, dpr) { this.W = W; this.H = H; this.r.setPixelRatio(dpr); this.r.setSize(W, H, false); this.cam.aspect = W / H; }
    quality(k) { this.r.setPixelRatio(k); this.r.setSize(this.W, this.H, false); }
    /** z는 화면 가운데에서 1km가 몇 픽셀인지 */
    aim(c) { const d = this.H / (2 * Math.tan(FOV / 2 * RAD)) / c.z, near = Math.max(0, Math.min(1, Math.log2(c.z / .28) / 2.6)), a = (17 + 27 * near) * RAD; this.cam.position.set(c.x, Math.cos(a) * d, c.y + Math.sin(a) * d); this.cam.near = d * .2; this.cam.far = d * 4 + 500; this.cam.lookAt(c.x, 0, c.y); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.u.uPx.value = 1 / c.z; }
    pt(x, y, h) { const v = this.v.set(x, h, y).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H]; }
    /** 화면의 점이 가리키는 땅 */
    land(px, py, h = 1.5) { const v = this.ray.set(px / this.W * 2 - 1, 1 - py / this.H * 2, .5).unproject(this.cam).sub(this.cam.position), k = (h - this.cam.position.y) / Math.min(-1e-4, v.y); return [this.cam.position.x + v.x * k, this.cam.position.z + v.z * k]; }
    /** 내 땅과 부대에서 reach칸 안을 밝힌다. 보이는 땅의 번호를 돌려준다 */
    look(from, reach) { this.seen.fill(0); const o = new Set(); let f = from.map(i => this.w.grid[i]); for (const k of f)
        this.seen[k] = 1; for (let d = 0; d < reach; d++) {
        const n = [];
        for (const k of f) {
            const q = k % this.cols, r = Math.floor(k / this.cols), a = (r + this.r0) & 1;
            for (const [b, c] of [[q + 1, r], [q + a, r + 1], [q - 1 + a, r + 1], [q - 1, r], [q - 1 + a, r - 1], [q + a, r - 1]]) {
                if (b < 0 || c < 0 || b >= this.cols || c >= this.rows)
                    continue;
                const m = c * this.cols + b;
                if (this.seen[m] || this.kind[m] === '2')
                    continue;
                this.seen[m] = 1;
                n.push(m);
            }
        }
        f = n;
    } for (let k = 0; k < this.seen.length; k++)
        if (this.seen[k]) {
            const i = this.at[k] >= 0 ? this.at[k] : this.wet[k];
            if (i >= 0)
                o.add(i);
        } return o; }
    sig = '';
    /** 땅 주인이나 안개가 바뀌었을 때 부른다 */
    stale() { this.sig = ''; this.redo = true; }
    /** 땅에서 바다가 있는 쪽 */
    toSea(i) { const w = this.w, l = w.sail[i], x = l.reduce((a, j) => a + w.x[j] - w.x[i], 0), y = l.reduce((a, j) => a + w.y[j] - w.y[i], 0), j = l[0]; return Math.abs(x) + Math.abs(y) > 5 ? Math.atan2(x, y) : Math.atan2(w.x[j] - w.x[i], w.y[j] - w.y[i]); }
    /** 지은 건물을 세운다. 짓는 중이면 땅에서 솟아오른다 */
    build(s, fog, vis) {
        if (!this.redo)
            return;
        this.redo = false;
        const w = this.w, o = new THREE.Object3D(), c = new THREE.Color(), pal = this.u.uPal.value, n = Array(12).fill(0), K = [5, 4.4, 6.2, 4.7, 4.6, 4.8, 4.8, 5.4, 4.7, 4.7, 5, 4.8];
        if (s)
            s.bld.forEach((b, i) => { if (!b || s.owner[i] < 0 || fog && !vis.has(i))
                return; const era = s.players[s.owner[i]].era, u = b === 3 && era >= 5 ? 7 : b === 4 && era < 4 ? 8 : b === 8 ? 9 : b > 8 ? b + 1 : b - 1, m = this.works[u], k = Math.max(.12, Math.min(1, 1 - (s.ready[i] - s.t) / span(s, s.owner[i], b))), v = pal[s.owner[i]], f = b === 4 ? .22 : b === 3 ? .4 : .2, z = K[u]; o.position.set(w.x[i], this.hgt[i] - (b === 4 ? 1.6 : .5), w.y[i]); o.scale.set(z, z * k, z); o.rotation.set(0, b === 4 ? 0 : b === 8 && w.sail[i].length ? this.toSea(i) : hash(i, 3) * .7 - .35, 0); o.updateMatrix(); m.setMatrixAt(n[u], o.matrix); m.setColorAt(n[u]++, c.setRGB(1 + (v.x - 1) * f, 1 + (v.y - 1) * f, 1 + (v.z - 1) * f)); });
        this.works.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
    }
    draw(s, c, fog, vis, m, t) {
        const D = this.d1, w = this.w;
        this.u.uFog.value = fog ? 1 : 0;
        this.u.uT.value = t;
        const k0 = m.sel + '|' + m.path.join() + '|' + m.near.join() + fog + !!s;
        if (k0 !== this.sig) {
            this.sig = k0;
            const mark = new Uint8Array(w.n);
            for (const i of m.near)
                mark[i] |= 8;
            for (const i of m.path)
                mark[i] |= 1;
            if (m.sel >= 0)
                mark[m.sel] |= 2;
            for (let k = 0; k < this.at.length; k++) {
                const i = this.at[k], o = k * 4;
                D[o + 1] = fog ? this.seen[k] * 255 : 255;
                if (i < 0)
                    continue;
                const see = !fog || vis.has(i);
                D[o] = s && see ? s.owner[i] + 1 : 0;
                D[o + 2] = mark[i] | (s && see && s.owner[i] >= 0 && s.cut[i] ? 4 : 0);
            }
            this.tex1.needsUpdate = true;
        }
        const near = c.z > .55, part = c.z > 1 ? 1 : c.z > .6 ? .6 : c.z > .33 ? .3 : 0;
        for (const q of this.fine)
            q.visible = near;
        for (const q of this.rough)
            q.visible = !near;
        for (const q of this.trees) {
            q.count = Math.ceil(q.userData.n * part);
            q.visible = part > 0;
        }
        for (const q of this.small)
            q.visible = c.z > .33;
        for (const q of this.works)
            q.visible = c.z > .26;
        this.build(s, fog, vis);
        this.people(s, fog, vis, c);
        this.fly(s, fog, vis, c);
        this.r.render(this.scene, this.cam);
    }
    /** 비행기와 미사일이 떠 있는 높이. k는 간 만큼(0~1) */
    lift(k, top) { return this.hgt[0] * 0 + 6 + Math.sin(Math.PI * Math.min(1, Math.max(0, k))) ** .6 * top; }
    burst = [];
    blown = new Set();
    /** 터지는 중이면 계속 그려야 한다 */
    busy() { return this.burst.length > 0; }
    fly(s, fog, vis, c) {
        const w = this.w, o = new THREE.Object3D(), col = new THREE.Color(), pal = this.u.uPal.value, big = Math.max(1, Math.min(3.4, 1.25 / c.z)), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
        let n = 0, r = 0, b = 0;
        const now = performance.now() / 1000;
        if (s) {
            for (const q of s.armies) {
                if (!q.air || n > 190)
                    continue;
                const f = here(q), g = q.path[q.i + 1];
                if (g === undefined || fog && q.o && !vis.has(f) && !vis.has(g))
                    continue;
                const k = Math.min(1, q.p), x = w.x[f] + (w.x[g] - w.x[f]) * k, y = w.y[f] + (w.y[g] - w.y[f]) * k, a = Math.atan2(w.x[g] - w.x[f], w.y[g] - w.y[f]), v = pal[q.o], m = q.n >= 150 * RULES.unit ? 3 : q.n >= 50 * RULES.unit ? 2 : 1;
                for (let i = 0; i < m; i++) {
                    const z = 6.4 * big, d = i ? (i % 2 ? 1 : -1) * 4.4 * z : 0, e = i ? -3 * z : 0;
                    o.position.set(x + Math.cos(a) * d + Math.sin(a) * e, this.lift(k, 60), y - Math.sin(a) * d + Math.cos(a) * e);
                    o.scale.setScalar(z);
                    o.rotation.set(0, a, 0);
                    o.updateMatrix();
                    this.jets.setMatrixAt(n, o.matrix);
                    this.jets.setColorAt(n++, col.setRGB(.35 + v.x * .65, .35 + v.y * .65, .35 + v.z * .65));
                }
            }
            for (const m of s.miss) {
                const x0 = w.x[m.from], y0 = w.y[m.from], x1 = w.x[m.to], y1 = w.y[m.to], k = (s.t - m.t0) / (m.t1 - m.t0);
                if (k >= 1) {
                    if (!this.blown.has(m.id)) {
                        this.blown.add(m.id);
                        this.burst.push({ x: x1, y: y1, h: this.hgt[m.to], t: now });
                    }
                    continue;
                }
                if (r > 98 || k < 0)
                    continue;
                const at = (u) => new THREE.Vector3(x0 + (x1 - x0) * u, 8 + Math.sin(Math.PI * u) * Math.min(420, 90 + Math.hypot(x1 - x0, y1 - y0) * .3), y0 + (y1 - y0) * u), p = at(k);
                dir.copy(at(Math.min(1, k + .02))).sub(at(Math.max(0, k - .02))).normalize();
                o.position.copy(p);
                o.quaternion.setFromUnitVectors(up, dir);
                o.scale.setScalar(6.500 * big);
                o.updateMatrix();
                this.rockets.setMatrixAt(r, o.matrix);
                this.rockets.setColorAt(r++, col.setRGB(1, 1, 1));
            }
        }
        this.burst = this.burst.filter(q => now - q.t < 1.500);
        for (const q of this.burst) {
            const k = (now - q.t) / 1.500;
            for (const [d, z, h] of [[0, 1, 0xffe9a0], [.08, .78, 0xff9a3c], [.2, .6, 0x6b5a50]]) {
                const u = Math.max(0, Math.min(1, (k - d) / (1 - d)));
                if (!u || b > 58)
                    continue;
                o.position.set(q.x, q.h + u * 26, q.y);
                o.quaternion.identity();
                o.scale.setScalar(Math.max(.01, 62 * z * Math.sin(Math.PI * Math.sqrt(u))));
                o.updateMatrix();
                this.booms.setMatrixAt(b, o.matrix);
                this.booms.setColorAt(b++, col.setHex(h));
            }
        }
        for (const [m, k] of [[this.jets, n], [this.rockets, r], [this.booms, b]]) {
            m.count = k;
            m.instanceMatrix.needsUpdate = true;
            if (m.instanceColor)
                m.instanceColor.needsUpdate = true;
        }
    }
    /** 병력이 있는 칸과 움직이는 부대에 병사를 세운다 */
    people(s, fog, vis, c) {
        const w = this.w, o = new THREE.Object3D(), col = new THREE.Color(), pal = this.u.uPal.value;
        const n = [0, 0, 0, 0], kind = (p) => { const e = s.players[p].era; return e < 2 ? 0 : e < 5 ? 1 : e < 7 ? 2 : 3; };
        const big = Math.max(1, Math.min(2.4, 1.15 / c.z)), put = (x, y, h, a, p, k) => { const u = kind(p), m = this.units[u]; if (n[u] >= 1500)
            return; o.position.set(x, h, y); o.scale.setScalar(k); o.rotation.set(0, a, 0); o.updateMatrix(); m.setMatrixAt(n[u], o.matrix); const v = pal[p]; m.setColorAt(n[u]++, col.setRGB(v.x, v.y, v.z)); };
        const squad = (x, y, h, a, p, men) => { const q = men / RULES.unit, tk = kind(p) === 3, k = Math.ceil((q >= 400 ? 6 : q >= 150 ? 5 : q >= 60 ? 4 : q >= 25 ? 3 : q >= 8 ? 2 : 1) / (tk ? 2 : 1)), sz = (tk ? 6.4 : 5.6) * big; for (let i = 0; i < k; i++) {
            const r = Math.floor(i / 3), l = Math.min(3, k - r * 3), f = (i % 3 - (l - 1) / 2) * (tk ? 2.5 : 1.5) * sz, b = (r - .3) * 1.7 * sz;
            put(x + Math.cos(a) * f + Math.sin(a) * b, y - Math.sin(a) * f + Math.cos(a) * b, h, a, p, sz);
        } };
        // 배: 병력이 많으면 여러 척. 물결에 조금씩 흔들린다
        const b = [0, 0, 0], fleet = (x, y, a, p, men, id) => { const q = men / RULES.unit, e = s.players[p].era, u = e >= 6 ? 2 : e >= 5 ? 1 : 0, m = this.ships[u], k = q >= 300 ? 4 : q >= 120 ? 3 : q >= 40 ? 2 : 1, z = 9.4 * big, v = pal[p]; for (let i = 0; i < k && b[u] < 400; i++) {
            const f = (i % 2 ? 1 : i ? -1 : 0) * 2.1 * z * (i === 3 ? 0 : 1), r = i === 3 ? -3 * z : i ? -1.5 * z : 0, t = this.u.uT.value * 1.6 + id + i;
            o.position.set(x + Math.cos(a) * f + Math.sin(a) * r, .2 + Math.sin(t) * .5, y - Math.sin(a) * f + Math.cos(a) * r);
            o.scale.setScalar(z);
            o.rotation.set(Math.sin(t * .8) * .04, a, Math.cos(t) * .06);
            o.updateMatrix();
            m.setMatrixAt(b[u], o.matrix);
            m.setColorAt(b[u]++, col.setRGB(.42 + v.x * .58, .42 + v.y * .58, .42 + v.z * .58));
        } };
        const mx = this.W / c.z * .75, my = this.H / c.z * 1.1, inn = (i) => Math.abs(w.x[i] - c.x) < mx && Math.abs(w.y[i] - c.y) < my;
        if (s && c.z > .45) {
            s.owner.forEach((p, i) => { if (p >= 0 && s.troops[i] >= 3 * RULES.unit && inn(i) && (!fog || vis.has(i))) {
                const cap = s.players[p].capital === i;
                squad(w.x[i], w.y[i] + (cap || s.bld[i] === 3 ? 16 : 4), this.hgt[i], 0, p, s.troops[i]);
            } });
            for (const q of s.armies) {
                if (q.air)
                    continue;
                const f = here(q);
                if (!inn(f) || fog && q.o && !vis.has(f))
                    continue;
                const g = q.path[q.i + 1] ?? f, k = Math.min(1, q.p), x = w.x[f] + (w.x[g] - w.x[f]) * k, y = w.y[f] + (w.y[g] - w.y[f]) * k;
                const a = g === f ? 0 : Math.atan2(w.x[g] - w.x[f], w.y[g] - w.y[f]);
                if (f >= w.n && (g >= w.n || k < .6) || g >= w.n && k > .4)
                    fleet(x, y, a, q.o, q.n, f + g);
                else
                    squad(x, y, Math.max(.6, this.high(x, y)), a, q.o, q.n);
            }
        }
        this.ships.forEach((m, k) => { m.count = b[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
        this.units.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
        const k = [0, 0, 0, 0];
        if (s)
            for (const p of s.players)
                if (p.alive && p.capital >= 0 && (!fog || vis.has(p.capital))) {
                    o.position.set(w.x[p.capital], this.hgt[p.capital] - .3, w.y[p.capital] - 5);
                    o.scale.setScalar(5.2 * Math.min(1.7, big));
                    o.rotation.set(0, .35, 0);
                    o.updateMatrix();
                    const u = kind(p.id), m = this.forts[u];
                    m.setMatrixAt(k[u], o.matrix);
                    const v = pal[p.id], f = u === 1 ? 1 : .6;
                    m.setColorAt(k[u]++, col.setRGB(1 + (v.x - 1) * f, 1 + (v.y - 1) * f, 1 + (v.z - 1) * f));
                }
        this.forts.forEach((m, u) => { m.count = k[u]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
    }
}

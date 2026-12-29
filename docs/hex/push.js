/** 시험할 때 바꿔 끼울 수 있게 밖으로 뺐다 */
export const wire = { post: (url, init) => fetch(url, init) };
const txt = (t) => new TextEncoder().encode(t), cat = (...l) => { const r = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let i = 0; for (const b of l) {
    r.set(b, i);
    i += b.length;
} return r; };
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', namedCurve: 'P-256' }, HOSTS = ['fcm.googleapis.com', 'push.services.mozilla.com', 'web.push.apple.com', 'notify.windows.com'];
export async function makeKeys() { const k = await crypto.subtle.generateKey(SIGN, true, ['sign', 'verify']); return { pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), priv: await crypto.subtle.exportKey('jwk', k.privateKey) }; }
/** 브라우저 회사의 알림 서버 주소와 제대로 된 열쇠만 받는다 */
export function valid(s) { try {
    const u = new URL(s.endpoint);
    return u.protocol === 'https:' && !u.port && s.endpoint.length < 1000 && HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h)) && un(s.p256dh).length === 65 && un(s.auth).length === 16;
}
catch {
    return false;
} }
const hkdf = async (salt, key, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits']), n * 8));
async function seal(s, body) {
    const to = un(s.p256dh), me = await crypto.subtle.generateKey(EC, true, ['deriveBits']), from = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey)), both = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', to, EC, false, []) }, me.privateKey, 256));
    const salt = crypto.getRandomValues(new Uint8Array(16)), ikm = await hkdf(un(s.auth), both, cat(txt('WebPush: info\0'), to, from), 32), cek = await hkdf(salt, ikm, txt('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, txt('Content-Encoding: nonce\0'), 12);
    const shut = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(txt(body), new Uint8Array([2]))));
    return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), from, shut);
}
/** 보내고 결과를 돌려준다. 'gone'이면 그 기기는 더 이상 받지 않는다 */
export async function send(k, s, msg, now, ttl) {
    try {
        const head = b64(txt('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(txt(JSON.stringify({ aud: new URL(s.endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: 'https://kimseokjun.github.io/world-war/hex/' })));
        const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('jwk', k.priv, SIGN, false, ['sign']), txt(head));
        const r = await wire.post(s.endpoint, { method: 'POST', headers: { authorization: `vapid t=${head}.${b64(sig)}, k=${k.pub}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(ttl), urgency: 'high' }, body: await seal(s, JSON.stringify(msg)), signal: AbortSignal.timeout(8000), redirect: 'error' });
        return r.status < 300 ? 'ok' : r.status === 404 || r.status === 410 ? 'gone' : 'fail';
    }
    catch {
        return 'fail';
    }
}

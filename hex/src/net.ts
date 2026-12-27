// 서버와 주고받기. 로그인 열쇠는 이 기기에만 남긴다
import type { Peek, Cmd } from './online.js';
const BASE = 'https://jchkcapuukwuurclchid.supabase.co/functions/v1/hex', API = 'sb_publishable_xHEkhPTXooT5HSNMTedm2g_mVTC8wAd', LOCAL = location.hostname === 'localhost', KEEP = 'hex-key';
/** 서버에 닿을 수 있는 곳에서 열었나 */
export const reachable = LOCAL || location.hostname.endsWith('github.io');
export const WEB = 'https://kimseokjun.github.io/world-war/hex/';
let key = ''; try { key = localStorage.getItem(KEEP) ?? ''; } catch { /* 못 읽으면 새로 로그인 */ }
export const signed = () => !!key;
export function sign(k: string) { key = k; try { k ? localStorage.setItem(KEEP, k) : localStorage.removeItem(KEEP); } catch { /* 이번에만 */ } }
export interface Person { name: string; c: number; me: boolean }
export interface Reply { ok: boolean; why?: string; key?: string; name?: string; g?: number; on?: boolean; no?: number; open?: number; till?: number; left?: number; scout?: Peek; gift?: { lands: number; pool: number; res: number[]; era: number; safe: number }; most?: number; speed?: number; people?: Person[]; games?: { id: number; no: number; status: string; mine: boolean; people: number; open: number; till: number; won: string; win: boolean }[]; now?: number; at?: number; seen?: number; view?: Peek }
export async function ask(a: string, more: { [k: string]: unknown; cmd?: Cmd } = {}): Promise<Reply> {
  try { const r = await fetch(LOCAL ? '/api' : BASE, { method: 'POST', headers: { 'content-type': 'application/json', ...(LOCAL ? {} : { apikey: API }) }, body: JSON.stringify({ a, key, ...more }) }), j = await r.json(); if (!j.ok && j.why === '다시 로그인해줘') sign(''); return 'ok' in j ? j : { ok: false, why: '서버가 잠깐 쉬고 있어' }; } catch { return { ok: false, why: '서버에 연결이 안 돼. 인터넷을 확인해줘' }; }
}

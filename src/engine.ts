// 게임 규칙 엔진. 화면(DOM)을 전혀 모르므로 그대로 서버로 옮길 수 있다.
export type Terrain = 'plain' | 'forest' | 'mountain';
export type EdgeKind = 'land' | 'river' | 'sea';
export interface RegionDef { id: string; name: string; terrain: Terrain; pop: number; x: number; y: number; r: number; path: string }
export interface EdgeDef { a: number; b: number; kind: EdgeKind; path?: string }
/** rad가 있으면 메르카토르 좌표를 쓰는 세계 맵이고, 거리는 구 위에서 잰다. 나머지는 맵마다 다른 판 설정 */
export interface MapDef { id?: string; rad?: number; nations?: number; minors?: number; win?: number; ai?: number[]; areas?: [string, string][]; box: number[]; regions: RegionDef[]; edges: EdgeDef[]; land: string; sea?: { at: Record<string, number[]>; path: Record<string, number[]> } }

export type Res = 'gold' | 'food' | 'wood' | 'iron' | 'sci';
export type Stock = Record<Res, number>;
export type BuildingId = 'farm' | 'mill' | 'mine' | 'market' | 'library' | 'barracks' | 'wall' | 'road' | 'hall' | 'port' | 'airport' | 'sam';
export type Focus = 'none' | 'eco' | 'mil' | 'sci';
/** 장군. at은 본진, 두 칸 안의 내 땅을 맡는다 */
export type GenKind = 'atk' | 'def' | 'mob' | 'rec' | 'occ';
export interface General { id: number; name: string; kind: GenKind; at: number; order: 'hold' | 'push' }
export const GENERALS: Record<GenKind, { name: string; text: string }> = {
  atk: { name: '공격형', text: '보내는 군단 공격력 +10%' }, def: { name: '수비형', text: '맡은 땅 방어력 +15%' }, mob: { name: '기동형', text: '보내는 군단 속도 +20%' },
  rec: { name: '모병형', text: '맡은 땅 병영 생산 +20%' }, occ: { name: '점령형', text: '맡은 땅 점령 속도 +50%' },
};
/** Player.sub: 접속이 끊긴 사람 대신 AI가 맡는 중 */
/** hand: 이 시각까지는 플레이어가 직접 다루는 땅이라 장군이 건드리지 않는다. city: 건물을 지을 수 있는 도시. 아니면 자원만 보태는 일반 땅. fresh: 병영에서 나와 아직 아무 데도 안 간 병력. troops: 이 구역에 서 있는 군단. def: 도시가 스스로 가진 방어력. cut: 수도와 길이 끊겼는지 */
export interface Region { owner: number; troops: number; def: number; base: number; pop: number; cap: number; hold: number; b: Partial<Record<BuildingId, number>>; job: { id: BuildingId; left: number; time: number } | null; focus: Focus; cut: boolean; fresh: number; city: boolean; queue?: BuildingId[]; hand?: number; airReady?: number; samReady?: number }
/** 안개 밖에서 마지막으로 본 모습. o가 -2면 한 번도 못 본 땅 */
export interface Known { o: number; c: boolean }
export interface Player { id: number; name: string; kind: 'human' | 'ai' | 'minor'; stock: Stock; era: number; newFocus: Focus; alive: boolean; capital: number; rally: number; sub?: boolean; taken: number; lost: number; aim?: { at: number; until: number }; wake?: number; ease?: number; generals?: General[]; offer?: { name: string; kind: GenKind }[]; call?: { at: number; until: number }; known?: Known[]; met?: number[]; helped?: number; rallyFront?: number; policies?: string[]; cards?: string[] }
export interface March { id: number; owner: number; from: number; to: number; path: number[]; leg: number; troops: number; left: number; legTime: number; cut: boolean; back?: boolean; pace?: number; give?: boolean; gen?: number; air?: boolean; shot?: boolean }
/** 날아가는 미사일 */
export interface Strike { id: number; owner: number; from: number; to: number; t: number; time: number }
/** 진행 중인 전투. n·mul은 공격 측 인원과 전투 배수, luck은 방어 측 운, k는 소모 속도 */
export interface Battle { id: number; region: number; by: number; from: number; back: number[]; n: number; mul: number; luck: number; k: number; t: number; n0: number; troops0: number; d0: number; gen?: number }
export interface GameEvent { t: number; type: 'win' | 'fail' | 'lost' | 'held' | 'dead' | 'end' | 'era' | 'built' | 'siege' | 'launch' | 'blast' | 'shot' | 'drop' | 'pact' | 'break' | 'offer' | 'sos' | 'aid' | 'area' | 'policy'; region: number; by: number; vs: number; a: number; b: number; left: number; city?: 'kept' | 'lost'; gen?: number; x?: number; y?: number; h?: number }
export interface State { v: 3; t: number; seed: number; nextId: number; regions: Region[]; players: Player[]; marches: March[]; battles: Battle[]; strikes: Strike[]; events: GameEvent[]; winner: number; map?: string; net?: boolean; held?: number[]; pacts?: [number, number][]; truces?: { a: number; b: number; until: number }[]; offers?: { from: number; to: number; until: number }[]; asked?: Record<string, number>; level?: number; duel?: boolean; tut?: number }

/** 밸런스 수치는 전부 여기서 조정한다. 생산·소비는 모두 분당. */
export const RULES = {
  startPop: 10000, startCap: 20000, startTroops: 1000,
  start: { gold: 200, food: 300, wood: 150, iron: 50, sci: 0 } as Stock,
  capital: { gold: 0, food: 30, wood: 8, iron: 4, sci: 0 } as Stock,       // 수도 추가 생산
  library: 15, goldPerThousand: 6, sciPerThousand: 0.5, popFood: 2,
  land: {
    plain: { gold: 0, food: 50, wood: 6, iron: 3, sci: 0 },
    forest: { gold: 0, food: 28, wood: 20, iron: 3, sci: 0 },
    mountain: { gold: 0, food: 17, wood: 6, iron: 15, sci: 0 },
  } as Record<Terrain, Stock>,
  // 병력은 자원을 쓰지 않는다. 병영이 분당 생산하고, 총 병력은 인구에 따른 한도까지만 찬다
  landMen: .1,   // 내 땅 하나마다 늘어나는 병영 생산
  barracksMen: 200, capitalMen: 200, armyBase: 500, armyPerPop: .12, hallMen: 300, gather: 150,
  popGrowthPerMin: 0.02, foodGrowth: 2,   // 식량이 남으면 인구가 최대 1+foodGrowth배 빨리 는다
  minPop: 2000,
  neutralMin: 200, neutralMax: 600,
  cityBase: 200, cityPerThousand: 25, cityCapital: 300, cityRegenSec: 150,
  terrain: { plain: 1, forest: 1.2, mountain: 1.5 } as Record<Terrain, number>,
  crossing: { land: 1, river: 0.8, sea: 0.7 } as Record<EdgeKind, number>,
  // 아래 배열은 모두 건물 레벨 1·2·3 순서. 거리는 지도 좌표(서울~부산이 약 45)
  port: { range: [180, 380, 2500], power: [.7, .8, .9] },
  air: { range: [170, 300, 480], cool: [60, 50, 40], cost: { gold: 150, iron: 60 } as Partial<Stock>, city: .4, troops: .15, lift: 500, liftPower: .8 },
  sam: { range: [110, 140, 170], cool: [50, 40, 30] },
  cutPower: 0.8, cutLossPerSec: 0.002,
  homeSpeed: 1.5,   // 점령이 끝난 내 땅끼리 이동할 때 속도 배수
  luck: 0.1, retreat: 0.2, withdrawLoss: 0.1,
  battle: { min: 4, base: 22, perThousand: 4.5, sizeMax: 22.5 },   // 전투 시간(초): 비등하면 base + 규모, 한쪽이 압도할수록 min에 가까워진다
  marchTime: 1.5,   // 땅과 바다로 가는 시간 배수. 하늘길은 그대로
  holdPerThousand: 1 / 22.5, holdMinSec: 6,   // 점령: 주둔 1,000명이면 22.5초. 인원에 정비례, 아무리 많아도 6초
  // 레벨별 건설비 배수. 목재는 조금만 늘고, 남기 쉬운 금과 철이 많이 든다
  buildCost: { gold: [1, 3.5, 9], iron: [1, 3, 6], wood: [1, 1.4, 1.8], food: [1, 1, 1], sci: [1, 1, 1] } as Record<Res, number[]>,
  eraPower: 0.1, eraCost: [90, 480],
  // 도시: 시대별 한도, 땅 몇 곳마다 한도가 1씩 더 느는지, 두 번째부터 드는 금(번째마다 이만큼씩 더), 기본 칸 수, 일반 땅보다 높은 방어력
  cities: [2, 3, 5], cityLand: 6, cityGold: 150, citySlots: 6, cityGuard: 100,
  // 동맹: 최대 수, 깬 뒤 서로 못 치는 시간, 같은 나라에 다시 제안하기까지, 제안이 유효한 시간, 지원 요청 간격(초)
  pact: { max: 2, truce: 30, again: 30, wait: 40, help: 60 },
  areaMen: 50,   // 지역을 다 차지하면 땅 하나마다 분당 이만큼 수도에 병력이 더 나온다
  sight: { land: 2, ally: 1, port: [180, 280, 380], air: .6 },   // 시야: 내 땅과 동맹 땅에서 몇 칸, 항구 레벨별 바닷길, 공항 사거리의 몇 배
  policy: { cost: 150, max: 10, show: 3 },   // 정책: n번째는 지식 cost×n, 고를 수 있는 총 개수, 한 번에 보여 줄 카드 수
  buildQueue: 3,   // 도시마다 예약할 수 있는 건물 수
  // 장군: 인원(0이면 기능을 닫는다. 1로 바꾸면 다시 열림), 맡는 범위(칸), 직접 움직인 땅을 비켜 주는 시간(초)
  levelMen: [.4, .5, 1],   // 난이도별 AI 병력 생산
  generals: 0, genReach: 2, handSec: 45,
  winShare: 0.6,
};
export const ERAS = ['고대', '중세', '산업'];
export const RES: Record<Res, string> = { gold: '금', food: '식량', wood: '목재', iron: '철', sci: '지식' };
/** era: 이 시대부터. coast: 바닷가에만. free: 건물 칸을 쓰지 않는다 */
export interface BuildingDef { max?: number; era?: number; coast?: boolean; free?: boolean; name: string; cost: Partial<Stock>; text: string }
export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  farm: { name: '농장', cost: { gold: 40, wood: 22 }, text: '이 도시와 맞닿은 땅의 식량 +40%' },
  mill: { name: '제재소', cost: { gold: 40, wood: 15 }, text: '이 도시와 맞닿은 땅의 목재 +40%' },
  mine: { name: '광산', cost: { gold: 50, wood: 25 }, text: '이 도시와 맞닿은 땅의 철 +40%' },
  market: { name: '시장', cost: { gold: 60, wood: 30 }, text: '이 도시와 맞닿은 땅의 금 +25%' },
  library: { name: '도서관', cost: { gold: 60, wood: 30 }, text: '지식 분당 +15' },
  barracks: { name: '병영', cost: { gold: 60, wood: 30, iron: 20 }, text: '병력 생산 분당 +200명' },
  wall: { name: '성벽', cost: { gold: 50, wood: 25, iron: 30 }, text: '도시와 주둔 군단 방어 +15%' },
  road: { name: '역참', cost: { gold: 40, wood: 20 }, text: '이 도시와 맞닿은 땅에서 나가는 군단 속도 +20%' },
  hall: { name: '관청', cost: { gold: 80, wood: 40, iron: 20 }, text: '이웃까지 점령 속도 +50%, 병력 한도 +300' },
  port: { name: '항구', coast: true, cost: { gold: 90, wood: 40, iron: 20 }, text: '사거리 안의 모든 해안으로 군단을 보내기' },
  airport: { name: '공항', era: 2, cost: { gold: 300, wood: 40, iron: 120 }, text: '미사일 폭격과 공수' },
  sam: { name: '사드', era: 2, free: true, cost: { gold: 300, iron: 140 }, text: '범위 안으로 날아오는 미사일과 수송기 격추' },
};
/** 정책이 바꾸는 것들. 모두 0이 기본이고, 여러 정책을 고르면 더한다 */
export interface Perk { men: number; limit: number; gold: number; sci: number; atk: number; def: number; speed: number; hold: number; build: number; cities: number; cross: number; home: number; air: number }
const NO_PERK: Perk = { men: 0, limit: 0, gold: 0, sci: 0, atk: 0, def: 0, speed: 0, hold: 0, build: 0, cities: 0, cross: 0, home: 0, air: 0 };
export interface Policy { name: string; good: string; bad: string; era?: number; perk: Partial<Perk> }
export const POLICIES: Record<string, Policy> = {
  draft: { name: '총동원', good: '병력 생산 +25%', bad: '금 −15%', perk: { men: .25, gold: -.15 } },
  army: { name: '상비군', good: '병력 한도 +20%', bad: '금 −10%', perk: { limit: .2, gold: -.1 } },
  fort: { name: '요새화', good: '방어력 +20%', bad: '이동 속도 −10%', perk: { def: .2, speed: -.1 } },
  strike: { name: '공세', good: '공격력 +12%', bad: '방어력 −10%', perk: { atk: .12, def: -.1 } },
  blitz: { name: '전격전', good: '이동 속도 +25%', bad: '방어력 −10%', perk: { speed: .25, def: -.1 } },
  rule: { name: '군정', good: '점령 속도 +60%', bad: '지식 −15%', perk: { hold: .6, sci: -.15 } },
  trade: { name: '교역', good: '금 +30%', bad: '병력 생산 −10%', perk: { gold: .3, men: -.1 } },
  study: { name: '학문', good: '지식 +35%', bad: '병력 생산 −10%', perk: { sci: .35, men: -.1 } },
  urban: { name: '도시 계획', good: '도시 한도 +2', bad: '병력 한도 −5%', perk: { cities: 2, limit: -.05 } },
  works: { name: '대공사', good: '건설 시간 절반', bad: '금 −10%', perk: { build: .5, gold: -.1 } },
  marine: { name: '도하 훈련', good: '강과 바다를 건너도 공격력이 안 줄어', bad: '방어력 −5%', perk: { cross: 1, def: -.05 } },
  home: { name: '향토방위', good: '져도 병력 40%가 살아 돌아와 (원래 20%)', bad: '공격력 −5%', perk: { home: .2, atk: -.05 } },
  wing: { name: '항공 우선', good: '공항을 두 배 자주 써', bad: '방어력 −5%', era: 2, perk: { air: .5, def: -.05 } },
};
/** p가 고른 정책을 모두 더한 효과 */
export function perk(s: State, p: number): Perk {
  const l = s.players[p]?.policies; if (!l?.length) return NO_PERK; const o = { ...NO_PERK };
  for (const id of l) for (const [k, v] of Object.entries(POLICIES[id]?.perk ?? {})) o[k as keyof Perk] += v!; return o;
}
export const policyCost = (s: State, p: number) => RULES.policy.cost * ((s.players[p].policies?.length ?? 0) + 1);
/** 고를 카드가 없으면 새로 뽑아 둔다. 지식이 모자라도 미리 볼 수 있다 */
function deal(s: State, p: Player) {
  if (s.duel || p.kind === 'minor' || p.era < 1 || p.cards?.length || (p.policies?.length ?? 0) >= RULES.policy.max) return;
  const left = Object.keys(POLICIES).filter(id => !p.policies?.includes(id) && p.era >= (POLICIES[id].era ?? 0)); p.cards = [];
  while (p.cards.length < RULES.policy.show && left.length) p.cards.push(left.splice(Math.floor(rand(s) * left.length), 1)[0]);
}
export function adopt(s: State, p: number, id: string): boolean {
  const pl = s.players[p], c = policyCost(s, p); if (s.winner >= 0 || !pl.alive || !pl.cards?.includes(id) || pl.stock.sci < c) return false;
  pl.stock.sci -= c; (pl.policies ??= []).push(id); pl.cards = undefined; deal(s, pl);
  s.events.push({ t: s.t, type: 'policy', region: pl.capital, by: p, vs: -1, a: Object.keys(POLICIES).indexOf(id), b: 0, left: 0 }); return true;
}
export const MAX_LEVEL = 3, BUILD_SEC = 20;
export const maxLevel = (id: BuildingId) => BUILDINGS[id].max ?? MAX_LEVEL;
/** 특산물: 종류마다 금 +3%에 고유 효과 */
export interface Special { name: string; text: string; gold?: number; food?: number; iron?: number; sci?: number; growth?: number; speed?: number; recruit?: number }
export const SPECIALS: Record<string, Special> = {
  mongol_e: { name: '말', text: '이동 속도 +15%', speed: .15 }, shanxi: { name: '석탄', text: '철 +20%', iron: .2 },
  jilin: { name: '인삼', text: '인구 증가 +20%', growth: .2 }, zhejiang: { name: '비단', text: '금 +5%', gold: .05 },
  jiangxi: { name: '도자기', text: '금 +5%', gold: .05 }, fujian: { name: '차', text: '지식 +10%', sci: .1 },
  sichuan: { name: '소금', text: '식량 +10%', food: .1 }, chugoku: { name: '은', text: '병력 생산 +10%', recruit: .1 },
  // 세계 맵
  mng: { name: '말', text: '이동 속도 +15%', speed: .15 }, uz: { name: '비단', text: '금 +5%', gold: .05 }, in_e: { name: '차', text: '지식 +10%', sci: .1 }, jv: { name: '향신료', text: '금 +5%', gold: .05 },
  sa_e: { name: '석유', text: '철 +20%', iron: .2 }, eg: { name: '밀', text: '식량 +15%', food: .15 }, ua: { name: '흑토', text: '식량 +15%', food: .15 }, gb: { name: '석탄', text: '철 +20%', iron: .2 },
  gr: { name: '올리브', text: '인구 증가 +20%', growth: .2 }, za: { name: '금광', text: '금 +5%', gold: .05 }, cu: { name: '사탕수수', text: '식량 +5%', food: .05 }, bol: { name: '은', text: '병력 생산 +10%', recruit: .1 },
  hunan: { name: '쌀', text: '식량 +15%', food: .15 }, jeju: { name: '귤', text: '식량 +5%', food: .05 },
};

/** 지역 보너스 묶음. 모든 구역이 정확히 한 곳에 속한다 */
const AREAS: [string, string][] = [
  ['한반도 남부', 'gyeonggi gangwon chungcheong jeolla gyeongbuk gyeongnam jeju'], ['한반도 북부', 'hwanghae pyongyang pyeongbuk hamnam hambuk'],
  ['북일본', 'hokkaido_w hokkaido_e tohoku_n tohoku_s'], ['동일본', 'kanto_n kanto shinetsu tokai hokuriku'], ['서일본', 'kansai chugoku shikoku kyushu_n kyushu_s okinawa'],
  ['둥베이', 'heilongjiang_w heilongjiang_e jilin liaoning'], ['화북', 'beijing hebei shandong_w shandong_e shanxi henan'], ['장강', 'jiangsu anhui zhejiang hubei'],
  ['화남', 'jiangxi fujian hunan guangdong guangxi hainan'], ['서부', 'shaanxi gansu sichuan chongqing guizhou yunnan'], ['타이완', 'taiwan_n taiwan_s'],
  ['몽골고원', 'neimeng_e neimeng_c neimeng_w mongol_e mongol_s mongol_c'], ['극동', 'primorye khabarovsk amur sakhalin'],
];
export class World {
  private lanes = new Map<number, { len: number; pts: [number, number][] } | null>();
  coastal(i: number): boolean { return !!this.map.sea?.at[i]; }
  /** 두 지점 사이 거리. 세계 맵은 구 위의 최단 거리 */
  dist(ax: number, ay: number, bx: number, by: number): number {
    const S = this.map.rad; if (!S) return Math.hypot(ax - bx, ay - by); const p = 2 * Math.atan(Math.exp(-ay / S)) - Math.PI / 2, q = 2 * Math.atan(Math.exp(-by / S)) - Math.PI / 2;
    return S * Math.acos(Math.max(-1, Math.min(1, Math.sin(p) * Math.sin(q) + Math.cos(p) * Math.cos(q) * Math.cos((ax - bx) / S))));
  }
  /** x를 of와 가장 가까운 바퀴로 옮긴다. 날짜변경선을 넘는 길이 지구를 거꾸로 돌지 않게 */
  wrap(x: number, of: number): number { const S = this.map.rad; if (!S) return x; const P = 2 * Math.PI * S; return x + Math.round((of - x) / P) * P; }
  private gaps = new Map<number, number>();
  gap(a: number, b: number): number {
    const k = a < b ? a * 1000 + b : b * 1000 + a; let g = this.gaps.get(k); if (g === undefined) { const p = this.map.regions[a], q = this.map.regions[b]; g = this.dist(p.x, p.y, q.x, q.y); this.gaps.set(k, g); } return g;
  }
  /** 두 해안 구역을 잇는 바닷길. 육지를 피해 간다. */
  lane(a: number, b: number): { len: number; pts: [number, number][] } | null {
    const k = a * 1000 + b; let o = this.lanes.get(k); if (o !== undefined) return o;
    const raw = this.map.sea?.path[a < b ? `${a}-${b}` : `${b}-${a}`]; o = null;
    if (raw && a !== b && this.live(a) && this.live(b)) { const pts: [number, number][] = []; for (let i = 0; i < raw.length; i += 2) pts.push([raw[i], raw[i + 1]]); if (a > b) pts.reverse(); const d = this.wrap(pts[0][0], this.map.regions[a].x) - pts[0][0]; for (const p of pts) p[0] += d; let len = 0; for (let i = 1; i < pts.length; i++) len += this.dist(...pts[i - 1], ...pts[i]); o = { len, pts }; }
    this.lanes.set(k, o); return o;
  }
  /** a의 항구에서 배로 바로 갈 수 있는 구역들 */
  harbour(s: State, a: number): number[] {
    const g = s.regions[a], lv = g.b.port ?? 0; if (!lv || g.hold < 1) return []; const far = RULES.port.range[lv - 1];
    return this.map.regions.map((_, i) => i).filter(i => { const l = this.coastal(i) ? this.lane(a, i) : null; return l && l.len <= far && !this.adj[a].some(e => e.to === i && e.kind !== 'sea'); });
  }

  /** 지역 묶음과, 구역마다 속한 묶음 번호(-1이면 없음) */
  areas: { name: string; list: number[] }[]; areaOf: number[];
  adj: { to: number; kind: EdgeKind }[][];
  /** zone을 주면 그 구역들만 서로 이어진 작은 세계가 된다 */
  constructor(public map: MapDef, public zone?: number[]) {
    const inside = (i: number) => !zone || zone.includes(i);
    this.areas = (map.areas ?? AREAS).map(([name, l]) => ({ name, list: l.split(' ').map(id => map.regions.findIndex(d => d.id === id)).filter(i => i >= 0) })).filter(a => a.list.length && a.list.every(inside));
    this.areaOf = map.regions.map((_, i) => this.areas.findIndex(a => a.list.includes(i)));
    this.adj = map.regions.map(() => []);
    for (const e of map.edges) if (inside(e.a) && inside(e.b)) { this.adj[e.a].push({ to: e.b, kind: e.kind }); this.adj[e.b].push({ to: e.a, kind: e.kind }); }
  }
  live(i: number): boolean { return !this.zone || this.zone.includes(i); }
  /** 난이도별 AI 병력 생산. 넓은 맵은 손이 바빠서 더 낮다 */
  get aiMen(): number[] { return this.map.ai ?? RULES.levelMen; }
  /** 이기는 데 필요한 땅 수 */
  get goal(): number { return Math.ceil(this.size * (this.map.win ?? RULES.winShare)); }
  get size(): number { return this.zone?.length ?? this.map.regions.length; }
  kind(a: number, b: number): EdgeKind { return this.adj[a].find(e => e.to === b)?.kind ?? 'land'; }
  /** 이웃 구역까지 걸리는 시간(초) */
  legTime(a: number, b: number): number {
    if (!this.adj[a].some(e => e.to === b)) { const l = this.lane(a, b); return l ? (6 + l.len / 9) * RULES.marchTime : 8 + this.gap(a, b) / 10; }
    const s = Math.min(20, Math.max(7, 5 + this.gap(a, b) / 11));
    return (this.kind(a, b) === 'sea' ? s * 1.4 : s) * RULES.marchTime;
  }
  hops(from: number): number[] {
    const d = this.adj.map(() => Infinity); d[from] = 0; const q = [from];
    for (const i of q) for (const e of this.adj[i]) if (d[e.to] === Infinity) { d[e.to] = d[i] + 1; q.push(e.to); }
    return d;
  }
  /** 자기 땅만 지나서 목적지까지 가는 가장 빠른 길. 목적지는 남의 땅이어도 된다. */
  route(s: State, owner: number, from: number, to: number): number[] | null { return from === to ? null : this.routes(s, owner, from, to)(to); }
  /** 한 곳에서 갈 수 있는 모든 길을 한 번에 찾아 둔다. stop을 주면 거기까지만 찾는다 */
  routes(s: State, owner: number, from: number, stop = -1): (to: number) => number[] | null {
    const n = this.adj.length, dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), done = new Array(n).fill(false);
    dist[from] = 0;
    for (;;) {
      let i = -1;
      for (let k = 0; k < n; k++) if (!done[k] && dist[k] < Infinity && (i < 0 || dist[k] < dist[i])) i = k;
      if (i < 0 || i === stop) break;
      done[i] = true;
      if (i !== from && s.regions[i].owner !== owner && !allied(s, owner, s.regions[i].owner)) continue;
      for (const e of this.adj[i]) { const d = dist[i] + this.legTime(i, e.to); if (d < dist[e.to]) { dist[e.to] = d; prev[e.to] = i; } }
      if (s.regions[i].b.port && s.regions[i].owner === owner) for (const t of this.harbour(s, i)) { const d = dist[i] + this.legTime(i, t); if (d < dist[t]) { dist[t] = d; prev[t] = i; } }
    }
    return to => { if (to === from || prev[to] < 0) return null; const path = [to]; while (path[0] !== from) path.unshift(prev[path[0]]); return path; };
  }
  routeTime(path: number[]): number { let t = 0; for (let i = 1; i < path.length; i++) t += this.legTime(path[i - 1], path[i]); return t; }
}

export function rand(s: State): number {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const AI_NAMES = ['청람', '흑요', '적송', '백야', '자운', '해문', '황원', '은하', '단풍', '설국', '남풍', '녹림', '금강', '월영', '창해'];
const MINOR_NAMES = ['솔개', '이슬', '모래', '등대', '억새', '두루', '파도', '조약'];

/** 나라가 하나도 없는 빈 판 */
export function blankState(w: World, seed: number): State {
  const s: State = { v: 3, t: 0, seed, nextId: 1, regions: [], players: [], marches: [], battles: [], strikes: [], events: [], winner: -1, map: w.map.id };
  s.regions = w.map.regions.map(d => ({ owner: -1, troops: 0, def: 0, base: Math.round((RULES.neutralMin + rand(s) * (RULES.neutralMax - RULES.neutralMin)) / 10) * 10, pop: Math.round(d.pop * 0.6), cap: Math.round(d.pop * 1.5), hold: 1, b: {}, job: null, focus: 'none', cut: false, fresh: 0, city: false }));
  return s;
}
/** 멀티 한 판. 자리마다 이름과 고른 땅(-1이면 아무 데나). 고른 땅이 서로 너무 가까우면 뒤에 온 사람을 옮긴다 */
export function newMatch(w: World, seats: { name: string; pick: number }[], seed: number, level: number): State {
  const s0 = blankState(w, seed ^ 0x5bd1e995), took: number[] = [], far = (i: number, d: number) => took.every(c => w.hops(c)[i] >= d), at = seats.map(() => -1);
  seats.forEach((q, k) => { if (q.pick >= 0 && q.pick < w.size && far(q.pick, 2)) { at[k] = q.pick; took.push(q.pick); } });
  seats.forEach((_, k) => { if (at[k] >= 0) return; for (const d of [5, 4, 3, 2, 1]) { const l = w.map.regions.map((_, i) => i).filter(i => w.adj[i].length > 1 && far(i, d)); if (l.length) { at[k] = l[Math.floor(rand(s0) * l.length)]; took.push(at[k]); break; } } });
  const s = newGame(w, at[0], '', seed, true, seats.map((q, k) => ({ name: q.name, start: at[k] }))); s.level = level; s.net = true; return s;
}
export function newGame(w: World, start: number, name: string, seed: number, human = true, seats = [{ name, start }]): State {
  const s = blankState(w, seed);
  // 시작 위치: 서로 3구역 이상 떨어뜨린다. 막히면 다시 뽑는다.
  let caps: number[] = []; const N = w.map.nations ?? 8;
  for (let tries = 0; tries < 200; tries++) {
    caps = seats.map(q => q.start);
    while (caps.length < Math.max(N, seats.length)) {
      const ds = caps.map(c => w.hops(c));
      const ok = s.regions.map((_, i) => i).filter(i => w.adj[i].length > 1 && ds.every(d => d[i] >= 3));
      if (!ok.length) break;
      caps.push(ok[Math.floor(rand(s) * ok.length)]);
    }
    if (caps.length >= N) break;
  }
  const add = (nm: string, kind: Player['kind'], capital: number) => {
    const id = s.players.length;
    s.players.push({ id, name: nm, kind, stock: { ...RULES.start }, era: 0, newFocus: 'none', alive: true, capital, rally: -1, taken: 0, lost: 0 });
    return id;
  };
  caps.forEach((c, i) => {
    const id = add(i < seats.length ? seats[i].name : AI_NAMES[i - seats.length], i >= seats.length || !human ? 'ai' : 'human', c);
    Object.assign(s.regions[c], { owner: id, troops: RULES.startTroops, city: true, pop: RULES.startPop, cap: Math.max(RULES.startCap, s.regions[c].cap) });
  });
  // 소국: 수도에 바로 붙지 않는 곳에 2~3구역
  for (const nm of MINOR_NAMES.slice(0, w.map.minors ?? 3)) {
    const free = (i: number) => s.regions[i].owner < 0 && w.adj[i].every(e => s.regions[e.to].owner < 0);
    const seeds = s.regions.map((_, i) => i).filter(i => free(i) && w.adj[i].some(e => free(e.to)));
    if (!seeds.length) continue;
    const c = seeds[Math.floor(rand(s) * seeds.length)], id = add(nm, 'minor', c);
    const more = w.adj[c].map(e => e.to).filter(free).slice(0, rand(s) < 0.5 ? 1 : 2);
    for (const i of [c, ...more]) { s.regions[i].owner = id; s.regions[i].troops = i === c ? 700 : 400; }
  }
  for (const p of s.players) { s.regions[p.capital].city = true; s.regions[p.capital].b.barracks = 1; }
  s.regions.forEach((g, i) => g.def = cityMax(w, s, i));
  return s;
}

// ── 명령: 화면·AI·(나중엔) 네트워크가 모두 아래 함수로만 상태를 바꾼다 ──
// ── 장군 ──
const GEN_NAMES = '한결 무진 가온 서리 태오 해솔 도윤 라온 은호 바로 새벽 단우'.split(' ');
export const genCap = (s: State, p: number) => s.tut !== undefined ? 0 : RULES.generals;
/** 아직 뽑지 않은 자리가 있으면 후보 셋 */
export function offer(s: State, p: number) {
  const pl = s.players[p], have = pl.generals ??= []; if (!pl.alive || have.length >= genCap(s, p)) return null;
  if (!pl.offer) {
    const pull = <T>(l: T[]) => l.splice(Math.floor(rand(s) * l.length), 1)[0];
    const kinds = (Object.keys(GENERALS) as GenKind[]).filter(k => !have.some(g => g.kind === k)), names = GEN_NAMES.filter(n => !have.some(g => g.name === n));
    pl.offer = [0, 1, 2].map(() => ({ name: pull(names), kind: pull(kinds) }));
  }
  return pl.offer;
}
export function hire(s: State, p: number, n: number): General | null {
  const c = offer(s, p)?.[n], pl = s.players[p]; if (!c) return null;
  const g: General = { id: pl.generals!.length + 1, ...c, at: -1, order: 'push' }; pl.generals!.push(g); pl.offer = undefined; return g;
}
export function assign(s: State, p: number, id: number, at: number): boolean { const g = s.players[p].generals?.find(x => x.id === id); if (!g || at >= 0 && s.regions[at]?.owner !== p) return false; g.at = at; return true; }
export function command(s: State, p: number, id: number, order: General['order']) { const g = s.players[p].generals?.find(x => x.id === id); if (g) g.order = order; }
/** 땅마다 맡은 장군. 겹치면 본진이 가까운 쪽 */
export function posts(w: World, s: State, p: number): Map<number, General> {
  const o = new Map<number, General>(); if (p < 0) return o; let edge = (s.players[p].generals ?? []).filter(g => g.at >= 0 && s.regions[g.at].owner === p).map(g => ({ i: g.at, g }));
  for (let d = 0; d <= RULES.genReach; d++) { const next: typeof edge = []; for (const { i, g } of edge) { if (o.has(i)) continue; o.set(i, g); for (const e of w.adj[i]) if (s.regions[e.to].owner === p) next.push({ i: e.to, g }); } edge = next; }
  return o;
}
const led = (w: World, s: State, p: number, r: number, k: GenKind) => !!s.players[p]?.generals?.length && posts(w, s, p).get(r)?.kind === k;
const genOf = (s: State, p: number, id?: number) => id === undefined ? undefined : s.players[p].generals?.find(g => g.id === id);
/** 플레이어가 직접 움직인 땅은 잠시 장군 손에서 뺀다 */
export function touch(s: State, r: number, extra = 0) { if (s.net) return; s.regions[r].hand = Math.max(s.regions[r].hand ?? 0, s.t + RULES.handSec + extra); }

// ── 지역 보너스 ──
export const areaMen = (w: World, a: number) => w.areas[a].list.length * RULES.areaMen;
export const areasOf = (w: World, s: State, p: number) => w.areas.map((_, a) => a).filter(a => w.areas[a].list.every(i => s.regions[i].owner === p && s.regions[i].hold >= 1));
function runAreas(w: World, s: State) {
  const old = s.held, now = w.areas.map(a => { const g = s.regions[a.list[0]].owner; return g >= 0 && a.list.every(i => s.regions[i].owner === g && s.regions[i].hold >= 1) ? g : -1; });
  if (old) now.forEach((o, a) => { if (o === old[a]) return; const at = w.areas[a].list[0]; if (old[a] >= 0) s.events.push({ t: s.t, type: 'area', region: at, by: old[a], vs: -1, a, b: 0, left: 0 }); if (o >= 0) s.events.push({ t: s.t, type: 'area', region: at, by: o, vs: -1, a, b: 1, left: 0 }); });
  s.held = now;
}

// ── 안개 ──
/** p가 지금 볼 수 있는 구역들 */
export function vision(w: World, s: State, p: number): Set<number> {
  const all = s.regions.map((_, i) => i).filter(i => w.live(i)); if (s.duel || !s.players[p]?.alive || s.winner >= 0) return new Set(all);
  const o = new Set<number>(), pals = alliesOf(s, p), spread = (from: number[], n: number) => { let edge = from; from.forEach(i => o.add(i)); for (let d = 0; d < n; d++) { const next = new Set<number>(); for (const i of edge) for (const e of w.adj[i]) next.add(e.to); edge = [...next]; edge.forEach(i => o.add(i)); } };
  spread(all.filter(i => s.regions[i].owner === p), RULES.sight.land); spread(all.filter(i => pals.includes(s.regions[i].owner)), RULES.sight.ally);
  for (const i of all) { const g = s.regions[i]; if (g.owner !== p || g.hold < 1) continue;
    if (g.b.port) for (const t of all) { const l = w.coastal(t) ? w.lane(i, t) : null; if (l && l.len <= RULES.sight.port[g.b.port - 1]) o.add(t); }
    if (g.b.airport) for (const t of all) if (w.gap(i, t) <= airRange(s, i) * RULES.sight.air) o.add(t); }
  for (const m of s.marches) if (m.owner === p) { o.add(m.path[m.leg]); o.add(m.path[m.leg + 1]); } for (const b of s.battles) if (b.by === p) o.add(b.region);
  return o;
}
/** 지금 보이는 모습을 기억해 둔다 */
export function remember(s: State, p: number, see: Set<number>) {
  const pl = s.players[p], k = pl.known ??= s.regions.map(() => ({ o: -2, c: false })), met = pl.met ??= [];
  for (const i of see) { const g = s.regions[i]; k[i] = { o: g.owner, c: g.city }; if (g.owner >= 0 && g.owner !== p && !met.includes(g.owner)) met.push(g.owner); }
}

// ── 동맹 ──
export const allied = (s: State, a: number, b: number) => a !== b && !!s.pacts?.some(p => p[0] === a && p[1] === b || p[0] === b && p[1] === a);
export const truce = (s: State, a: number, b: number) => Math.max(0, ...(s.truces ?? []).filter(q => q.a === a && q.b === b || q.a === b && q.b === a).map(q => q.until - s.t));
/** 서로 칠 수 없는 사이: 동맹이거나 깬 지 얼마 안 됨 */
export const friend = (s: State, a: number, b: number) => a >= 0 && b >= 0 && a !== b && (allied(s, a, b) || truce(s, a, b) > 0);
export const alliesOf = (s: State, p: number) => (s.pacts ?? []).filter(q => q.includes(p)).map(q => q[0] === p ? q[1] : q[0]);
export function pactBlock(s: State, a: number, b: number): string | null {
  if (s.duel) return '지금은 외교를 할 수 없어'; if (a === b || !s.players[a]?.alive || !s.players[b]?.alive) return '멸망한 나라야';
  if (allied(s, a, b)) return '이미 동맹이야'; if (alliesOf(s, a).length >= RULES.pact.max) return `동맹은 ${RULES.pact.max}개 나라까지야`; if (alliesOf(s, b).length >= RULES.pact.max) return '그 나라는 동맹 자리가 꽉 찼어'; return null;
}
/** 다시 제안할 수 있을 때까지 남은 시간 */
export const askWait = (s: State, a: number, b: number) => Math.max(0, (s.asked?.[`${a}-${b}`] ?? 0) - s.t);
export function join(w: World, s: State, a: number, b: number): boolean {
  if (pactBlock(s, a, b)) return false; (s.pacts ??= []).push([a, b]); s.truces = (s.truces ?? []).filter(q => !(q.a === a && q.b === b || q.a === b && q.b === a)); s.offers = (s.offers ?? []).filter(o => !(o.from === a && o.to === b || o.from === b && o.to === a));
  // 서로 싸우던 군단은 손실 없이 돌아간다
  for (const [x, y] of [[a, b], [b, a]]) {
    for (const q of [...s.battles]) if (q.by === x && s.regions[q.region].owner === y) { const n = q.n; if (withdraw(w, s, x, q.id)) { const m = s.marches[s.marches.length - 1]; if (m?.back && m.from === q.region) m.troops = Math.floor(n); } }
    for (const m of s.marches) if (m.owner === x && !m.back && s.regions[m.to].owner === y) recall(s, x, m.id);
    s.strikes = s.strikes.filter(m => !(m.owner === x && s.regions[m.to].owner === y));
  }
  s.events.push({ t: s.t, type: 'pact', region: s.players[b].capital, by: a, vs: b, a: 0, b: 0, left: 0 }); return true;
}
export function leave(s: State, a: number, b: number): boolean {
  if (!allied(s, a, b)) return false; s.pacts = s.pacts!.filter(q => !(q.includes(a) && q.includes(b))); (s.truces ??= []).push({ a, b, until: s.t + RULES.pact.truce });
  for (const [x, y] of [[a, b], [b, a]]) { const c = s.players[x].call; if (c && s.players[y]) s.players[x].call = undefined; }
  s.events.push({ t: s.t, type: 'break', region: s.players[b].capital, by: a, vs: b, a: 0, b: 0, left: 0 }); return true;
}
/** 상대에게 제안을 보내 둔다. 답은 상대가 정한다 */
export function invite(s: State, a: number, b: number): boolean {
  if (pactBlock(s, a, b) || askWait(s, a, b) > 0) return false; (s.asked ??= {})[`${a}-${b}`] = s.t + RULES.pact.again; (s.offers ??= []).push({ from: a, to: b, until: s.t + RULES.pact.wait });
  s.events.push({ t: s.t, type: 'offer', region: s.players[a].capital, by: a, vs: b, a: 0, b: 0, left: 0 }); return true;
}
export function decline(s: State, a: number, b: number) { s.offers = (s.offers ?? []).filter(o => !(o.from === a && o.to === b)); }

/** 건물 칸 수와 그 이유. 일반 땅은 0칸 */
export function slotInfo(s: State, r: number): { n: number; why: string[] } {
  const g = s.regions[r]; if (!g.city) return { n: 0, why: [] };
  const why = [`기본 ${RULES.citySlots}칸`]; if (g.cap >= 15000) why.push('큰 도시 +1'); if (g.owner >= 0 && s.players[g.owner].capital === r) why.push('수도 +1');
  return { n: RULES.citySlots - 1 + why.length, why };
}
export const cityCap = (s: State, p: number) => s.players[p].kind === 'minor' ? 1 : RULES.cities[s.players[p].era] + Math.floor(landsOf(s, p) / RULES.cityLand) + perk(s, p).cities;
const landsOf = (s: State, p: number) => { let n = 0; for (const g of s.regions) if (g.owner === p) n++; return n; };
/** 땅을 몇 곳 더 차지하면 도시 한도가 느는지 */
export const cityNext = (s: State, p: number) => RULES.cityLand - landsOf(s, p) % RULES.cityLand;
export const citiesOf = (s: State, p: number) => s.regions.map((_, i) => i).filter(i => s.regions[i].owner === p && s.regions[i].city);
export const foundCost = (s: State, p: number) => RULES.cityGold * Math.max(1, citiesOf(s, p).length);
/** 일반 땅을 도시로 키울 수 없으면 이유를 돌려준다 */
export function foundBlock(s: State, p: number, r: number): string | null {
  const g = s.regions[r], n = citiesOf(s, p).length; if (g.owner !== p) return '내 땅이 아니야'; if (g.city) return '이미 도시야'; if (g.hold < 1) return '점령이 끝나야 해';
  if (n >= cityCap(s, p)) return `도시 한도 ${cityCap(s, p)}개가 찼어. 땅을 ${cityNext(s, p)}곳 더 차지하면 늘어나`;
  return s.players[p].stock.gold >= foundCost(s, p) ? null : '금이 모자라';
}
export function foundCity(s: State, p: number, r: number): boolean {
  if (s.winner >= 0 || foundBlock(s, p, r)) return false; s.players[p].stock.gold -= foundCost(s, p); s.regions[r].city = true; return true;
}
/** 도시를 일반 땅으로 되돌려 한도를 비운다. 건물은 사라진다 */
export function dropCity(s: State, p: number, r: number): boolean {
  const g = s.regions[r]; if (g.owner !== p || !g.city || s.players[p].capital === r) return false; g.city = false; g.b = {}; g.job = null; g.queue = undefined; return true;
}
/** 없어진 것들(발전소, 불가사의)이 남은 저장 파일을 정리하고 든 자원을 돌려준다 */
export function tidy(s: State) {
  for (const g of s.regions as (Region & { wonder?: unknown })[]) delete g.wonder;
  for (const g of s.regions) { const b = g.b as Record<string, number>, back = (b.plant ? 1 : 0) + ((g.job?.id as string) === 'plant' ? 1 : 0); delete b.plant; if (g.job && !BUILDINGS[g.job.id]) g.job = null; g.queue = g.queue?.filter(id => BUILDINGS[id]); if (back && g.owner >= 0) { const k = s.players[g.owner].stock; k.gold += 120 * back; k.wood += 50 * back; k.iron += 60 * back; } }
}
/** 칸을 차지하는 건물 수 */
export function filled(g: Region): number { return (Object.keys(g.b) as BuildingId[]).filter(id => !BUILDINGS[id].free).length; }
export function slots(s: State, r: number): number { return slotInfo(s, r).n; }
export function buildCost(id: BuildingId, level: number): Partial<Stock> {
  const o: Partial<Stock> = {}; for (const [k, v] of Object.entries(BUILDINGS[id].cost)) o[k as Res] = Math.round(v! * RULES.buildCost[k as Res][level - 1] / 5) * 5; return o;
}
export const canPay = (p: Player, c: Partial<Stock>, spareGold = 0) => (Object.keys(c) as Res[]).every(k => p.stock[k] >= c[k]! + (k === 'gold' ? spareGold : 0));
/** 지을 수 없으면 이유를, 지을 수 있으면 null */
export function buildBlock(w: World, s: State, p: number, r: number, id: BuildingId): string | null {
  const g = s.regions[r], lv = g.b[id] ?? 0, pl = s.players[p];
  if (g.owner !== p) return '내 땅이 아니야'; if (!g.city) return '도시에만'; if (g.hold < 1) return '점령이 끝나야 해'; if (g.job) return '건설 중';
  if (BUILDINGS[id].coast && !w.coastal(r)) return '바닷가 땅에만'; if (pl.era < (BUILDINGS[id].era ?? 0)) return `${ERAS[BUILDINGS[id].era!]} 시대 필요`;
  if (!lv && !BUILDINGS[id].free && filled(g) >= slots(s, r)) return '빈칸 없음';
  if (lv >= maxLevel(id)) return '최고 레벨'; if (lv > pl.era) return `${ERAS[lv]} 시대 필요`;
  return canPay(pl, buildCost(id, lv + 1)) ? null : '자원 부족';
}
export function build(w: World, s: State, p: number, r: number, id: BuildingId): boolean {
  if (!BUILDINGS[id] || buildBlock(w, s, p, r, id)) return false;
  const g = s.regions[r], lv = (g.b[id] ?? 0) + 1, c = buildCost(id, lv);
  for (const k of Object.keys(c) as Res[]) s.players[p].stock[k] -= c[k]!;
  const time = BUILD_SEC * lv * (1 - perk(s, p).build); g.job = { id, left: time, time }; return true;
}
/** 짓는 중인 것과 예약까지 다 끝났을 때의 건물 레벨 */
export function planned(g: Region): Partial<Record<BuildingId, number>> { const o = { ...g.b }; for (const id of [...(g.job ? [g.job.id] : []), ...(g.queue ?? [])]) o[id] = (o[id] ?? 0) + 1; return o; }
export const plannedSlots = (g: Region) => (Object.keys(planned(g)) as BuildingId[]).filter(id => !BUILDINGS[id].free).length;
/** 예약할 수 없는 이유. 자원은 시작할 때 내므로 따지지 않는다 */
export function queueBlock(w: World, s: State, p: number, r: number, id: BuildingId): string | null {
  const g = s.regions[r], lv = planned(g)[id] ?? 0, era = s.players[p].era; if (g.owner !== p) return '내 땅이 아니야'; if (!g.city) return '도시에만'; if (g.hold < 1) return '점령이 끝나야 해';
  if (BUILDINGS[id].coast && !w.coastal(r)) return '바닷가 땅에만'; if (era < (BUILDINGS[id].era ?? 0)) return `${ERAS[BUILDINGS[id].era!]} 시대 필요`;
  if (!lv && !BUILDINGS[id].free && plannedSlots(g) >= slots(s, r)) return '빈칸 없음'; if (lv >= maxLevel(id)) return '최고 레벨'; if (lv > era) return `${ERAS[lv]} 시대 필요`;
  return (g.queue?.length ?? 0) >= RULES.buildQueue ? `예약은 ${RULES.buildQueue}개까지` : null;
}
/** 바로 지을 수 있으면 짓고, 아니면 예약한다 */
export function order(w: World, s: State, p: number, r: number, id: BuildingId): 'built' | 'queued' | null {
  const g = s.regions[r]; if (!BUILDINGS[id] || queueBlock(w, s, p, r, id)) return null; if (!g.queue?.length && build(w, s, p, r, id)) return 'built'; (g.queue ??= []).push(id); return 'queued';
}
export function unqueue(s: State, p: number, r: number, n: number) { const g = s.regions[r]; if (g.owner === p) g.queue?.splice(n, 1); }
function runQueue(w: World, s: State, r: number) {
  const g = s.regions[r]; if (g.job || !g.queue?.length || g.owner < 0 || g.hold < 1) return; const why = buildBlock(w, s, g.owner, r, g.queue[0]);
  if (why === '자원 부족') return; const id = g.queue.shift()!; if (!why) build(w, s, g.owner, r, id);
}
export function demolish(s: State, p: number, r: number, id: BuildingId): boolean {
  const g = s.regions[r]; if (g.owner !== p || !g.b[id] || g.job) return false; delete g.b[id]; return true;
}
export function setFocus(s: State, p: number, r: number, f: Focus) { if (s.regions[r].owner === p) s.regions[r].focus = f; }
export function advanceEra(s: State, p: number): boolean {
  const pl = s.players[p], c = RULES.eraCost[pl.era]; if (c === undefined || pl.stock.sci < c) return false;
  pl.stock.sci -= c; pl.era++; s.events.push({ t: s.t, type: 'era', region: pl.capital, by: p, vs: -1, a: pl.era, b: 0, left: 0 }); return true;
}
/** 시뮬에서 특정 건물을 빼고 돌려 볼 때만 쓴다 */
let BAN: ((p: number, id: BuildingId) => boolean) | null = null; export const setBan = (f: typeof BAN) => { BAN = f; };
/** 자동 건설: 방침에 맞는 건물을 빈칸에 먼저 짓고, 다 차면 낮은 레벨부터 올린다 */
export function autoBuild(w: World, s: State, r: number, foodShort: boolean) {
  const g = s.regions[r]; if (g.owner < 0 || !g.city || g.focus === 'none' || g.job || g.hold < 1) return;
  const own: BuildingId = ({ plain: 'farm', forest: 'mill', mountain: 'mine' } as const)[w.map.regions[r].terrain];
const food: BuildingId = foodShort ? 'farm' : own;
  const list: BuildingId[] = g.focus === 'eco' ? ['market', food, 'barracks', 'library', 'mill', 'mine', 'hall', 'farm'] : g.focus === 'mil' ? ['barracks', 'market', food, 'library', 'wall', 'mine', 'mill', 'hall'] : ['library', 'market', food, 'barracks', 'mill', 'mine', 'hall', 'farm'];
  if (BAN) for (let i = list.length; i--;) if (BAN(g.owner, list[i])) list.splice(i, 1);
  const free = filled(g) < slots(s, r), pl = s.players[g.owner], edge = w.adj[r].some(e => s.regions[e.to].owner !== g.owner && s.regions[e.to].owner >= 0);
  if (pl.era >= 1 && w.coastal(r) && !w.adj[r].some(e => s.regions[e.to].owner === g.owner && s.regions[e.to].b.port)) list.splice(1, 0, 'port');
  if (pl.era >= 2 && edge && !w.adj[r].some(e => s.regions[e.to].owner === g.owner && s.regions[e.to].b.airport)) list.unshift('airport');
  if (pl.era >= 2 && !g.b.sam && (pl.capital === r || (g.b.barracks ?? 0) >= 2) && !samOver(w, s, r) && canPay(pl, buildCost('sam', 1), 20)) { build(w, s, g.owner, r, 'sam'); return; }
  const next = (free && list.find(id => !g.b[id] && pl.era >= (BUILDINGS[id].era ?? 0))) || (Object.keys(g.b) as BuildingId[]).filter(id => g.b[id]! <= pl.era && g.b[id]! < maxLevel(id)).sort((a, b) => g.b[a]! - g.b[b]!)[0];
  if (next && canPay(pl, buildCost(next, (g.b[next] ?? 0) + 1), 20)) build(w, s, g.owner, r, next);
}
export function send(w: World, s: State, p: number, from: number, to: number, n: number, gen?: number): March | null {
  const g = s.regions[from]; n = Math.floor(n);
  if (s.winner >= 0 || !g || !s.regions[to] || g.owner !== p || !(n >= 1) || n > g.troops) return null;
  const path = w.route(s, p, from, to); if (!path || friend(s, p, s.regions[to].owner) && !allied(s, p, s.regions[to].owner)) return null;
  g.troops -= n; g.fresh = Math.min(g.fresh, g.troops);
  const t = marchLeg(w, s, p, path[0], path[1]) / swift(s, p, gen);
  const m: March = { id: s.nextId++, owner: p, from, to, path, leg: 0, troops: n, left: t, legTime: t, cut: g.cut, gen, give: allied(s, p, s.regions[to].owner) || undefined };
  s.marches.push(m); return m;
}

const swift = (s: State, p: number, gen?: number) => genOf(s, p, gen)?.kind === 'mob' ? 1.2 : 1;
export function battleAt(s: State, r: number): Battle | undefined { return s.battles.find(b => b.region === r); }
/** 한 구역 옆으로 가는 데 걸리는 시간. 역참·말·내 땅 보너스 포함 */
export function marchLeg(w: World, s: State, p: number, a: number, b: number): number {
  const home = (i: number) => s.regions[i].owner === p && s.regions[i].hold >= 1;
  return w.legTime(a, b) / speed(w, s, p, a) / (home(a) && home(b) ? RULES.homeSpeed : 1);
}
export function travelTime(w: World, s: State, p: number, path: number[]): number { let t = 0; for (let i = 1; i < path.length; i++) t += marchLeg(w, s, p, path[i - 1], path[i]); return t; }
/** 여러 군단을 한 곳으로 보낸다. 공격이면 먼 군단에 맞춰 천천히 가서 동시에 도착한다. */
export function sendGroup(w: World, s: State, p: number, from: { r: number; n: number }[], to: number, gen?: number): number {
  const out = from.map(f => ({ f, path: w.route(s, p, f.r, to) })).filter(x => x.path).map(x => ({ ...x, t: travelTime(w, s, p, x.path!) }));
  const slow = Math.max(0, ...out.map(x => x.t)), attack = s.regions[to].owner !== p && !allied(s, p, s.regions[to].owner); let sent = 0;
  for (const x of out) { const m = send(w, s, p, x.f.r, to, x.f.n, gen); if (!m) continue; sent += m.troops; if (attack) { m.pace = slow / x.t; m.legTime *= m.pace; m.left = m.legTime; } }
  return sent;
}
/** 강·바다·하늘로 쳐들어갈 때 공격 배수. 항구에서 떠나면 항구 레벨만큼 나아진다 */
export function crossMul(w: World, s: State, p: number, last: number, at: number, air = false): number {
  if (air) return RULES.air.liftPower; if (perk(s, p).cross) return 1; const e = w.adj[last].find(x => x.to === at); if (e && e.kind !== 'sea') return RULES.crossing[e.kind];
  const g = s.regions[last], lv = g.owner === p ? g.b.port ?? 0 : 0; return lv ? RULES.port.power[lv - 1] : RULES.crossing.sea;
}
/** 전투를 포기하고 온 길로 물러난다. 일부를 잃는다. */
export function withdraw(w: World, s: State, p: number, id: number): boolean {
  const b = s.battles.find(x => x.id === id); if (!b || b.by !== p) return false;
  s.battles = s.battles.filter(x => x !== b);
  const n = Math.floor(b.n * (1 - RULES.withdrawLoss)); if (n < 1) return true;
  const t = w.legTime(b.region, b.back[0]);
  s.marches.push({ id: s.nextId++, owner: p, from: b.region, to: b.back[b.back.length - 1], path: [b.region, ...b.back], leg: 0, troops: n, left: t, legTime: t, cut: false, back: true });
  return true;
}
/** 이동 중인 군단을 되돌린다. 온 길을 그대로 거슬러 출발지로 간다. */
export function recall(s: State, p: number, id: number): boolean {
  const m = s.marches.find(x => x.id === id); if (!m || m.owner !== p || m.back) return false;
  m.path = [m.path[m.leg + 1], ...m.path.slice(0, m.leg + 1).reverse()];
  m.pace = 1; m.leg = 0; m.left = Math.max(.01, m.legTime - m.left); m.to = m.path[m.path.length - 1]; m.back = true; return true;
}

// ── 계산 ──
export function bonus(w: World, s: State, p: number) {
  const o = { lands: 0, kinds: 0, gold: 0, food: 0, iron: 0, sci: 0, growth: 0, speed: 0, recruit: 0 };
  s.regions.forEach((g, i) => { if (g.owner === p && g.hold >= 1) o.lands++; const x = g.owner === p && g.hold >= 1 ? SPECIALS[w.map.regions[i].id] : undefined; if (!x) return;
    o.kinds++; o.gold += .03 + (x.gold ?? 0); o.food += x.food ?? 0; o.iron += x.iron ?? 0; o.sci += x.sci ?? 0; o.growth += x.growth ?? 0; o.speed += x.speed ?? 0; o.recruit += x.recruit ?? 0; });
  o.recruit += RULES.landMen * Math.max(0, o.lands - 1);
  return o;
}
export function speed(w: World, s: State, p: number, r: number): number { const g = s.regions[r]; return (1 + (g.owner === p ? 0.2 * reach(w, s, r).road : 0)) * (1 + bonus(w, s, p).speed) * (1 + perk(s, p).speed); }
/** 이 땅에 힘이 닿는 건물 레벨. 도시의 생산 건물과 역참은 맞닿은 내 땅까지 미치고, 여럿이면 가장 높은 것만 친다 */
export function reach(w: World, s: State, r: number) {
  const o = { farm: 0, mill: 0, mine: 0, market: 0, road: 0 }, me = s.regions[r].owner; if (me < 0) return o;
  const see = (i: number) => { const g = s.regions[i]; if (!g.city || g.owner !== me || g.hold < 1) return; for (const k in o) { const v = g.b[k as keyof typeof o]; if (v && v > o[k as keyof typeof o]) o[k as keyof typeof o] = v; } };
  see(r); for (const e of w.adj[r]) see(e.to); return o;
}
/** 구역 하나의 분당 생산. 특산물 보너스 제외 */
export function yields(w: World, s: State, r: number): Stock {
  const g = s.regions[r], l = RULES.land[w.map.regions[r].terrain], b = g.b, n = reach(w, s, r), c = g.owner >= 0 && s.players[g.owner].capital === r ? RULES.capital : null, k = g.pop / 1000;
  return {
    gold: k * RULES.goldPerThousand * (1 + .25 * n.market) * g.hold,
    food: (l.food + (c?.food ?? 0)) * (1 + .4 * n.farm) * g.hold,
    wood: (l.wood + (c?.wood ?? 0)) * (1 + .4 * n.mill) * g.hold,
    iron: (l.iron + (c?.iron ?? 0)) * (1 + .4 * n.mine) * g.hold,
    sci: (k * RULES.sciPerThousand + RULES.library * (b.library ?? 0)) * g.hold,
  };
}
export function totals(w: World, s: State, p: number) {
  let regions = 0, pop = 0, troops = 0, halls = 0; const make: Stock = { gold: 0, food: 0, wood: 0, iron: 0, sci: 0 };
  s.regions.forEach((g, i) => { if (g.owner !== p) return; regions++; pop += g.pop; troops += g.troops; halls += g.b.hall ?? 0; const y = yields(w, s, i); for (const k in make) make[k as Res] += y[k as Res]; });
  for (const m of s.marches) if (m.owner === p) troops += m.troops;
  for (const b of s.battles) if (b.by === p) troops += b.n;
  const x = bonus(w, s, p); make.gold *= 1 + x.gold; make.food *= 1 + x.food; make.iron *= 1 + x.iron; make.sci *= 1 + x.sci; const k = perk(s, p); make.gold *= 1 + k.gold; make.sci *= 1 + k.sci;
  const foodUse = pop / 1000 * RULES.popFood, limit = Math.floor((RULES.armyBase + pop * RULES.armyPerPop + halls * RULES.hallMen) * (1 + k.limit));
  return { regions, pop, troops, limit, make, foodUse, net: { ...make, food: make.food - foodUse } as Stock };
}
export function cityMax(w: World, s: State, r: number): number {
  const g = s.regions[r]; if (g.owner < 0) return g.base;
  return RULES.cityBase + g.pop / 1000 * RULES.cityPerThousand + (g.city ? RULES.cityGuard : 0) + (s.players[g.owner].capital === r ? RULES.cityCapital : 0);
}
const eraMul = (s: State, p: number) => p < 0 ? 1 : 1 + RULES.eraPower * s.players[p].era;
/** 방어 배수: 지형 × 성벽 × 시대. 점령이 끝나지 않은 땅은 지형·성벽 효과가 없다 */
export function defence(w: World, s: State, r: number): number {
  const g = s.regions[r]; return (g.hold >= 1 ? RULES.terrain[w.map.regions[r].terrain] * (1 + .15 * (g.b.wall ?? 0)) : 1) * (led(w, s, g.owner, r, 'def') ? 1.15 : 1) * (1 + perk(s, g.owner).def) * eraMul(s, g.owner);
}
export function guards(s: State, r: number): number { return s.regions[r].def + s.regions[r].troops; }

/** 초당 점령도 상승. 그 자리에 있는 인원수에 비례하고, 비어 있으면 멈춘다. */
export function holdRate(w: World, s: State, p: number, r: number, troops: number): number {
  const hall = Math.max(...[r, ...w.adj[r].map(e => e.to)].map(k => s.regions[k].owner === p ? s.regions[k].b.hall ?? 0 : 0));
  return troops < 1 ? 0 : Math.min(1 / RULES.holdMinSec, troops / 1000 * RULES.holdPerThousand * (1 + .5 * hall) * (led(w, s, p, r, 'occ') ? 1.5 : 1) * (1 + perk(s, p).hold));
}

// ── 항공: 미사일, 공수, 사드 ──
export const airRange = (s: State, r: number) => RULES.air.range[(s.regions[r].b.airport ?? 1) - 1];
export function airBlock(s: State, p: number, r: number, kind: 'missile' | 'lift'): string | null {
  const g = s.regions[r]; if (g.owner !== p || !g.b.airport) return '공항이 없어'; if (g.hold < 1) return '점령이 끝나야 해';
  if ((g.airReady ?? 0) > s.t) return `${Math.ceil(g.airReady! - s.t)}초 뒤 가능`;
  return kind === 'missile' ? (canPay(s.players[p], RULES.air.cost) ? null : '자원 부족') : g.troops >= 1 ? null : '병력이 없어';
}
const airTarget = (w: World, s: State, p: number, a: number, b: number) => a !== b && w.live(b) && w.gap(a, b) <= airRange(s, a);
const usedAir = (s: State, r: number) => { const g = s.regions[r]; g.airReady = s.t + RULES.air.cool[g.b.airport! - 1] * (1 - perk(s, g.owner).air); };
export function launch(w: World, s: State, p: number, from: number, to: number): Strike | null {
  if (s.winner >= 0 || airBlock(s, p, from, 'missile') || !airTarget(w, s, p, from, to) || s.regions[to].owner === p || friend(s, p, s.regions[to].owner)) return null;
  const c = RULES.air.cost; for (const k of Object.keys(c) as Res[]) s.players[p].stock[k] -= c[k]!; usedAir(s, from);
  const m: Strike = { id: s.nextId++, owner: p, from, to, t: 0, time: 5 + w.gap(from, to) / 40 }; s.strikes.push(m);
  s.events.push({ t: s.t, type: 'launch', region: to, by: p, vs: s.regions[to].owner, a: from, b: 0, left: 0 }); return m;
}
export function airlift(w: World, s: State, p: number, from: number, to: number, n: number): March | null {
  const g = s.regions[from]; n = Math.floor(Math.min(n, RULES.air.lift, g?.troops ?? 0));
  if (s.winner >= 0 || n < 1 || airBlock(s, p, from, 'lift') || !airTarget(w, s, p, from, to) || friend(s, p, s.regions[to].owner) && !allied(s, p, s.regions[to].owner)) return null;
  g.troops -= n; g.fresh = Math.min(g.fresh, g.troops); usedAir(s, from); const t = 6 + w.gap(from, to) / 22;
  const m: March = { id: s.nextId++, owner: p, from, to, path: [from, to], leg: 0, troops: n, left: t, legTime: t, cut: false, air: true, give: allied(s, p, s.regions[to].owner) || undefined }; s.marches.push(m);
  if (s.regions[to].owner !== p && !m.give) s.events.push({ t: s.t, type: 'drop', region: to, by: p, vs: s.regions[to].owner, a: n, b: 0, left: 0 }); return m;
}
/** r을 범위에 넣고 있는, r의 주인의 사드 */
export function samOver(w: World, s: State, r: number): boolean { const o = s.regions[r].owner; return o >= 0 && s.regions.some((g, i) => g.owner === o && g.b.sam && w.gap(i, r) <= RULES.sam.range[g.b.sam - 1]); }
/** 날아가는 물체를 막을 수 있는 준비된 사드를 찾아 쏜다 */
function intercept(w: World, s: State, by: number, from: number, to: number, p: number): boolean {
  const o = s.regions[to].owner; if (o < 0 || o === by) return false; const A = w.map.regions[from], B = w.map.regions[to], x = A.x + (w.wrap(B.x, A.x) - A.x) * p, y = A.y + (B.y - A.y) * p;
  const i = s.regions.findIndex((g, k) => { const d = w.map.regions[k]; return g.owner === o && g.b.sam && g.hold >= 1 && (g.samReady ?? 0) <= s.t && w.dist(d.x, d.y, x, y) <= RULES.sam.range[g.b.sam - 1]; }); if (i < 0) return false;
  const g = s.regions[i]; g.samReady = s.t + RULES.sam.cool[g.b.sam! - 1]; s.events.push({ t: s.t, type: 'shot', region: i, by: o, vs: by, a: to, b: 0, left: 0, x, y, h: p }); return true;
}
function fly(w: World, s: State, dt: number) {
  for (const m of s.marches) if (m.air && !m.back && !m.shot && m.left > 0) { const p = 1 - m.left / m.legTime; if (p > .15 && intercept(w, s, m.owner, m.from, m.to, p)) { m.shot = true; m.troops = Math.max(1, Math.floor(m.troops / 2)); } }
  for (const m of [...s.strikes]) {
    m.t += dt; const p = m.t / m.time, g = s.regions[m.to];
    if (p > .15 && p < 1 && intercept(w, s, m.owner, m.from, m.to, p)) { s.strikes = s.strikes.filter(x => x !== m); continue; }
    if (p < 1) continue; s.strikes = s.strikes.filter(x => x !== m); if (g.owner === m.owner) continue;
    const d = g.def * RULES.air.city, n = g.troops * RULES.air.troops; g.def -= d; g.troops -= n; g.fresh = Math.min(g.fresh, g.troops);
    s.events.push({ t: s.t, type: 'blast', region: m.to, by: m.owner, vs: g.owner, a: Math.floor(d), b: Math.floor(n), left: Math.floor(guards(s, m.to)) });
  }
}

// ── 병력 생산 ──
export interface Muster { men: number; rate: Map<number, number>; stop: string }
/** 구역 하나가 분당 생산하는 병력. 수도는 병영이 없어도 조금 나온다. */
export function musterRate(w: World, s: State, r: number, extra = bonus(w, s, s.regions[r].owner).recruit): number {
  const g = s.regions[r]; if (g.owner < 0 || g.hold < 1) return 0;
  return ((g.b.barracks ?? 0) * RULES.barracksMen + (s.players[g.owner].capital === r ? RULES.capitalMen : 0)) * (1 + extra) * (led(w, s, g.owner, r, 'rec') ? 1.2 : 1) * (1 + perk(s, g.owner).men) * (s.players[g.owner].ease ?? (s.players[g.owner].kind === 'human' ? 1 : w.aiMen[s.level ?? 2]));
}
export function muster(w: World, s: State, p: number, t = totals(w, s, p)): Muster {
  const o: Muster = { men: 0, rate: new Map(), stop: '' }, x = bonus(w, s, p).recruit;
  if (t.troops >= t.limit) { o.stop = '병력 한도까지 찼어'; return o; }
  const extra = areasOf(w, s, p).reduce((n, a) => n + areaMen(w, a), 0) * (s.players[p].kind === 'human' ? 1 : w.aiMen[s.level ?? 2]) * (1 + perk(s, p).men), cap = s.players[p].capital;
  s.regions.forEach((g, i) => { if (g.owner !== p) return; const n = musterRate(w, s, i, x) + (i === cap && g.hold >= 1 ? extra : 0); if (n > 0) { o.rate.set(i, n); o.men += n; } });
  return o;
}
function runMuster(w: World, s: State, p: number, t: ReturnType<typeof totals>, sec: number) {
  const pl = s.players[p], plan = muster(w, s, p, t), f = plan.men ? Math.min(1, (t.limit - t.troops) / (plan.men * sec / 60)) : 0;
  for (const [i, rate] of plan.rate) { const g = s.regions[i], n = rate * f * sec / 60; g.troops += n; g.fresh += n; }
  if (pl.rallyFront !== undefined && pl.rallyFront >= 0 && (!s.players[pl.rallyFront]?.alive || friend(s, p, pl.rallyFront))) pl.rallyFront = undefined;
  if (pl.rallyFront !== undefined && s.regions.some((g, i) => g.owner === p && g.fresh >= RULES.gather && !battleAt(s, i))) {
    const F = fronts(w, s, p), f = F.list.find(x => x.who === pl.rallyFront);   // 맞닿은 땅이 잠깐 없으면 그 자리에서 기다린다
    if (f) { const have = manned(s, p, f); s.regions.forEach((g, i) => { if (g.owner !== p || g.hold < 1 || g.fresh < RULES.gather || battleAt(s, i) || F.of.get(i) === f) return; const n = Math.floor(Math.min(g.fresh, g.troops)); if (n < 1) return; const to = needy(w, s, p, i, n, f, F.threat, have); if (to >= 0 && send(w, s, p, i, to, n)) g.fresh = 0; }); }
  }
  // 일정 인원이 모이면 집결지로 보낸다. 싸우는 땅의 병력은 그 자리를 지킨다
  if (pl.rally >= 0) { const kept = posts(w, s, p); s.regions.forEach((g, i) => { if (g.owner === p && !kept.has(i) && i !== pl.rally && g.fresh >= RULES.gather && !battleAt(s, i)) { const n = Math.floor(Math.min(g.fresh, g.troops)); if (n >= 1 && send(w, s, p, i, pl.rally, n)) g.fresh = 0; } }); }
}

/** 한 나라와 맞닿은 내 땅 묶음. who가 -1이면 주인 없는 땅 쪽 */
export interface Front { who: number; lands: number[]; mine: number; coming: number; foe: number }
/** 내 땅마다 맞닿은 상대 중 가장 위협적인 쪽 하나에 넣는다. threat은 땅마다 바로 옆에 있는 적 병력 */
export function fronts(w: World, s: State, p: number): { list: Front[]; of: Map<number, Front>; threat: Map<number, number> } {
  const by = new Map<number, Front>(), of = new Map<number, Front>(), threat = new Map<number, number>(), foes = new Map<number, Set<number>>();
  s.regions.forEach((g, i) => {
    if (g.owner !== p) return; const sum = new Map<number, number>();
    for (const e of w.adj[i]) { const o = s.regions[e.to].owner; if (o === p || friend(s, p, o)) continue; sum.set(o, (sum.get(o) ?? 0) + (o < 0 ? 0 : s.regions[e.to].troops)); if (!foes.has(o)) foes.set(o, new Set()); foes.get(o)!.add(e.to); }
    if (!sum.size) return; const who = [...sum].sort((a, b) => +(b[0] >= 0) - +(a[0] >= 0) || b[1] - a[1])[0][0];
    let f = by.get(who); if (!f) by.set(who, f = { who, lands: [], mine: 0, coming: 0, foe: 0 }); f.lands.push(i); f.mine += g.troops; of.set(i, f); threat.set(i, sum.get(who)!);
  });
  for (const m of s.marches) if (m.owner === p && !m.give) { const f = of.get(m.to); if (f) f.coming += m.troops; }
  for (const f of by.values()) if (f.who >= 0) for (const i of foes.get(f.who)!) f.foe += s.regions[i].troops;
  return { list: [...by.values()].sort((a, b) => +(b.who >= 0) - +(a.who >= 0) || b.foe - a.foe), of, threat };
}
/** 전선에서 병력이 가장 아쉽고 가까운 땅. 고를 때마다 have에 더해서 한 땅에 몰리지 않게 한다 */
function needy(w: World, s: State, p: number, from: number, n: number, f: Front, threat: Map<number, number>, have: Map<number, number>): number {
  const go = w.routes(s, p, from); let best = -1, top = -Infinity;
  for (const l of f.lands) { const path = l === from ? null : go(l); if (!path || path.slice(1).some(i => s.regions[i].owner !== p)) continue; const v = (f.who < 0 ? 0 : (threat.get(l) ?? 0) + 200 - have.get(l)!) - travelTime(w, s, p, path) * 8; if (v > top) { top = v; best = l; } }
  if (best >= 0) have.set(best, have.get(best)! + n); return best;
}
const manned = (s: State, p: number, f: Front) => new Map(f.lands.map(l => [l, s.regions[l].troops + s.marches.reduce((q, m) => q + (m.owner === p && m.to === l && !m.back ? m.troops : 0), 0)]));
/** 후방 병력을 한 번 전선으로 보낸다. 누를 때만 움직인다. 보낸 인원을 돌려준다 */
export function gatherFront(w: World, s: State, p: number, who: number, share: number): number {
  const F = fronts(w, s, p), f = F.list.find(x => x.who === who); if (!f || s.winner >= 0 || !(share > 0)) return 0; const have = manned(s, p, f); let sent = 0;
  const from = s.regions.map((_, i) => i).filter(i => { const g = s.regions[i]; return g.owner === p && g.hold >= 1 && !F.of.has(i) && !battleAt(s, i) && g.troops >= 1; }).sort((a, b) => s.regions[b].troops - s.regions[a].troops || a - b);
  for (const i of from) { const n = Math.floor(s.regions[i].troops * Math.min(1, share)); if (n < 1) continue;
    const parts = Math.max(1, Math.min(3, f.lands.length, Math.floor(n / 150))), go = new Map<number, number>();   // 큰 군단은 여러 땅으로 나눠 간다
    for (let k = 0; k < parts; k++) { const c = Math.floor(n * (k + 1) / parts) - Math.floor(n * k / parts), to = needy(w, s, p, i, c, f, F.threat, have); if (to >= 0) go.set(to, (go.get(to) ?? 0) + c); }
    for (const [to, c] of go) sent += send(w, s, p, i, to, c)?.troops ?? 0; }
  return sent;
}
/** 새 병력이 모일 곳을 전선으로 정한다. who가 없으면 푼다 */
export function setRallyFront(s: State, p: number, who?: number) { const q = s.players[p]; q.rallyFront = who; if (who !== undefined) q.rally = -1; }
export interface Forecast { atkMul: number; defMul: number; ratio: number; chance: number; survivors: number; time: number }
/** 지금 상태 기준 예상. 도착 전에 상대 병력이 바뀌면 달라진다. */
export function forecast(w: World, s: State, path: number[], n: number): Forecast { return forecastGroup(w, s, [{ path, n }]); }
export function forecastGroup(w: World, s: State, parts: { path: number[]; n: number; air?: boolean }[]): Forecast {
  const to = parts[0].path[parts[0].path.length - 1], n = parts.reduce((q, x) => q + x.n, 0);
  const by = s.regions[parts[0].path[0]].owner, power = parts.reduce((q, x) => q + x.n * crossMul(w, s, by, x.path[x.path.length - 2], to, x.air) * (s.regions[x.path[0]].cut ? RULES.cutPower : 1), 0) * eraMul(s, by) * (1 + perk(s, by).atk);
  const atkMul = power / Math.max(1e-9, n), defMul = defence(w, s, to);
  const mine = battleAt(s, to), a = n * atkMul + (mine && mine.by === by ? mine.n * mine.mul : 0), d = guards(s, to) * defMul, ratio = d > 0 ? a / d : 99;
  // 양쪽 운이 각각 0.9~1.1 균등분포일 때 a*u > d*v 인 확률
  let win = 0; const N = 20;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (a * (0.9 + 0.2 * (i + 0.5) / N) > d * (0.9 + 0.2 * (j + 0.5) / N)) win++;
  return { atkMul, defMul, ratio, chance: win / N / N, survivors: a > d ? Math.floor(Math.sqrt(a * a - d * d) / atkMul) : 0, time: battleTime(a, d, n + guards(s, to)) };
}

/** 전투가 걸리는 시간(초). a·d는 전투력, men은 양쪽 인원 합 */
export function battleTime(a: number, d: number, men: number): number {
  const q = RULES.battle; return d < 1 ? 0 : q.min + (q.base - q.min + Math.min(q.sizeMax, men / 1000 * q.perThousand)) * Math.min(a, d) / Math.max(a, d);
}
const drag = (a: number, d: number) => Math.atanh(Math.min(.97, Math.min(a, d) / Math.max(a, d, 1e-9)));
const powers = (w: World, s: State, b: Battle) => [b.n * b.mul, guards(s, b.region) * defence(w, s, b.region) * b.luck];
/** 전투가 끝날 때까지 남은 시간(초) 예상 */
export function battleLeft(w: World, s: State, b: Battle): number { const [a, d] = powers(w, s, b); return b.k > 0 ? Math.min(Math.max(0, 90 - b.t), drag(a, d) / b.k) : 0; }
/** 지원군이 오면 지금 전력에 맞춰 소모 속도를 다시 정한다. 안 그러면 전투가 한없이 늘어진다 */
function repace(w: World, s: State, b: Battle) { const [a, d] = powers(w, s, b); const t = battleTime(a, d, b.n + guards(s, b.region)); b.k = drag(a, d) / Math.max(1, t * .5, t - b.t); }

/** 싸우고 있는 전투에서 공격 측이 이길 확률. 운은 아직 모르는 것으로 친다 */
export function battleOdds(w: World, s: State, b: Battle): number {
  const [a, d] = powers(w, s, b); let win = 0; const N = 20; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (a * (.9 + .2 * (i + .5) / N) > d * (.9 + .2 * (j + .5) / N)) win++; return win / N / N;
}
function retreat(w: World, s: State, p: number, at: number, n: number, prefer = -1) {
  n = Math.floor(n * (RULES.retreat + perk(s, p).home)); if (n < 1) return;
  const own = w.adj[at].map(e => e.to).filter(i => s.regions[i].owner === p);
  const to = s.regions[prefer]?.owner === p ? prefer : own[0];
  if (to !== undefined) s.regions[to].troops += n;
}
function checkAlive(s: State, p: number) {
  const pl = s.players[p]; if (!pl || !pl.alive) return;
  const own = s.regions.map((_, i) => i).filter(i => s.regions[i].owner === p);
  if (!own.length) {
    pl.alive = false; s.pacts = (s.pacts ?? []).filter(q => !q.includes(p)); s.offers = (s.offers ?? []).filter(o => o.from !== p && o.to !== p); s.marches = s.marches.filter(m => m.owner !== p); s.battles = s.battles.filter(b => b.by !== p);
    s.events.push({ t: s.t, type: 'dead', region: pl.capital, by: -1, vs: p, a: 0, b: 0, left: 0 });
  } else {
    if (s.regions[pl.capital].owner !== p) { pl.capital = own.sort((a, b) => +s.regions[b].city - +s.regions[a].city || s.regions[b].pop - s.regions[a].pop)[0]; s.regions[pl.capital].city = true; }
    if (pl.rally >= 0 && s.regions[pl.rally].owner !== p) pl.rally = -1;
  }
}
/** 군단이 남의 땅에 도착했을 때. 이미 다른 나라가 싸우고 있으면 false를 돌려주고 기다린다. */
function engage(w: World, s: State, m: March, at: number, last: number): boolean {
  const luck = () => 1 - RULES.luck + rand(s) * 2 * RULES.luck, g = s.regions[at];
  const mul = crossMul(w, s, m.owner, last, at, m.air) * (m.cut ? RULES.cutPower : 1) * (genOf(s, m.owner, m.gen)?.kind === 'atk' ? 1.1 : 1) * eraMul(s, m.owner) * (1 + perk(s, m.owner).atk) * luck();
  let b = battleAt(s, at); if (b && b.by !== m.owner) return false;
  if (b) { b.mul = (b.mul * b.n + mul * m.troops) / (b.n + m.troops); b.n += m.troops; b.n0 += m.troops; }
  else {
    b = { id: s.nextId++, region: at, by: m.owner, from: last, back: m.path.slice(0, m.leg + 1).reverse(), n: m.troops, mul, luck: luck(), k: 0, t: 0, n0: m.troops, troops0: g.troops, d0: guards(s, at), gen: m.gen };
    s.battles.push(b); s.events.push({ t: s.t, type: 'siege', region: at, by: m.owner, vs: g.owner, a: Math.floor(m.troops), b: Math.floor(b.d0), left: 0, gen: m.gen });
  }
  repace(w, s, b); return true;
}
/** 양쪽이 서로의 전투력만큼 깎인다. 다 끝났을 때 남는 인원은 √(이긴 쪽² − 진 쪽²)과 같다. */
function fight(w: World, s: State, b: Battle, dt: number) {
  const g = s.regions[b.region], [a, d] = powers(w, s, b); b.t += dt;
  const a2 = Math.max(0, a - b.k * d * dt), d2 = Math.max(0, d - b.k * a * dt), f = d > 0 ? d2 / d : 0;
  b.n = a2 / b.mul; g.troops *= f; g.def *= f; g.fresh = Math.min(g.fresh, g.troops);
  const won = guards(s, b.region) < Math.max(1, b.d0 * .015), lost = b.n < Math.max(1, b.n0 * .015);
  if (!won && !lost && b.t < 90) return;
  s.battles = s.battles.filter(x => x !== b);
  const at = b.region, by = b.by, vs = g.owner;
  if (won || (!lost && a2 > d2)) {
    const left = Math.max(1, Math.floor(b.n));
    if (vs >= 0) { retreat(w, s, vs, at, b.troops0); s.players[vs].lost++; }
    // 도시는 내 한도가 남아 있을 때만 건물째 이어받는다. 아니면 일반 땅이 된다
    const was = g.city, keep = was && citiesOf(s, by).length < cityCap(s, by); if (!keep) { g.city = false; g.b = {}; }
    Object.assign(g, { owner: by, troops: left, def: 0, hold: 0, pop: g.pop * 0.9, job: null, queue: undefined, focus: s.players[by].newFocus, cut: false, airReady: s.t + 30, samReady: s.t + 30, fresh: 0 });
    s.players[by].taken++;
    s.events.push({ t: s.t, type: 'win', region: at, by, vs, a: Math.floor(b.n0), b: Math.floor(b.d0), left, city: was ? keep ? 'kept' : 'lost' : undefined, gen: b.gen });
    // 본진을 빼앗긴 장군은 옆의 내 땅으로 물러난다
    if (vs >= 0) for (const q of s.players[vs].generals ?? []) if (q.at === at) q.at = w.adj[at].map(e => e.to).filter(i => s.regions[i].owner === vs).sort((x, y) => s.regions[y].troops - s.regions[x].troops)[0] ?? (s.regions[s.players[vs].capital].owner === vs ? s.players[vs].capital : -1);
    if (vs >= 0) checkAlive(s, vs);
  } else {
    retreat(w, s, by, at, b.n0, b.from);
    s.events.push({ t: s.t, type: 'fail', region: at, by, vs, a: Math.floor(b.n0), b: Math.floor(b.d0), left: Math.floor(guards(s, at)), gen: b.gen });
  }
}

/** 수도에서 내 땅만 밟고 갈 수 없는 구역을 고립으로 표시 */
function markCut(w: World, s: State, p: number) {
  const ok = new Set([s.players[p].capital]); for (const i of ok) { const mate = (o: number) => o === p || allied(s, p, o); for (const e of w.adj[i]) if (mate(s.regions[e.to].owner)) ok.add(e.to); if (s.regions[i].b.port && s.regions[i].owner === p) for (const t of w.harbour(s, i)) if (s.regions[t].owner === p) ok.add(t); }
  s.regions.forEach((g, i) => { if (g.owner === p) g.cut = !ok.has(i); });
}

/** 게임 시간을 dt초 진행한다. */
export function step(w: World, s: State, dt: number) {
  if (s.winner >= 0) return;
  s.t += dt;
  for (const m of [...s.marches]) {
    if (!s.marches.includes(m)) continue;
    m.left -= dt; if (m.left > 0) continue;
    const last = m.path[m.leg], at = m.path[m.leg + 1], end = m.leg + 2 >= m.path.length;
    const host = s.regions[at].owner;
    if ((host === m.owner || allied(s, m.owner, host)) && !end) { m.leg++; m.legTime = marchLeg(w, s, m.owner, at, m.path[m.leg + 1]) / swift(s, m.owner, m.gen) * (m.pace ?? 1); m.left += m.legTime; continue; }
    if (s.regions[at].owner === m.owner) { s.regions[at].troops += m.troops; const b = battleAt(s, at); if (b) { b.troops0 += m.troops; repace(w, s, b); } }
    else if (m.give && allied(s, m.owner, host)) { s.regions[at].troops += m.troops; const b = battleAt(s, at); if (b) { b.troops0 += m.troops; repace(w, s, b); } s.events.push({ t: s.t, type: 'aid', region: at, by: m.owner, vs: host, a: Math.floor(m.troops), b: 0, left: 0 }); }
    else if (friend(s, m.owner, host)) {   // 그새 동맹이 됐거나 동맹이 먼저 차지한 땅이면 돌아간다
      if (!m.back) { m.path = m.path.slice(0, m.leg + 2).reverse(); m.leg = 0; m.to = m.path[m.path.length - 1]; m.back = true; m.air = undefined; m.pace = 1; m.left = m.legTime = w.legTime(m.path[0], m.path[1]); continue; }
      const home = s.players[m.owner].capital; if (s.regions[home].owner === m.owner) s.regions[home].troops += m.troops;
    }
    else if (!engage(w, s, m, at, last)) { m.left = 1; continue; }
    s.marches = s.marches.filter(x => x !== m);
  }
  if (s.truces?.length) s.truces = s.truces.filter(q => q.until > s.t); if (s.offers?.length) s.offers = s.offers.filter(o => o.until > s.t);
  fly(w, s, dt);
  for (const b of [...s.battles]) if (s.battles.includes(b)) fight(w, s, b, dt);
  const tick = Math.floor(s.t / 2) !== Math.floor((s.t - dt) / 2);
  const count = s.players.map(() => 0), grow = s.players.map(() => 1), short = s.players.map(() => false);
  for (const p of s.players) if (p.alive) {
    markCut(w, s, p.id);
    const t = totals(w, s, p.id); count[p.id] = t.regions; grow[p.id] = 1 + bonus(w, s, p.id).growth; short[p.id] = t.net.food < t.make.food * .2;
    for (const k of Object.keys(t.net) as Res[]) { p.stock[k] += t.net[k] * dt / 60; if (p.stock[k] < 0) { p.stock[k] = 0; if (k === 'food') grow[p.id] = 0; } }
    if (t.net.food > 0) grow[p.id] *= 1 + Math.min(RULES.foodGrowth, t.net.food / Math.max(1, t.foodUse) * 2);
    if (tick) deal(s, p); if (tick) runMuster(w, s, p.id, t, 2);
  }
  if (tick) runAreas(w, s);
  const war = new Set(s.battles.map(b => b.region));
  s.regions.forEach((g, i) => {
    if (g.pop < g.cap) g.pop = Math.min(g.cap, g.pop * (1 + RULES.popGrowthPerMin * (g.owner < 0 ? 1 : grow[g.owner]) * dt / 60));
    if (g.owner >= 0) {
      if (g.hold < 1 && !war.has(i)) {
        g.hold = Math.min(1, g.hold + holdRate(w, s, g.owner, i, g.troops) * dt);
      }
      if (g.cut) g.troops *= 1 - RULES.cutLossPerSec * dt;
      if (g.job && (g.job.left -= dt) <= 0) { g.b[g.job.id] = (g.b[g.job.id] ?? 0) + 1; s.events.push({ t: s.t, type: 'built', region: i, by: g.owner, vs: -1, a: Object.keys(BUILDINGS).indexOf(g.job.id), b: g.b[g.job.id]!, left: 0 }); g.job = null; }
      runQueue(w, s, i);
      if (tick) autoBuild(w, s, i, short[g.owner]);
      g.fresh = Math.min(g.fresh, g.troops);
    }
    const max = cityMax(w, s, i); if (g.hold >= 1 && !war.has(i)) g.def = g.def < max ? Math.min(max, g.def + max / RULES.cityRegenSec * dt) : max;
  });
  const need = w.goal, left = s.players.filter(p => p.alive);
  const win = s.duel ? (left.length === 1 ? left[0].id : -1) : count.findIndex(c => c >= need);
  if (win >= 0) { s.winner = win; s.events.push({ t: s.t, type: 'end', region: s.players[win].capital, by: win, vs: -1, a: count[win], b: 0, left: 0 }); }
  if (s.events.length > 200) s.events.splice(0, s.events.length - 200);
}

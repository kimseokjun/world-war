// 한반도 1대1 튜토리얼. 단계마다 할 일, 끝났는지 확인하는 조건, 반짝일 곳을 적어 둔다.
import { MapDef, RULES, Res, Stock, State, World, blankState, cityMax } from './engine.js';

const ZONE = 'gyeonggi gangwon chungcheong jeolla gyeongbuk gyeongnam jeju hwanghae pyongyang pyeongbuk hamnam hambuk'.split(' ');
const HOME = 'gyeonggi', FIRST = 'chungcheong', RIVAL = 'gyeongnam';

export function tutorialWorld(map: MapDef): World { return new World(map, map.regions.map((_, i) => i).filter(i => ZONE.includes(map.regions[i].id))); }
export function newTutorial(w: World): State {
  const ix = (id: string) => w.map.regions.findIndex(r => r.id === id), s = blankState(w, 20261223);
  s.duel = true; s.tut = 0;
  [['새벽국', 'human', HOME], ['청람', 'ai', RIVAL]].forEach(([name, kind, cap], id) => {
    const c = ix(cap), g = s.regions[c];
    s.players.push({ id, name, kind: kind as 'human' | 'ai', stock: { ...RULES.start }, era: 0, newFocus: 'none', alive: true, capital: c, rally: -1, taken: 0, lost: 0 });
    Object.assign(g, { owner: id, city: true, troops: RULES.startTroops, pop: RULES.startPop, cap: Math.max(RULES.startCap, g.cap), b: { barracks: 1 } });
  });
  s.players[1].wake = 1e9; s.players[1].ease = .5;   // 배우는 동안은 움직이지 않고, 생산도 절반
  for (const i of w.zone!) if (s.regions[i].owner < 0) s.regions[i].base = Math.min(s.regions[i].base, 420);
  s.regions[ix(FIRST)].base = 280;
  s.regions.forEach((g, i) => g.def = cityMax(w, s, i)); return s;
}

/** 화면에서 알려 주는 것들 */
export interface Peek { attack: boolean; looked: boolean }
export interface Step { title: string; text: string; region?: string; hint?: string[]; done: (s: State, r: (id: string) => State['regions'][number], u: Peek) => boolean; enter?: (s: State) => void; next?: string }
const gift = (s: State, g: Partial<Stock>) => { for (const k of Object.keys(g) as Res[]) s.players[0].stock[k] = Math.max(s.players[0].stock[k], g[k]!); };
const mine = (s: State) => s.regions.filter(g => g.owner === 0);

export const STEPS: Step[] = [
  { title: '지도 둘러보기', text: '지도를 밀어서 옮기고, 두 손가락이나 휠로 확대해 봐. 빨간 땅이 네 나라야.', done: (_, __, u) => u.looked, next: '다음' },
  { title: '공격모드 켜기', text: '아래 <b>공격모드</b> 버튼을 눌러. 켜져 있는 동안 군단을 움직일 수 있어.', hint: ['#bDrag'], done: (_, __, u) => u.attack },
  { title: '첫 공격', text: '<b>경기</b> 군단을 끌어서 <b>충청</b>에 놓아 봐. 끄는 동안 승률이 보여.', region: FIRST, done: (s, r) => r(FIRST).owner === 0 || s.marches.some(m => m.owner === 0) || s.battles.some(b => b.by === 0) },
  { title: '전투와 점령', text: '도착하면 잠깐 싸우고, 이기면 <b>노란 막대</b>가 차오르며 내 땅이 돼. 인원이 많을수록 빨라.', region: FIRST, done: (_, r) => r(FIRST).owner === 0 && r(FIRST).hold >= 1 },
  { title: '도시로 키우기', text: '건물은 <b>도시</b>에만 지을 수 있고, 나머지 땅은 자원만 보태. 공격모드를 끄고 <b>충청</b>을 눌러 <b>도시로 키우기</b>를 눌러 봐.', region: FIRST, hint: ['#bDrag[aria-pressed=true]', '#pCity'], enter: s => gift(s, { gold: 150 }), done: (_, r) => r(FIRST).city },
  { title: '병영 짓기', text: '충청의 <b>건물</b> 탭에서 <b>병영</b>을 지으면 병력이 계속 나와. 도시가 많아지면 위쪽 <b>내정</b>에서 한 번에 볼 수도 있어.', region: FIRST, hint: ['#bDrag[aria-pressed=true]', '[data-t=city][aria-pressed=false]', '[data-b=barracks]'], enter: s => gift(s, { gold: 150, wood: 120, iron: 50 }), done: s => mine(s).some((g, i) => (g.b.barracks || g.job?.id === 'barracks') && g !== s.regions[s.players[0].capital]) },
  { title: '땅 넓히기', text: '짓는 동안 주변 빈 땅을 먹어서 <b>4구역</b>까지 넓혀 봐. 산은 수비가 1.5배라 병력이 더 필요해. 위쪽 <b>병력</b>의 뒷숫자가 한도고, 땅이 넓을수록 올라가.', done: s => mine(s).filter(g => g.hold >= 1).length >= 4 },
  { title: '시대 발전', text: '지식이 모였어. <b>중세 시대로 발전</b>을 누르면 전투력이 10% 오르고 도시를 하나 더 세울 수 있어. 건물도 더 강화할 수 있고.', hint: ['#bEra'], enter: s => gift(s, { sci: RULES.eraCost[0] }), done: s => s.players[0].era >= 1 },
  { title: '마지막 결전', text: '이제 <b>청람</b>도 움직이기 시작했어. 한 땅에 병력을 모은 다음 쳐들어가서 <b>청람의 땅을 전부</b> 빼앗으면 끝이야.', region: RIVAL, enter: s => { s.players[1].wake = 0; }, done: () => false },
];

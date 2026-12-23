// 사람 흉내: 플레이어는 10초에 한 번, 공격 1번·이동 1번. 도시·건설은 AI와 같은 방식
import fs from 'fs';import*as E from'../docs/engine.js';import{runAI,think,parley,askHelp}from'../docs/ai.js';
const w=new E.World(JSON.parse(fs.readFileSync('docs/map.json')));const [lv,ally,N]=process.argv.slice(2).map(Number);if(process.env.R)Object.assign(E.RULES,JSON.parse(process.env.R));const HAND={every:10,hits:1,moves:1,sure:1.15};
let win=0,dead=0,T=[],L=[],sh=0,cnt=0;for(let k=0;k<N;k++){const s=E.newGame(w,(k*11)%65,'P',k*77+5,true);s.level=lv;const p=s.players[0];
 while(s.winner<0&&p.alive&&s.t<5400){E.step(w,s,.25);runAI(w,s,.25);if(s.t%10===0&&s.t>0)think(w,s,0,HAND);
  if(ally&&s.t%15===0&&s.t>60){for(const o of [...(s.offers??[])])if(o.to===0)E.join(w,s,o.from,0);if(E.alliesOf(s,0).length<2){const c=s.players.filter(q=>!E.pactBlock(s,0,q.id)&&!E.askWait(s,0,q.id));if(c.length)E.invite(s,0,c[Math.floor(Math.random()*c.length)].id)}for(const q of E.alliesOf(s,0))askHelp(w,s,0,q);const me=s.regions.filter(g=>g.owner===0).length;if(me>25)for(const q of E.alliesOf(s,0))E.leave(s,0,q)}if(0){while(E.offer(s,0))E.hire(s,0,0);for(const g of p.generals)if(g.at<0){const own=s.regions.map((_,i)=>i).filter(i=>s.regions[i].owner===0);const post=E.posts(w,s,0);const f=own.filter(i=>!post.has(i)&&w.adj[i].some(e=>s.regions[e.to].owner!==0));E.assign(s,0,g.id,f[0]??p.capital)}}
  if(0){const h=E.posts(w,s,0);cnt++;sh+=h.size/Math.max(1,s.regions.filter(g=>g.owner===0).length)}}
 if(s.winner===0)win++;if(!p.alive)dead++;T.push(s.t/60);L.push(s.regions.filter(g=>g.owner===0).length)}
T.sort((a,b)=>a-b);console.log('난이도',lv,'동맹',ally,'승',win+'/'+N,'멸망',dead,'중간',T[N>>1].toFixed(1)+'분','평균땅',(L.reduce((a,b)=>a+b)/N).toFixed(1),0?'장군이 맡은 비율 '+(sh/cnt*100).toFixed(0)+'%':'');

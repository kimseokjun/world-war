import fs from 'fs';import{World,newGame,step}from'../docs/engine.js';import{runAI}from'../docs/ai.js';
const w=new World(JSON.parse(fs.readFileSync('docs/map.json')));const N=+process.argv[2]||12;let ends=[],C={},e2=[];
for(let k=0;k<N;k++){const s=newGame(w,(k*11)%65,'P',k*77+5,false);let last=null,a2=0;
 while(s.winner<0&&s.t<5400){step(w,s,.25);runAI(w,s,.25);const i=s.events.indexOf(last);for(const e of s.events.slice(i+1))C[e.type]=(C[e.type]||0)+1;last=s.events.at(-1);if(!a2&&s.players.some(p=>p.era>1))a2=s.t/60}
 for(const g of s.regions)if(!(g.troops>=0&&g.pop>=0&&g.def>=0))throw 'bad';ends.push(s.t/60);if(a2)e2.push(a2)}
const q=(a,f)=>a.sort((x,y)=>x-y)[Math.floor(a.length*f)]?.toFixed(1);console.log('mean',(ends.reduce((a,b)=>a+b,0)/N).toFixed(1),'p10',q(ends,.1),'p50',q(ends,.5),'p90',q(ends,.9),'max',Math.max(...ends).toFixed(1),'산업',q(e2,.5));console.log('판당',Object.entries(C).map(([k,v])=>k+' '+(v/N).toFixed(1)).join(', '));

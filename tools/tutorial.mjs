import fs from 'fs';import * as E from '../docs/engine.js';import{runAI}from'../docs/ai.js';import{newTutorial,tutorialWorld}from'../docs/tutorial.js';
const w=tutorialWorld(JSON.parse(fs.readFileSync('docs/map.json')));const ix=id=>w.map.regions.findIndex(r=>r.id===id);let win=0,T=[];
for(let k=0;k<60;k++){const s=newTutorial(w);s.seed=k*99+1;for(const id of ['chungcheong','gangwon','hwanghae'])Object.assign(s.regions[ix(id)],{owner:0,hold:1,troops:100});s.regions[ix('chungcheong')].city=true;s.regions[ix('chungcheong')].b={barracks:1};s.players[0].era=1;s.players[1].wake=0;
 if(process.argv[2]==='idle'){}else s.players[0].kind='ai';
 while(s.winner<0&&s.t<3600){E.step(w,s,.25);runAI(w,s,.25)}if(s.winner===0)win++;T.push(s.t/60)}
T.sort((a,b)=>a-b);console.log(process.argv[2]??'play','승',win+'/60','중간',T[30].toFixed(1)+'분','최대',T[59].toFixed(1))

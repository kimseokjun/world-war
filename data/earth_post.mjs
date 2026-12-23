import fs from 'fs';import * as T from 'topojson-client';
const S=680,PER=2*Math.PI*S;
const t=JSON.parse(fs.readFileSync('data/earth.topojson'));const gs=Object.values(t.objects)[0].geometries;
const nb=T.neighbors(gs),ix=Object.fromEntries(gs.map((g,i)=>[g.properties.id,i]));
const pairs=s=>s.trim().split(/\s+/).map(p=>p.split('-').map(k=>{if(!(k in ix))throw Error(k);return ix[k]}));
const RIV=pairs('kp-cn_ne ru_fe-cn_ne us_tx-mx_n th-la ro-bg cd_w-ga zm-zw us_ne-ca_on de-fr za-na cd_e-tz');
const SEA=pairs(`kr_s-jp_w jp_n-ru_fe twn-cn_e twn-jp_w twn-ph kr_c-cn_n ph-bo ph-sl my-su su-jv jv-bo bo-sl sl-pw sl-jv pg-au_ql pw-au_nt jv-au_nt bo-my vn-ph lk-in_s
 lv-tr_e gr-tr_w it-gr it-tn it-bs es-ma gb-fr gb-ie gb-bnl gb-is gb-no is-gl gl-ca_nu dk-se dk-no fi-ee se-ee se-pl gu-ir_w om-ir_e er-ye so-ye ca-tm mg-mz mg-tz eg-gr
 ru_ch-us_ak ca_yk-ca_nu cu-us_se cu-mx_s cu-do do-ve do-pa br_ne-sn pt-ma is-ie nz-au_se nz-au_ql ca_at-gl  au_wa-jv  om-in_w`);
const f=x=>Math.round(x*10)/10,cs=y=>Math.cosh(y/S);
const ring=r=>'M'+r.slice(0,-1).map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z';
const co=g=>{const x=T.feature(t,g).geometry;return x.type==='Polygon'?[x.coordinates]:x.coordinates};
const ar=r=>{let a=0;for(let i=0;i<r.length-1;i++)a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return Math.abs(a/2)};
const sd=(x,y,poly)=>{let ins=false,m=1e9;for(const r of poly)for(let i=0;i<r.length-1;i++){const[a,b]=r[i],[c,d]=r[i+1];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)ins=!ins;let k=((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2||1);k=Math.max(0,Math.min(1,k));m=Math.min(m,Math.hypot(x-a-k*(c-a),y-b-k*(d-b)))}return ins?m/cs(y):-m};
const polys=gs.map(co);
const regions=gs.map((g,i)=>{const big=polys[i].slice().sort((a,b)=>ar(b[0])/cs(b[0][0][1])**2-ar(a[0])/cs(a[0][0][1])**2)[0];const xs=big[0].map(p=>p[0]),ys=big[0].map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);let b=[-1e9];const n=60;for(let a=0;a<=n;a++)for(let c=0;c<=n;c++){const x=x0+(x1-x0)*a/n,y=y0+(y1-y0)*c/n,s=sd(x,y,big);if(s>b[0])b=[s,x,y]}
 return{id:g.properties.id,name:g.properties.name,terrain:g.properties.terrain,pop:g.properties.pop*1000,x:f(b[1]),y:f(b[2]),r:f(b[0]),path:polys[i].flat().map(ring).join('')}});
const edges=[];const isR=(a,b)=>RIV.some(([c,d])=>c===a&&d===b||c===b&&d===a);
nb.forEach((l,i)=>l.forEach(j=>{if(i<j){const e={a:i,b:j,kind:isR(i,j)?'river':'land'};const m=T.mesh(t,{type:'GeometryCollection',geometries:[gs[i],gs[j]]},(p,q)=>p!==q);let len=0;for(const r of m.coordinates)for(let k=1;k<r.length;k++)len+=Math.hypot(r[k][0]-r[k-1][0],r[k][1]-r[k-1][1])/cs(r[k][1]);if(len<1.5){console.log('국경 뺌',regions[i].name,regions[j].name,len.toFixed(1));return}e.path=m.coordinates.map(r=>'M'+r.map(p=>f(p[0])+' '+f(p[1])).join('L')).join('');edges.push(e)}}));
const v3=([x,y])=>{const l=x/S,p=2*Math.atan(Math.exp(-y/S))-Math.PI/2;return[Math.cos(p)*Math.sin(l),Math.sin(p),Math.cos(p)*Math.cos(l)]};
for(const[a,b]of SEA){if(edges.some(e=>e.a===Math.min(a,b)&&e.b===Math.max(a,b))){console.log('이미 붙음',regions[a].name,regions[b].name);continue}
 let m=[-2];const A=polys[a].map(x=>x[0]).flat().map(p=>[p,v3(p)]),B=polys[b].map(x=>x[0]).flat().map(p=>[p,v3(p)]);for(const[p,u]of A)for(const[q,v]of B){const d=u[0]*v[0]+u[1]*v[1]+u[2]*v[2];if(d>m[0])m=[d,p,q]}
 const q=m[2].slice();q[0]+=Math.round((m[1][0]-q[0])/PER)*PER;const len=Math.acos(Math.min(1,m[0]))*S;if(len>150)console.log('먼 해협',regions[a].name,regions[b].name,len.toFixed(0));edges.push({a:Math.min(a,b),b:Math.max(a,b),kind:'sea',path:a<b?'M'+m[1].map(f).join(' ')+'L'+q.map(f).join(' '):'M'+q.map(f).join(' ')+'L'+m[1].map(f).join(' ')})}
const all=polys.flat(3),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);const mm=(l,k)=>l.reduce((a,b)=>Math[k](a,b));
const box=[mm(xs,'min'),mm(ys,'min'),mm(xs,'max'),mm(ys,'max')].map(Math.round);
const merc=(x,y)=>[S*(x<-169.5?x+360:x)*Math.PI/180,-S*Math.log(Math.tan(Math.PI/4+Math.max(-78,Math.min(83.7,y))*Math.PI/360))];
const bg=JSON.parse(fs.readFileSync('web/earth_bg.json'));let land='';for(const p of bg)for(const r of p){const l=[];for(let i=0;i<r.length;i+=2)l.push([r[i],r[i+1]]);if(l.some(q=>q[0]<-169.5)&&l.some(q=>q[0]>0))continue;if(Math.max(...l.map(q=>q[1]))<-60&&false)continue;land+='M'+l.map(q=>merc(...q).map(f).join(' ')).join('L')+'Z'}
fs.writeFileSync('web/earth.json',JSON.stringify({id:'earth',rad:S,box,regions,edges,land}));
const adj=regions.map(()=>[]);for(const e of edges){adj[e.a].push(e.b);adj[e.b].push(e.a)}const seen=new Set([0]);for(const i of seen)adj[i].forEach(j=>seen.add(j));
console.log(box,regions.length,edges.length,'연결',seen.size,'이웃 1곳:',regions.filter((_,i)=>adj[i].length<2).map(r=>r.name).join(' '),'\n작은 r',regions.slice().sort((a,b)=>a.r-b.r).slice(0,14).map(r=>r.name+r.r).join(' '),(fs.statSync('web/earth.json').size/1024|0)+'KB');

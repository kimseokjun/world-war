import fs from 'fs';import * as T from 'topojson-client';
const t=JSON.parse(fs.readFileSync('data/m.topojson'));const o=Object.values(t.objects)[0];
const gs=o.geometries.filter(g=>g.properties.id!=='bg'),bg=o.geometries.find(g=>g.properties.id==='bg');
const nb=T.neighbors(gs),ix=Object.fromEntries(gs.map((g,i)=>[g.properties.id,i]));
const RIV='liaoning-pyeongbuk jilin-hambuk heilongjiang_e-khabarovsk heilongjiang_e-amur heilongjiang_w-amur primorye-heilongjiang_e hubei-hunan anhui-jiangxi shaanxi-shanxi shanxi-henan sichuan-yunnan'.split(' ').map(s=>s.split('-').map(k=>ix[k]));
const SEA='gyeongnam-kyushu_n jeolla-jeju jeju-kyushu_n chugoku-kyushu_n chugoku-shikoku shikoku-kansai shikoku-kyushu_n tohoku_n-hokkaido_w hokkaido_e-sakhalin sakhalin-khabarovsk kyushu_s-okinawa okinawa-taiwan_n taiwan_n-fujian taiwan_s-fujian hainan-guangdong shandong_e-liaoning shandong_e-hwanghae'.split(' ').map(s=>s.split('-').map(k=>ix[k]));
const f=x=>Math.round(x*10)/10;
const ring=r=>'M'+r.slice(0,-1).map(p=>f(p[0])+' '+f(p[1])).join('L')+'Z';
const co=g=>{const x=T.feature(t,g).geometry;return x.type==='Polygon'?[x.coordinates]:x.coordinates};
const ar=r=>{let a=0;for(let i=0;i<r.length-1;i++)a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return Math.abs(a/2)};
const sd=(x,y,poly)=>{let ins=false,m=1e9;for(const r of poly)for(let i=0;i<r.length-1;i++){const[a,b]=r[i],[c,d]=r[i+1];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)ins=!ins;let k=((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2||1);k=Math.max(0,Math.min(1,k));m=Math.min(m,Math.hypot(x-a-k*(c-a),y-b-k*(d-b)))}return ins?m:-m};
const polys=gs.map(co);
const regions=gs.map((g,i)=>{const big=polys[i].slice().sort((a,b)=>ar(b[0])-ar(a[0]))[0];const xs=big[0].map(p=>p[0]),ys=big[0].map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);let b=[-1e9];const n=44;for(let a=0;a<=n;a++)for(let c=0;c<=n;c++){const x=x0+(x1-x0)*a/n,y=y0+(y1-y0)*c/n,s=sd(x,y,big);if(s>b[0])b=[s,x,y]}
 return{id:g.properties.id,name:g.properties.name,terrain:g.properties.terrain,pop:g.properties.pop*1000,x:f(b[1]),y:f(b[2]),r:f(b[0]),path:polys[i].flat().map(ring).join('')}});
const edges=[];const isR=(a,b)=>RIV.some(([c,d])=>c===a&&d===b||c===b&&d===a);
nb.forEach((l,i)=>l.forEach(j=>{if(i<j){const e={a:i,b:j,kind:isR(i,j)?'river':'land'};{const m=T.mesh(t,{type:'GeometryCollection',geometries:[gs[i],gs[j]]},(p,q)=>p!==q);e.path=m.coordinates.map(r=>'M'+r.map(p=>f(p[0])+' '+f(p[1])).join('L')).join('')}edges.push(e)}}));
for(const[a,b]of SEA){let m=[1e9];for(const p of polys[a].map(x=>x[0]).flat())for(const q of polys[b].map(x=>x[0]).flat()){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<m[0])m=[d,p,q]}edges.push({a:Math.min(a,b),b:Math.max(a,b),kind:'sea',path:'M'+m[1].map(f).join(' ')+'L'+m[2].map(f).join(' ')})}
const all=polys.flat(3);const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
const box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)].map(Math.round);
fs.writeFileSync('web/map.json',JSON.stringify({box,regions,edges,land:co(bg).flat().map(ring).join('')},null,1));
console.log(box,regions.length,edges.length,'min r',regions.slice().sort((a,b)=>a.r-b.r).slice(0,8).map(r=>r.name+r.r).join(' '));

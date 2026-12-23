# 해안 구역끼리의 바닷길을 미리 계산해 map.json의 sea에 넣는다
import json,math,heapq
import numpy as np
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
from shapely import make_valid,contains_xy,prepare
m=json.load(open('web/map.json')); R=m['regions']
INLAND=set('shanxi shaanxi gansu henan anhui jiangxi hubei hunan guizhou chongqing sichuan yunnan neimeng_e neimeng_c neimeng_w mongol_e mongol_s mongol_c heilongjiang_w heilongjiang_e jilin amur'.split())
def poly(path):
    ps=[]
    for r in path.split('M')[1:]:
        p=[tuple(map(float,q.split())) for q in r.rstrip('Z').split('L')]
        if len(p)>3: ps.append(make_valid(Polygon(p)))
    g=ps[0]
    for q in ps[1:]: g=g.symmetric_difference(q)
    return g
P=[poly(r['path']) for r in R]; bg=make_valid(poly(m['land'])); land=unary_union(P+[bg]); prepare(land)
x0,y0,x1,y1=m['box']; x0-=60;y0-=40;x1+=90;y1+=60; c=5
nx,ny=int((x1-x0)/c),int((y1-y0)/c); X=x0+(np.arange(nx)+.5)*c; Y=y0+(np.arange(ny)+.5)*c; gx,gy=np.meshgrid(X,Y,indexing='ij')
dry=contains_xy(land,gx.ravel(),gy.ravel()).reshape(nx,ny)
near=dry.copy()
for a in(-1,0,1):
    for b in(-1,0,1): near|=np.roll(np.roll(dry,a,0),b,1)
# 가장 큰 바다
lab=np.zeros((nx,ny),int);best=(0,0);k=0
for i in range(nx):
    for j in range(ny):
        if dry[i,j] or lab[i,j]: continue
        k+=1;st=[(i,j)];lab[i,j]=k;n=0
        while st:
            a,b=st.pop();n+=1
            for u,v in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                if 0<=u<nx and 0<=v<ny and not dry[u,v] and not lab[u,v]: lab[u,v]=k;st.append((u,v))
        best=max(best,(n,k))
wet=lab==best[1]; W=np.argwhere(wet)
co=[i for i,r in enumerate(R) if r['id'] not in INLAND]; at={}
for i in co:
    pts=np.stack([X[W[:,0]],Y[W[:,1]]],1); r=R[i]; d=np.hypot(pts[:,0]-r['x'],pts[:,1]-r['y'])
    o=np.argsort(d)[:900]; g=P[i]; cand=min(((g.distance(Point(*pts[q]))*4+d[q]+(6 if near[tuple(W[q])] else 0),q) for q in o)); at[i]=tuple(W[cand[1]]); 
    if g.distance(Point(*pts[cand[1]]))>14: print('멀다',r['id'],g.distance(Point(*pts[cand[1]])))
D=[(a,b,math.hypot(a,b)) for a in(-1,0,1) for b in(-1,0,1) if a or b]
paths={}
def clear(p,q):
    n=int(math.hypot(q[0]-p[0],q[1]-p[1])*2)+1
    return all(wet[int(round(p[0]+(q[0]-p[0])*t/n)),int(round(p[1]+(q[1]-p[1])*t/n))] for t in range(n+1))
for ii,i in enumerate(co):
    dist=np.full((nx,ny),1e18);prev={};s=at[i];dist[s]=0;h=[(0,s)]
    while h:
        d,(a,b)=heapq.heappop(h)
        if d>dist[a,b]: continue
        for u,v,l in D:
            p,q=a+u,b+v
            if 0<=p<nx and 0<=q<ny and wet[p,q]:
                e=d+l*(1.7 if near[p,q] else 1)
                if e<dist[p,q]: dist[p,q]=e;prev[(p,q)]=(a,b);heapq.heappush(h,(e,(p,q)))
    for j in co[ii+1:]:
        t=at[j];l=[t]
        while l[-1]!=s: l.append(prev[l[-1]])
        l=l[::-1];o=[l[0]];k=0
        while k<len(l)-1:
            n=min(len(l)-1,k+60)
            while n>k+1 and not clear(l[k],l[n]): n-=1
            o.append(l[n]);k=n
        paths[f'{i}-{j}']=[round(v) for a,b in o for v in (X[a],Y[b])]
m['sea']=dict(at={str(i):[round(float(X[a])),round(float(Y[b]))] for i,(a,b) in at.items()},path=paths)
json.dump(m,open('web/map.json','w'),ensure_ascii=False,separators=(',',':'))
ln=lambda p:sum(math.hypot(p[i+2]-p[i],p[i+3]-p[i+1]) for i in range(0,len(p)-2,2)); ix={r['id']:i for i,r in enumerate(R)}
print(len(co),len(paths),'평균 꺾임',sum(len(p)//2 for p in paths.values())/len(paths))
for a,b in [('gyeonggi','shandong_e'),('gyeongnam','kyushu_n'),('gyeongbuk','chugoku'),('jeolla','jiangsu'),('gyeonggi','kanto'),('gyeongnam','taiwan_n'),('hokkaido_w','primorye'),('gyeongbuk','gyeonggi'),('beijing','liaoning')]:
    i,j=sorted((ix[a],ix[b])); print(a,b,round(ln(paths[f'{i}-{j}'])))

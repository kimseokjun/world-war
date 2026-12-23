# 세계 맵의 바닷길. 구 위의 실제 거리로 재고 날짜변경선도 넘는다
import json,math
import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra,connected_components
from shapely.geometry import Polygon,Point
from shapely.affinity import translate
from shapely.ops import unary_union
from shapely import make_valid,contains_xy,prepare
m=json.load(open('web/earth.json'));R=m['regions'];S=m['rad'];PER=2*math.pi*S;CAP=700
def poly(path):
    g=None
    for r in path.split('M')[1:]:
        p=[tuple(map(float,q.split())) for q in r.rstrip('Z').split('L')]
        if len(p)>3: q=make_valid(Polygon(p)); g=q if g is None else g.symmetric_difference(q)
    return g
P=[poly(r['path']) for r in R]; land=unary_union(P+[make_valid(poly(m['land']))])
nx=900;c=PER/nx;x0=-169.5/180*math.pi*S;y0=-1500;ny=int((930-y0)/c);X=x0+(np.arange(nx)+.5)*c;Y=y0+(np.arange(ny)+.5)*c
land=unary_union([land,translate(land,PER),translate(land,-PER)]);prepare(land);gx,gy=np.meshgrid(X,Y,indexing='ij');dry=contains_xy(land,gx.ravel(),gy.ravel()).reshape(nx,ny)
def merc(lon,lat): return (S*math.radians(lon+360 if lon<-169.5 else lon),-S*math.log(math.tan(math.pi/4+math.radians(lat)/2)))
def cell(lon,lat): x,y=merc(lon,lat); return int((x-x0)/c)%nx,int((y-y0)/c)
CUT=[[(32.4,31.8),(32.4,30),(33.6,28),(35,26)],[(-79.9,10),(-79.4,8.3)],[(-7,35.9),(-4,36)],[(25.5,39.8),(27,40.5),(29,41),(29.5,41.8)],[(10.5,58),(11.5,56.5),(12.7,55.6),(13,54.8),(15,55)],[(55,25.5),(56.6,26.6),(57.5,25)],[(42.5,13.5),(43.5,12.3),(46,12)],[(97,6),(100.5,2.8),(103.7,1.1),(105.5,2)],[(0,50),(1.6,51.1),(3,52)],[(104.5,-6.5),(105.8,-5.8),(107,-5)],[(129,34.5),(131,35.2)],[(139,41.5),(140.5,41.3),(142,41.5)],[(140.5,-10.5),(142.5,-10.3),(145,-10.5)],[(-170,65),(-168.8,66),(-168,67)]]
for l in CUT:
    for (a,b),(d,e) in zip(l,l[1:]):
        for t in np.linspace(0,1,120): i,j=cell(a+(d-a)*t,b+(e-b)*t); dry[i,j]=False
near=dry.copy()
for a in(-1,0,1):
    for b in(-1,0,1): near|=np.roll(np.roll(dry,a,0),b,1)
sc=1/np.cosh(Y/S);idx=np.arange(nx*ny).reshape(nx,ny);I=[];J=[];V=[]
for a,b in((1,0),(0,1),(1,1),(1,-1)):
    A=~dry;B=np.roll(~dry,(-a,-b),(0,1));ok=A&B
    if b>0: ok[:,-b:]=False
    if b<0: ok[:,:-b]=False
    w=math.hypot(a,b)*c*np.broadcast_to(sc,(nx,ny))*np.where(near,1.5,1);I.append(idx[ok]);J.append(np.roll(idx,(-a,-b),(0,1))[ok]);V.append(w[ok])
G=csr_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),shape=(nx*ny,)*2);n,lab=connected_components(G,False);big=np.bincount(lab).argmax();wet=(lab==big).reshape(nx,ny);W=np.argwhere(wet);wx=X[W[:,0]];wy=Y[W[:,1]]
at={}
for i,r in enumerate(R):
    k=1/math.cosh(r['y']/S);d=np.abs(wx-r['x']);d=np.hypot(np.minimum(d,PER-d),wy-r['y'])*k;o=np.argsort(d)[:1500];xs=np.where(wx[o]-r['x']>PER/2,wx[o]-PER,np.where(wx[o]-r['x']<-PER/2,wx[o]+PER,wx[o]))
    best=min((P[i].distance(Point(a,b))*k*4+d[q]+(5 if near[tuple(W[q])] else 0),P[i].distance(Point(a,b))*k,q) for a,b,q in zip(xs,wy[o],o))
    if best[1]<=9: at[i]=tuple(W[best[2]])
print('해안',len(at),'내륙',[r['name'] for i,r in enumerate(R) if i not in at])
co=list(at);src=[idx[at[i]] for i in co];D,pr=dijkstra(G,False,src,return_predecessors=True,limit=CAP*1.35);paths={}
def clear(p,q):
    n=int(max(abs(q[0]-p[0]),abs(q[1]-p[1]))*2)+1
    return all(wet[int(round(p[0]+(q[0]-p[0])*t/n))%nx,int(round(p[1]+(q[1]-p[1])*t/n))] for t in range(n+1))
gd=lambda a,b:math.acos(max(-1,min(1,(lambda p,q:math.sin(p[1])*math.sin(q[1])+math.cos(p[1])*math.cos(q[1])*math.cos(p[0]-q[0]))(*[(v[0]/S,2*math.atan(math.exp(-v[1]/S))-math.pi/2) for v in(a,b)]))))*S
for u,i in enumerate(co):
    for v in range(u+1,len(co)):
        j=co[v]
        if not np.isfinite(D[u,src[v]]): continue
        l=[src[v]]
        while l[-1]!=src[u]: l.append(pr[u,l[-1]])
        l=[divmod(int(q),ny) for q in l[::-1]];o=[l[0]]
        for a,b in l[1:]: a+=round((o[-1][0]-a)/nx)*nx;o.append((a,b))
        l=o;o=[l[0]];k=0
        while k<len(l)-1:
            n=min(len(l)-1,k+90)
            while n>k+1 and not clear(l[k],l[n]): n-=1
            o.append(l[n]);k=n
        pts=[(x0+(a+.5)*c,Y[b]) for a,b in o]
        if sum(gd(p,q) for p,q in zip(pts,pts[1:]))<=CAP: paths[f'{min(i,j)}-{max(i,j)}']=[round(w) for p in (pts if i<j else pts[::-1]) for w in p]
m['sea']=dict(at={str(i):[round(float(X[a])),round(float(Y[b]))] for i,(a,b) in at.items()},path=paths)
json.dump(m,open('web/earth.json','w'),ensure_ascii=False,separators=(',',':'));ix={r['id']:i for i,r in enumerate(R)}
ln=lambda p:sum(gd((p[i],p[i+1]),(p[i+2],p[i+3])) for i in range(0,len(p)-2,2))
print(len(paths),'평균 꺾임',sum(len(p)//2 for p in paths.values())/len(paths))
for a,b in [('kr_s','jp_w'),('kr_c','cn_e'),('gb','us_ne'),('it','eg'),('eg','sa_w'),('es','it'),('ua','gr'),('us_sw','us_se'),('ru_ch','us_ak'),('ru_c','fi'),('in_w','ke'),('gu','in_w')]:
    k='%d-%d'%tuple(sorted((ix[a],ix[b])));print(a,b,round(ln(paths[k])) if k in paths else '-')

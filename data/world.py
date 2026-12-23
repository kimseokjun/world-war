# 플레이 구역을 뺀 전 세계 육지를 경위도 다각형으로 만든다
import json,re,math
from shapely.geometry import shape,Polygon,box,MultiPolygon
from shapely.ops import unary_union
from shapely import make_valid
m=json.load(open('web/map.json'))
n1,n2,p0,l0=map(math.radians,(28,48,36,122))
n=math.log(math.cos(n1)/math.cos(n2))/math.log(math.tan(math.pi/4+n2/2)/math.tan(math.pi/4+n1/2))
C=math.cos(n1)*math.tan(math.pi/4+n1/2)**n/n; r0=C/math.tan(math.pi/4+p0/2)**n; S=1450
def inv(X,Y):
    a,b=X/S,r0+Y/S; r=math.hypot(a,b); return (math.degrees(l0+math.atan2(a,b)/n),math.degrees(2*math.atan((C/r)**(1/n))-math.pi/2))
U=[]
for r in m['regions']:
    for ring in r['path'].split('M')[1:]:
        p=[inv(*map(float,q.split())) for q in ring.rstrip('Z').split('L')]
        if len(p)>3: U.append(make_valid(Polygon(p)))
U=unary_union(U).buffer(.12)
land=unary_union([make_valid(shape(f['geometry'])) for f in json.load(open('data/land50.json'))['features']])
near=box(60,-12,179.9,75); g=unary_union([land.intersection(near).difference(U).simplify(.08),land.difference(near).simplify(.25)])
out=[]
def polys(g): return [g] if g.geom_type=='Polygon' else [q for x in getattr(g,'geoms',[]) for q in polys(x)]
for p in polys(g):
    if p.area<.12: continue
    f=lambda c:[round(v,2) for q in list(c)[:-1] for v in q]
    out.append([f(p.exterior.coords)]+[f(i.coords) for i in p.interiors if Polygon(i).area>.3])
json.dump(out,open('web/world.json','w'),separators=(',',':')); print(len(out),sum(len(r)//2 for p in out for r in p))

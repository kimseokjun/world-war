import json,math
from shapely.geometry import shape,box,mapping,MultiPolygon,Polygon
from shapely.ops import unary_union,transform
from shapely import make_valid,set_precision
d=json.load(open('a1.json'))
G={}
for f in d['features']:
    p=f['properties']; g=shape(f['geometry'])
    if g.bounds[2]<35 or g.bounds[3]<-12: continue
    G[p['iso_3166_2']]=(p['adm0_a3'],make_valid(g))
def allof(a): return [k for k,v in G.items() if v[0]==a]
P,F,M='plain','forest','mountain'
W=lambda x0=60,y0=0,x1=180,y1=80:box(x0,y0,x1,y1)
JP=lambda *n:[f'JP-{x:02d}' for x in n]
R=[
('gyeonggi','경기','KR-11 KR-41 KR-28',P,14),('gangwon','강원','KR-42',M,5),('chungcheong','충청','KR-43 KR-44 KR-30 KR-50',P,9),
('jeolla','전라','KR-45 KR-46 KR-29',P,9),('gyeongbuk','경북','KR-47 KR-27',M,8),('gyeongnam','경남','KR-48 KR-26 KR-31',F,11),('jeju','제주','KR-49',F,4),
('hwanghae','황해','KP-05 KP-06',P,7),('pyongyang','평양','KP-01 KP-02',P,10),('pyeongbuk','평북','KP-03 KP-04',M,6),
('hamnam','함남','KP-08 KP-07',M,6),('hambuk','함북','KP-09 KP-13 KP-10',M,5),
('hokkaido_w','홋카이도 서부','JP-01',F,7,W(x1=142.6)),('hokkaido_e','홋카이도 동부','JP-01',F,4,W(x0=142.6,x1=145.9)),
('tohoku_n','도호쿠 북부',JP(2,3,5),M,6),('tohoku_s','도호쿠 남부',JP(4,6,7),M,7),('kanto_n','북간토',JP(8,9,10),P,9),('kanto','간토',JP(11,12,13,14),P,14),
('shinetsu','신에쓰',JP(15,20),M,6),('tokai','도카이',JP(19,21,22,23),F,11),('hokuriku','호쿠리쿠',JP(16,17,18),M,6),('kansai','간사이',JP(24,25,26,27,28,29,30),P,13),
('chugoku','주고쿠',JP(31,32,33,34,35),M,8),('shikoku','시코쿠',JP(36,37,38,39),M,6),('kyushu_n','규슈 북부',JP(40,41,42,44),P,10),('kyushu_s','규슈 남부',JP(43,45,46),F,7,W(y0=30)),
('okinawa','오키나와','JP-47',F,4,W(x0=127.3)),
('taiwan_n','타이완 북부','TW-TAO TW-HSQ TW-HSZ TW-MIA TW-TXG TW-ILA TW-TPQ TW-KEE TW-TPE TW-NAN TW-CHA',F,10),('taiwan_s','타이완 남부','TW-YUN TW-CYQ TW-CYI TW-TNN TW-KHH TW-PIF TW-TTT TW-HUA',M,8),
('heilongjiang_w','치치하얼','CN-HL',P,7,W(x1=127.4)),('heilongjiang_e','하얼빈','CN-HL',F,8,W(x0=127.4)),('jilin','지린','CN-JL',F,8),('liaoning','랴오닝','CN-LN',P,11),
('neimeng_e','내몽골 동부','CN-NM',P,5,W(x0=116.5)),('neimeng_c','내몽골 중부','CN-NM',P,5,W(x0=108.5,x1=116.5)),('neimeng_w','내몽골 서부','CN-NM',P,4,W(x1=108.5)),
('beijing','베이징','CN-BJ CN-TJ',P,14),('hebei','허베이','CN-HE',P,11),('shandong_w','산둥 서부','CN-SD',P,12,W(x1=118.6)),('shandong_e','산둥반도','CN-SD',F,9,W(x0=118.6)),
('shanxi','산시','CN-SX',M,8),('shaanxi','섬서','CN-SN',M,9),('gansu','간쑤','CN-GS CN-NX',M,5,W(x0=99)),('henan','허난','CN-HA',P,13),
('jiangsu','장쑤','CN-JS CN-SH',P,14),('anhui','안후이','CN-AH',P,10),('zhejiang','저장','CN-ZJ',F,11),('jiangxi','장시','CN-JX',F,8),('fujian','푸젠','CN-FJ',M,9),
('hubei','후베이','CN-HB',P,11),('hunan','후난','CN-HN',F,10),('guangdong',"광둥",['CN-GD','MO-M']+allof('HKG'),P,14),('guangxi','광시','CN-GX',F,8),('hainan','하이난','CN-HI',F,5),
('guizhou','구이저우','CN-GZ',M,6),('chongqing','충칭','CN-CQ',M,9),('sichuan','쓰촨','CN-SC',M,12),('yunnan','윈난','CN-YN',M,7),
('mongol_e','몽골 동부','MN-061 MN-051 MN-039',P,3),('mongol_s','고비','MN-063 MN-053 MN-059 MN-064',P,3),('mongol_c','울란바토르','MN-047 MN-1 MN-049 MN-037 MN-035 MN-067',P,5),
('primorye','연해주','RU-PRI',F,5),('khabarovsk','하바롭스크','RU-YEV RU-KHA',F,4,W(y1=52.5)),('amur','아무르','RU-AMU',F,4,W(y1=54)),('sakhalin','사할린','RU-SAK',F,3,W(x1=144.9,y0=45.8)),
]
n1,n2,p0,l0=map(math.radians,(28,48,36,122))
n=math.log(math.cos(n1)/math.cos(n2))/math.log(math.tan(math.pi/4+n2/2)/math.tan(math.pi/4+n1/2))
C=math.cos(n1)*math.tan(math.pi/4+n1/2)**n/n
rho=lambda p:C/math.tan(math.pi/4+p/2)**n
S=1450
def pr(x,y,z=None):
    p,l=math.radians(y),math.radians(x); r=rho(p); t=n*(l-l0)
    return (S*r*math.sin(t),-S*(rho(p0)-r*math.cos(t)))
def proj(g):
    g=g.segmentize(0.25)
    return transform(lambda xs,ys,z=None:tuple(zip(*[pr(a,b) for a,b in zip(xs,ys)])),g)
def polys(g):
    if g.geom_type=='Polygon': return [g]
    return [q for x in getattr(g,'geoms',[]) for q in polys(x)]
feats=[];used=[]
for r in R:
    c=r[2].split() if isinstance(r[2],str) else r[2]
    g=unary_union([G[k][1].buffer(1e-6) for k in c])
    if len(r)>5: g=g.intersection(r[5])
    used.append(g)
    ps=polys(proj(g)); mx=max(p.area for p in ps)
    keep=[p for p in ps if p.area>max(1.2,mx*.004) or p.area==mx]
    if r[0]=='gyeongbuk': keep=[p for p in ps if p.area>.5]
    feats.append(dict(type='Feature',properties=dict(id=r[0],name=r[1],terrain=r[3],pop=r[4]),geometry=mapping(MultiPolygon(keep))))
U=unary_union(used).buffer(1e-5)
bg=[]
for k,(a,g) in G.items():
    if a=='CHN' and k.startswith('CN-X01'): continue
    h=g.intersection(box(35,-10,179.9,78)).difference(U)
    if not h.is_empty: bg.append(h)
b=[p for p in polys(proj(unary_union(bg).buffer(2e-3))) if p.area>14]
feats.append(dict(type='Feature',properties=dict(id='bg'),geometry=mapping(MultiPolygon(b))))
json.dump(dict(type='FeatureCollection',features=feats),open('r.json','w'))
print(len(R))

# 지역 맵. 해안선·강·도시·사막은 Natural Earth, 높이는 ETOPO20(둘 다 누구나 쓸 수 있는 자료)
import json,math,gzip,sys,os
import numpy as np
from shapely.geometry import shape,Point,LineString,Polygon,box
from shapely.ops import unary_union,transform
from shapely.prepared import prep
from shapely import STRtree
KM=6371;SIZE=50.0;R=SIZE/math.sqrt(3)
G=lambda n:json.load(open(n+'.json'))['features']
Z=np.array(gzip.open('etopo20data.gz','rt').read().split(),float);LA=np.array(gzip.open('etopo20lats.gz','rt').read().split(),float);LO=np.array(gzip.open('etopo20lons.gz','rt').read().split(),float);Z=Z.reshape(len(LA),len(LO))
def elev(lo,la):
    lo=(lo-LO[0])%360+LO[0]; i=min(max(np.searchsorted(LA,la)-1,1),len(LA)-3);j=min(max(np.searchsorted(LO,lo)-1,1),len(LO)-3)
    a=(la-LA[i])/(LA[i+1]-LA[i]);b=(lo-LO[j])/(LO[j+1]-LO[j]);z=Z[i,j]*(1-a)*(1-b)+Z[i+1,j]*a*(1-b)+Z[i,j+1]*(1-a)*b+Z[i+1,j+1]*a*b
    q=np.maximum(Z[i-1:i+3,j-1:j+3],0);return z,float(q.max()-q.min())
LAND=[shape(f['geometry']).buffer(0) for f in G('ne_50m_land')];LAKE=[(shape(f['geometry']).buffer(0),f['properties']) for f in G('ne_50m_lakes')]
RIV=[(f['properties'],shape(f['geometry'])) for f in G('ne_50m_rivers_lake_centerlines') if f['geometry']]
DES=[shape(f['geometry']).buffer(0) for f in G('ne_10m_geography_regions_polys') if (f['properties'].get('FEATURECLA') or f['properties'].get('featurecla'))=='Desert']
PL=[(f['properties'],f['geometry']['coordinates']) for f in G('ne_10m_populated_places')]
M={
'europe':dict(ko='유럽',c=(20,53),D=50,area=[(-25,62.5),(-25,67.5),(-10,68),(12,71.5),(30,72),(52,70),(61,69),(61,50),(53,46),(50.5,41),(45,40.5),(41,40.8),(41,36.5),(27,34.3),(12,34.8),(12,37.8),(3,38.2),(-5.4,35.95),(-11,36),(-12,50),(-12,58)],
  st=[((1.3,51.1),(1.9,50.9)),((-5.2,55.0),(-6.0,54.9)),((12.5,56),(11.8,55.6)),((10.9,55.4),(9.7,55.4)),((15.8,38),(15.3,38)),((29.2,41),(28.8,41)),((25,60.1),(24.8,59.5)),((-3,59),(-14,64.6)),((18.3,60.2),(21.3,60.5)),((9.2,41.3),(9.2,41.6)),((23.5,35.4),(22.9,36.6)),((36.8,45.3),(36.4,45.3))],
  forest=lambda lo,la:la>56 and lo>5 or 49<la<51.5 and 6<lo<18 or 50.5<la and lo>22 and la>53.5 or 43<la<48 and 21<lo<26),
'mideast':dict(ko='중동·인도',c=(56,28),D=56,area=[(24.5,21.8),(24.5,37),(26,41.8),(42,42),(52,41.5),(53,45.5),(66,44.5),(74,40.5),(75.5,36),(81,31.5),(92,28.5),(97.4,28),(94,23),(92.5,20.5),(88,20.5),(82,9),(81.9,5.6),(77,7),(70,18),(60,20),(53.5,14.5),(43.5,11.8),(37,20.5),(35.5,21.8)],
  st=[((79.9,9.2),(79.6,10.2)),((56.5,26.8),(56.4,26.0)),((29.2,41),(28.8,41)),((33.2,35.3),(33.6,36.2)),((33.6,28.1),(34.3,28.2))],
  forest=lambda lo,la:la<16 and lo<77 and lo>73 or lo>90 or 17<la<24 and 80<lo<86 or la<9.5 and lo>79 or la>40.3 and 31<lo<42),
'oceania':dict(ko='동남아·호주',c=(125,-12),D=56,area=[(92,21.5),(97.5,28),(101,22),(108.2,21.8),(109,16),(119,19.5),(124,19),(130,4),(150,1),(162,-9),(156,-25),(168,-33),(180,-36),(179.5,-42),(168,-48),(150,-44.5),(142,-40),(130,-33.5),(115,-36),(110,-22),(120,-12),(104,-8),(94,4)],
  st=[((103.9,1.6),(104.0,0.6)),((105.9,-5.8),(106,-6.2)),((110.4,-6.6),(110.3,-2.9)),((114.35,-8.2),(115,-8.3)),((117,-1.2),(119.3,-1.5)),((142.5,-10.8),(142.8,-9.2)),((146.4,-38.9),(147,-41)),((174.8,-41.3),(174.1,-41.4)),((151.2,-33.8),(172.8,-34.8)),((124.2,12.6),(124.9,12.4)),((125.2,11),(125.5,9.8)),((117.6,8.4),(117.0,7.2)),((120,14),(119.3,10.6)),((125.4,5.8),(125,1.5)),((123.6,-10.3),(130.9,-12.4)),((128,1),(131,-0.8)),((150.8,-10.3),(150.3,-9.5)),((119,-8.6),(120,-8.7)),((149,-5.8),(147.8,-6.2)),((153,-4.6),(154.9,-5.6)),((128.3,-3.2),(132.5,-2.8)),((122.5,8),(118.5,5.2))],
  forest=lambda lo,la:la>-10.5 and lo>95 and (la<8 or lo>117) or lo>97 and 14<la and lo<100 or lo>105 and la>12 and lo<109 or lo>145.5 and la<-36 and lo<150 or lo<172 and lo>166 or 145<lo<147 and la>-19),
'namerica':dict(ko='북미',c=(-97,38),D=62,area=[(-138,60),(-120,60),(-94,60),(-94,54),(-80,53),(-78,60),(-64,60),(-52,52),(-52,46),(-65,42),(-74,36),(-75,28),(-60,20),(-60,10),(-77,7),(-84,7),(-107,17),(-118,28),(-126,38),(-127,49),(-134,54)],
  st=[((-81.3,25),(-81.4,23.1)),((-74.2,20.2),(-73.3,19.8)),((-68.4,18.5),(-67.2,18.3)),((-61.2,45.8),(-59.2,47.7)),((-123.6,49.1),(-123.9,49.2)),((-77.2,20),(-77,18.4)),((-64,46.2),(-63.8,46)),((-55.8,51.6),(-55.9,51.4)),((-86.9,21.4),(-84.9,21.9))],
  forest=lambda lo,la:la>48.5 and lo>-97 or la>54 or lo<-121 and la>41 or lo>-84 and 33<la<48 and lo<-70 and la>lo*0+35 and (lo<-77.5 or la>42) or 30<la<34 and -92<lo<-84 or la<19 and lo>-95 or lo>-70 and la>43),
'samerica':dict(ko='남미',c=(-60,-20),D=65,area=[(-83,2),(-79,9.5),(-72,13),(-60,11.5),(-48,5),(-33,-3),(-33,-9),(-38,-24),(-50,-36),(-60,-47),(-56,-53),(-66,-57),(-76,-53),(-77,-40),(-73,-20),(-83,-7)],
  st=[((-69.5,-52.4),(-69.3,-52.9)),((-61.9,10.7),(-61.5,10.5)),((-65.5,-54.5),(-59.5,-51.9))],
  forest=lambda lo,la:-13<la<6 and lo<-50 and (lo>-77) and not(5<la and lo<-62) and not(la>3 and -70<lo<-66 and la>4.5) or la<-39 and lo<-71.3 or -27<la<-23 and -55<lo<-50 or la<-10 and la>-20 and lo>-40.5 or lo<-76.5 and 1<la<8),
'africa':dict(ko='아프리카',c=(18,2),D=82,area=[(-19,14),(-18,28),(-11,34.5),(-5.5,36.2),(11.5,38),(12,34),(25,33.5),(34.6,31.8),(35.5,27),(40,17),(43.5,12.3),(52.5,12.5),(48,-1),(52,-13),(50,-27),(34,-31),(20,-37),(11,-18),(6,2),(-9,2.5)],
  st=[((40.5,-15),(44.5,-16.2)),((9.6,3.9),(8.8,3.6))],
  forest=lambda lo,la:-5<la<5 and 9<lo<30 or 4<la<8 and -13<lo<-1 or 4<la<7 and 5<lo<10 or lo>48.3 and la<-13 or -13<la<-8 and 16<lo<30),
}
wob=lambda x,y,k:1.5*math.sin(x/190+k)+1.2*math.sin(y/140+x/310+k*2)+.9*math.sin(x/83-y/97+k)
def build(id):
    m=M[id];L0,F0=map(math.radians,m['c']);S=SIZE/m['D']
    def f(lo,la):
        l=(lo-m['c'][0]+180)%360-180;l,p=math.radians(l),math.radians(la);k=math.sqrt(2/max(1e-6,1+math.sin(F0)*math.sin(p)+math.cos(F0)*math.cos(p)*math.cos(l)))
        return KM*S*k*math.cos(p)*math.sin(l),-KM*S*k*(math.cos(F0)*math.sin(p)-math.sin(F0)*math.cos(p)*math.cos(l))
    def proj(lo,la,z=None):
        if hasattr(lo,'__iter__'): r=[f(a,b) for a,b in zip(lo,la)];return [a for a,_ in r],[b for _,b in r]
        return f(lo,la)
    def inv(x,y):
        x/=S;y/=S;r=math.hypot(x,y)
        if r<1e-9:return m['c']
        c=2*math.asin(r/2/KM);y=-y
        return m['c'][0]+math.degrees(math.atan2(x*math.sin(c),r*math.cos(F0)*math.cos(c)-y*math.sin(F0)*math.sin(c))),math.degrees(math.asin(math.cos(c)*math.sin(F0)+y*math.sin(c)*math.cos(F0)/r))
    A=Polygon(m['area']);b=A.bounds;lim=box(max(-179.9,b[0]-14),max(-60,b[1]-12),min(179.9,b[2]+14),min(80,b[3]+10))
    lk=unary_union([g for g,p in LAKE if g.intersects(lim) and g.area*math.cos(math.radians(g.centroid.y))*12300>6500])
    P=lambda g:transform(proj,g.segmentize(.3)).buffer(0)
    LP=P(unary_union([g.intersection(lim) for g in LAND if g.intersects(lim)]).difference(lk));AP=P(A);lp=prep(LP)
    des=prep(P(unary_union([g.intersection(lim) for g in DES if g.intersects(lim)] or [Point(0,89).buffer(.01)])))
    minx,miny,maxx,maxy=AP.bounds;cells=[];at={};pa=prep(AP)
    for r in range(int(miny//(R*1.5))-1,int(maxy//(R*1.5))+2):
        for q in range(int(minx//SIZE)-2,int(maxx//SIZE)+2):
            x,y=(q+(.5 if r%2 else 0))*SIZE,r*R*1.5
            if not pa.contains(Point(x,y)):continue
            h=Polygon([(x+R*math.sin(math.pi/3*k),y-R*math.cos(math.pi/3*k)) for k in range(6)])
            if not lp.intersects(h) or h.intersection(LP).area/h.area<.4:continue
            lo,la=inv(x,y);z,s=elev(lo,la);at[(q,r)]=len(cells);cells.append(dict(q=q,r=r,x=x,y=y,lo=lo,la=la,z=z,s=s))
    n=len(cells);v=sorted([c['s']*(.45+min(1,max(0,c['z'])/2600)) for c in cells]);hi=max(v[int(n*(1-m.get('mt',.075)))],1100);mid=max(v[int(n*.74)],330)
    for c in cells:
        k=c['s']*(.45+min(1,max(0,c['z'])/2600));c['t']=2 if k>=hi else 1 if k>=mid else 0
        if c['t']==0: c['t']=4 if des.contains(Point(c['x'],c['y'])) else 3 if m['forest'](c['lo']+wob(c['x'],c['y'],0),c['la']+wob(c['x'],c['y'],3)) else 0
    def nb(q,r): o=1 if r%2 else 0;return [(q+1,r),(q+o,r+1),(q-1+o,r+1),(q-1,r),(q-1+o,r-1),(q+o,r-1)]
    N=[[at[k] for k in nb(c['q'],c['r']) if k in at] for c in cells]
    # 혼자 떨어진 산은 언덕으로, 섬에서 산이 너무 많으면 덜어낸다
    for i,c in enumerate(cells):
        if c['t']==2 and sum(cells[j]['t']==2 for j in N[i])==0:c['t']=1
    def comps(link):
        seen=[-1]*n;l=[]
        for i in range(n):
            if seen[i]>=0 or cells[i]['t']==2:continue
            seen[i]=len(l);g=[i]
            for u in g:
                for v in N[u]+link.get(u,[]):
                    if seen[v]<0 and cells[v]['t']!=2:seen[v]=len(l);g.append(v)
            l.append(g)
        return seen,l
    # 산에 갇힌 땅은 길을 튼다
    while True:
        seen,l=comps({});big=max(range(len(l)),key=lambda k:len(l[k]));opened=False
        best={}
        for i,c in enumerate(cells):
            if c['t']==2:
                k={seen[j] for j in N[i] if seen[j]>=0}
                if len(k)>1:
                    a=min(k,key=lambda q:len(l[q]))
                    if a not in best or c['s']<cells[best[a]]['s']:best[a]=i
        for a,i in best.items():cells[i]['t']=1;opened=True
        if not opened:break
    # 산이 여러 겹이면 제일 얇은 데를 뚫는다
    while True:
        seen,l=comps({});big=max(range(len(l)),key=lambda k:len(l[k]));cut=None
        for k,g in enumerate(l):
            if k==big:continue
            prev={i:-1 for i in g};q=list(g);end=-1;dep={i:0 for i in g}
            for u in q:
                if dep[u]>7:break
                for v in N[u]:
                    if v in prev:continue
                    if cells[v]['t']==2:prev[v]=u;dep[v]=dep[u]+1;q.append(v)
                    elif seen[v]!=k:end=u;break
                if end>=0:break
            if end>=0:cut=(prev,end);break
        if not cut:break
        prev,u=cut
        while u>=0 and cells[u]['t']==2:cells[u]['t']=1;u=prev[u]
    near=lambda p,g=None:min((i for i in (g or range(n)) if cells[i]['t']!=2),key=lambda i:(cells[i]['x']-f(*p)[0])**2+(cells[i]['y']-f(*p)[1])**2)
    link={};sea=set()
    def tie(a,b):
        if a==b or b in N[a]:return
        sea.add((min(a,b),max(a,b)));link.setdefault(a,[]).append(b);link.setdefault(b,[]).append(a)
    for a,b in m['st']:
        i,j=near(a),near(b)
        if math.dist((cells[i]['x'],cells[i]['y']),f(*a))<140 and math.dist((cells[j]['x'],cells[j]['y']),f(*b))<140:tie(i,j)
        else:print('  해협 못 놓음',a,b)
    while True:
        seen,l=comps(link);big=max(range(len(l)),key=lambda k:len(l[k]));todo=[]
        for k,g in enumerate(l):
            if k==big:continue
            d,a,b=min((math.dist((cells[i]['x'],cells[i]['y']),(cells[j]['x'],cells[j]['y'])),i,j) for i in g for j in l[big] if abs(cells[i]['x']-cells[j]['x'])<560 and abs(cells[i]['y']-cells[j]['y'])<560) if any(abs(cells[i]['x']-cells[j]['x'])<560 and abs(cells[i]['y']-cells[j]['y'])<560 for i in g[:1] for j in l[big]) or len(g)>1 and any(abs(cells[i]['x']-cells[j]['x'])<560 and abs(cells[i]['y']-cells[j]['y'])<560 for i in g for j in l[big]) else (9e9,0,0)
            if d<(500 if len(g)>=20 else 260 if len(g)>=3 else 0):todo.append((d,a,b))
        if not todo:break
        d,a,b=min(todo);tie(a,b)
    drop=[i for i in range(n) if cells[i]['t']!=2 and seen[i]!=big];ds=set(drop)
    for i in range(n):
        if cells[i]['t']==2 and all(j in ds or cells[j]['t']==2 for j in N[i]) and any(j in ds for j in N[i]):ds.add(i)
    # 도시: 큰 도시부터, 서로 두 칸 넘게
    CT=[]
    for p,(lo,la) in sorted(PL,key=lambda q:(-(q[0].get('POP_MAX') or 0))):
        if not A.contains(Point(lo,la)):continue
        k=(p.get('NAME_KO') or p.get('name_ko') or '').strip().removesuffix(' 시')
        if not k or not all('가'<=ch<='힣' or ch in ' ' for ch in k) or len(k)>8:continue
        X,Y=f(lo,la);CT.append((k,X,Y,p.get('POP_MAX') or 0,(p.get('FEATURECLA') or '').startswith('Admin-0 cap')))
    CT.sort(key=lambda q:-(q[3]*(4 if q[4] else 1)));pick=[]
    kc=[(cells[i]['x'],cells[i]['y'],i) for i in range(n) if i not in ds and cells[i]['t']!=2]
    for c in CT:
        if len(pick)>=165:break
        if any(math.dist(c[1:3],p[1:3])<105 or c[0]==p[0] for p in pick):continue
        if min(math.dist(c[1:3],q[:2]) for q in kc)>45:continue
        pick.append(c)
    # 도시가 드문 곳에도 이름이 있게
    for c in CT:
        if len(pick)>=190:break
        if any(math.dist(c[1:3],p[1:3])<330 for p in pick) or min(math.dist(c[1:3],q[:2]) for q in kc)>45 or any(c[0]==p[0] for p in pick):continue
        pick.append(c)
    ren={};out=[]
    for i,c in enumerate(cells):
        if i in ds:continue
        ren[i]=len(out);p=min(pick,key=lambda t:(t[1]-c['x'])**2+(t[2]-c['y'])**2)
        out.append([c['q'],c['r'],c['t'],p[0],0,['동','남동','남','남서','서','북서','북','북동'][round(math.degrees(math.atan2(c['y']-p[2],c['x']-p[1]))/45)%8]])
    used=set()
    for p in pick:
        i=min((q for q in kc if q[2] not in used),key=lambda q:math.dist(q[:2],p[1:3]))[2];used.add(i);out[ren[i]][3]=p[0];out[ren[i]][4]=1
    # 강
    riv=set();rp={};lines=[]
    for p,g in RIV:
        if not g.intersects(lim) or (p.get('scalerank') or 9)>m.get('rk',5):continue
        for h in (g.geoms if hasattr(g,'geoms') else [g]):
            q=transform(proj,h).intersection(AP)
            for l2 in (q.geoms if hasattr(q,'geoms') else [q]):
                if l2.geom_type=='LineString' and l2.length>90:lines.append(((p.get('scalerank') or 9),l2.simplify(14)))
    lines.sort(key=lambda q:(q[0],-q[1].length))
    for k,(rk,l2) in enumerate(lines):
        if len(riv)>560:break
        near2=[i for i in ren if l2.distance(Point(cells[i]['x'],cells[i]['y']))<SIZE]
        for i in near2:
            for j in N[i]:
                if j>i and j in ren and l2.crosses(LineString([(cells[i]['x'],cells[i]['y']),(cells[j]['x'],cells[j]['y'])])):riv.add((i,j))
        rp[str(k)]=[[int(a),int(b)] for a,b in l2.segmentize(60).coords]
    def path(g):
        s=''
        for p in (g.geoms if hasattr(g,'geoms') else [g]):
            if p.area>=2500:s+='M'+'L'.join(f'{int(x)} {int(y)}' for x,y in list(p.exterior.coords)[:-1])+'Z'
        return s
    qs=[o[0] for o in out];rs=[o[1] for o in out];q0,q1,g0,g1=min(qs)-9,max(qs)+9,min(rs)-9,max(rs)+9
    if g0%2:g0-=1
    ins=prep(AP.buffer(150));dry=prep(LP.buffer(-20));kept={(o[0],o[1]) for o in out};kind=''
    for r in range(g0,g1+1):
        for q in range(q0,q1+1):
            p=Point((q+(.5 if r%2 else 0))*SIZE,r*R*1.5);kind+='1' if (q,r) in kept else '0' if ins.contains(p) and not dry.contains(p) else '2'
    d=dict(grid=[q0,g0,q1-q0+1,g1-g0+1],kind=kind,size=SIZE,cells=out,river=[[ren[a],ren[b]] for a,b in sorted(riv)],sea=[[ren[a],ren[b]] for a,b in sorted(sea) if a in ren and b in ren],rivers=rp,bg='')
    fn=f'/home/claude/hex/web/maps/{id}.json';os.makedirs(os.path.dirname(fn),exist_ok=True);json.dump(d,open(fn,'w'),ensure_ascii=False,separators=(',',':'))
    k=[sum(o[2]==t for o in out) for t in range(5)]
    print(m['ko'],'칸',len(out),'지날 수 있는',len(out)-k[2],'지형',[round(v/len(out),2) for v in k],'도시',len(pick),'강변',len(d['river']),'해협',len(d['sea']),'버림',len(ds),os.path.getsize(fn),'격자',d['grid'][2:],flush=True)
    draw(id,d)
def draw(id,d):
    from PIL import Image,ImageDraw,ImageFont
    k=.19;q0,g0,C,H=d['grid'];X=lambda q,r:((q-q0+(.5 if r%2 else 0))*SIZE*k,(r-g0)*R*1.5*k);im=Image.new('RGB',(int(C*SIZE*k)+20,int(H*R*1.5*k)+20),'#e6d6ae');g=ImageDraw.Draw(im);P=[]
    hexa=lambda x,y,c:g.polygon([(x+R*k*math.sin(math.pi/3*a),y-R*k*math.cos(math.pi/3*a)) for a in range(6)],fill=c)
    for i,c in enumerate(d['kind']):
        if c=='0':hexa(*X(i%C+q0,i//C+g0),'#2f6d92')
    for q,r,t,*_ in d['cells']:P.append(X(q,r));hexa(*P[-1],['#9cc06a','#b79a62','#7a7a80','#3f7d45','#e2c77d'][t])
    for a,b in d['sea']:g.line([P[a],P[b]],fill='white',width=2)
    for a,b in d['river']:x=(P[a][0]+P[b][0])/2;y=(P[a][1]+P[b][1])/2;g.ellipse([x-1.5,y-1.5,x+1.5,y+1.5],fill='#1d64c8')
    try:ft=ImageFont.truetype(FONT,11)
    except Exception:ft=None
    for c,p in zip(d['cells'],P):
        if c[4]:g.ellipse([p[0]-2,p[1]-2,p[0]+2,p[1]+2],fill='red');ft and g.text((p[0]+3,p[1]-7),c[3],font=ft,fill='black')
    im.save(f'{id}.png')
import subprocess
FONT=next((l for l in subprocess.run("fc-list :lang=ko file | sed 's/: *$//'",shell=True,capture_output=True,text=True).stdout.split('\n') if l),'').rstrip(':')
if __name__=='__main__':
    for i in sys.argv[1:] or M:build(i)

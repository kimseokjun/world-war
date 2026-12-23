# 세계 맵: 나라를 기본으로, 큰 나라는 나누고 작은 나라는 묶어 구역을 만든다
import json,math,sys
from collections import defaultdict
from shapely.geometry import shape,box,mapping,MultiPolygon,Polygon
from shapely.ops import unary_union
from shapely import make_valid
P,F,M='plain','forest','mountain'
feats=json.load(open('data/a1.json'))['features']; C=defaultdict(list)
for f in feats:
    if f['geometry']: p=f['properties']; g=make_valid(shape(f['geometry'])); q=g.representative_point(); C[p['adm0_a3']].append((p['iso_3166_2'] or '',g,q.x%360 if p['adm0_a3']=='RUS' else q.x,q.y))
def near(a,seeds):   # 나라 a의 행정구역을 가장 가까운 씨앗에 나눠 준다
    out=[[] for _ in seeds]
    for iso,g,x,y in C[a]:
        d=[((x-sx)*math.cos(math.radians((y+sy)/2)))**2+(y-sy)**2 for sx,sy in seeds]; out[d.index(min(d))].append(g)
    return out
def iso(a,codes): s=codes.split(); return [g for i,g,_,_ in C[a] if i.split('-',1)[-1] in s]
R=[]
def add(id,name,ter,pop,gs): R.append([id,name,ter,pop,gs])
def one(id,name,ter,pop,codes,clip=None):
    gs=[g for a in codes.split() for _,g,_,_ in C[a]]
    if clip: gs=[g.intersection(box(*clip)) for g in gs]
    add(id,name,ter,pop,gs)
def split(a,l,skip=()):
    use=[t for t in l]; parts=near(a,[t[4] for t in use])
    for t,gs in zip(use,parts): add(*t[:4],gs)
def drop(a,f): C[a]=[t for t in C[a] if not f(t)]
drop('USA',lambda t:t[0]=='US-HI'); drop('FRA',lambda t:not(-6<t[2]<10 and t[3]>41)); GUF=[]
drop('ESP',lambda t:t[3]<35.5); drop('PRT',lambda t:t[2]<-10); drop('NOR',lambda t:t[3]>72); drop('ECU',lambda t:t[2]<-85); drop('CHL',lambda t:t[2]<-78)
crimea=[t for a in('RUS','UKR') for t in C[a] if t[0] in('UA-43','UA-40')]; drop('RUS',lambda t:t[0] in('UA-43','UA-40')); drop('UKR',lambda t:t[0] in('UA-43','UA-40')); C['UKR']+=crimea
# 동북아
add('kr_c','한국 중부',P,16,iso('KOR','11 28 41 42 43 44 30 50')); add('kr_s','한국 남부',F,12,iso('KOR','45 46 29 47 27 48 26 31 49')); one('kp','북한',M,8,'PRK')
split('JPN',[('jp_n','일본 북부',F,8,(141.5,41.5)),('jp_c','일본 중부',P,15,(138.8,36)),('jp_w','일본 서부',F,12,(133,33.6))])
one('twn','타이완',M,10,'TWN'); one('mng','몽골',P,4,'MNG')
C['CHN']+=C['HKG']+C['MAC']
for id,nm,t,p,c in [('cn_ne','둥베이',P,11,'HL JL LN'),('cn_n','화북',P,15,'BJ TJ HE SX SD HA NM'),('cn_e','화동',P,16,'SH JS ZJ AH JX FJ'),('cn_s','화남',F,14,'GD GX HI HN HB'),('cn_sw','시난',M,12,'SC CQ GZ YN'),('cn_xz','시짱',M,3,'XZ QH'),('cn_nw','시베이',M,7,'GS SN NX XJ')]: add(id,nm,t,p,iso('CHN',c)+([g for _,g,_,_ in C['HKG']+C['MAC']] if id=='cn_s' else []))
split('RUS',[('ru_nw','러시아 서북부',F,7,(35,64)),('ru_c','모스크바',P,14,(38,55)),('ru_s','러시아 남부',P,9,(43,47)),('ru_v','볼가',P,10,(50,55.5)),('ru_u','우랄',M,7,(61,58)),('ru_ws','서시베리아',F,5,(76,60)),('ru_kr','크라스노야르스크',F,4,(93,63)),('ru_ba','바이칼',M,5,(108,55)),('ru_ya','야쿠티야',F,3,(129,65)),('ru_fe','러시아 극동',F,6,(134,49)),('ru_ch','캄차카',M,3,(162,62))])
split('KAZ',[('kz_w','카자흐 서부',P,4,(56,48.5)),('kz_e','카자흐 동부',P,6,(73,48.5))]); one('uz','우즈베키스탄',P,7,'UZB'); one('tm','투르크메니스탄',P,4,'TKM'); one('kgtj','키르기스·타지크',M,5,'KGZ TJK')
# 남아시아
split('IND',[('in_n','인도 북부',P,16,(78,28.5)),('in_w','인도 서부',P,13,(73.5,21.5)),('in_e','인도 동부',F,14,(87,24)),('in_s','인도 남부',F,13,(78,13.5))]); one('pk','파키스탄',P,12,'PAK'); one('af','아프가니스탄',M,6,'AFG'); one('np','네팔·부탄',M,6,'NPL BTN'); one('bd','방글라데시',P,13,'BGD'); one('lk','스리랑카',F,6,'LKA')
# 동남아
one('mm','미얀마',F,8,'MMR'); one('th','태국',P,10,'THA'); one('la','라오스',M,4,'LAO'); one('kh','캄보디아',F,5,'KHM'); one('vn','베트남',F,11,'VNM'); one('ph','필리핀',F,11,'PHL')
one('my','말레이반도',F,8,'MYS SGP',(99,0,104.8,8)); one('bo','보르네오',F,6,'MYS IDN BRN',(108.4,-4.9,119.3,7.6)); one('su','수마트라',F,8,'IDN',(94,-6.2,106.05,6)); one('jv','자바',P,14,'IDN TLS',(105.1,-11.2,127.4,-5.7)); one('sl','술라웨시',F,5,'IDN',(118.7,-5.69,129.6,4.6)); one('pw','서뉴기니',F,3,'IDN',(129.7,-9.5,141.2,1)); one('pg','파푸아뉴기니',F,4,'PNG')
# 서아시아
split('IRN',[('ir_w','이란 서부',M,9,(49.5,34)),('ir_e','이란 동부',M,6,(58,32))]); one('iq','이라크',P,8,'IRQ'); one('sy','시리아',P,6,'SYR'); split('TUR',[('tr_w','튀르키예 서부',P,11,(30,39.3)),('tr_e','튀르키예 동부',M,8,(39.5,39))]); one('lv','레반트',P,8,'ISR PSX LBN JOR CYP CYN')
split('SAU',[('sa_w','사우디 서부',P,7,(40.5,24)),('sa_e','사우디 동부',P,7,(48.5,23.5))]); one('ye','예멘',M,6,'YEM'); one('om','오만',P,4,'OMN'); one('gu','걸프',P,8,'ARE QAT BHR KWT'); one('ca','캅카스',M,7,'GEO ARM AZE')
# 유럽
for a in ['is 아이슬란드 M 3 ISL','no 노르웨이 M 6 NOR','se 스웨덴 F 7 SWE','fi 핀란드 F 6 FIN ALD','dk 덴마크 P 6 DNK','gb 영국 P 14 GBR IMN','ie 아일랜드 P 6 IRL','fr 프랑스 P 14 FRA','es 스페인 P 11 ESP','pt 포르투갈 P 6 PRT','bnl 베네룩스 P 10 BEL NLD LUX','de 독일 P 15 DEU','al 알프스 M 8 CHE AUT LIE','it 이탈리아 F 12 ITA','pl 폴란드 P 10 POL','cz 체코·슬로바키아 F 7 CZE SVK','hu 헝가리 P 6 HUN','ro 루마니아 P 7 ROU MDA','bg 불가리아 M 5 BGR','gr 그리스 M 7 GRC','bs 발칸 남부 M 6 SRB KOS MNE MKD ALB','bw 발칸 서부 M 6 HRV SVN BIH','ua 우크라이나 P 11 UKR','by 벨라루스 F 6 BLR','ee 발트 3국 F 5 EST LVA LTU']:
    t=a.split(); k=next(i for i,x in enumerate(t) if x in 'PFM' and i>0); one(t[0],' '.join(t[1:k]),dict(P=P,F=F,M=M)[t[k]],int(t[k+1]),' '.join(t[k+2:]))
# 아프리카
split('DZA',[('dz_n','알제리 북부',P,8,(3,35)),('dz_s','알제리 남부',P,3,(3,26))]); split('COD',[('cd_w','콩고 서부',F,8,(19.5,-1.5)),('cd_e','콩고 동부',F,7,(26.5,-5))])
for a in ['ma 모로코 M 8 MAR','eh 서사하라 P 2 SAH','tn 튀니지 P 5 TUN','ly 리비아 P 5 LBY','eg 이집트 P 13 EGY','mr 모리타니 P 3 MRT','ml 말리 P 5 MLI','ne 니제르 P 4 NER','td 차드 P 4 TCD','sd 수단 P 7 SDN','ss 남수단 F 4 SDS','er 에리트레아 M 4 ERI DJI','et 에티오피아 M 11 ETH','so 소말리아 P 4 SOM SOL','sn 세네갈 P 6 SEN GMB GNB','gn 기니 F 6 GIN SLE LBR','ci 코트디부아르 F 7 CIV','gh 가나·베냉 F 9 GHA TGO BEN','bf 부르키나파소 P 5 BFA','ng 나이지리아 P 15 NGA','cm 카메룬 F 7 CMR','cf 중앙아프리카 F 3 CAF','ga 가봉·콩고 F 5 GAB GNQ COG','ug 우간다 F 9 UGA RWA BDI','ke 케냐 P 9 KEN','tz 탄자니아 P 9 TZA','ao 앙골라 P 7 AGO','zm 잠비아 F 5 ZMB','mz 모잠비크 F 8 MOZ MWI','zw 짐바브웨 P 5 ZWE','bwa 보츠와나 P 3 BWA','na 나미비아 P 3 NAM','za 남아프리카 P 11 ZAF LSO SWZ','mg 마다가스카르 F 6 MDG']:
    t=a.split(); k=next(i for i,x in enumerate(t) if x in 'PFM' and i>0); one(t[0],' '.join(t[1:k]),dict(P=P,F=F,M=M)[t[k]],int(t[k+1]),' '.join(t[k+2:]))
# 아메리카
one('gl','그린란드',M,2,'GRL')
for id,nm,t,p,c in [('ca_bc','브리티시컬럼비아',M,6,'BC'),('ca_pr','캐나다 프레리',P,7,'AB SK MB'),('ca_on','온타리오',F,10,'ON'),('ca_qc','퀘벡',F,8,'QC'),('ca_at','캐나다 대서양',F,4,'NL NB NS PE'),('ca_yk','유콘·노스웨스트',M,2,'YT NT'),('ca_nu','누나부트',P,2,'NU')]: add(id,nm,t,p,iso('CAN',c))
for id,nm,t,p,c in [('us_ak','알래스카',M,3,'AK'),('us_nw','미국 북서부',M,7,'WA OR ID MT WY'),('us_sw','캘리포니아',P,14,'CA NV AZ UT'),('us_mt','미국 중부',P,8,'CO NM KS NE ND SD'),('us_tx','텍사스',P,12,'TX OK AR LA'),('us_mw','미국 중서부',P,13,'MN IA MO WI IL IN MI OH'),('us_se','미국 남동부',F,13,'MS AL GA FL SC NC TN KY VA WV'),('us_ne','미국 북동부',P,15,'NY PA NJ CT RI MA VT NH ME MD DE DC')]: add(id,nm,t,p,iso('USA',c))
split('MEX',[('mx_n','멕시코 북부',M,8,(-105,27)),('mx_s','멕시코 남부',M,12,(-97,18.5))]); one('gt','과테말라·온두라스',F,7,'GTM BLZ HND SLV'); one('pa','중미 남부',F,6,'NIC CRI PAN'); one('cu','쿠바',P,6,'CUB'); one('do','히스파니올라',M,6,'HTI DOM')
one('co','콜롬비아',F,9,'COL'); one('ve','베네수엘라',P,8,'VEN'); one('gy','기아나',F,3,'GUY SUR'); one('ec','에콰도르',M,6,'ECU'); one('pe','페루',M,8,'PER')
f0=[make_valid(shape(f['geometry'])) for f in feats if f['geometry'] and (f['properties']['iso_3166_2'] or '').startswith('GF') or f['properties']['adm0_a3']=='GUF']; R[-3][4]+=f0
for id,nm,t,p,c in [('br_n','아마존',F,4,'AM RR AC RO'),('br_pa','파라',F,5,'PA AP TO MA'),('br_ne','브라질 북동부',P,10,'PI CE RN PB PE AL SE BA'),('br_w','마투그로수',P,6,'MT MS GO DF'),('br_se','브라질 남동부',F,15,'MG ES RJ SP'),('br_s','브라질 남부',P,9,'PR SC RS')]: add(id,nm,t,p,iso('BRA',c))
one('bol','볼리비아',M,5,'BOL'); one('py','파라과이',P,5,'PRY'); one('uy','우루과이',P,4,'URY'); split('CHL',[('cl_n','칠레 북부',M,7,(-70.5,-29)),('cl_s','칠레 남부',M,4,(-73,-45))]); split('ARG',[('ar_n','아르헨티나 북부',F,7,(-63.5,-27)),('ar_c','팜파스',P,12,(-62.5,-35)),('ar_s','파타고니아',M,3,(-69,-45))])
# 오세아니아
for id,nm,t,p,c in [('au_wa','호주 서부',P,5,'WA'),('au_nt','호주 북부',P,3,'NT'),('au_sa','호주 남부',P,5,'SA'),('au_ql','퀸즐랜드',F,7,'QLD'),('au_se','호주 남동부',F,12,'NSW VIC ACT TAS')]: add(id,nm,t,p,iso('AUS',c))
drop('NZL',lambda t:not(166<t[2]<179 and -48<t[3]<-34)); one('nz','뉴질랜드',M,6,'NZL')
S=680; SEAM=-169.5
lonfix=lambda x:x+360 if x<SEAM else x
def merc(x,y): return (S*math.radians(x),-S*math.log(math.tan(math.pi/4+math.radians(y)/2)))
def polys(g): return [g] if g.geom_type=='Polygon' else [q for x in getattr(g,'geoms',[]) for q in polys(x)]
def area(p):
    a=0;c=list(p.exterior.coords)
    for (x1,y1),(x2,y2) in zip(c,c[1:]): a+=math.radians(x2-x1)*(2+math.sin(math.radians(y1))+math.sin(math.radians(y2)))
    return abs(a/2)*S*S
from shapely.affinity import translate
out=[];used=[]
for id,nm,ter,pop,gs in R:
    if not gs: print('빈 구역',id); continue
    ps=[]
    for g in polys(unary_union([g.buffer(1e-6) for g in gs])):   # 날짜변경선을 넘는 조각은 동쪽으로 이어 붙인다
        ps.append(translate(g,360) if g.representative_point().x<SEAM else g)
    g=unary_union([p.buffer(2e-3) for p in ps]); ps=polys(g); mx=max(area(p) for p in ps); keep=[p for p in ps if area(p)>max(4,mx*.012) or area(p)==mx]
    used.append(MultiPolygon(keep)); out.append(dict(type='Feature',properties=dict(id=id,name=nm,terrain=ter,pop=pop),geometry=mapping(MultiPolygon(keep))))
for f in out:   # 경위도에서 메르카토르로
    tr=lambda r:[merc(x,max(-84,min(83.7,y))) for x,y in Polygon(r).exterior.segmentize(1.5).coords]
    f['geometry']['coordinates']=[[tr(r) for r in p] for p in f['geometry']['coordinates']]
json.dump(dict(type='FeatureCollection',features=out),open('data/earth_r.json','w')); print('구역',len(out))
# 배경: 남극과 구역에 안 들어간 섬
U=unary_union([make_valid(g) for g in used]).buffer(.25); U=unary_union([U,translate(U,-360)])
land=unary_union([make_valid(shape(f['geometry'])) for f in json.load(open('data/land50.json'))['features']]).difference(U).simplify(.12); bg=[]
for p in polys(land):
    if p.area<.35: continue
    f=lambda c:[round(v,2) for q in list(c)[:-1] for v in q]; bg.append([f(p.exterior.coords)]+[f(i.coords) for i in p.interiors if Polygon(i).area>.3])
json.dump(bg,open('web/earth_bg.json','w'),separators=(',',':')); print('배경 조각',len(bg))

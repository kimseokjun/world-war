# 세계 맵의 판 설정: 나라 수, 승리 조건, 지역 묶음
import json
A='''동북아시아: kr_c kr_s kp jp_n jp_c jp_w twn
중국 동부: cn_ne cn_n cn_e cn_s
중국 서부·몽골: cn_sw cn_xz cn_nw mng
시베리아: ru_ws ru_kr ru_ba ru_ya ru_fe ru_ch
러시아: ru_nw ru_c ru_s ru_v ru_u
중앙아시아: kz_w kz_e uz tm kgtj af
남아시아: in_n in_w in_e in_s pk np bd lk
인도차이나: mm th la kh vn
동남아 섬: ph my bo su jv sl pw pg
서아시아: ir_w ir_e iq sy lv
소아시아·캅카스: tr_w tr_e ca
아라비아: sa_w sa_e ye om gu
서유럽: gb ie fr bnl
중부 유럽: de al pl cz hu
남유럽: es pt it gr
발칸: bs bw ro bg
북유럽: is no se fi dk
동유럽: ua by ee
북아프리카: ma eh tn ly eg dz_n dz_s
서아프리카: mr ml sn gn ci gh bf ng ne
중앙아프리카: td cm cf ga cd_w cd_e ao
동아프리카: sd ss er et so ug ke tz
남아프리카: zm mz zw bwa na za mg
캐나다: ca_bc ca_pr ca_on ca_qc ca_at ca_yk ca_nu gl
미국 서부: us_ak us_nw us_sw us_mt us_tx
미국 동부: us_mw us_se us_ne
중앙아메리카: mx_n mx_s gt pa cu do
남미 북부: co ve gy ec pe
브라질: br_n br_pa br_ne br_w br_se br_s
남미 남부: bol py uy cl_n cl_s ar_n ar_c ar_s
오세아니아: au_wa au_nt au_sa au_ql au_se nz'''
m=json.load(open('web/earth.json')); a=[l.split(': ') for l in A.split('\n')]; ids=[r['id'] for r in m['regions']]; got=[x for _,l in a for x in l.split()]
assert len(got)==len(set(got)); print('빠짐',set(ids)-set(got),'없는 이름',set(got)-set(ids),len(a),'지역')
m=dict(id='earth',rad=m['rad'],nations=12,minors=8,win=.35,ai=[.24,.33,.8],areas=a,**{k:m[k] for k in('box','regions','edges','land','sea')})
json.dump(m,open('web/earth.json','w'),ensure_ascii=False,separators=(',',':'))

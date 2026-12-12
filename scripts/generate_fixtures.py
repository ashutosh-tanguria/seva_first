"""Generate reproducible invented datasets, not reconstruction of actual pilot or old prototype."""
import json,random,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'oracle'))
from engine import CAPABILITIES, analyze, optimize, validate
AS_OF='2026-12-12T00:00:00Z'; VERIFIED='2026-12-03T00:00:00Z'; OLD='2026-10-01T00:00:00Z'
def record(s='available',when=VERIFIED): return {'state':s,'verified_at':None if s=='unknown' else when,'source':None if s=='unknown' else 'SYNTHETIC_FIXTURE'}
def facility(fid,node,asv='available',vent='unavailable',renal='unknown',others='available',stale_renal=False):
    caps={k:record(others) for k in CAPABILITIES};caps.update(antivenom=record(asv),ventilation=record(vent),dialysis=record(renal,OLD if stale_renal else VERIFIED),ambulance=record('unknown'))
    return {'id':fid,'name':f'Demo Hospital {fid}','node':node,'type':'PHC' if fid.startswith('P') else 'Hospital','contact':None,'capabilities':caps}
def village(vid,node,pop,priority=False):return {'id':vid,'name':f'Demo Village {vid}','node':node,'population':pop,'priority_group':priority}
def data(id,nodes,edges,villages,facilities,candidates=None,scenarios=None):return {'schema_version':1,'dataset_id':id,'mode':'synthetic','coordinate_system':'schematic_xy','as_of':AS_OF,'description':'Invented topology, people, capability records and costs. Not a real location or clinical directory.','freshness_days':{k:30 for k in CAPABILITIES},'nodes':[{'id':i,'x':x,'y':y} for i,x,y in nodes],'edges':edges,'villages':villages,'facilities':facilities,'candidates':candidates or [],'scenarios':scenarios or []}
def edge(a,b,m,group=''):return {'id':f'{a}--{b}','from':a,'to':b,'seconds':m*60,'risk_group':group}
def both(a,b,m,group=''):return [edge(a,b,m,group),edge(b,a,m,group)]
def candidate(id,facility,cost):return {'id':id,'facility_id':facility,'cost_units':cost,'feasible':True,'upgrades':['antivenom']}
def save(d):validate(d);(ROOT/'fixtures'/f"{d['dataset_id']}.json").write_text(json.dumps(d,indent=2)+'\n')
# Slides 1, 4, 5, 7. One village, actual graph path times 15/35/65. B/C share a bridge.
nodes=[('v',8,50),('j',27,50),('a',36,12),('west',44,50),('east',57,50),('b',88,22),('c',90,80)]
edges=both('v','j',5)+both('j','a',10)+both('j','west',5)+both('west','east',5,'bridge-east')+both('east','b',20)+both('east','c',50)
d=data('hero-routing',nodes,edges,[village('V01','v',2140,True)],[facility('A','a','unknown','unknown','unknown','unknown'),facility('B','b'),facility('C','c','available','available','available',stale_renal=True)],scenarios=[{'id':'bridge-closed','closed_risk_groups':['bridge-east']},{'id':'b-stockout','failed_capabilities':{'B':['antivenom']}}]);save(d)
# Slide 6 stockout: stylized directed approaches to F1, no reverse edge from F1;
# V3 only reaches F1. This ensures true no qualifying alternative after F1 stockout.
nodes=[('v1',10,55),('v2',25,85),('v3',15,10),('v4',88,42),('v5',90,85),('v6',58,8),('j',38,55),('f1',27,25),('f2',76,65)]
edges=both('v1','j',8)+both('v2','j',12)+[edge('j','f1',10),edge('v3','f1',12)]+both('j','f2',32,'shared-road')+both('v4','f2',10)+both('v5','f2',14)+both('v6','f2',45)
d=data('stockout-six',nodes,edges,[village('V'+str(i),'v'+str(i),p,i==3) for i,p in enumerate([1800,2300,900,1700,1200,1500],1)],[facility('F1','f1'),facility('F2','f2')],scenarios=[{'id':'f1-stockout','failed_capabilities':{'F1':['antivenom']}},{'id':'shared-road-closed','closed_risk_groups':['shared-road']}]);save(d)
# Slide 6 optimization: direct directed approaches avoid unintended catchment via another facility.
pops=[5000,4000,3000,2000,1000]; nodes=[(f'v{i}',10+i*14,75) for i in range(1,6)]+[('a',35,20),('b',70,20),('c',12,20)]
coverage={'a':[1,2],'b':[2,3,4],'c':[1,5]};edges=[edge(f'v{i}',f,15) for f,vs in coverage.items() for i in vs]
d=data('optimization-five',nodes,edges,[village('V'+str(i),'v'+str(i),p,i==5) for i,p in enumerate(pops,1)],[facility('P'+f.upper(),f,'unavailable') for f in coverage],[candidate(f.upper(),'P'+f.upper(),1) for f in coverage],[{'id':'candidate-b-stockout','failed_capabilities':{'PB':['antivenom']}}]);save(d)
# Independent larger synthetic atlas: 9x5 road graph, two river bridges, 45 villages, 7 facilities.
# Visual and numerical results are NEW and deliberately not forced to equal historic PoC metrics.
rng=random.Random(1500);nodes=[(f'n{x}_{y}',10+x*10,10+y*18) for y in range(5) for x in range(9)];edges=[]
for y in range(5):
    for x in range(9):
        n=f'n{x}_{y}'
        if x<8 and (x!=3 or y in (1,3)):
            group=f'bridge-{y}' if x==3 else ('lowland' if y>=3 else 'local-road');edges+=both(n,f'n{x+1}_{y}',rng.choice([9,13,17,21]),group)
        if y<4:edges+=both(n,f'n{x}_{y+1}',rng.choice([12,16,20]),'lowland' if y>=3 else 'local-road')
villages=[village(f'V{i:02}',n,rng.randint(700,5400),x<=10 or x>=90) for i,(n,x,y) in enumerate(nodes,1)]
facilities=[facility('F1','n1_1','available','unavailable'),facility('F2','n5_1','available','available','available'),facility('F3','n7_3','available','available','available',stale_renal=True),facility('F4','n1_4','available','unavailable'),facility('P1','n3_0','unavailable'),facility('P2','n6_4','unavailable'),facility('P3','n8_0','unknown')]
facilities[-1]['capabilities']['antivenom']=record('available',OLD)
d=data('atlas-45',nodes,edges,villages,facilities,[candidate('U1','P1',2),candidate('U2','P2',3),candidate('U3','P3',4)],[{'id':'f2-stockout','failed_capabilities':{'F2':['antivenom']}},{'id':'f3-ventilator-failure','failed_capabilities':{'F3':['ventilation']}},{'id':'both-bridges-closed','closed_risk_groups':['bridge-1','bridge-3']},{'id':'lowland-delay','speed_factors':{'lowland':180}},{'id':'f2-power-failure','failed_capabilities':{'F2':['power']}}]);save(d)
# Reference outputs produced by the oracle, not copied from the slides.
expected={}
for p in [ROOT/'fixtures'/f'{name}.json' for name in ('atlas-45','hero-routing','optimization-five','stockout-six')]:
    d=json.loads(p.read_text()); runs={}
    for tier,t in [('asv',30),('advanced',60),('renal',60)]:
        for s in [{'id':'baseline'}]+d['scenarios']:
            key=f'{tier}-{t}-{s["id"]}';a=analyze(d,tier,t,s)
            runs[key]={'confirmed_population':a['confirmed_population'],'potential_population':a['potential_population'],'total_population':a['total_population'],'counts_by_status':a['counts_by_status'],'villages':{r['village_id']:{'status':r['status'],'reason':r['reason'],'nearest_confirmed':r['nearest_confirmed'],'nearest_potential':r['nearest_potential']} for r in a['rows']}}
    if d['candidates']:
        runs['optimize-two']=optimize(d,k=2)
        runs['robust-two']=optimize(d,k=2,scenarios=[{'id':'baseline'}]+d['scenarios'],robust=True)
    expected[d['dataset_id']]=runs
(ROOT/'fixtures'/'expected-results.json').write_text(json.dumps(expected,indent=2)+'\n')
print('Generated 4 datasets and expected-results.json')

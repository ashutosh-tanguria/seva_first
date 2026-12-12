"""Executable, dependency-free planning oracle; synthetic demonstration only.
Not a medical routing or clinical eligibility system. See docs/03-ALGORITHMS.md.
"""
from __future__ import annotations
import argparse, copy, heapq, itertools, json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

CAPABILITIES = ('antivenom','ventilation','dialysis','trained_staff','emergency_24h','oxygen','airway_support','power','receiving','ambulance')
TIERS = {
 'asv': ('antivenom','trained_staff','emergency_24h','oxygen','airway_support','power','receiving'),
 'advanced': ('antivenom','trained_staff','emergency_24h','oxygen','airway_support','power','receiving','ventilation'),
 'renal': ('antivenom','trained_staff','emergency_24h','oxygen','airway_support','power','receiving','dialysis'),
}
STATES = ('available','unavailable','unknown','conflicting')
MAX_COMBINATIONS = 100000

def dt(s):
    if not isinstance(s,str): raise ValueError('timestamp must be string')
    t = datetime.fromisoformat(s.replace('Z','+00:00'))
    if t.tzinfo is None: raise ValueError('timestamp must include timezone')
    return t.astimezone(timezone.utc)

def unique(rows, name):
    if not isinstance(rows,list): raise ValueError(f'{name}: expected list')
    ids = [r['id'] for r in rows]
    if any(not isinstance(i,str) or not i for i in ids) or len(set(ids)) != len(ids):
        raise ValueError(f'{name}: missing or duplicate id')
    return {r['id']:r for r in rows}

def validate(d):
    if d.get('schema_version') != 1 or d.get('mode') != 'synthetic': raise ValueError('oracle accepts schema v1 synthetic snapshots only')
    if not isinstance(d.get('dataset_id'),str) or not d['dataset_id']: raise ValueError('dataset_id required')
    now = dt(d['as_of']); nodes = unique(d['nodes'],'nodes'); edges = unique(d['edges'],'edges')
    villages = unique(d['villages'],'villages'); facilities = unique(d['facilities'],'facilities')
    candidates = unique(d.get('candidates',[]),'candidates')
    if not nodes or not villages: raise ValueError('nodes and villages required')
    if d['coordinate_system'] != 'schematic_xy': raise ValueError('synthetic oracle expects schematic_xy')
    for n in nodes.values():
        for k in ('x','y'):
            if type(n[k]) not in (int,float) or not __import__('math').isfinite(n[k]): raise ValueError('invalid schematic coordinate')
    for e in edges.values():
        if e['from'] not in nodes or e['to'] not in nodes or e['from']==e['to']: raise ValueError('edge endpoint invalid')
        if type(e['seconds']) is not int or e['seconds'] <= 0: raise ValueError('edge seconds must be positive integer')
        if not isinstance(e.get('risk_group',''),str): raise ValueError('invalid risk group')
    for v in villages.values():
        if v['node'] not in nodes or type(v['population']) is not int or v['population']<0: raise ValueError('invalid village node/population')
        if not isinstance(v.get('priority_group',False),bool): raise ValueError('invalid priority group')
    if sum(v['population'] for v in villages.values()) <= 0: raise ValueError('positive total population required')
    for f in facilities.values():
        if f['node'] not in nodes: raise ValueError('invalid facility node')
        if f.get('contact') is not None: raise ValueError('synthetic fixtures must not contain dialable contacts')
        if set(f['capabilities']) != set(CAPABILITIES): raise ValueError('capabilities missing or unknown keys')
        for record in f['capabilities'].values():
            if record['state'] not in STATES: raise ValueError('invalid state')
            ts = record.get('verified_at')
            if ts is not None and dt(ts)>now: raise ValueError('future verification timestamp')
            if record['state'] in ('available','unavailable') and (not ts or not record.get('source')): raise ValueError('dated provenance required')
    seen=set()
    for c in candidates.values():
        if c['facility_id'] not in facilities or c['facility_id'] in seen: raise ValueError('one candidate per valid facility')
        seen.add(c['facility_id'])
        if type(c['cost_units']) is not int or c['cost_units']<0 or type(c['feasible']) is not bool: raise ValueError('invalid candidate')
        if not c['upgrades'] or any(k not in CAPABILITIES for k in c['upgrades']): raise ValueError('invalid upgrade')
    for k in CAPABILITIES:
        n=d['freshness_days'].get(k)
        if type(n) is not int or n<1: raise ValueError('freshness policy must cover all capabilities')
    return d

def effective(record, as_of, ttl):
    if record['state'] in ('unknown','conflicting'): return record['state']
    if not record.get('verified_at') or not record.get('source'): return 'unknown'
    age=(dt(as_of)-dt(record['verified_at'])).total_seconds()
    if age<0: raise ValueError('future record')
    if age>ttl*86400: return 'stale'
    return record['state']

def check_scenario(d, scenario):
    scenario=scenario or {}
    allowed={'id','closed_edges','closed_risk_groups','closed_facilities','failed_capabilities','speed_factors'}
    if set(scenario)-allowed: raise ValueError('unknown scenario field')
    edges={e['id'] for e in d['edges']}; facilities={f['id'] for f in d['facilities']}
    groups={e.get('risk_group') for e in d['edges'] if e.get('risk_group')}
    if set(scenario.get('closed_edges',[]))-edges or set(scenario.get('closed_facilities',[]))-facilities or set(scenario.get('closed_risk_groups',[]))-groups: raise ValueError('unknown scenario target')
    for f, caps in scenario.get('failed_capabilities',{}).items():
        if f not in facilities or set(caps)-set(CAPABILITIES): raise ValueError('unknown capability failure target')
    for group, factor in scenario.get('speed_factors',{}).items():
        if group not in groups or type(factor) is not int or not 100<=factor<=1000: raise ValueError('travel-time factor must be integer 100..1000 percent')
    return scenario

def build_graph(d,scenario):
    adj={n['id']:[] for n in d['nodes']}
    for e in d['edges']:
        if e['id'] in scenario.get('closed_edges',[]) or e.get('risk_group') in scenario.get('closed_risk_groups',[]): continue
        factor=scenario.get('speed_factors',{}).get(e.get('risk_group'),100)
        sec=(e['seconds']*factor+99)//100
        adj[e['from']].append((e['to'],sec,e['id']))
    for edges in adj.values(): edges.sort(key=lambda x:(x[0],x[2]))
    return adj

def dijkstra(adj, source):
    # Heap order uses complete edge-ID path for deterministic ties. Positive weights only.
    best={source:(0,())}; queue=[(0,(),source)]
    while queue:
        seconds, path, u=heapq.heappop(queue)
        if best.get(u)!=(seconds,path): continue
        for v,w,eid in adj[u]:
            candidate=(seconds+w,path+(eid,))
            if v not in best or candidate<best[v]:
                best[v]=candidate; heapq.heappush(queue,(candidate[0],candidate[1],v))
    return best

def facility_states(d, f, scenario, upgrades):
    state={k:effective(v,d['as_of'],d['freshness_days'][k]) for k,v in f['capabilities'].items()}
    # Proposed upgrades are overlays. Known scenario failures override them.
    for k in upgrades.get(f['id'],[]): state[k]='available'
    if f['id'] in scenario.get('closed_facilities',[]): return {k:'unavailable' for k in state}
    for k in scenario.get('failed_capabilities',{}).get(f['id'],[]): state[k]='unavailable'
    return state

def eligibility(states, tier):
    relevant=[states[k] for k in TIERS[tier]]
    if 'unavailable' in relevant: return 'ineligible'
    if all(s=='available' for s in relevant): return 'confirmed'
    return 'uncertain'

def analyze(d, tier='asv', threshold_min=30, scenario=None, selected=()):
    validate(d)
    if tier not in TIERS or type(threshold_min) is not int or not 1<=threshold_min<=240: raise ValueError('invalid tier or threshold')
    s=check_scenario(d,scenario); adj=build_graph(d,s); candidates={c['id']:c for c in d.get('candidates',[])}
    if len(set(selected))!=len(selected) or any(i not in candidates or not candidates[i]['feasible'] for i in selected): raise ValueError('invalid selected candidates')
    upgrades={candidates[i]['facility_id']:candidates[i]['upgrades'] for i in selected}
    fs={f['id']:facility_states(d,f,s,upgrades) for f in d['facilities']}
    elig={i:eligibility(st,tier) for i,st in fs.items()}
    threshold=threshold_min*60; rows=[]
    for v in sorted(d['villages'],key=lambda r:r['id']):
        distances=dijkstra(adj,v['node']); routes=[]
        for f in d['facilities']:
            if f['node'] in distances:
                seconds,edges=distances[f['node']]
                routes.append({'facility_id':f['id'],'seconds':seconds,'edge_ids':list(edges),'eligibility':elig[f['id']]})
        routes.sort(key=lambda r:(r['seconds'],r['facility_id']))
        confirmed=[r for r in routes if r['eligibility']=='confirmed']; possible=[r for r in routes if r['eligibility']!='ineligible']
        nearest=confirmed[0] if confirmed else None; optimistic=possible[0] if possible else None
        if nearest and nearest['seconds']<=threshold: status='confirmed_within'
        elif optimistic and optimistic['seconds']<=threshold: status='uncertain_within'
        elif not d['facilities']: status='no_facility_records'
        elif not routes: status='no_road_route'
        else: status='no_confirmed_within'
        reason=('confirmed_route_within_threshold' if status=='confirmed_within' else 'unverified_route_within_threshold' if status=='uncertain_within' else 'no_facility_records' if status=='no_facility_records' else 'no_reachable_facility_nodes' if status=='no_road_route' else 'confirmed_route_beyond_threshold' if nearest else 'no_reachable_confirmed_facility')
        rows.append({'reason':reason,'village_id':v['id'],'population':v['population'],'priority_group':v.get('priority_group',False),'status':status,'nearest_confirmed':nearest,'nearest_potential':optimistic,'confirmed_alternatives':confirmed[:3],'reachable_facilities':len(routes)})
    counts=Counter(); people=Counter()
    for r in rows: counts[r['status']]+=1;people[r['status']]+=r['population']
    total=sum(r['population'] for r in rows); covered=people['confirmed_within']; potential=covered+people['uncertain_within']; priority_total=sum(r['population'] for r in rows if r['priority_group']); priority_covered=sum(r['population'] for r in rows if r['priority_group'] and r['status']=='confirmed_within')
    return {'dataset_id':d['dataset_id'],'as_of':d['as_of'],'tier':tier,'threshold_minutes':threshold_min,'scenario_id':s.get('id','baseline'),'selected_candidates':sorted(selected),'total_population':total,'total_villages':len(rows),'confirmed_population':covered,'potential_population':potential,'population_without_confirmed_coverage':total-covered,'counts_by_status':dict(counts),'population_by_status':dict(people),'priority_population':priority_total,'priority_covered':priority_covered,'facility_effective_states':fs,'rows':rows}

def optimize(d,tier='asv',threshold_min=30,k=2,budget=None,scenarios=None,robust=False,min_priority_population=0):
    validate(d)
    if type(k) is not int or not 0<=k<=15: raise ValueError('k must be 0..15')
    if budget is not None and (type(budget) is not int or budget<0): raise ValueError('budget must be nonnegative integer cost units')
    if type(min_priority_population) is not int or min_priority_population<0: raise ValueError('invalid equity bound')
    candidates=sorted([c for c in d.get('candidates',[]) if c['feasible']],key=lambda c:c['id'])
    if len(candidates)>15: raise ValueError('exact demo cap: 15 feasible candidates; use bounded solver for larger sets')
    scenarios=scenarios or [{'id':'baseline'}]
    if len(scenarios)>12: raise ValueError('exact demo cap: 12 scenarios')
    if not robust and len(scenarios)!=1: raise ValueError('multiple scenarios require robust mode')
    # Precompute per-facility/candidate masks. Upgrades are one facility per candidate, independent.
    baseline=[]; masks=[]; village_population={v['id']:v['population'] for v in d['villages']}; priority={v['id'] for v in d['villages'] if v.get('priority_group',False)}
    for sc in scenarios:
        a=analyze(d,tier,threshold_min,sc); base={r['village_id'] for r in a['rows'] if r['status']=='confirmed_within'}; baseline.append(base); local={}
        for c in candidates:
            x=analyze(d,tier,threshold_min,sc,[c['id']]); local[c['id']]={r['village_id'] for r in x['rows'] if r['status']=='confirmed_within'}-base
        masks.append(local)
    pop=lambda ids:sum(village_population[i] for i in ids)
    best=None; evaluated=0; feasible=0
    for count in range(min(k,len(candidates))+1):
        for combo in itertools.combinations(candidates,count):
            evaluated+=1
            if evaluated>MAX_COMBINATIONS: raise ValueError('combination limit exceeded')
            ids=tuple(c['id'] for c in combo); cost=sum(c['cost_units'] for c in combo)
            if budget is not None and cost>budget: continue
            sets=[base.union(*(m[i] for i in ids)) for base,m in zip(baseline,masks)]
            if min(pop(x&priority) for x in sets)<min_priority_population: continue
            feasible+=1; coverage=[pop(x) for x in sets]; gain=[a-pop(b) for a,b in zip(coverage,baseline)]
            # robust: maximize worst-case total, then aggregate gain; normal: maximize gain. Ties prefer fewer units, fewer facilities, lex IDs.
            objective=(-min(coverage),-sum(gain),cost,len(ids),ids) if robust else (-gain[0],cost,len(ids),ids)
            if best is None or objective<best[0]: best=(objective,ids,cost,coverage,gain,sets)
    if best is None: return {'status':'infeasible','evaluated_combinations':evaluated,'feasible_combinations':0}
    _,ids,cost,coverage,gain,sets=best
    return {'status':'optimal','method':'exact_enumeration','robust':robust,'selected_candidates':list(ids),'cost_units':cost,'evaluated_combinations':evaluated,'feasible_combinations':feasible,'scenarios':[{'id':s.get('id','baseline'),'baseline_population':pop(b),'covered_population':c,'additional_population':g,'covered_villages':sorted(x)} for s,b,c,g,x in zip(scenarios,baseline,coverage,gain,sets)],'worst_case_population':min(coverage)}

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('dataset',type=Path); p.add_argument('--tier',choices=TIERS,default='asv'); p.add_argument('--threshold',type=int,default=30); p.add_argument('--scenario',default='baseline'); p.add_argument('--optimize',type=int); p.add_argument('--budget',type=int); p.add_argument('--robust',action='store_true'); p.add_argument('--min-priority-population',type=int,default=0); p.add_argument('--out',type=Path)
    a=p.parse_args(); d=json.loads(a.dataset.read_text()); scenarios=d.get('scenarios',[]); selected={'id':'baseline'} if a.scenario=='baseline' else next((s for s in scenarios if s['id']==a.scenario),None)
    if selected is None: p.error('unknown scenario')
    r=analyze(d,a.tier,a.threshold,selected) if a.optimize is None else optimize(d,a.tier,a.threshold,a.optimize,a.budget,([{'id':'baseline'}]+scenarios if a.robust else [selected]),a.robust,a.min_priority_population)
    result=json.dumps(r,indent=2,ensure_ascii=False)+'\n'
    if a.out: a.out.write_text(result)
    else: print(result,end='')
if __name__=='__main__': main()

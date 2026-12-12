import copy, json, unittest, sys
from pathlib import Path
R=Path(__file__).resolve().parents[1];sys.path.insert(0,str(R/'oracle'))
from engine import analyze,optimize,validate,dt,effective,eligibility,build_graph,dijkstra

def load(n):return json.loads((R/'fixtures'/f'{n}.json').read_text())
def scenario(d,i):return next(s for s in d['scenarios'] if s['id']==i)
class PlanningTests(unittest.TestCase):
    def test_hero_times_and_uncertainty(self):
        d=load('hero-routing');a=analyze(d);b=analyze(d,'advanced',60)
        self.assertEqual(a['rows'][0]['nearest_confirmed']['seconds'],2100);self.assertEqual(b['rows'][0]['nearest_confirmed']['seconds'],3900)
        self.assertEqual(a['rows'][0]['nearest_potential']['seconds'],900);self.assertEqual(a['rows'][0]['status'],'uncertain_within');self.assertEqual(b['rows'][0]['status'],'uncertain_within')
        self.assertEqual(a['facility_effective_states']['C']['dialysis'],'stale')
    def test_threshold_boundary(self):
        d=load('hero-routing');self.assertEqual(analyze(d,threshold_min=35)['confirmed_population'],2140);self.assertEqual(analyze(d,threshold_min=34)['confirmed_population'],0)
    def test_bridge_correlated_failure(self):
        d=load('hero-routing');a=analyze(d,scenario=scenario(d,'bridge-closed'));self.assertIsNone(a['rows'][0]['nearest_confirmed']);self.assertEqual(a['rows'][0]['reachable_facilities'],1)
        self.assertEqual(a['rows'][0]['status'],'uncertain_within')
    def test_stockout(self):
        d=load('stockout-six');before=analyze(d);after=analyze(d,scenario=scenario(d,'f1-stockout'))
        self.assertEqual(before['counts_by_status']['confirmed_within'],5);self.assertEqual(after['counts_by_status']['confirmed_within'],2)
        rows={r['village_id']:r for r in after['rows']};self.assertEqual(rows['V3']['reason'],'no_reachable_confirmed_facility');self.assertEqual(rows['V1']['nearest_confirmed']['seconds'],2400)
        self.assertIsNone(rows['V3']['nearest_confirmed']);self.assertTrue(all(r['nearest_confirmed'] is None or r['nearest_confirmed']['facility_id']!='F1' for r in after['rows']))
    def test_optimizer_unique_coverage(self):
        d=load('optimization-five');a=optimize(d);self.assertEqual(a['selected_candidates'],['B','C']);self.assertEqual(a['worst_case_population'],15000)
        for pair,n in [(('A','B'),14000),(('A','C'),10000),(('B','C'),15000)]:self.assertEqual(analyze(d,selected=pair)['confirmed_population'],n)
    def test_budget_and_equity(self):
        d=load('optimization-five');self.assertEqual(optimize(d,budget=1)['selected_candidates'],['A']);self.assertEqual(optimize(d,budget=1,min_priority_population=1000)['selected_candidates'],['C']);self.assertEqual(optimize(d,budget=0,min_priority_population=1000)['status'],'infeasible')
    def test_robust_failure_beats_nominal(self):
        d=load('optimization-five');a=optimize(d,robust=True,scenarios=[{'id':'baseline'},scenario(d,'candidate-b-stockout')]);self.assertEqual(a['selected_candidates'],['A','C']);self.assertEqual(a['worst_case_population'],10000)
    def test_zero_budget(self):self.assertEqual(optimize(load('optimization-five'),budget=0)['selected_candidates'],[])
    def test_no_mutation(self):
        d=load('atlas-45');b=copy.deepcopy(d);analyze(d,scenario=scenario(d,'f2-stockout'),selected=['U1']);optimize(d);self.assertEqual(d,b)
    def test_disconnected_and_empty_facilities(self):
        d=load('hero-routing');d['edges']=[];self.assertEqual(analyze(d)['rows'][0]['status'],'no_road_route');d['facilities']=[];d['scenarios']=[];self.assertEqual(analyze(d)['rows'][0]['status'],'no_facility_records')
    def test_stale_strict_boundary(self):
        r={'state':'available','source':'synthetic','verified_at':'2026-11-12T00:00:00Z'};self.assertEqual(effective(r,'2026-12-12T00:00:00Z',30),'available');self.assertEqual(effective(r,'2026-12-12T00:00:01Z',30),'stale')
    def test_uncertain_and_conflict(self):
        d=load('hero-routing');f=d['facilities'][1];f['capabilities']['trained_staff']['state']='conflicting';self.assertEqual(analyze(d)['rows'][0]['nearest_confirmed']['facility_id'],'C')
    def test_invalid_graph(self):
        d=load('hero-routing');d['edges'][0]['seconds']=-1
        with self.assertRaises(ValueError):validate(d)
    def test_duplicate_village(self):
        d=load('hero-routing');d['villages'].append(d['villages'][0])
        with self.assertRaises(ValueError):validate(d)
    def test_future_timestamp(self):
        d=load('hero-routing');d['facilities'][1]['capabilities']['antivenom']['verified_at']='2027-01-01T00:00:00Z'
        with self.assertRaises(ValueError):validate(d)
    def test_bad_scenario(self):
        with self.assertRaises(ValueError):analyze(load('hero-routing'),scenario={'closed_edges':['fake']})
    def test_speed_factor(self):
        d=load('atlas-45');a=analyze(d);b=analyze(d,scenario=scenario(d,'lowland-delay'));self.assertLessEqual(b['confirmed_population'],a['confirmed_population'])
    def test_population_conservation(self):
        d=load('atlas-45')
        for s in [{'id':'baseline'}]+d['scenarios']:
            a=analyze(d,scenario=s);self.assertEqual(sum(a['population_by_status'].values()),a['total_population']);self.assertEqual(sum(a['counts_by_status'].values()),45);self.assertLessEqual(a['confirmed_population'],a['potential_population'])
    def test_paths_contiguous_and_correct(self):
        d=load('atlas-45');e={x['id']:x for x in d['edges']};f={x['id']:x['node'] for x in d['facilities']};v={x['id']:x['node'] for x in d['villages']}
        for r in analyze(d)['rows']:
            x=r['nearest_confirmed'];
            if not x:continue
            node=v[r['village_id']];seconds=0
            for i in x['edge_ids']:
                edge=e[i];self.assertEqual(edge['from'],node);node=edge['to'];seconds+=edge['seconds']
            self.assertEqual(node,f[x['facility_id']]);self.assertEqual(seconds,x['seconds'])
    def test_ties_and_one_way(self):
        a={'s':[('a',1,'a'),('b',1,'b')],'a':[('z',1,'c')],'b':[('z',1,'d')],'z':[]};self.assertEqual(dijkstra(a,'s')['z'],(2,('a','c')));self.assertNotIn('s',dijkstra(a,'z'))
    def test_expected_outputs(self):
        expected=json.loads((R/'fixtures'/'expected-results.json').read_text())
        for name,runs in expected.items():
            d=load(name)
            for key,out in runs.items():
                if key.startswith(('optimize','robust')):continue
                tier,t,s=key.split('-',2);a=analyze(d,tier,int(t),{'id':'baseline'} if s=='baseline' else scenario(d,s));self.assertEqual(a['confirmed_population'],out['confirmed_population']);self.assertEqual(a['potential_population'],out['potential_population']);self.assertEqual(a['counts_by_status'],out['counts_by_status'])
if __name__=='__main__':unittest.main()

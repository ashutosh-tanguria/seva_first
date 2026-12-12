"""Integration test the actual read-only reference API; optional Node test of live probe."""
import subprocess,sys,urllib.request,urllib.error,json,hashlib,time,socket,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def get(port,path):
    with urllib.request.urlopen(f'http://127.0.0.1:{port}'+path,timeout=2) as r:return r.headers,r.read()
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
def start(version):
    p=subprocess.Popen([sys.executable,str(ROOT/'oracle/demo_server.py'),'--port',str(port),'--atlas-version',str(version)],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
    try:
        for _ in range(40):
            if p.poll() is not None:raise RuntimeError('server exited')
            try:get(port,'/api/health?nonce=ready');return p
            except OSError:time.sleep(.05)
        raise RuntimeError('server startup failed')
    except BaseException:p.terminate();p.wait(timeout=5);raise
for version in (1,2):
    p=start(version)
    try:
        headers,b=get(port,'/api/health?nonce=actual-smoke');assert headers['Cache-Control']=='no-store';assert json.loads(b)['nonce']=='actual-smoke'
        for name in ('atlas-45','hero-routing','stockout-six','optimization-five'):
            headers,b=get(port,f'/api/datasets/{name}/manifest');m=json.loads(b);assert headers['Cache-Control']=='no-store';assert m['version']==(version if name=='atlas-45' else 1)
            e=m['entries'][0];_,b=get(port,e['path']);assert len(b)==e['bytes'];assert hashlib.sha256(b).hexdigest()==e['sha256']
            if name=='atlas-45' and version==2:assert next(f for f in json.loads(b)['facilities'] if f['id']=='F2')['capabilities']['antivenom']['state']=='unavailable'
        print(f'HTTP reference API version {version}: health and four manifest/blob pairs passed')
        if shutil.which('node'):
            subprocess.run(['node','--input-type=module','-e',f"import {{probeHealth}} from './reference-code/connectivity.mjs';const r=await probeHealth({{url:'http://127.0.0.1:{port}/api/health'}});if(r.status!=='reachable')throw Error(JSON.stringify(r));console.log('Live JavaScript health probe passed');"],cwd=ROOT,check=True)
    finally:p.terminate();p.wait(timeout=5)
    try:get(port,'/api/health?nonce=down');raise AssertionError('server should be stopped')
    except urllib.error.URLError:print('Server stopped: connection failure observed')

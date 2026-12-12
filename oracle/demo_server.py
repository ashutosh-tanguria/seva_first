"""Read-only local API reference for the app agent; does not serve a completed app."""
import argparse,hashlib,json,re
from datetime import datetime,timezone
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
ROOT=Path(__file__).resolve().parents[1]
DATASETS=('atlas-45','hero-routing','stockout-six','optimization-five')
BLOBS={};MANIFESTS={}
for name in DATASETS:
    b=(ROOT/'fixtures'/f'{name}.json').read_bytes();h=hashlib.sha256(b).hexdigest();BLOBS[h]=b;d=json.loads(b);MANIFESTS[name]={'dataset_id':name,'version':1,'schema_version':1,'min_app_schema':1,'mode':'synthetic','as_of':d['as_of'],'entries':[{'path':f'/api/snapshots/{h}.json','sha256':h,'bytes':len(b),'kind':'snapshot'}]}
class Handler(BaseHTTPRequestHandler):
    def reply(self,status,body,cache='no-store'):
        if not isinstance(body,bytes):body=json.dumps(body).encode()
        self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Cache-Control',cache);self.send_header('Content-Length',str(len(body)));self.send_header('X-Content-Type-Options','nosniff');self.end_headers();self.wfile.write(body)
    def error(self,status,code):self.reply(status,{'error':{'code':code,'message':code,'request_id':'local-reference','retryable':False}})
    def do_GET(self):
        u=urlsplit(self.path)
        if u.path=='/api/health':
            nonce=parse_qs(u.query).get('nonce',[''])[0]
            if not nonce or len(nonce)>120:return self.error(400,'invalid_nonce')
            return self.reply(200,{'service':'snakebite-readiness','status':'ok','nonce':nonce,'schema_version':1,'server_time':datetime.now(timezone.utc).isoformat()})
        if u.path=='/api/datasets':return self.reply(200,[{'dataset_id':n,'mode':'synthetic','version':MANIFESTS[n]['version']} for n in DATASETS])
        m=re.fullmatch(r'/api/datasets/([a-z0-9-]+)/manifest',u.path)
        if m and m[1] in MANIFESTS:return self.reply(200,MANIFESTS[m[1]])
        m=re.fullmatch(r'/api/snapshots/([a-f0-9]{64})\.json',u.path)
        if m and m[1] in BLOBS:return self.reply(200,BLOBS[m[1]],'public, max-age=31536000, immutable')
        return self.error(404,'not_found')
    def do_POST(self):self.error(405,'read_only_reference')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=8765);p.add_argument('--atlas-version',type=int,choices=[1,2],default=1);a=p.parse_args();
    if a.atlas_version==2:
        b=(ROOT/'fixtures/updates/atlas-45-v2.json').read_bytes(); h=hashlib.sha256(b).hexdigest(); BLOBS[h]=b; MANIFESTS['atlas-45']=json.loads((ROOT/'contracts/atlas-45-v2-manifest.json').read_text())
    print(f'Read-only reference API at http://127.0.0.1:{a.port}',flush=True);ThreadingHTTPServer(('127.0.0.1',a.port),Handler).serve_forever()

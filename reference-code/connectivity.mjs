/** Network probe starter. Real fetch, injectable dependencies for test; not a cellular-signal checker.
 *  In a service worker route /api/health to network ONLY. Never synthesize success. */
export async function probeHealth({url='/api/health',fetchImpl=globalThis.fetch,timeoutMs=3000,slowMs=1500,nonce=globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,now=()=>performance.now(),signal}={}) {
  const started=now(); const checkedAt=()=>new Date().toISOString();
  const result=(status,reason,extra={})=>({status,reason,checked_at:checkedAt(),latency_ms:Math.max(0,Math.round(now()-started)),voice_signal:'unknown',...extra});
  if(typeof fetchImpl!=='function')return result('not_supported','fetch_unavailable');
  const controller=new AbortController();let timedOut=false;
  const cancel=()=>controller.abort();if(signal?.aborted)cancel();else signal?.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(()=>{timedOut=true;controller.abort()},timeoutMs);
  try {
    const response=await fetchImpl(`${url}${url.includes('?')?'&':'?'}nonce=${encodeURIComponent(nonce)}`,{cache:'no-store',signal:controller.signal,headers:{Accept:'application/json'},credentials:'same-origin',redirect:'error'});
    if(!response.ok)return result('unreachable',`http_${response.status}`);
    if(!(response.headers.get('content-type')||'').toLowerCase().includes('application/json'))return result('unverified_response','unexpected_content_type');
    let data;try{data=await response.json()}catch{if(controller.signal.aborted)throw new Error('aborted');return result('unverified_response','invalid_json')}
    if(data?.service!=='snakebite-readiness'||data.status!=='ok'||data.nonce!==nonce||data.schema_version!==1||typeof data.server_time!=='string'||!Number.isFinite(Date.parse(data.server_time)))return result('unverified_response','health_contract_mismatch');
    if(controller.signal.aborted)return result('unreachable',timedOut?'timeout':'cancelled');
    return result(now()-started>slowMs?'reachable_slow':'reachable','verified_health_response',{server_time:data.server_time});
  }catch{return result('unreachable',timedOut?'timeout':signal?.aborted?'cancelled':'network_error')}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
}
/** Last-started probe wins; callers handle visibility events, scheduler, offline hint and package state separately. */
export function createLatestProbe(onResult,probe=probeHealth){let id=0,controller;
  return {async check(options={}){const seq=++id;controller?.abort();controller=new AbortController();const value=await probe({...options,signal:controller.signal});if(seq===id)onResult(value);return value},stop(){++id;controller?.abort()}};
}

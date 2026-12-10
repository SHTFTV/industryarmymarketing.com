"""Exact tokenless notice contract; actual read-only checker evidence only."""
import datetime as dt
import json
import re

SITE='https://www.industryarmymarketing.com'
REPO='SHTFTV/industryarmymarketing.com'
SHA=re.compile(r'^[0-9a-f]{40}$')
HASH=re.compile(r'^[0-9a-f]{64}$')
ROUTE=re.compile(r'^/blog/[a-z0-9]+(?:-[a-z0-9]+)*$')
VIEWPORTS=((1440,1000),(390,844))

def stamp(v):
    if not isinstance(v,str) or len(v)>40:return None
    try:
        t=dt.datetime.fromisoformat(v.replace('Z','+00:00'))
        return t.astimezone(dt.timezone.utc) if t.tzinfo else None
    except ValueError:return None

def build_proof(result,env):
    r=result if isinstance(result,dict) else {}
    run=env.get('GITHUB_RUN_ID','');head=env.get('GITHUB_SHA','');event=env.get('GITHUB_EVENT_NAME')
    start,end=stamp(r.get('checkedAt')),stamp(r.get('completedAt'))
    if not isinstance(run,str) or not re.fullmatch(r'[1-9][0-9]{0,14}',run) or not isinstance(head,str) or not SHA.fullmatch(head):return None
    if not start or not end or not start<=end<=dt.datetime.now(dt.timezone.utc):return None
    if r.get('site')!='industryarmymarketing.com' or r.get('observerSourceCommit')!=head or r.get('observerRunHeadSha')!=head or r.get('trigger')!=event or r.get('runRef')!='https://github.com/'+REPO+'/actions/runs/'+run:return None
    if r.get('publicationMutation') is not False or r.get('status') not in ('mechanical-pass-review-pending','failed'):return None
    checks=r.get('checks')
    if not isinstance(checks,list) or not checks or len(checks)>1000:return None
    if any(not isinstance(x,dict) or (x.get('width'),x.get('height')) not in VIEWPORTS or x.get('status') not in ('passed','failed') for x in checks):return None
    viewports=[]
    for w,h in VIEWPORTS:
        rows=[x for x in checks if (x['width'],x['height'])==(w,h)]
        if not rows:return None
        viewports.append({'width':w,'height':h,'total':len(rows),'passed':sum(x['status']=='passed' for x in rows),'failed':sum(x['status']=='failed' for x in rows)})
    passed=sum(v['passed'] for v in viewports);failed=sum(v['failed'] for v in viewports)
    if r['status']=='mechanical-pass-review-pending' and (failed or r.get('errors')):return None
    due=[]
    pipeline=r.get('hourlyPipeline') if isinstance(r.get('hourlyPipeline'),dict) else {}
    selected=pipeline.get('selectedBindings') if isinstance(pipeline.get('selectedBindings'),list) else []
    if r['status']=='mechanical-pass-review-pending':
        seen=set()
        for b in selected[:4]:
            if not isinstance(b,dict):continue
            route,title,body,image=b.get('route'),b.get('title'),b.get('bodySha256'),b.get('imageSha256');published=stamp(b.get('publishedAt'))
            if not all(isinstance(x,str) for x in (route,title,body,image)) or not ROUTE.fullmatch(route) or not 1<=len(title.encode('utf-16-le'))//2<=240 or any(ord(c)<32 or c in '\u2028\u2029' for c in title) or not HASH.fullmatch(body) or not HASH.fullmatch(image) or not published or published>start or route in seen:continue
            actual=set()
            for x in checks:
                e=x.get('hourlyBinding')
                if x.get('route')!=route or x['status']!='passed' or x.get('canonical')!=SITE+route or not isinstance(e,dict):continue
                if e.get('campaignId')!=b.get('campaignId') or e.get('bodySha256')!=body or e.get('heroCardSocialSha256')!=image or e.get('faqPairsMatched')!=6:continue
                if any(e.get(k) is not True for k in ('runtimeBodyHeaderMatched','bodyProbesMatched','titleMatched','imageHashMatched','heroCardSocialMatched','visibleDisclosureMatched')):continue
                if (e.get('imageGeometry') or {}).get('native')!=[1600,900]:continue
                actual.add((x['width'],x['height']))
            if actual!=set(VIEWPORTS):continue
            seen.add(route);due.append({'url':SITE+route,'title':title,'publishedAt':published.isoformat(),'bodySha256':body,'imageSha256':image,'viewports':[390,1440],'bodyEvidence':'reviewed-header-and-probes','canonicalMatched':True,'titleMatched':True,'bodyHeaderMatched':True,'bodyProbesMatched':True,'faqPairsMatched':6,'imageHashMatched':True,'heroCardSocialMatched':True})
    proof={'version':1,'site':'industryarmymarketing.com','runId':int(run),'observerHeadSha':head,'checkedAt':start.isoformat(),'observedAt':end.isoformat(),'status':r['status'],'scope':'mechanical-only-no-editorial-or-whole-site-approval','publicationMutation':False,'checks':{'total':len(checks),'passed':passed,'failed':failed},'viewports':viewports,'due':due}
    return proof if len(json.dumps(proof,separators=(',',':'),ensure_ascii=False).encode('utf-8'))<=6000 else None

def escape_command(value):return value.replace('%','%25').replace('\r','%0D').replace('\n','%0A')

def notice(result,env):
    proof=build_proof(result,env)
    if proof is None:return None
    payload=json.dumps(proof,separators=(',',':'),ensure_ascii=False)
    return '::notice file=scripts/iam/smoke_runner.py,line=1,title=IAM_READONLY_PROOF_V1::'+escape_command(payload)

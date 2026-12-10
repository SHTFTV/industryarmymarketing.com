import datetime as dt
import json
import unittest
from copy import deepcopy
from readonly_proof import build_proof,notice,escape_command

NOW=dt.datetime.now(dt.timezone.utc)
ENV={'GITHUB_RUN_ID':'1234567','GITHUB_SHA':'a'*40,'GITHUB_EVENT_NAME':'push'}

def fixture(hourly=False):
    r={'site':'industryarmymarketing.com','checkedAt':(NOW-dt.timedelta(minutes=2)).isoformat(),'completedAt':(NOW-dt.timedelta(minutes=1)).isoformat(),'trigger':'push','observerRunHeadSha':'a'*40,'observerSourceCommit':'a'*40,'runRef':'https://github.com/SHTFTV/industryarmymarketing.com/actions/runs/1234567','deploymentSourceCommit':'c'*40,'status':'mechanical-pass-review-pending','publicationMutation':False,'errors':[],'journalVisualStatus':'incomplete','journalAssetCounts':{'reviewed':10,'failed':7,'unreviewed':9,'production-review-pending':2},'checks':[{'route':'/legacy-'+str(i),'width':w,'height':h,'status':'passed'} for i in range(11) for w,h in [(1440,1000),(390,844)]],'hourlyPipeline':{'discoveredDue':0,'selectedDue':0,'skippedOlderDue':0,'unexpectedFutureRowsExcluded':0,'selectedBindings':[]}}
    if hourly:
        b={'title':'Public source title','route':'/blog/source-verified-example','campaignId':'IAM150-001','bodySha256':'d'*64,'imageSha256':'e'*64,'publishedAt':(NOW-dt.timedelta(hours=1)).isoformat()}
        r['hourlyPipeline'].update(discoveredDue=1,selectedDue=1,selectedBindings=[b])
        for w,h in [(1440,1000),(390,844)]:r['checks'].append({'route':b['route'],'width':w,'height':h,'status':'passed','canonical':'https://www.industryarmymarketing.com'+b['route'],'hourlyBinding':{'campaignId':b['campaignId'],'bodySha256':b['bodySha256'],'heroCardSocialSha256':b['imageSha256'],'runtimeBodyHeaderMatched':True,'bodyProbesMatched':True,'titleMatched':True,'imageHashMatched':True,'heroCardSocialMatched':True,'faqPairsMatched':6,'visibleDisclosureMatched':True,'imageGeometry':{'native':[1600,900]}}})
    return r

class ReadonlyProofTests(unittest.TestCase):
    def test_push22legacy_pass_uses_exact_schema_no_due_or_scheduled_claim(self):
        p=build_proof(fixture(),ENV);self.assertEqual(p['checks'],{'total':22,'passed':22,'failed':0});self.assertEqual(p['due'],[]);self.assertEqual(p['runId'],1234567)
        self.assertEqual(set(p),{'version','site','runId','observerHeadSha','checkedAt','observedAt','status','scope','publicationMutation','checks','viewports','due'})
        self.assertNotIn('scheduledVerified',p)
    def test_real_matching_two_viewports_public_binding_exact_contract(self):
        p=build_proof(fixture(True),ENV);self.assertEqual(len(p['due']),1);d=p['due'][0];self.assertEqual(d['title'],'Public source title');self.assertEqual(d['bodyEvidence'],'reviewed-header-and-probes');self.assertEqual(d['viewports'],[390,1440]);self.assertNotIn('campaignId',d)
        self.assertEqual(set(d),{'url','title','publishedAt','bodySha256','imageSha256','viewports','bodyEvidence','canonicalMatched','titleMatched','bodyHeaderMatched','bodyProbesMatched','faqPairsMatched','imageHashMatched','heroCardSocialMatched'})
    def test_actual_failed_result_has_counts_but_no_due(self):
        r=fixture(True);r['status']='failed';r['checks'][-1]['status']='failed';r['errors']=['SECRET'];p=build_proof(r,ENV);self.assertEqual(p['status'],'failed');self.assertEqual(p['checks']['failed'],1);self.assertEqual(p['due'],[])
    def test_invalid_missing_identity_or_completion_omits_notice(self):
        for key,value in [('observerSourceCommit','b'*40),('observerRunHeadSha','f'*40),('runRef','https://github.com/other/run'),('completedAt',None),('publicationMutation',True)]:
            r=fixture(True);r[key]=value;self.assertIsNone(notice(r,ENV),key)
        self.assertIsNone(notice(fixture(),{**ENV,'GITHUB_RUN_ID':'invalid'}))
    def test_future_and_one_viewport_or_mismatch_never_verified(self):
        for change in [{'bodySha256':'f'*64},{'runtimeBodyHeaderMatched':False},{'bodyProbesMatched':False},{'titleMatched':False},{'imageHashMatched':False}]:
            r=fixture(True);r['checks'][-1]['hourlyBinding'].update(change);self.assertEqual(build_proof(r,ENV)['due'],[])
        r=fixture(True);r['checks'].pop();self.assertEqual(build_proof(r,ENV)['due'],[])
        r=fixture(True);r['hourlyPipeline']['selectedBindings'][0]['publishedAt']=(NOW+dt.timedelta(hours=1)).isoformat();self.assertEqual(build_proof(r,ENV)['due'],[])
    def test_private_raw_fields_and_injection_never_leak(self):
        r=fixture(True);r.update(body_md='SECRET_BODY',token='SECRET_TOKEN');r['checks'][0]['reason']='SECRET_ERROR\n::error::x';out=notice(r,ENV);self.assertNotIn('SECRET',out);self.assertEqual(out.count('::notice'),1)
        r['hourlyPipeline']['selectedBindings'][0]['title']='bad\n::error::x';self.assertEqual(build_proof(r,ENV)['due'],[])
    def test_escape_percent_cr_lf_exact_annotation(self):
        self.assertEqual(escape_command('100%\r\n::error::x'),'100%25%0D%0A::error::x');self.assertTrue(notice(fixture(),ENV).startswith('::notice file=scripts/iam/smoke_runner.py,line=1,title=IAM_READONLY_PROOF_V1::'))
    def test_failed_incomplete_counts_or_missing_phone_never_become_pass(self):
        r=fixture();r['checks'][0]['status']='checking';self.assertIsNone(build_proof(r,ENV))
        r=fixture();r['checks']=[x for x in r['checks'] if x['width']==1440];self.assertIsNone(build_proof(r,ENV))
    def test_four_entry_cap_and_oversize_reject_not_truncate(self):
        r=fixture(True);template=deepcopy(r['hourlyPipeline']['selectedBindings'][0]);pages=deepcopy(r['checks'][-2:]);r['hourlyPipeline']['selectedBindings']=[];r['checks']=r['checks'][:-2]
        for i in range(5):
            b=deepcopy(template);b['route']+='-'+str(i);r['hourlyPipeline']['selectedBindings'].append(b)
            for page in pages:
                c=deepcopy(page);c['route']=b['route'];c['canonical']='https://www.industryarmymarketing.com'+b['route'];r['checks'].append(c)
        self.assertEqual(len(build_proof(r,ENV)['due']),4)
        for b in r['hourlyPipeline']['selectedBindings']:b['route']+="-"+'x'*2000
        for c in r['checks']:
            if c.get('hourlyBinding'):c['route']+="-"+'x'*2000;c['canonical']='https://www.industryarmymarketing.com'+c['route']
        self.assertIsNone(build_proof(r,ENV))

    def test_actual_schedule_event_stays_external_to_exact_payload(self):
        r=fixture();r['trigger']='schedule';p=build_proof(r,{**ENV,'GITHUB_EVENT_NAME':'schedule'});self.assertEqual(p['due'],[]);self.assertNotIn('trigger',p)

if __name__=='__main__':unittest.main()

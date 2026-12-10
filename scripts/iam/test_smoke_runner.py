"""Pure offline discovery/selector/binding tests; never launches a browser or network."""
import copy
import datetime as dt
import hashlib
import io
import json
from pathlib import Path
import unittest
import urllib.parse
import xml.etree.ElementTree as ET
import smoke_runner as smoke

NOW=dt.datetime(2026,12,9,22,0,tzinfo=dt.timezone.utc)
ROOT=Path(__file__).resolve().parents[2]

def row(n=1,future=False):
    campaign='IAM150-'+str(n).zfill(3)
    body='\n\n'.join('Paragraph '+str(i)+' '+('Useful reader evidence and explicit measured boundaries support a careful documented editorial decision. '*9) for i in range(25))
    digest=hashlib.sha256(body.encode()).hexdigest();image_sha='a'*64
    when=NOW+dt.timedelta(hours=1) if future else NOW-dt.timedelta(hours=n)
    return {'site':'industryarmymarketing.com','status':'published','title':'Distinct fixture '+str(n),'slug':'distinct-fixture-'+str(n),'body_md':body,'faq':[{'q':'Question '+str(x),'a':'Specific answer '+str(x)} for x in range(6)],'sources':[{'title':'Official fixture','url':'https://developers.google.com/search/docs/essentials/spam-policies'}],'published_at':when.isoformat(),'image_url':'https://'+smoke.PUBLIC_PROJECT+'.supabase.co/storage/v1/object/public/post-images/industryarmymarketing.com/iam-hourly/'+campaign+'/'+image_sha+'.jpg','image_alt':'IAM editorial illustration','checks':{'iamHourly':{'version':1,'campaignId':campaign,'bodySha256':digest,'sourceReview':{'bodySha256':digest,'passed':True,'reviewer':'offline-independent-checker','checkedAt':NOW.isoformat()},'media':{'sha256':image_sha,'width':1600,'height':900,'nativeWidth':1600,'nativeHeight':912,'brand':'Industry Army Marketing','brandVerified':True,'source':'fal-ai/flux-2-pro','reviewer':'offline-vision-checker','reviewedAt':NOW.isoformat(),'requestId':'offline-fixture-not-provider','disclosure':'AI-generated editorial illustration; not an actual project.'}}}}

class Response(io.BytesIO):
    status=200

class SmokeTests(unittest.TestCase):
    def test_caption_is_the_wrapper_sibling_not_the_image_sibling(self):
        class Hero:
            def locator(self,value):return value
        self.assertEqual(smoke.hero_caption(Hero()),'xpath=parent::div/following-sibling::p[1]')
        root=ET.fromstring('<article><div><img src="hero.jpg"/><span>Brand</span></div><p>Exact credit</p></article>')
        wrapper=root.find('div');self.assertIsNone(wrapper.find('p'));self.assertEqual(list(root)[list(root).index(wrapper)+1].text,'Exact credit')

    def test_due_identity_body_and_native_asset_bindings(self):
        value=row();bound=smoke.hourly_contract(value,NOW)
        self.assertEqual(bound['canonical'],smoke.BASE+'/blog/'+value['slug'])
        self.assertEqual(bound['bodySha256'],hashlib.sha256(value['body_md'].encode()).hexdigest())
        self.assertEqual(bound['imageSha256'],'a'*64);self.assertEqual(len(bound['faq']),6)
        for mutation in ({'status':'held'},{'site':'another.example'},{'published_at':(NOW+dt.timedelta(hours=1)).isoformat()},{'body_md':value['body_md']+' changed'},{'image_url':'https://unrelated.example/image.jpg'}):
            with self.subTest(mutation=list(mutation)),self.assertRaises(ValueError):smoke.hourly_contract(dict(value,**mutation),NOW)

    def test_discovery_uses_only_due_public_anon_rows_and_limits_actual_coverage(self):
        rows=[row(n) for n in range(1,9)]+[row(9,True)]
        observed=[]
        def opener(request,timeout):
            observed.append((request,timeout));return Response(json.dumps(rows).encode())
        discovery=smoke.discover_hourly(ROOT,NOW,opener)
        self.assertEqual(discovery['discoveredDue'],8);self.assertEqual(discovery['selectedDue'],6);self.assertEqual(discovery['skippedOlderDue'],2);self.assertEqual(discovery['unexpectedFutureRowsExcluded'],1)
        self.assertEqual([x['campaignId'] for x in discovery['selected']],['IAM150-'+str(n).zfill(3) for n in range(1,7)])
        request,timeout=observed[0];self.assertEqual(timeout,20);self.assertEqual(urllib.parse.urlsplit(request.full_url).path,'/rest/v1/posts')
        query=urllib.parse.parse_qs(urllib.parse.urlsplit(request.full_url).query);self.assertEqual(query['status'],['eq.published']);self.assertTrue(query['published_at'][0].startswith('lte.'));self.assertEqual(query['limit'],['1000'])
        self.assertFalse(discovery['coverageCadenceAssumed']);self.assertIsNone(discovery['previousNativeRunGapSeconds'])

    def test_api_failure_or_invalid_shape_is_unknown_not_a_zero_count(self):
        def error(*args,**kwargs):raise OSError('offline inaccessible source')
        with self.assertRaises(OSError):smoke.discover_hourly(ROOT,NOW,error)
        for bad in ({'error':'not a list'},['invalid row']):
            with self.subTest(bad=bad),self.assertRaises(ValueError):smoke.discover_hourly(ROOT,NOW,lambda *a,**k:Response(json.dumps(bad).encode()))

    def test_discovery_read_is_bounded_before_json_parsing(self):
        with self.assertRaises(ValueError):smoke.discover_hourly(ROOT,NOW,lambda *a,**k:Response(b' '*20000001))

    def test_invalid_due_media_proof_is_reported_without_selecting_route(self):
        value=row();value['checks']['iamHourly']['media']['brand']='Other brand'
        discovery=smoke.discover_hourly(ROOT,NOW,lambda *a,**k:Response(json.dumps([value]).encode()))
        self.assertEqual(discovery['selectedDue'],0);self.assertEqual(len(discovery['invalidDueRows']),1)

    def test_article_and_faq_schema_match_the_same_public_row(self):
        bound=smoke.hourly_contract(row(),NOW)
        article={'@type':'BlogPosting','url':bound['canonical'],'headline':bound['title'],'datePublished':bound['publishedAt'][:10],'image':{'url':bound['image']}}
        faq={'@type':'FAQPage','mainEntity':[{'name':f['q'],'acceptedAnswer':{'text':f['a']}} for f in bound['faq']]}
        smoke.assert_hourly_schemas([{'@graph':[article,faq]}],bound)
        for which in ('headline','image'):
            bad=copy.deepcopy(article);bad[which]='unrelated'
            with self.subTest(which=which),self.assertRaises(AssertionError):smoke.assert_hourly_schemas([bad,faq],bound)
        wrong=copy.deepcopy(faq);wrong['mainEntity'][0]['acceptedAnswer']['text']='different'
        with self.assertRaises(AssertionError):smoke.assert_hourly_schemas([article,wrong],bound)

    def test_public_status_projection_does_not_need_full_bodies(self):
        discovery=smoke.discover_hourly(ROOT,NOW,lambda *a,**k:Response(json.dumps([row()]).encode()))
        projected={k:v for k,v in discovery.items() if k!='selected'}
        projected['selectedBindings']=[{k:r[k] for k in ('route','campaignId','publishedAt','bodySha256','imageSha256','ageSeconds')} for r in discovery['selected']]
        text=json.dumps(projected);self.assertNotIn('body_md',text);self.assertNotIn('Useful reader evidence',text);self.assertNotIn('Authorization',text)

if __name__=='__main__':unittest.main()

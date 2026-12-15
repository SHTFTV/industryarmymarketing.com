"""Independent read-only IAM desktop/phone evidence; never publishes or submits leads."""
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import time
import urllib.request
import urllib.parse
import base64
import io
import html
from readonly_proof import notice
from runtime import digest
from prebuild import rules
from media_contract import CONFIG, JOURNAL, coverage, inventory

ROOT=Path(__file__).resolve().parents[2]
BASE='https://www.industryarmymarketing.com'
ROUTES=['/','/blog','/guest-post','/contact?request=guest-post','/network','/how-it-works','/blog/naturopaths-io-welcome-clearer-health-questions']
CAPTION_SELECTOR='xpath=parent::div/following-sibling::p[1]'
PUBLIC_PROJECT='ppdnkogmsfwhhknayolb'
PUBLIC_POSTS='https://'+PUBLIC_PROJECT+'.supabase.co/rest/v1/posts'
HOURLY_BROWSER_LIMIT=6

def hero_caption(hero):
    # Native BlogPost wraps the image in a div; the credit follows that wrapper.
    return hero.locator(CAPTION_SELECTOR)

def instant(value):
    parsed=dt.datetime.fromisoformat(str(value).replace('Z','+00:00'))
    if parsed.tzinfo is None:raise ValueError('Timezone-qualified timestamp required')
    return parsed.astimezone(dt.timezone.utc)

def prose(value):
    value=re.sub(r'```.*?```|~~~.*?~~~','',str(value),flags=re.S)
    lines=[];excluded=None
    for line in value.splitlines():
        heading=re.match(r'^(#{1,6})\s+(.+)',line)
        if heading:
            level=len(heading[1])
            if excluded and level<=excluded:excluded=None
            if re.match(r'(?i)^(frequently asked questions|faqs?|sources|references|credits|related reading)\b',heading[2]):excluded=level
            continue
        if excluded or re.match(r'^\s*!\[',line):continue
        line=re.sub(r'\[([^]]+)\]\([^)]*\)',r'\1',line)
        lines.append(html.unescape(re.sub(r'[*_`~]','',re.sub(r'<[^>]*>',' ',line))))
    return '\n'.join(lines)

def hourly_contract(row,now):
    """Public row bindings only. Never turns self-asserted reviews into taste approval."""
    check=row.get('checks',{}).get('iamHourly',{});media=check.get('media',{});review=check.get('sourceReview',{})
    campaign=check.get('campaignId','')
    if not (re.fullmatch(r'IAM150-(?:00[1-9]|0[1-9][0-9]|1[0-4][0-9]|150)',campaign) or re.fullmatch(r'IAM-AUTO-(?!000000)[0-9]{6}',campaign)):raise ValueError('Not a registered hourly campaign namespace')
    if row.get('site')!='industryarmymarketing.com' or row.get('status')!='published' or instant(row.get('published_at'))>now:raise ValueError('Hourly article is not public and due')
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',row.get('slug','')) or not row.get('title','').strip():raise ValueError('Invalid article identity')
    body=str(row.get('body_md',''));body_hash=hashlib.sha256(body.encode()).hexdigest()
    if check.get('version')!=1 or check.get('bodySha256')!=body_hash or review.get('bodySha256')!=body_hash or review.get('passed') is not True or not review.get('reviewer'):raise ValueError('Body/source hash binding missing')
    if instant(review.get('checkedAt'))>now or instant(media.get('reviewedAt'))>now:raise ValueError('Review timestamp is in the future')
    if len(re.findall(r"\b\w+(?:[’'-]\w+)*\b",prose(body)))<2000:raise ValueError('Substantive body is below2000words')
    faq=row.get('faq',[])
    if len(faq)!=6 or any(not x.get('q','').strip() or not x.get('a','').strip() for x in faq) or len({x['q'].casefold() for x in faq})!=6:raise ValueError('Six complete unique FAQs required')
    image_sha=media.get('sha256','')
    if not re.fullmatch(r'[0-9a-f]{64}',image_sha) or media.get('width')!=1600 or media.get('height')!=900 or media.get('nativeWidth',0)<1600 or media.get('nativeHeight',0)<900:raise ValueError('Native media proof missing')
    if media.get('brand')!='Industry Army Marketing' or media.get('brandVerified') is not True or media.get('source')!='fal-ai/flux-2-pro' or not all(media.get(k) for k in ('reviewer','requestId','disclosure')):raise ValueError('Own-brand/provider/disclosure binding missing')
    image='https://'+PUBLIC_PROJECT+'.supabase.co/storage/v1/object/public/post-images/industryarmymarketing.com/iam-hourly/'+campaign+'/'+image_sha+'.jpg'
    if row.get('image_url')!=image or not row.get('image_alt','').strip():raise ValueError('Image is not the immutable IAM asset')
    if not row.get('sources') or any(not x.get('title') or urllib.parse.urlsplit(x.get('url','')).scheme!='https' for x in row['sources']):raise ValueError('Primary source references missing')
    paragraphs=[' '.join(x.split()) for x in prose(body).split('\n\n') if len(x.split())>=30 and not re.match(r'^\s*(?:[|>\-]|[0-9]+[.)])',x)]
    probes=list(dict.fromkeys(x[:120] for x in (paragraphs[0],paragraphs[len(paragraphs)//2],paragraphs[-1]))) if paragraphs else []
    return {'route':'/blog/'+row['slug'],'slug':row['slug'],'campaignId':campaign,'title':row['title'],'canonical':BASE+'/blog/'+row['slug'],'publishedAt':row['published_at'],'bodySha256':body_hash,'imageSha256':image_sha,'image':image,'imageAlt':row['image_alt'],'disclosure':media['disclosure'],'faq':faq,'bodyProbes':probes,'ageSeconds':max(0,int((now-instant(row['published_at'])).total_seconds()))}

def public_configuration(root):
    source=(Path(root)/'artifacts/industry-army/src/lib/networkPosts.mjs').read_text()
    match=re.search(r'const ANON_KEY\s*=\s*("[^"]+")\s*;',source)
    if not match:raise ValueError('Existing public anon configuration missing')
    key=json.loads(match[1]);parts=key.split('.')
    if len(parts)!=3:raise ValueError('Existing legacy public anon JWT required')
    claims=json.loads(base64.urlsafe_b64decode(parts[1]+'='*(-len(parts[1])%4)))
    if claims.get('role')!='anon' or claims.get('ref')!=PUBLIC_PROJECT:raise ValueError('Only the existing public anon role is permitted')
    return key

def discover_hourly(root,now=None,opener=None):
    now=now or dt.datetime.now(dt.timezone.utc);opener=opener or urllib.request.urlopen
    query=urllib.parse.urlencode({'site':'eq.industryarmymarketing.com','status':'eq.published','published_at':'lte.'+now.isoformat(),'checks->iamHourly':'not.is.null','select':'id,site,status,title,slug,body_md,faq,sources,image_url,image_alt,published_at,checks','order':'published_at.desc','limit':'1000'})
    key=public_configuration(root);request=urllib.request.Request(PUBLIC_POSTS+'?'+query,headers={'apikey':key,'Authorization':'Bearer '+key,'User-Agent':'IAM-existing-readonly-visual-checker/1'})
    with opener(request,timeout=20) as response:
        if response.status!=200:raise ValueError('Public hourly discovery HTTP '+str(response.status))
        payload=response.read(20000001)
    if len(payload)>20000000:raise ValueError('Public hourly discovery exceeds20MB')
    rows=json.loads(payload)
    if not isinstance(rows,list) or len(rows)>1000:raise ValueError('Public hourly discovery is not a bounded row list')
    bound=[];invalid=[];future=0
    for row in rows:
        if not isinstance(row,dict):raise ValueError('Public hourly row is not an object')
        checks=row.get('checks') or {}
        if not isinstance(checks,dict):raise ValueError('Public hourly checks are not objects')
        hourly=checks.get('iamHourly') or {}
        if not isinstance(hourly,dict):raise ValueError('Public hourly checks are not objects')
        campaign=hourly.get('campaignId','')
        if not isinstance(campaign,str):raise ValueError('Public hourly campaign identity is invalid')
        if not campaign.startswith(('IAM150-','IAM-AUTO-')):continue
        try:
            if instant(row.get('published_at'))>now:future+=1;continue
            bound.append(hourly_contract(row,now))
        except (ValueError,TypeError,KeyError) as exc:invalid.append({'campaignId':campaign,'reason':str(exc)[:180]})
    bound.sort(key=lambda x:(instant(x['publishedAt']),x['slug']),reverse=True)
    return {'status':'observed','observedAt':now.isoformat(),'discoveredDue':len(bound),'selectedDue':min(len(bound),HOURLY_BROWSER_LIMIT),'skippedOlderDue':max(0,len(bound)-HOURLY_BROWSER_LIMIT),'oldestUnverifiedDueAt':bound[-1]['publishedAt'] if len(bound)>HOURLY_BROWSER_LIMIT else None,'unexpectedFutureRowsExcluded':future,'invalidDueRows':invalid,'coverageCadenceAssumed':False,'previousNativeRunGapSeconds':None,'previousNativeRunGapReason':'No previous native execution receipt loaded; configured timer is not execution proof','selected':bound[:HOURLY_BROWSER_LIMIT]}

def flatten_schemas(values):
    output=[]
    for item in values:
        if isinstance(item,list):output.extend(flatten_schemas(item))
        elif isinstance(item,dict):output.append(item);output.extend(flatten_schemas(item.get('@graph',[])))
    return output

def assert_hourly_schemas(values,bound):
    schemas=flatten_schemas(values)
    article=next((x for x in schemas if x.get('@type') in ('BlogPosting','Article') and x.get('url')==bound['canonical']),None)
    if not article or article.get('headline')!=bound['title'] or not str(article.get('datePublished','')).startswith(bound['publishedAt'][:10]):raise AssertionError('Runtime Article metadata differs from due row')
    images=article.get('image');images=images if isinstance(images,list) else [images]
    if bound['image'] not in [x.get('url') if isinstance(x,dict) else x for x in images]:raise AssertionError('Article schema image differs from exact hero')
    faq=next((x for x in schemas if x.get('@type')=='FAQPage'),None)
    pairs=[{'q':x.get('name'),'a':x.get('acceptedAnswer',{}).get('text')} for x in (faq or {}).get('mainEntity',[])]
    if pairs!=bound['faq']:raise AssertionError('Runtime FAQ schema differs from visible/public row')

def verify_hourly_page(page,bound,response,width,output,checked_assets):
    if response.headers.get('x-iam-reviewed-body-sha256')!=bound['bodySha256']:raise AssertionError('Runtime body digest header differs from due source')
    if page.locator('h1').inner_text()!=bound['title']:raise AssertionError('Hourly article title mismatch')
    schemas=page.locator('script[type="application/ld+json"]').all_text_contents();assert_hourly_schemas([json.loads(x) for x in schemas],bound)
    article=page.locator('[data-iam-journal-article]');text=' '.join(article.inner_text().split())
    if any(probe not in text for probe in bound['bodyProbes']):raise AssertionError('Rendered body is incomplete or differs from source')
    for faq in bound['faq']:
        if ' '.join(faq['q'].split()) not in text or ' '.join(faq['a'].split()) not in text:raise AssertionError('Visible FAQ differs from schema/source')
    hero=article.locator('img[src="'+bound['image']+'"]')
    if hero.count()!=1 or hero.get_attribute('alt')!=bound['imageAlt']:raise AssertionError('Exact hourly hero/alt missing')
    hero.scroll_into_view_if_needed();page.wait_for_function('''src=>[...document.images].some(i=>i.src===src&&i.complete&&i.naturalWidth===1600&&i.naturalHeight===900)''',arg=bound['image'],timeout=15000)
    caption=hero_caption(hero)
    if caption.inner_text()!=bound['disclosure']:raise AssertionError('Visible AI editorial disclosure missing')
    caption_geometry=caption.evaluate('''p=>({fontSize:parseFloat(getComputedStyle(p).fontSize),width:p.clientWidth,scrollWidth:p.scrollWidth})''')
    if caption_geometry['fontSize']<12 or caption_geometry['scrollWidth']>caption_geometry['width']:raise AssertionError('Hourly disclosure is too small or overflows')
    for selector in ['meta[property="og:image"]','meta[name="twitter:image"]']:
        if page.locator(selector).get_attribute('content')!=bound['image']:raise AssertionError('Hourly social image mismatch')
    geometry=hero.evaluate('''i=>({native:[i.naturalWidth,i.naturalHeight],display:[i.clientWidth,i.clientHeight],objectFit:getComputedStyle(i).objectFit})''')
    if abs(geometry['display'][0]/geometry['display'][1]-16/9)>0.02:raise AssertionError('Hourly hero is distorted/cropped')
    if bound['image'] not in checked_assets:
        with urllib.request.urlopen(bound['image'],timeout=20) as asset_response:
            if asset_response.status!=200 or asset_response.headers.get_content_type()!='image/jpeg':raise AssertionError('Hourly asset HTTP/MIME mismatch')
            payload=asset_response.read(2000001)
        if len(payload)>2000000:raise AssertionError('Hourly asset exceeds2MB')
        from PIL import Image
        with Image.open(io.BytesIO(payload)) as raster:
            raster.load()
            if raster.size!=(1600,900):raise AssertionError('Hourly raster does not decode1600x900')
        checked_assets[bound['image']]=hashlib.sha256(payload).hexdigest()
    if checked_assets[bound['image']]!=bound['imageSha256']:raise AssertionError('Hourly asset bytes differ from reviewed media hash')
    hero.screenshot(path=str(output/(bound['slug']+'-hero-'+str(width)+'.png')));caption.screenshot(path=str(output/(bound['slug']+'-credit-'+str(width)+'.png')))
    card_page=page.context.new_page()
    try:
        card_page.goto(BASE+'/blog?q='+urllib.parse.quote(bound['title']),wait_until='networkidle',timeout=45000)
        card=card_page.locator('a[href="'+bound['route']+'"]');image=card.locator('img[src="'+bound['image']+'"]')
        if image.count()!=1:raise AssertionError('Exact hourly image missing from real journal card')
        image.scroll_into_view_if_needed();card_page.wait_for_function('''src=>[...document.images].some(i=>i.src===src&&i.complete&&i.naturalWidth===1600&&i.naturalHeight===900)''',arg=bound['image'],timeout=15000)
        card_geometry=image.evaluate('''i=>({display:[i.clientWidth,i.clientHeight],alt:i.alt})''')
        if card_geometry['alt']!=bound['imageAlt'] or abs(card_geometry['display'][0]/card_geometry['display'][1]-16/9)>0.02:raise AssertionError('Hourly card alt/framing differs from reviewed media')
        if card_page.evaluate('document.documentElement.scrollWidth>innerWidth'):raise AssertionError('Hourly journal card viewport overflows')
        card.screenshot(path=str(output/(bound['slug']+'-card-'+str(width)+'.png')))
    finally:card_page.close()
    return {'campaignId':bound['campaignId'],'bodySha256':bound['bodySha256'],'runtimeBodyHeaderMatched':True,'bodyProbesMatched':True,'titleMatched':True,'imageHashMatched':True,'heroCardSocialMatched':True,'faqPairsMatched':6,'imageGeometry':geometry,'heroCardSocialSha256':bound['imageSha256'],'visibleDisclosureMatched':True,'articleAgeSeconds':bound['ageSeconds'],'visualReviewStatus':'mechanical-pass-taste-review-not-inferred'}
def latest_prepared_binding(root, journal):
    """Bind only the newest published Git package. Never enumerate private drafts."""
    latest = max((post for post in journal if post.get('preparedQueueId')),
                 key=lambda post: instant(post['publishedAt']), default=None)
    if latest is None:
        return None
    slug = latest['slug']
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug):
        raise ValueError('Invalid prepared article slug')
    package = json.loads((Path(root) / 'operations/iam/prepared-posts' / slug / 'post.json').read_text())
    article = package['article']
    if (latest['preparedQueueId'] != package['id'] or article['slug'] != slug
            or article['title'] != latest['title']):
        raise ValueError('Published journal entry differs from the prepared package')
    image = '/journal/prepared/' + slug + '.jpg'
    if latest.get('image') != image or latest.get('ogImage') != image:
        raise ValueError('Prepared hero and share paths differ from the journal')
    asset = {'path': image, 'sha256': package['mediaSha256']}
    return {'slug': slug, 'title': article['title'], 'sourcePostSha256': digest(latest),
            'caption': article['imageCaption'], 'disallowInlineMedia': False,
            'requiredLiveParagraphs': [], 'hero': asset, 'share': asset}


def canonical_for(route):
    return BASE+route.split('?',1)[0]
def assert_scope(config):
    if set(config.get('roleSotRefs',{}))!={'worker','visual-checker','supervisor','independent-watchdog'}:
        raise ValueError('Canonical four-role SOT references required')
    return config['roleSotRefs']['visual-checker']
def main():
    from playwright.sync_api import sync_playwright
    output=ROOT/'operations/iam/runner-smoke';output.mkdir(parents=True,exist_ok=True)
    journal=json.loads((ROOT/JOURNAL).read_text())
    registry=json.loads((ROOT/'operations/iam/media.json').read_text())
    media_config=json.loads((ROOT/CONFIG).read_text())
    media=coverage(ROOT,journal,registry,media_config)
    media_inventory=inventory(ROOT,journal,registry)
    (output/'journal-media-inventory.json').write_text(json.dumps(media_inventory,indent=2)+'\n')
    browser_posts = dict(media['browserPosts'])
    routes=list(dict.fromkeys(ROUTES+list(browser_posts)))
    loaded=rules(ROOT,remote=os.environ.get('GITHUB_ACTIONS')=='true')
    config=json.loads((ROOT/'operations/iam/build-contract.json').read_text())
    role_ref=assert_scope(config)
    revision=re.search(r'revision ([0-9.]+)',(ROOT/'docs/IAM-SOT.md').read_text()).group(1)
    result={'site':'industryarmymarketing.com','role':'visual-checker','roleSotRef':role_ref,'loadedRevision':revision,'loadedHash':loaded['hashes']['docs/IAM-SOT.md'],'rules':loaded,'pageQualityVersion':1,'checkedAt':dt.datetime.now(dt.timezone.utc).isoformat(),'trigger':os.environ.get('GITHUB_EVENT_NAME','local'),'observerSourceCommit':loaded['sourceCommit'],'observerRunHeadSha':os.environ.get('GITHUB_SHA'),'runRef':'https://github.com/SHTFTV/industryarmymarketing.com/actions/runs/'+os.environ.get('GITHUB_RUN_ID','local'),'publicationMutation':False,'leadSubmission':False,'imageCheckScope':'Images intersecting each captured viewport; offscreen lazy images are not reported as broken before loading','checks':[],'errors':[],'status':'checking'}
    result['mediaContracts']=media
    result['journalVisualStatus']=media_inventory['status']
    result['journalAssetCounts']=media_inventory['assetCounts']
    result['journalArticleCount']=media_inventory['articleCount']
    result['errors'].extend({'stage':'media-contract',**error} for error in media['errors'])
    try:
        latest = latest_prepared_binding(ROOT, journal)
        if latest:
            route = '/blog/' + latest['slug']
            # Preserve any stronger existing registered contract on this route.
            if route not in browser_posts:
                browser_posts[route] = latest
                routes.append(route)
            result['preparedArticleRoute'] = route
    except (OSError, ValueError, TypeError, KeyError) as exc:
        result['errors'].append({'stage': 'prepared-article', 'reason': str(exc)[:240]})
    checked_assets={}
    hourly_by_route={}
    result['hourlyPipeline']={'status':'unknown','reason':'Public discovery has not completed','coverageCadenceAssumed':False}
    try:
        executable=shutil.which('google-chrome') or shutil.which('google-chrome-stable')
        if not executable:raise RuntimeError('Runner Chrome executable missing')
        result['browserExecutable']=executable
        # Wait a bounded interval for the production build to load this approved SOT.
        deadline=time.monotonic()+150
        while True:
            try:
                with urllib.request.urlopen(BASE+'/source-version.json',timeout=15) as response:identity=json.load(response)
                if identity.get('repository')=='SHTFTV/industryarmymarketing.com' and identity.get('sotSha256')==result['loadedHash']:
                    converged = (os.environ.get('GITHUB_EVENT_NAME') != 'push' or
                                 not os.environ.get('GITHUB_SHA') or
                                 identity.get('sourceCommit') == os.environ['GITHUB_SHA'])
                    for route,expected in media['browserPosts'].items():
                        with urllib.request.urlopen(BASE+route,timeout=15) as article_response: article_html=article_response.read().decode()
                        if expected['hero']['path'] not in article_html:converged=False;break
                    if converged:break
            except (OSError,ValueError):pass
            if time.monotonic()>=deadline:raise RuntimeError('Production approved SOT identity did not converge within150seconds')
            time.sleep(10)
        result['deploymentSourceCommit']=identity.get('sourceCommit')
        result['sourceBindingScope']='Observed production repository/SOT identity; full shared A-to-B provider transaction verification remains separate'
        try:
            discovery=discover_hourly(ROOT)
            hourly_by_route={item['route']:item for item in discovery['selected']}
            routes=list(dict.fromkeys(routes+list(hourly_by_route)))
            result['hourlyPipeline']={key:value for key,value in discovery.items() if key!='selected'}
            result['hourlyPipeline']['selectedBindings']=[{key:row[key] for key in ('route','title','campaignId','publishedAt','bodySha256','imageSha256','ageSeconds')} for row in discovery['selected']]
            result['hourlyPipeline']['newPublicationProof']='Awaiting actual selected page checks; discovery is not publication or taste approval'
            result['errors'].extend({'stage':'hourly-public-contract',**error} for error in discovery['invalidDueRows'])
            if discovery['unexpectedFutureRowsExcluded']:result['errors'].append({'stage':'hourly-public-discovery','reason':'Public response unexpectedly included future rows; excluded from browser routes','count':discovery['unexpectedFutureRowsExcluded']})
        except (OSError,ValueError,TypeError,KeyError) as exc:
            result['hourlyPipeline']={'status':'unknown','reason':type(exc).__name__+': '+str(exc)[:240],'coverageCadenceAssumed':False}
            result['errors'].append({'stage':'hourly-public-discovery','reason':result['hourlyPipeline']['reason']})
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=executable)
            try:
                result['browserVersion']=browser.version
                for width,height in [(1440,1000),(390,844)]:
                    page=browser.new_page(viewport={'width':width,'height':height})
                    for route in routes:
                        label=route.split('?')[0].strip('/').replace('/','-') or 'home'
                        check={'route':route,'width':width,'height':height}
                        try:
                            response=page.goto(BASE+route,wait_until='networkidle',timeout=45000)
                            if response.status!=200:raise AssertionError('HTTP status '+str(response.status))
                            expected=canonical_for(route)
                            if page.locator('link[rel="canonical"]').get_attribute('href')!=expected:raise AssertionError('Wrong canonical')
                            if page.locator('h1').count()!=1:raise AssertionError('Expected one visible page heading')
                            page.wait_for_function('''() => [...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth}).every(i=>i.complete&&i.naturalWidth>0)''',timeout=15000)
                            layout=page.evaluate('''() => ({width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,broken:[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&(!i.complete||!i.naturalWidth)}).length})''')
                            if layout['overflow'] or layout['broken']:raise AssertionError(f'Overflow or visible broken image: {layout}')
                            if route=='/guest-post' and 'Guest article submissions are currently closed' not in page.locator('body').inner_text():raise AssertionError('Guest article gate missing')
                            if route.startswith('/contact'):
                                check['enquiryMode']=page.locator('[data-enquiry-mode]').get_attribute('data-enquiry-mode')
                                if 'Article submissions are closed' not in page.locator('body').inner_text():raise AssertionError('Guest interest notice missing')
                            if route in browser_posts:
                                bound=browser_posts[route]
                                image_path=bound['hero']['path']
                                if page.locator('h1').inner_text()!=bound['title']:raise AssertionError('Article title differs from reviewed post')
                                if bound['disallowInlineMedia'] and page.locator('[data-iam-journal-article]').evaluate('''article=>[...article.querySelectorAll('img')].some(i=>(i.getAttribute('src')||'').split(/[?#]/)[0].toLowerCase().endsWith('.svg'))'''):raise AssertionError('Removed decorative SVG images remain in the live article')
                                article_text=page.locator('[data-iam-journal-article]').inner_text()
                                if any(paragraph not in article_text for paragraph in bound['requiredLiveParagraphs']):raise AssertionError('Required corrected image-provenance paragraph is missing')
                                hero=page.locator('[data-iam-journal-article] img[src="'+image_path+'"]')
                                if hero.count()!=1:raise AssertionError('Exact registered hero missing')
                                hero.scroll_into_view_if_needed()
                                page.wait_for_function('''src => [...document.images].some(i=>i.getAttribute('src')===src&&i.complete&&i.naturalWidth===1600&&i.naturalHeight===900)''',arg=image_path,timeout=15000)
                                for selector in ['meta[property="og:image"]','meta[name="twitter:image"]']:
                                    if page.locator(selector).get_attribute('content')!=BASE+bound['share']['path']:raise AssertionError('Registered sharing image mismatch')
                                check['imageGeometry']=hero.evaluate('''i=>({native:[i.naturalWidth,i.naturalHeight],display:[i.clientWidth,i.clientHeight],alt:i.alt,src:i.src,objectFit:getComputedStyle(i).objectFit})''')
                                geometry=check['imageGeometry']
                                if abs(geometry['display'][0]/geometry['display'][1]-16/9)>0.02:raise AssertionError('Registered hero is distorted or cropped')
                                caption=hero_caption(hero)
                                if caption.inner_text()!=bound['caption'] or hero.get_attribute('alt')!=bound['caption']:raise AssertionError('Exact photo credit/caption missing')
                                check['captionGeometry']=caption.evaluate('''p=>({fontSize:parseFloat(getComputedStyle(p).fontSize),width:p.clientWidth,scrollWidth:p.scrollWidth,text:p.innerText})''')
                                if check['captionGeometry']['fontSize']<12 or check['captionGeometry']['scrollWidth']>check['captionGeometry']['width']:raise AssertionError('Photo credit is too small or overflows')
                                check['liveAssets']={}
                                for kind in ('hero','share'):
                                    asset=bound[kind]
                                    if asset['path'] not in checked_assets:
                                        with urllib.request.urlopen(BASE+asset['path'],timeout=20) as asset_response: payload=asset_response.read()
                                        checked_assets[asset['path']]=hashlib.sha256(payload).hexdigest()
                                    if checked_assets[asset['path']]!=asset['sha256']:raise AssertionError('Live '+kind+' bytes differ from reviewed source')
                                    check['liveAssets'][kind]={'path':asset['path'],'sha256':checked_assets[asset['path']]}
                                hero.screenshot(path=str(output/(bound['slug']+'-hero-'+str(width)+'.png')))
                                caption.screenshot(path=str(output/(bound['slug']+'-credit-'+str(width)+'.png')))
                                check.update(sourcePostSha256=bound['sourcePostSha256'],sharingImage=BASE+bound['share']['path'],visualReviewStatus='separate-manual-review-required',liveArticleBindingScope='Title, caption, exact hero/share bytes, configured required paragraphs and SVG-removal check. Full live article body digest is not validated.')
                            if route in hourly_by_route:
                                check['hourlyBinding']=verify_hourly_page(page,hourly_by_route[route],response,width,output,checked_assets)
                            if route=='/blog':
                                check['registeredCards']=[]
                                for article_route,bound in browser_posts.items():
                                    card=page.locator('a[href="'+article_route+'"] img').first
                                    if not card.count():
                                        check['registeredCards'].append({'route':article_route,'status':'not-in-current-listing'});continue
                                    card.scroll_into_view_if_needed()
                                    page.wait_for_function('''src=>[...document.images].some(i=>i.getAttribute('src')===src&&i.complete&&i.naturalWidth===1600&&i.naturalHeight===900)''',arg=bound['hero']['path'],timeout=15000)
                                    if card.get_attribute('src')!=bound['hero']['path']:raise AssertionError('Registered card uses stale image')
                                    card.locator('xpath=../..').screenshot(path=str(output/(bound['slug']+'-card-'+str(width)+'.png')))
                                    check['registeredCards'].append({'route':article_route,'status':'passed','path':bound['hero']['path']})
                            page.screenshot(path=str(output/(label+'-'+str(width)+'.png')))
                            check.update(status='passed',layout=layout,canonical=expected,screenshot=label+'-'+str(width)+'.png')
                        except Exception as exc:
                            check.update(status='failed',reason=type(exc).__name__+': '+str(exc)[:240]);result['errors'].append(check)
                            try:page.screenshot(path=str(output/(label+'-'+str(width)+'-failed.png')))
                            except Exception:pass
                        result['checks'].append(check)
                    page.close()
            finally:browser.close()
        for route in ['/rss.xml','/sitemap.xml']:
            with urllib.request.urlopen(BASE+route,timeout=20) as response:
                body=response.read().decode();assert response.status==200 and 'naturopaths-io-welcome-clearer-health-questions' in body
        if rules(ROOT,remote=os.environ.get('GITHUB_ACTIONS')=='true')['hashes']!=loaded['hashes']:raise RuntimeError('Canonical approved SOT changed during checker run')
        result['status']='failed' if result['errors'] else 'mechanical-pass-review-pending'
        result['proofBoundary']='Real rendered artifacts; no automatic taste/rights/editorial approval, private intake proof, new publication or whole-site certification'
    except Exception as exc:
        result['status']='failed';result['errors'].append({'stage':'checker','reason':type(exc).__name__+': '+str(exc)[:300]})
    finally:
        result['completedAt']=dt.datetime.now(dt.timezone.utc).isoformat()
        (output/'result.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
        if os.environ.get('GITHUB_ACTIONS')=='true':
            public_notice=notice(result,os.environ)
            if public_notice:print(public_notice)
    if result['status']=='failed':raise SystemExit(1)
if __name__=='__main__':main()


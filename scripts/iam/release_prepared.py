"""Release reviewed IAM packages through the repository's production branch."""
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sys
import time
from urllib.error import HTTPError
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
QUEUE = ROOT / 'operations/iam/prepared-posts'
JOURNAL = ROOT / 'artifacts/industry-army/src/data/buildJournal.json'
PUBLIC = ROOT / 'artifacts/industry-army/public'
ORIGIN = 'https://www.industryarmymarketing.com'
SLUG = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
PT = ZoneInfo('America/Los_Angeles')


def read(path):
    return json.loads(path.read_text())


def fetch(path):
    with urlopen(Request(ORIGIN + path, headers={'Cache-Control': 'no-cache'}), timeout=12) as response:
        return response.read()


def due_packages(now):
    packages = []
    for path in QUEUE.glob('*/post.json'):
        package = read(path)
        release_at = datetime.fromisoformat(package['releaseAt'])
        if release_at.tzinfo is None:
            raise ValueError(f'Missing time zone: {path}')
        if package.get('status') == 'approved' and release_at <= now:
            packages.append((release_at, path, package))
    return sorted(packages)


def validate(path, package):
    post = package['article']
    slug = post['slug']
    if not SLUG.fullmatch(slug) or path.parent.name != slug:
        raise ValueError(f'Invalid article slug: {slug}')
    rich = post['richContent']
    body = ' '.join([rich['intro'], *(p for s in rich['sections'] for p in s['paragraphs'])])
    body = re.sub(r'\]\(https?://[^)]+\)|https?://\S+', '', body)
    if len(re.findall(r"\b[\w]+(?:['’-][\w]+)*\b", body)) < 2000 or len(post['faqs']) < 6:
        raise ValueError(f'Incomplete editorial package: {slug}')
    if not post['title'] or not post['metaDescription'] or not rich['sources']:
        raise ValueError(f'Missing editorial fields: {slug}')
    source = path.with_name('featured.jpg')
    if hashlib.sha256(source.read_bytes()).hexdigest() != package['mediaSha256']:
        raise ValueError(f'Media hash mismatch: {slug}')
    if not post['imageAlt'] or not post['imageCaption']:
        raise ValueError(f'Missing media description or credit: {slug}')
    return post, source


def prepare(now):
    waiting = due_packages(now)
    if not waiting:
        return ''
    _, path, package = waiting[0]
    post, source = validate(path, package)
    slug = post['slug']
    journal = read(JOURNAL)
    existing = next((item for item in journal if item['slug'] == slug), None)
    if existing:
        if existing.get('preparedQueueId') != package['id']:
            raise ValueError(f'Slug already exists in the journal: {slug}')
        return slug  # An earlier push succeeded. Recheck production before releasing another article.

    try:
        fetch('/blog/' + slug)
    except HTTPError as error:
        if error.code != 404:
            raise
    else:
        raise ValueError(f'Slug already exists in production: {slug}')

    destination = PUBLIC / 'journal' / 'prepared' / (slug + '.jpg')
    if destination.exists():
        raise ValueError(f'Existing asset at release destination: {slug}')
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, destination)
    image = '/' + destination.relative_to(PUBLIC).as_posix()
    local = now.astimezone(PT)
    post.update(image=image, ogImage=image, ogImageAlt=post['imageAlt'],
                publishedAt=now.isoformat(timespec='seconds'),
                date=f'{local:%B} {local.day}, {local.year}', preparedQueueId=package['id'])
    JOURNAL.write_text(json.dumps([post, *journal], indent=2, ensure_ascii=False) + '\n')
    return slug


def verify(slug):
    path = QUEUE / slug / 'post.json'
    package = read(path)
    post = next(item for item in read(JOURNAL) if item['slug'] == slug)
    canonical = ORIGIN + '/blog/' + slug
    for attempt in range(24):
        try:
            article = fetch('/blog/' + slug).decode()
            head = article.split('</head>', 1)[0]
            if not re.search(r'<link\b[^>]*rel="canonical"[^>]*href="' + re.escape(canonical) + '"', head):
                raise ValueError('Canonical missing')
            if 'BlogPosting' not in article or not re.search(r'<h1(?: |>).*?</h1>', article, re.S):
                raise ValueError('Article markup missing')
            if hashlib.sha256(fetch(post['image'])).hexdigest() != package['mediaSha256']:
                raise ValueError('Live image differs from the reviewed asset')
            rss = ET.fromstring(fetch('/rss.xml'))
            sitemap = ET.fromstring(fetch('/sitemap.xml'))
            if canonical not in {n.findtext('link') for n in rss.findall('./channel/item')}:
                raise ValueError('RSS entry missing')
            if canonical not in {n.text for n in sitemap.findall('{*}url/{*}loc')}:
                raise ValueError('Sitemap entry missing')
            if f'href="/blog/{slug}"' not in fetch('/blog').decode():
                raise ValueError('Build Journal link missing')
        except (OSError, ValueError, ET.ParseError) as error:
            print(f'Production check {attempt + 1}: {error}', flush=True)
            time.sleep(10)
        else:
            package.update(status='released', verifiedAt=datetime.now(timezone.utc).isoformat(),
                           publishedAt=post['publishedAt'], publicUrl=canonical,
                           runUrl=os.environ.get('IAM_PREPARED_RUN_URL'))
            path.write_text(json.dumps(package, indent=2, ensure_ascii=False) + '\n')
            print(canonical)
            return
    raise RuntimeError(f'Production verification is pending: {canonical}')


if __name__ == '__main__':
    if sys.argv[1:] == ['prepare']:
        print(prepare(datetime.now(timezone.utc)))
    elif len(sys.argv) == 3 and sys.argv[1] == 'verify' and SLUG.fullmatch(sys.argv[2]):
        verify(sys.argv[2])
    else:
        raise SystemExit('Use prepare or verify SLUG')

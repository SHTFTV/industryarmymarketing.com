import test from 'node:test';
import assert from 'node:assert/strict';
import { dueRows, withGuides, guideBySlug } from '../lib/contractor-series.mjs';
import article, { renderJournalArticle } from '../api/journal-article.mjs';
import listing from '../api/journal-listing.mjs';
import discovery from '../api/journal-discovery.mjs';
import { journalOrigin } from '../lib/iam-journal-runtime.mjs';

const rows = dueRows(Infinity).reverse();
const shell = '<html><head><title>Old</title></head><body><div id="root" data-journal-runtime-shell></div></body></html>';
async function get(handler, query) {
  const response = {
    setHeader() { return this }, status(code) { this.code = code; return this },
    send(body) { this.body = body }, end() {}
  };
  await handler({method:'GET', query}, response);
  return response;
}
test('unique slugs and finite batch', () => {
  assert.equal(rows.length, 24);
  assert.equal(new Set(rows.map(r => r.slug)).size, rows.length);
  assert.equal(guideBySlug('unrelated'), undefined);
  const old = {...rows[0].seriesPost, ogImage: undefined};
  assert.ok(renderJournalArticle(shell, old).includes('property="og:image" content="'+journalOrigin+old.image+'"'));
});
for (const [i, row] of rows.entries()) test(row.slug, async t => {
  const { slug, published_at, seriesPost: post } = row;
  const time = Date.parse(published_at);
  if (i) assert.equal(time - Date.parse(rows[i-1].published_at), 14400000);
  assert.equal(guideBySlug(slug, time - 1), null);
  assert.equal(guideBySlug(slug, time), post);
  assert.equal(withGuides([row], time - 1).length, i);
  assert.equal(withGuides([row], time).length, i + 1);
  const {intro, sections, sources} = post.richContent;
  const copy = [intro, ...sections.flatMap(s => s.paragraphs)].join(' ').replace(/\]\([^)]+\)/g, ']');
  assert.ok(copy.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu).length >= 2000);
  assert.ok(sources.length && sources.every(s => s.href.startsWith('https://')));
  t.mock.method(globalThis,'fetch', async url => {
    const path = new URL(url).pathname;
    return new Response(path === '/journal-runtime-shell' ? shell :
      path === '/journal-listing-base' ? '<div id="root"><h1>Journal</h1></div>' :
      path.endsWith('.xml') ? '<rss version="2.0"><urlset xmlns="test"></urlset></rss>' : '[]');
  });
  for (const live of [false,true]) {
    const clock = t.mock.method(Date,'now', () => live ? time : time - 1);
    const page = await get(article,{slug});
    assert.equal(page.code, live ? 200 : 404);
    if (live) {
      for (const tag of ['rel="canonical" href="'+journalOrigin+'/blog/'+slug+'"',
        'property="og:image" content="'+journalOrigin+post.ogImage+'"',
        'name="twitter:image" content="'+journalOrigin+post.ogImage+'"', 'Editorial illustration',
        post.image, 'BlogPosting', published_at, '/contractor-marketing/']) assert.ok(page.body.includes(tag),tag);
    }
    for (const [handler,query] of [[listing,{}],[listing,{series:'contractor-guides', slug}],
      [discovery,{format:'rss',canonical:'1'}],[discovery,{format:'sitemap',canonical:'1'}]]) {
      const result = await get(handler,query);
      assert.equal(result.code,200);
      assert.equal(result.body.includes(slug), live, JSON.stringify(query));
    }
    clock.mock.restore();
  }
});

import { homepageJournal } from '../artifacts/industry-army/src/lib/homepageJournal.mjs';
import { fetchNetworkPosts, mergePosts } from '../artifacts/industry-army/src/lib/networkPosts.mjs';
test('homepage refresh merges released guides even during an upstream outage', async t => {
  const originalWindow = globalThis.window;
  try {
    globalThis.window = { location: { origin: journalOrigin } };
    t.mock.method(globalThis,'fetch', async url => {
      if (new URL(url).pathname !== '/api/journal-listing') throw new Error('offline');
      return new Response((await get(listing,{series:'contractor-guides'})).body);
    });
    for(const [i,row] of rows.entries()) {
      const clock = t.mock.method(Date, 'now', () => Date.parse(row.published_at));
      const incoming = await fetchNetworkPosts();
      const journal = homepageJournal(mergePosts([rows[0].seriesPost], incoming));
      assert.equal(journal.length, i+1);
      assert.equal(journal[0].slug, row.slug);
      clock.mock.restore();
    }
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const manifest = JSON.parse(readFileSync(new URL('../docs/contractor-series.json', import.meta.url), 'utf8'));
function jpegSize(bytes) {
  assert.equal(bytes.readUInt16BE(0),0xffd8);
  for(let i=2;i<bytes.length-9;i+=2+bytes.readUInt16BE(i+2)) {
    if ([0xffc0,0xffc1,0xffc2].includes(bytes.readUInt16BE(i)))
      return [bytes.readUInt16BE(i+7), bytes.readUInt16BE(i+5)];
  }
  throw new Error('No JPEG frame');
}
for (const [i,row] of rows.entries()) test('media and ledger '+row.slug, () => {
  const entry = manifest.articles[i];
  assert.equal(entry.slug,row.slug);
  assert.equal(entry.release,row.published_at);
  assert.ok(entry.illustration && row.seriesPost.imageAlt);
  for (const [path,hash,size] of [
    [row.seriesPost.image,entry.heroGitBlob,[1600,900]],
    [row.seriesPost.ogImage,entry.cardGitBlob,[1200,630]]]) {
    const bytes = readFileSync(new URL('../artifacts/industry-army/public'+path,import.meta.url));
    assert.deepEqual(jpegSize(bytes),size);
    const actual = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    assert.equal(actual,hash);
  }
});

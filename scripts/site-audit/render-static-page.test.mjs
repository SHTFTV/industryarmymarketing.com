import assert from 'node:assert/strict';
import test from 'node:test';
import { renderStaticPage } from '../../artifacts/industry-army/scripts/render-static-page.mjs';

const template = '<html><head><title>Fallback</title></head><body><div id="root"></div></body></html>';
const canonical = '<link rel="canonical" href="https://www.industryarmymarketing.com/pricing"/>';
const content = '<main><h1>Pricing</h1><meta itemProp="name" content="Pricing"/></main>';

test('moves React 19 metadata into the head and keeps page markup in the hydration root', () => {
  const html = renderStaticPage(template, { html: '<title>Pricing</title>' + canonical + content }, '/pricing');
  assert.match(html, new RegExp('<head><title>Pricing</title>' + canonical + '</head>'));
  assert.ok(html.includes('<div id="root">' + content + '</div>'));
  assert.equal(html.split(canonical).length, 2);
  assert.doesNotMatch(html, /Fallback/);
});

test('rejects missing, conflicting and duplicate canonicals on published pages', () => {
  for (const head of ['', canonical + canonical, canonical.replace('/pricing', '/')]) {
    assert.throws(() => renderStaticPage(template, { html: head + content }, '/pricing'), /self-referencing canonical/);
  }
});

test('puts noindex in the head for static 404 responses without inventing a canonical', () => {
  const html = renderStaticPage(template, { html: '<title>404</title><meta name="robots" content="noindex"/><main>Not found</main>' }, null);
  assert.match(html, /<head><title>404<\/title><meta name="robots" content="noindex"\/><\/head>/);
  assert.doesNotMatch(html, /canonical/);
});

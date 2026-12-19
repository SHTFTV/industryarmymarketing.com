import { fetchNetworkRows } from '../artifacts/industry-army/src/lib/networkPosts.mjs';
import { escapeMarkup as h, readBuiltAsset, withdrawnSlug } from '../lib/iam-journal-runtime.mjs';

import { dueRows, withGuides } from '../lib/contractor-series.mjs';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const fields = 'slug,title,image_url,published_at';

export function renderLatestLinks(template, rows) {
  const now = Date.now();
  const seen = new Set();
  const links = [];
  for (const { slug, title, image_url, published_at } of rows) {
    const published = Date.parse(published_at);
    if (!slugPattern.test(slug ?? '') || slug === withdrawnSlug || seen.has(slug)
        || !title || !image_url || !Number.isFinite(published) || published > now) continue;
    seen.add(slug);
    const href = `/blog/${slug}`;
    if (!template.includes(`href="${href}"`)) {
      links.push(`<li><a class="underline hover:text-primary" href="${href}">${h(title)}</a></li>`);
    }
    if (seen.size === 12) break;
  }
  if (!links.length) return template;

  const section = `<section id="iam-server-latest-journal" class="container mx-auto px-4 py-6"><h2 class="text-xl font-semibold">Latest from the Build Journal</h2><ul class="mt-3 list-disc space-y-2 pl-5">${links.join('')}</ul></section>`;
  return template.replace('</h1>', headingEnd => headingEnd + section);
}

export default async function handler(request, response) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return response.setHeader('Allow', 'GET, HEAD').status(405).end();
  }

  if (request.query?.series === 'contractor-guides') {
    response.setHeader('Content-Type','application/json; charset=utf-8');
    response.setHeader('Cache-Control','public, max-age=0, s-maxage=30');
    const {slug} = request.query;
    const rows = dueRows().filter(row => !slug || row.slug === slug);
    return request.method === 'HEAD' ? response.status(200).end() : response.status(200).send(JSON.stringify(rows));
  }
  try {
    const [template, rows] = await Promise.all([
      readBuiltAsset('/journal-listing-base', '<div id="root">'),
      fetchNetworkRows(fields, AbortSignal.timeout(4000)).catch(() => null),
    ]);
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.setHeader('Cache-Control', rows ? 'public, max-age=0, s-maxage=30' : 'no-store');
    return request.method === 'HEAD'
      ? response.status(200).end()
      : response.status(200).send(renderLatestLinks(template, withGuides(rows ?? [])));
  } catch {
    return response.setHeader('Cache-Control', 'no-store').status(503).end();
  }
}

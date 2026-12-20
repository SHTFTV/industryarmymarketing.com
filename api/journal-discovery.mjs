import { withGuides } from '../lib/contractor-series.mjs';
import { fetchNetworkRows } from '../artifacts/industry-army/src/lib/networkPosts.mjs';
import { escapeMarkup as escapeXml, journalOrigin as site, readBuiltAsset, withdrawnSlug } from '../lib/iam-journal-runtime.mjs';

const fields = 'slug,title,excerpt,image_url,published_at';
const declaration = '<?xml version="1.0" encoding="UTF-8"?>';
function retainBaseEntries(base, tags, getUrl, live) {
  const [open, close] = tags;
  const seen = new Set(live.map(record => record.url));
  const filtered = [];
  for (const match of base.matchAll(new RegExp(`<${open}>[\\s\\S]*?<\\/${close}>`, 'g'))) {
    const url = getUrl(match[0]);
    if (!url || url.split('/').at(-1) === withdrawnSlug || seen.has(url)) continue;
    seen.add(url);
    filtered.push(match[0]);
  }
  return filtered;
}

export default async function handler(request, response) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return response.setHeader('Allow', 'GET, HEAD').status(405).end();
  }

  const { format, canonical } = request.query;
  if (format !== 'rss' && format !== 'sitemap') return response.status(404).end();

  let rows, base;
  try {
    [rows, base] = await Promise.all([
      fetchNetworkRows(fields, AbortSignal.timeout(4000)).catch(error => {
        if (canonical !== '1') throw error;
        return null;
      }),
      canonical === '1'
        ? readBuiltAsset(`/journal-base-${format}.xml`, format === 'rss' ? '<rss ' : '<urlset ')
        : '',
    ]);
  } catch {
    return response.setHeader('Cache-Control', 'no-store').status(503).end();
  }
  if (rows === null && !withGuides([]).length) {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', format === 'rss' ? 'application/rss+xml; charset=utf-8' : 'application/xml; charset=utf-8');
    return request.method === 'HEAD' ? response.status(200).end() : response.status(200).send(base);
  }

  const now = Date.now();
  const seen = new Set();
  const records = [];
  for (const row of withGuides(rows ?? [])) {
    const published = new Date(row.published_at);
    if (!row.title || !row.image_url || !row.published_at || !Number.isFinite(+published) || +published > now) continue;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug) || row.slug === withdrawnSlug || seen.has(row.slug)) continue;
    seen.add(row.slug);
    records.push({ ...row, published, url: site + '/blog/' + row.slug });
  }

  let xml;
  if (format === 'sitemap') {
    const entries = records.map(({ url, published }) =>
      `<url><loc>${url}</loc><lastmod>${published.toISOString().slice(0, 10)}</lastmod></url>`);
    entries.push(...retainBaseEntries(base, ['url','url'], entry => entry.match(/<loc>([^<]+)<\/loc>/)?.[1], records));
    const root = base.match(/<urlset\b[^>]*>/)?.[0] ?? '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    xml = declaration + '\n' + root + '\n' + entries.join('\n') + '\n</urlset>';
  } else {
    const entries = records.map(({ url, title, excerpt, published }) =>
      `<item><title>${escapeXml(title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${published.toUTCString()}</pubDate><description>${escapeXml(excerpt)}</description></item>`);
    entries.push(...retainBaseEntries(base, ['item','item'], entry => entry.match(/<link>([^<]+)<\/link>/)?.[1], records));
    const root = base.match(/<rss\b[^>]*>/)?.[0] ?? '<rss version="2.0">';
    xml = declaration + '\n' + root + '<channel>\n' +
      `<title>Industry Army Marketing Live Journal</title><link>${site}/blog</link><description>Live articles from the Industry Army Marketing Build Journal.</description>\n` +
      entries.join('\n') + '\n</channel></rss>';
  }

  response.setHeader('Cache-Control', rows === null ? 'no-store' : 'public, max-age=0, s-maxage=30');
  response.setHeader('Content-Type', format === 'rss' ? 'application/rss+xml; charset=utf-8' : 'application/xml; charset=utf-8');
  return request.method === 'HEAD' ? response.status(200).end() : response.status(200).send(xml);
}

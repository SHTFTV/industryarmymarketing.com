import { fetchNetworkRows } from '../artifacts/industry-army/src/lib/networkPosts.mjs';

const site = 'https://www.industryarmymarketing.com';
const fields = 'slug,title,excerpt,image_url,published_at';
const declaration = '<?xml version="1.0" encoding="UTF-8"?>';
const withdrawn = 'steelstud-ca-industry-marketing-project-content-guide';

function escapeXml(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export default async function handler(request, response) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return response.setHeader('Allow', 'GET, HEAD').status(405).end();
  }

  const { format } = request.query;
  if (format !== 'rss' && format !== 'sitemap') return response.status(404).end();

  let rows;
  try {
    rows = await fetchNetworkRows(fields, AbortSignal.timeout(4000));
  } catch {
    return response.setHeader('Cache-Control', 'no-store').status(503).end();
  }

  const now = Date.now();
  const seen = new Set();
  const records = [];
  for (const row of rows) {
    const published = new Date(row.published_at);
    if (!row.title || !row.image_url || !row.published_at || !Number.isFinite(+published) || +published > now) continue;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug) || row.slug === withdrawn || seen.has(row.slug)) continue;
    seen.add(row.slug);
    records.push({ ...row, published, url: site + '/blog/' + row.slug });
  }

  let xml;
  if (format === 'sitemap') {
    const entries = records.map(({ url, published }) =>
      `<url><loc>${url}</loc><lastmod>${published.toISOString().slice(0, 10)}</lastmod></url>`);
    xml = declaration + '\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join('\n') + '\n</urlset>';
  } else {
    const entries = records.map(({ url, title, excerpt, published }) =>
      `<item><title>${escapeXml(title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${published.toUTCString()}</pubDate><description>${escapeXml(excerpt)}</description></item>`);
    xml = declaration + '\n<rss version="2.0"><channel>\n' +
      `<title>Industry Army Marketing Live Journal</title><link>${site}/blog</link><description>Live articles from the Industry Army Marketing Build Journal.</description>\n` +
      entries.join('\n') + '\n</channel></rss>';
  }

  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
  response.setHeader('Content-Type', format === 'rss' ? 'application/rss+xml; charset=utf-8' : 'application/xml; charset=utf-8');
  return request.method === 'HEAD' ? response.status(200).end() : response.status(200).send(xml);
}

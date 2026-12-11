const origin = 'https://www.industryarmymarketing.com';
const leadingMetadata = /^(?:\s*(?:<title\b[^>]*>[\s\S]*?<\/title>|<(?:link|meta)\b(?:"[^"]*"|'[^']*'|[^'">])*\/?>))+/i;
const canonicalLink = /<link\b(?=[^>]*\brel=["']canonical["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi;

export function renderStaticPage(template, { html, head }, route) {
  // React 19 writes hoisted metadata before the first element when rendering a
  // fragment. Move that preamble out of the hydration root into the actual head.
  const preamble = html.match(leadingMetadata)?.[0] ?? '';
  const markup = html.slice(preamble.length);
  const helmetHead = ['title', 'meta', 'link', 'script']
    .map(key => head?.[key]?.toString() || '').join('');
  const metadata = preamble + helmetHead;
  const canonicals = [...metadata.matchAll(canonicalLink)];
  if (route !== null && (canonicals.length !== 1 || canonicals[0][1] !== origin + route)) {
    throw new Error(`Expected one self-referencing canonical for ${route}`);
  }

  const page = template
    .replace(canonicalLink, '')
    .replace(/<meta\b[^>]*(?:name="description"|property="og:[^"]+"|name="twitter:[^"]+")[^>]*>/g, '');
  const withoutFallbackTitle = /<title\b/i.test(metadata)
    ? page.replace(/<title>[\s\S]*?<\/title>/i, '')
    : page;

  return withoutFallbackTitle
    .replace('</head>', () => metadata + '</head>')
    .replace('<div id="root"></div>', () => '<div id="root">' + markup + '</div>');
}

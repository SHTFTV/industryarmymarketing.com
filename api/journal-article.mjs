import { fetchNetworkPost } from '../artifacts/industry-army/src/lib/networkPosts.mjs';
import { escapeMarkup as h, journalOrigin, readBuiltAsset, withdrawnSlug } from '../lib/iam-journal-runtime.mjs';

import { guideBySlug } from '../lib/contractor-series.mjs';

const root = '<div id="root" data-journal-runtime-shell></div>';

function safeUrl(value) {
  try {
    const url = new URL(value, journalOrigin);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

function paragraphs(block) {
  return block.split(/\n\s*\n/).filter(Boolean).map(text => {
    const linked = text.split(/(\[[^\]\n]+\]\([^)\n]+\))/g).map(piece => {
      const match = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(piece);
      const href = match && safeUrl(match[2]);
      return href ? `<a href="${h(href)}">${h(match[1])}</a>` : h(piece);
    }).join('');
    return `<p class="mb-5 leading-relaxed">${linked}</p>`;
  }).join('');
}

function json(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function renderJournalArticle(template, post) {
  const canonical = `${journalOrigin}/blog/${post.slug}`;
  const image = safeUrl(post.image);
  const card = (post.ogImage && safeUrl(post.ogImage)) || image;
  const title = h(post.title);
  const description = h(post.metaDescription);
  const { intro, sections, sources } = post.richContent;
  const faq = post.faqs.map(({q, a}) => ({'@type':'Question', name:q, acceptedAnswer:{'@type':'Answer', text:a}}));
  const article = {
    '@type':'BlogPosting', '@id':canonical+'#article', mainEntityOfPage:canonical,
    headline:post.title, description:post.metaDescription, datePublished:post.publishedAt,
    dateModified:post.publishedAt, inLanguage:'en-CA', image,
    author:{'@type':post.editorialSeries ? 'Organization' : 'Person', name:post.authorName},
    publisher:{'@type':'Organization', name:'Industry Army Marketing', url:journalOrigin},
    citation:sources.map(({href}) => safeUrl(href)).filter(Boolean),
  };
  const graph = [article];
  if (faq.length) graph.push({'@type':'FAQPage', mainEntity:faq});
  const metadata = `<title>${title} | Industry Army Marketing</title><meta name="description" content="${description}"><link rel="canonical" href="${canonical}"><meta property="og:type" content="article"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${h(card)}"><meta property="og:image:alt" content="${h(post.ogImageAlt || post.imageAlt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${h(card)}"><script type="application/ld+json">${json({'@context':'https://schema.org','@graph':graph})}</script>`;
  const body = `<main class="container mx-auto px-4 pt-20 pb-16 max-w-4xl"><nav aria-label="Breadcrumb"><a href="/">Industry Army Marketing</a> / <a href="/blog">Build Journal</a></nav><article><header class="my-8"><h1 class="font-display text-4xl md:text-5xl mb-5">${title}</h1><p class="mb-4">${h(post.excerpt)}</p><p>By ${h(post.authorName)} · <time datetime="${h(post.publishedAt)}">${h(post.date)}</time></p></header>${post.textOnly ? '' : `<img class="w-full rounded-lg mb-8" src="${h(image)}" alt="${h(post.imageAlt)}" fetchpriority="high">`}${post.imageCaption ? `<p class="mb-8 text-sm">${h(post.imageCaption)}</p>` : ''}${paragraphs(intro)}${sections.map(section => `<section class="mb-10"><h2 class="font-display text-2xl mb-4">${h(section.heading)}</h2>${section.paragraphs.map(paragraphs).join('')}</section>`).join('')}${faq.length ? `<section><h2 class="font-display text-2xl mb-4">Frequently asked questions</h2>${post.faqs.map(({q,a}) => `<h3 class="font-medium">${h(q)}</h3>${paragraphs(a)}`).join('')}</section>` : ''}${sources.length ? `<section class="mt-8"><h2 class="font-display text-2xl mb-4">Sources</h2><ul class="list-disc pl-5">${sources.filter(({href}) => safeUrl(href)).map(({href,label}) => `<li><a href="${h(safeUrl(href))}">${h(label)}</a></li>`).join('')}</ul></section>` : ''}</article></main>`;
  return template
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\b[^>]*(?:name="description"|property="og:[^"]+"|name="twitter:[^"]+")[^>]*>/gi, '')
    .replace(/<link\b[^>]*rel="canonical"[^>]*>/gi, '')
    .replace('</head>', metadata + '</head>')
    .replace(root, `<div id="root">${body}</div><script id="iam-journal-post" type="application/json">${json(post)}</script>`);
}

export default async function handler(request, response) {
  if (!['GET', 'HEAD'].includes(request.method)) {
    return response.setHeader('Allow', 'GET, HEAD').status(405).end();
  }
  const {slug} = request.query;
  if (typeof slug !== 'string' || slug === withdrawnSlug) {
    return response.setHeader('Cache-Control', 'no-store').status(404).end();
  }
  try {
    const scheduled = guideBySlug(slug);
    const post = scheduled === undefined ? await fetchNetworkPost(slug, AbortSignal.timeout(4000)) : scheduled;
    if (!post) {
      return response.setHeader('Cache-Control', 'no-store').status(404).end();
    }
    const template = await readBuiltAsset('/journal-runtime-shell', root);
    response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    return request.method === 'HEAD' ? response.status(200).end() : response.status(200).send(renderJournalArticle(template, post));
  } catch {
    return response.setHeader('Cache-Control', 'no-store').status(503).end();
  }
}

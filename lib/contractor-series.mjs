import p0 from '../content/contractor-series/vancouver-plumbing-seo-strata-booking-page.mjs';
import p1 from '../content/contractor-series/burnaby-restaurant-plumbing-bid-invitation.mjs';
import p2 from '../content/contractor-series/calgary-water-heater-quote-photo-guide.mjs';
import p3 from '../content/contractor-series/vancouver-roofing-seo-strata-bid-comparison.mjs';
import p4 from '../content/contractor-series/burnaby-commercial-roofing-seo-occupied-building.mjs';
import p5 from '../content/contractor-series/calgary-roofing-seo-hail-photo-report.mjs';
import p6 from '../content/contractor-series/vancouver-electrician-seo-ev-charging-council-agenda.mjs';
import p7 from '../content/contractor-series/burnaby-office-lighting-upgrade-room-schedule.mjs';
import p8 from '../content/contractor-series/calgary-electrician-marketing-detached-garage-brief.mjs';
import { markdownToRich } from '../artifacts/industry-army/src/lib/networkPosts.mjs';
import { journalOrigin } from './iam-journal-runtime.mjs';

const first = Date.parse('2026-12-19T19:00:00Z');
const interval = 4 * 60 * 60 * 1000;
const batch = [p0, p1, p2, p3, p4, p5, p6, p7, p8];
const rows = batch.map((article, index) => {
  const { body, sources, ...fields } = article;
  const { slug, excerpt, title, imageAlt, trade } = fields;
  const publishedAt = new Date(first + index * interval).toISOString();
  const image = '/journal/contractors/' + slug + '.jpg';
  const seriesPost = {
    ...fields, publishedAt, image, metaDescription: excerpt,
    date: new Date(publishedAt).toLocaleDateString('en-CA', {
      timeZone: 'America/Vancouver', month: 'long', day: 'numeric', year: 'numeric'
    }),
    ogImage: image.replace('.jpg', '-share.jpg'), ogImageAlt: imageAlt,
    imageCaption: 'Editorial illustration by Industry Army Marketing, created with AI. Illustrative scene only.',
    brand: 'Industry Army Marketing', authorName: 'Industry Army Marketing',
    imageKey: 'build-journal', tradeShort: trade, category: 'Build Journal',
    video: null, editorialSeries: true, pain: '', detail: '', process: '',
    cta: { eyebrow: 'Industry Army Marketing', heading: 'Bring a recent estimate request',
      body: 'Walk through how a customer finds your work and asks for a quote.',
      buttonText: 'Explore contractor marketing', buttonHref: '/contractor-marketing/' },
    contactBusiness: 'iam', campaignSite: 'industryarmymarketing.com', campaignLabel: title,
    faqs: [], richContent: { ...markdownToRich(body.join('\n\n')), sources }
  };
  return { slug, title, excerpt, published_at: publishedAt, image_url: journalOrigin + image, seriesPost };
}).reverse();
const bySlug = new Map(rows.map(row => [row.slug, row]));

// Only unknown slugs may fall through to the network journal.
export function guideBySlug(slug, now = Date.now()) {
  const row = bySlug.get(slug);
  if (!row) return undefined;
  return Date.parse(row.published_at) <= now ? row.seriesPost : null;
}

export function dueRows(now = Date.now()) {
  return rows.filter(row => Date.parse(row.published_at) <= now);
}

export function withGuides(network, now = Date.now()) {
  return [...dueRows(now), ...network.filter(row => !bySlug.has(row.slug))]
    .sort((a,b) => Date.parse(b.published_at) - Date.parse(a.published_at));
}

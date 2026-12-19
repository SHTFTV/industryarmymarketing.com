const ENDPOINT = "https://ppdnkogmsfwhhknayolb.supabase.co/rest/v1/posts";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBwZG5rb2dtc2Z3aGhrbmF5b2xiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc2MjQ5NTMsImV4cCI6MjEwMzIwMDk1M30.ms-jCItS0WZ25Zts53KyAa5X9a5MdQONHytTtILIJJQ";
const CITIES = [["vancouver","Vancouver","BC"],["toronto","Toronto","ON"],["edmonton","Edmonton","AB"],["calgary","Calgary","AB"],["winnipeg","Winnipeg","MB"],["ottawa","Ottawa","ON"],["montreal","Montreal","QC"],["victoria","Victoria","BC"]];
export function markdownToRich(body) {
  const text = String(body || "").replace(/\r\n/g, "\n").trim();
  const chunks = text.split(/\n(?=## )/);
  const intro = (chunks[0] || "").trim();
  const sections = chunks.slice(1).map((chunk) => {
    const [head, ...rest] = chunk.split("\n");
    const paragraphs = rest.join("\n").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    return { heading: head.replace(/^#+\s*/, "").trim(), paragraphs };
  }).filter((section) => section.heading);
  return { intro, sections };
}
function cityOf(slug, title) {
  const blob = `${slug} ${title}`.toLowerCase();
  for (const [key, city, province] of CITIES) if (blob.includes(key)) return { city, province };
  return { city: "Canada", province: "BC" };
}
export function rowToPost(row) {
  if (row?.seriesPost && row.seriesPost.slug === row.slug && Date.parse(row.published_at) <= Date.now()) return row.seriesPost;
  if (!row?.slug || !row.title || !row.image_url || !row.published_at) return null;
  const when = new Date(row.published_at);
  if (!Number.isFinite(when.getTime()) || when.getTime() > Date.now()) return null;
  const place = cityOf(row.slug, row.title);
  const rich = markdownToRich(row.body_md);
  const date = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric", year: "numeric" }).format(when);
  return {
    brand: "Industry Army Marketing", trade: "Industry publishing", tradeShort: "industry publishing", plural: "businesses", video: null, imageKey: "build-journal",
    city: place.city, province: place.province, category: "Build Journal", pain: "", detail: "", process: "", authorName: "Colin Hamilton", contactBusiness: "iam", campaignSite: "industryarmymarketing.com",
    slug: row.slug, title: row.title, cardTitle: row.title, excerpt: row.excerpt || "", metaDescription: row.meta_description || row.excerpt || row.title,
    campaignLabel: String(row.title).split(":")[0].slice(0, 48), image: row.image_url, ogImage: row.image_url, imageAlt: row.image_alt || row.title, ogImageAlt: row.image_alt || row.title,
    publishedAt: row.published_at, date,
    faqs: Array.isArray(row.faq) ? row.faq.filter((item) => item?.q && item?.a) : [],
    richContent: { intro: rich.intro, sections: rich.sections, sources: Array.isArray(row.sources) ? row.sources.filter((source) => source?.url && source?.title).map((source) => ({ href: source.url, label: source.title })) : [] },
  };
}
async function networkOnly(fields, signal, slug) {
  const url = new URL(ENDPOINT);
  url.searchParams.set("site", "eq.industryarmymarketing.com");
  url.searchParams.set("status", "eq.published");
  url.searchParams.set("published_at", `lte.${new Date().toISOString()}`);
  url.searchParams.set("select", fields);
  url.searchParams.set("order", "published_at.desc");
  url.searchParams.set("limit", slug ? "1" : "1000");
  if (slug) url.searchParams.set("slug", `eq.${slug}`);
  const response = await fetch(url, { headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` }, signal });
  if (!response.ok) throw new Error(`Supabase posts returned ${response.status}`);
  return response.json();
}

export async function fetchNetworkRows(fields, signal, slug) {
  if (typeof window === "undefined") return networkOnly(fields, signal, slug);
  const url = new URL('/api/journal-listing', window.location.origin);
  url.searchParams.set('series', 'contractor-guides');
  if (slug) url.searchParams.set('slug', slug);
  const [network, series] = await Promise.allSettled([
    networkOnly(fields, signal, slug),
    fetch(url, {signal}).then(r => r.ok ? r.json() : [])
  ]);
  const guides = series.status === 'fulfilled' && Array.isArray(series.value) ? series.value : [];
  if (network.status === 'rejected' && !guides.length) throw network.reason;
  const rows = network.status === 'fulfilled' ? network.value : [];
  const reserved = new Set(guides.map(r => r.slug));
  return [...guides, ...rows.filter(r => !reserved.has(r.slug))]
    .sort((a,b) => Date.parse(b.published_at)-Date.parse(a.published_at));
}

const postFields = "title,slug,meta_description,excerpt,body_md,faq,sources,image_url,image_alt,published_at";
export async function fetchNetworkPosts(signal) {
  return (await fetchNetworkRows(postFields, signal)).map(rowToPost).filter(Boolean);
}
export async function fetchNetworkPost(slug, signal) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  const [row] = await fetchNetworkRows(postFields, signal, slug);
  return row?.slug === slug ? rowToPost(row) : null;
}
export function mergePosts(existing, incoming) {
  const seen = new Set(existing.map((post) => post.slug));
  return [...incoming.filter((post) => post && !seen.has(post.slug)), ...existing];
}

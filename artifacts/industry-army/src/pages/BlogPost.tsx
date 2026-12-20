import ProgrammaticSearchArticle from "@/components/ProgrammaticSearchArticle";
import VancouverSeoArticle from "@/components/VancouverSeoArticle";
import CampaignContactCard from "@/components/CampaignContactCard";
import { publicationDate } from "@/lib/publicationDate";
import RamboContactCard from "@/components/RamboContactCard";
import PlowWowContactCard from "@/components/PlowWowContactCard";
import "@/components/rambo-contact.css";
import { Link, useParams, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Copy, Check, ChevronLeft, ChevronRight } from "lucide-react";
import Layout from "@/components/Layout";
import Seo, { SITE_URL } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { getPost, blogPosts, type BlogPost as BlogPostType } from "@/data/blogPosts";
import { fetchNetworkPost } from "@/lib/networkPosts.mjs";
import BlogRichContentView from "@/components/BlogRichContent";
import { DisambiguationSchema } from "@/components/DisambiguationSchema";
import { BrandDefenseNoticeSchema } from "@/components/BrandDefenseNoticeSchema";
import BlogToc, { slugifyHeading } from "@/components/BlogToc";
import ReadingProgress from "@/components/ReadingProgress";
import { copySectionLink } from "@/lib/copySectionLink";
import { Link2 } from "lucide-react";
import { AIIndexing } from "@/components/AIIndexing";
import NewsletterSignup from "@/components/NewsletterSignup";
import SocialShare from "@/components/SocialShare";

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const staticPost = slug ? getPost(slug) : undefined;
  const initialPost = useMemo(() => {
    if (staticPost || typeof document === "undefined") return staticPost;
    const payload = document.getElementById("iam-journal-post")?.textContent;
    if (payload) {
      const embedded: BlogPostType = JSON.parse(payload);
      if (embedded.slug === slug) return embedded;
    }
  }, [slug, staticPost]);
  const [copied, setCopied] = useState(false);
  const [highlightedFaqId, setHighlightedFaqId] = useState<string | null>(null);
  const [dbPost, setDbPost] = useState<BlogPostType | undefined>(initialPost);
  const [dbStatus, setDbStatus] = useState<"ok" | "loading" | "missing">(
    initialPost ? "ok" : "loading"
  );

  // Fallback: when the slug isn't in the static bundle, load due published
  // posts from the network table and hydrate the matching article in place.
  useEffect(() => {
    if (initialPost) {
      setDbPost(initialPost);
      setDbStatus("ok");
      return;
    }
    if (!slug) return;
    let alive = true;
    const request = new AbortController();
    setDbStatus("loading");
    setDbPost(undefined);
    (async () => {
      try {
        const match = await fetchNetworkPost(slug, request.signal);
        if (!alive) return;
        if (!match) {
          setDbStatus("missing");
          return;
        }
        setDbPost(match as BlogPostType);
        setDbStatus("ok");
      } catch {
        if (!alive) return;
        setDbStatus("missing");
      }
    })();
    return () => {
      alive = false;
      request.abort();
    };
  }, [slug, initialPost]);

  const post = dbPost;

  // Smooth-scroll + transient highlight when the page loads with a
  // matching FAQ hash. Declared here so hook order stays stable regardless
  // of the DB-fallback loading state below.
  useEffect(() => {
    if (typeof window === "undefined" || !post) return;
    const raw = window.location.hash.replace(/^#/, "");
    if (!raw || !raw.startsWith("faq-")) return;
    const el = document.getElementById(raw);
    if (!el) return;
    const prefersReduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const raf = window.requestAnimationFrame(() => {
      el.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    });
    setHighlightedFaqId(raw);
    const t = window.setTimeout(() => setHighlightedFaqId(null), 2400);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [post?.slug]);

  if (dbStatus === "loading") {
    return (
      <Layout>
        <div className="pt-32 pb-20 container mx-auto px-4 max-w-4xl text-center text-muted-foreground text-sm uppercase tracking-widest">
          Loading post…
        </div>
      </Layout>
    );
  }
  if (!post || dbStatus === "missing") return <Navigate to="/blog" replace />;

  // Long-form body sections (each ~250-350 words) — built from per-post data
  const sections: { h: string; body: string[] }[] = [
    {
      h: `Why ${post.trade} in ${post.city} is different from anywhere else in Canada`,
      body: [
        `${post.detail} That single sentence captures something most national directories miss: a ${post.tradeShort} contractor in ${post.city}, ${post.province} is not solving the same problem as one in Toronto, Calgary, or Halifax. Local building codes, weather cycles, labour rates, permit timelines, and even the way homeowners search Google all shift the moment you cross a metro boundary.`,
        `${post.brand} was acquired and built specifically because of that geography. The domain itself carries authority compounding from 20-plus years of inbound links, citations, and topical relevance. When a homeowner in ${post.city} searches for the exact service this domain represents, the page that ranks above the Google Maps pack is not a generic national portal — it is a hyper-targeted directory built for one trade in one region.`,
        `That matters because intent matters. A search like "${post.tradeShort} ${post.city}" is not someone three months from a decision. It is someone with a permit on the kitchen table, a budget approved, and a contractor short-list of two or three. Owning the listing that ranks there is owning the moment of purchase, not the moment of research.`,
      ],
    },
    {
      h: `The lead-generation problem ${plural(post)} face in 2026`,
      body: [
        post.pain,
        `It compounds. Every dollar a real shop spends on Google Ads pushes the auction higher for the next contractor. Every shared lead from HomeStars or Houzz arrives in three competing inboxes, with the homeowner already trained to bid-shop down to the floor. By the time a serious lead reaches a serious contractor, the margin is already cooked.`,
        `Add seasonal swing — ${post.trade} demand in ${post.city} can spike 40 percent in a single quarter — and the math gets ugly. Pay $400 to acquire a $4,000 job and the unit economics work. Pay $400 to acquire a job that goes to a competitor on price, and you have funded a stranger's marketing budget. This is the trap exclusive territory marketing was built to break.`,
      ],
    },
    {
      h: `How ${post.brand} changes the equation`,
      body: [
        `Industry Army Marketing operates a network of premium trade domains — ${post.brand} being one of them. The model is brutally simple. One contractor per trade per metro region. No bid wars. No shared leads. No bait-and-switch with three competing listings on the same page. The territory is yours alone for as long as you hold the $10 monthly subscription.`,
        `${post.process}`,
        `Behind the scenes, every territory carries structured data, Schema.org markup for LocalBusiness, FAQPage, and where applicable VideoObject and Article schema. That structured data is what makes the listing eligible for rich snippets, Google's AI Overviews, and the answer-engine results that ChatGPT, Perplexity, and Google Gemini draw from when a homeowner asks "who is the best ${post.tradeShort} in ${post.city}".`,
      ],
    },
    {
      h: `Inside the ${post.city} territory — what you actually get for $10`,
      body: [
        `Your ${post.brand} listing is not a placeholder. It is a fully built profile page with hero image, project gallery, service-area map, certification badges, EyeSpyr verification (a physical confirmation that your business exists at the address you claim), direct WhatsApp lead routing, click-to-call CTAs, and a structured inquiry form.`,
        `Lead routing is the underrated piece. The moment a homeowner submits the form on your ${post.brand} listing, a notification fires to your WhatsApp inside 60 seconds with project type, location, budget range, and contact information tagged. No portal log-in, no 12-hour delay, no missed lead because you were on the job site.`,
        `The listing is also indexed by Google within 24 hours of going live, surfaced in the sitemap and video sitemap, and added to the internal link graph of the broader Industry Army Marketing network. That cross-link juice is what compounds — your single $10 listing inherits authority from 200-plus sibling domains in the IAM network.`,
      ],
    },
    {
      h: `What ${post.city} clients are actually searching for`,
      body: [
        `Keyword research across the Lower Mainland and BC interior reveals a stack of long-tail queries that high-intent buyers use: "${post.tradeShort} ${post.city}", "best ${post.tradeShort} near me ${post.city}", "${post.tradeShort} reviews ${post.city}", "${post.tradeShort} pricing ${post.city} ${new Date().getFullYear()}", and variations layering neighbourhoods (Kitsilano, Burnaby Heights, North Van, Surrey Central).`,
        `${post.brand} is structured to capture every one of these queries — not by stuffing the page with keywords, but by exposing the verified contractor profile to the schema layer Google reads. The result is rich snippets, FAQ accordions in search results, and increasingly, citation in AI-generated answer summaries.`,
        `That last point is the future of search and worth saying out loud. ChatGPT, Perplexity, and Google AI Overviews are now the discovery layer for a growing percentage of high-intent searches. They pull their citations from sites with strong structured data and topical authority. A ${post.brand} listing inherits exactly that — which is why a $10 listing on the right domain outperforms a $2,000 custom website on the wrong one.`,
      ],
    },
    {
      h: `The $10 math, plainly`,
      body: [
        `One inbound lead from your ${post.brand} listing has to close a job worth $10 or more for the math to work. For a ${post.tradeShort} contractor, even the smallest service call clears that threshold by 50x or more.`,
        `Most territory partners see between 4 and 30 qualified inbound inquiries per month depending on city size and trade. Even at the low end of that range, the cost per acquired lead is under $3. Compare that to the $42 average CPC on Google for the same keyword and the spread is the entire point of the model.`,
        `There is no contract, no setup fee, no per-lead surcharge, no upsell to a "premium" tier. The whole offer is $10 per month, month-to-month, for as long as you want the territory locked. The catch — and there is a catch — is that there is exactly one slot per trade per city. Once a competitor takes it, the territory is gone until they cancel.`,
      ],
    },
  ];

  const isoDate = publicationDate(post.date, post.publishedAt);
  const modifiedDate = post.updatedAt ?? isoDate;
  const FALLBACK_OG_IMAGE = "/og-image.jpg";
  const manuscript = post.richContent ? post.manuscript : undefined;
  const heroImage = post.image && post.image.trim() ? post.image : FALLBACK_OG_IMAGE;
  const renderedHeroImage = heroImage.startsWith("/__l5e/assets-v1/")
    ? `https://www.industryarmymarketing.com${heroImage}`
    : heroImage;
  const absoluteImage = /^https?:\/\//i.test(heroImage) ? heroImage : `${SITE_URL}${heroImage}`;

  const FALLBACK_IMAGE_ALT =
    "Industry Army Marketing — $10 exclusive territory program for contractors and trades";
  const textOnly = "textOnly" in post && post.textOnly === true;
  const hasHero = post.image && post.image.trim();
  const trade = post.trade?.trim();
  const city = post.city?.trim();
  const province = post.province?.trim();
  const brand = post.brand?.trim();
  const heroImageAlt =
    (post.imageAlt && post.imageAlt.trim())
      ? post.imageAlt
      : hasHero && trade && city && province && brand
        ? `${trade} in ${city}, ${province} — ${brand} exclusive territory partner`
        : FALLBACK_IMAGE_ALT;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${SITE_URL}/blog/${post.slug}#article`,
    headline: post.title,
    name: post.title,
    description: post.metaDescription,
    url: `${SITE_URL}/blog/${post.slug}`,
    inLanguage: "en-CA",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    image: {
      "@type": "ImageObject",
      url: absoluteImage,
      caption: heroImageAlt,
      description: heroImageAlt,
    },
    datePublished: isoDate,
    dateModified: modifiedDate,
    author: post.authorName === "Industry Army Marketing"
      ? { "@type": "Organization", name: post.authorName, url: SITE_URL }
      : post.authorName
      ? {
          "@type": "Person",
          name: post.authorName,
          // Every author node needs a resolvable identifier so
          // schema.org author attribution isn't dangling. We don't
          // maintain per-author pages, so credit the Person back to
          // the site origin — same origin the publisher advertises.
          url: SITE_URL,
        }
      : {
          "@type": "Organization",
          name: "Industry Army Marketing",
          url: SITE_URL,
        },
    publisher: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Industry Army Marketing",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icon-512.png`,
        width: 512,
        height: 512,
      },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/blog/${post.slug}` },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: post.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
      { "@type": "ListItem", position: 3, name: post.trade, item: `${SITE_URL}/blog/${post.slug}` },
    ],
  };

  const videoSchema = post.video
    ? {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: `${post.trade} in ${post.city} — ${post.brand}`,
        description: `Video overview of the ${post.brand} exclusive territory program for ${post.trade} contractors in ${post.city}, ${post.province}.`,
        thumbnailUrl: `https://i.ytimg.com/vi/${post.video}/maxresdefault.jpg`,
        thumbnail: {
          "@type": "ImageObject",
          url: `https://i.ytimg.com/vi/${post.video}/maxresdefault.jpg`,
          caption: heroImageAlt,
        },
        uploadDate: isoDate ? `${isoDate}T00:00:00Z` : undefined,
        contentUrl: `https://www.youtube.com/watch?v=${post.video}`,
        embedUrl: `https://www.youtube.com/embed/${post.video}`,
      }
    : null;

  // A manuscript may link its sources, subject and publisher in a single graph.
  // Keep release metadata tied to the published post and emit only one BlogPosting.
  const posting = manuscript?.graph?.length ? {
    "@context": "https://schema.org",
    "@graph": manuscript.graph.map(node => node["@id"] === articleSchema["@id"] ? {
      ...node,
      datePublished: post.publishedAt ?? isoDate,
      dateModified: post.updatedAt ?? post.publishedAt ?? modifiedDate,
      image: articleSchema.image,
    } : node),
  } : articleSchema;
  const schemas: Record<string, unknown>[] = [
    posting,
    ...(post.faqs.length ? [faqSchema] : []),
    breadcrumbSchema,
    ...(videoSchema ? [videoSchema] : []),
  ];

  // Press-release / official notice posts get an additional NewsArticle
  // schema so Google News, Discover, and LLM answer surfaces treat them
  // as timely corporate statements rather than generic evergreen guides.
  const isPressRelease =
    (post.category ?? "").toLowerCase().includes("press release") ||
    (post.category ?? "").toLowerCase().includes("notice");
  if (isPressRelease) {
    const newsArticleSchema = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "@id": `${SITE_URL}/blog/${post.slug}#newsarticle`,
      headline: post.title,
      description: post.metaDescription,
      url: `${SITE_URL}/blog/${post.slug}`,
      inLanguage: "en-CA",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      image: {
        "@type": "ImageObject",
        url: absoluteImage,
        caption: heroImageAlt,
      },
      datePublished: isoDate,
      dateModified: isoDate,
      articleSection: manuscript?.category ?? post.category,
      author: {
        "@type": "Organization",
        name: post.authorName || "Industry Army Marketing",
        url: SITE_URL,
      },
      publisher: {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Industry Army Marketing",
        url: SITE_URL,
        logo: {
          "@type": "ImageObject",
          url: `${SITE_URL}/icon-512.png`,
          width: 512,
          height: 512,
        },
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/blog/${post.slug}` },
    };
    schemas.push(newsArticleSchema);
  }

  // Related posts — same category first, then fill with newest others.
  const others = blogPosts.filter((p) => p.slug !== post.slug);
  const sameCat = others.filter((p) => p.category === post.category);
  const rest = others.filter((p) => p.category !== post.category);
  const related = [...sameCat, ...rest].slice(0, 6);
  const articleUrl = `${SITE_URL}/blog/${post.slug}`;

  // Prev/Next navigation — chronological (newest-first) traversal.
  // "Newer" post is the item before this one in the sorted list; "Older"
  // is the item after. `blogPosts` is already exported newest-first.
  const currentIndex = blogPosts.findIndex((p) => p.slug === post.slug);
  const newerPost = currentIndex > 0 ? blogPosts[currentIndex - 1] : undefined;
  const olderPost =
    currentIndex >= 0 && currentIndex < blogPosts.length - 1
      ? blogPosts[currentIndex + 1]
      : undefined;

  // Auto-generated TOC headings — from richContent when present, else from
  // the fallback `sections` array built above. Adds FAQ + CTA anchors too.
  const tocHeadings: string[] = [
    ...(post.richContent
      ? post.richContent.sections.map((s) => s.heading)
      : sections.map((s) => s.h)),
    ...(manuscript ? [] : [post.faqHeading ?? `Frequently asked: ${post.trade} in ${post.city}`]),
  ];
  const faqAnchor = slugifyHeading(tocHeadings[tocHeadings.length - 1]);

  // Estimate read time from actual body word count (~220 wpm) so the reading
  // progress "time remaining" figure reflects this specific post — not a
  // hardcoded default.
  const countWords = (s: string) =>
    s ? s.trim().split(/\s+/).filter(Boolean).length : 0;
  const bodyTexts: string[] = [
    post.pain,
    post.detail,
    post.process,
    post.metaDescription,
    ...(post.richContent
      ? [
          post.richContent.intro ?? "",
          ...post.richContent.sections.flatMap((s) => [s.heading, ...s.paragraphs]),
        ]
      : sections.flatMap((s) => [s.h, ...s.body])),
    ...post.faqs.flatMap((f) => [f.q, f.a]),
  ];
  const totalWords = bodyTexts.reduce((n, s) => n + countWords(s || ""), 0);
  const readMinutes = Math.max(1, Math.round(totalWords / 220));

  const isRecordRecord = post.slug === "record-record-domain-provenance-vs-generative-conflation";
  const isOpenLetter = post.slug === "open-letter-platforms-poisoning-ai-information-supply-chain";

  // Topic-aware SEO package selection. Emphasize the tier that best matches
  // the post's category / audience.
  type PkgKey = "bullets" | "boom" | "bombs";
  const PKG_META: Record<PkgKey, { emoji: string; name: string; tagline: string }> = {
    bullets: { emoji: "🔫", name: "Bullets", tagline: "Entry authority" },
    boom:    { emoji: "💥", name: "Boom",    tagline: "Momentum stack" },
    bombs:   { emoji: "💣", name: "Bombs",   tagline: "Total domination" },
  };
  const cat = (post.category ?? "").toLowerCase();
  const title = (post.title ?? "").toLowerCase();
  let primary: PkgKey = "boom";
  if (/legal|brand|integrity|company|strategy|entity|authority|conflation|provenance/.test(cat + " " + title)) {
    primary = "bombs";
  } else if (/local|city|contractor|trade|starter|small|niche/.test(cat + " " + title)) {
    primary = "bullets";
  }
  const secondary: PkgKey[] = (["bullets", "boom", "bombs"] as PkgKey[]).filter((k) => k !== primary);
  const CTA_COPY: Record<PkgKey, { eyebrow: string; heading: string; button: string }> = {
    bullets: {
      eyebrow: "Start ranking this quarter",
      heading: `Give the ${post.city ?? post.brand} listing a first authority push.`,
      button: "Launch Bullets →",
    },
    boom: {
      eyebrow: "Compound the authority",
      heading: `Stack momentum behind your ${post.tradeShort ?? "territory"} listing.`,
      button: "Fire Boom →",
    },
    bombs: {
      eyebrow: "Own the category",
      heading: `Lock the entity graph around ${post.brand ?? "your domain"}.`,
      button: "Deploy Bombs →",
    },
  };
  const copy = CTA_COPY[primary];

  return (
    <Layout>
      <Seo
        title={manuscript?.seoTitle ?? post.title}
        description={post.metaDescription}
        path={`/blog/${post.slug}`}
        type="article"
        image={post.ogImage ?? heroImage}
        imageAlt={post.ogImageAlt ?? heroImageAlt}
        jsonLd={schemas}
        publishedTime={post.publishedAt}
        modifiedTime={post.updatedAt ?? post.publishedAt}
        author={post.authorName ?? "Industry Army Marketing — Editorial"}
        section={manuscript?.category ?? post.category}
      />
      {isRecordRecord && <DisambiguationSchema />}
      {isOpenLetter && <BrandDefenseNoticeSchema pageUrl={articleUrl} />}

      {post.contactBusiness === "rambo" && <RamboContactCard/>}
      {post.contactBusiness === "plowwow" && <PlowWowContactCard/>}

      <ReadingProgress headings={tocHeadings} readMinutes={readMinutes} />

      <article data-iam-journal-article className="pt-32 pb-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <Link to="/blog" className="text-primary text-xs uppercase tracking-[0.3em] hover:underline">
            ← Back to the journal
          </Link>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-4xl md:text-6xl text-foreground mt-6 mb-4 leading-[1.05]"
          >
            {post.title}
          </motion.h1>

          <p className="text-muted-foreground text-xs uppercase tracking-widest mb-8">
            {post.date} · {manuscript?.category ?? post.category} · {post.brand} · {readMinutes} min read
            {post.updatedAt && <> · Updated <time dateTime={post.updatedAt}>{new Date(post.updatedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Vancouver" })}</time></>}
          </p>

          <SocialShare
            url={articleUrl}
            title={post.title}
            description={post.metaDescription}
            className="mb-8"
          />

          {!textOnly && <div className="mb-10">
            {post.slug === "talc-tv-where-a-video-actually-goes" ? (
              <video controls playsInline preload="none" width="1280" height="720" src="/media/talc-made-by-you-dec26.mp4" aria-label="TALC.tv — Made by you. Seen by more. A roofer, a plow mechanic and a woodworker show their work." poster={renderedHeroImage} className="w-full rounded-lg border border-border" />
            ) : <img
              src={renderedHeroImage}
              alt={heroImageAlt}
              title={heroImageAlt}
              width={1280}
              height={720}
              className="w-full rounded-lg border border-border"
            />}
            {post.slug === "welcome-studio-rocks" && (
              <>
                <style>{`.sr-journal-turntable{
  position:absolute;inset:50% 5% auto auto;z-index:1;translate:0 -50%;
  width:24%;aspect-ratio:1;pointer-events:auto;
}
.sr-journal-record{
  display:grid;place-items:center;width:100%;height:100%;
  border-radius:50%;overflow:hidden;
  background:conic-gradient(from 30deg,#ffffff00,#ffffff24 15%,#ffffff00 35%,#ffffff00 55%,#ffffff26 70%,#ffffff00 90%),
    repeating-radial-gradient(circle,#29272e 0 1px,#141319 2px 4px);
  border:1px solid #ffffff5c;box-shadow:0 6px 26px #0008;
  animation:sr-journal-record-spin 8s linear infinite;
}
.sr-journal-record span{
  display:grid;place-items:center;width:58%;aspect-ratio:1;border-radius:50%;
  background:#eb653e;color:#180d0c;border:1px solid #ffb696;
  font-weight:900;font-size:clamp(20px,4vw,52px);letter-spacing:-.045em;line-height:1;
}
@keyframes sr-journal-record-spin{to{rotate:1turn}}
@media(prefers-reduced-motion:reduce){.sr-journal-record{animation:none}}
.sr-journal-tonearm{
  position:absolute;top:8%;right:1%;height:62%;width:5%;border-radius:999px;
  background:linear-gradient(90deg,#aeb8c6,#ffffff 55%,#d4dce6);
  transform-origin:50% 8%;transform:rotate(15deg);
  box-shadow:0 0 0 1px #f8fbffcc,1px 2px 4px #0009;
}
.sr-journal-tonearm::before{
  content:"";position:absolute;top:0;left:50%;translate:-50% -42%;
  width:235%;aspect-ratio:1;border-radius:50%;background:#e4ebf3;
  border:2px solid #f8fbff;box-shadow:0 1px 4px #0009;
}
.sr-journal-tonearm span{
  position:absolute;bottom:-7%;left:50%;translate:-50% 0;
  width:175%;height:24%;border-radius:2px;background:#f8fbff;
  border:1px solid #becad8;box-shadow:0 0 0 1px #f8fbffcc,1px 2px 4px #0009;
}`}</style>
                <a className="sr-journal-turntable" href="https://studio.rocks/" aria-label="Explore Studio.Rocks">
                  <span className="sr-journal-record" aria-hidden="true"><span>SR</span></span>
                  <span className="sr-journal-tonearm" aria-hidden="true"><span /></span>
                </a>
              </>
            )}
          </div>}

          {!textOnly && post.category === "Build Journal" && <p className="text-xs text-muted-foreground mb-8 leading-relaxed">{post.imageCaption ?? post.imageAlt}</p>}
          {post.slug === "buildershaus-contractor-project-story-submission-guide" && <aside className="mb-8 flex flex-wrap items-center gap-4 rounded-lg border border-primary/30 bg-card px-4 py-3"><img src="/contractor-brands/buildershaus-mark.webp" width="64" height="64" alt="BuildersHaus construction network"/><div className="flex-1"><p className="text-xs uppercase tracking-widest text-primary">IAM / Construction marketing</p><p className="text-sm text-muted-foreground">Project stories, trade brands and a clear route back to your business.</p></div><a className="text-sm underline text-primary" href="/contact?request=guest-post&ref_site=buildershaus.com">Discuss your story →</a></aside>}

          {post.category !== "Build Journal" && <aside className="mb-10 rounded-lg border border-primary/30 bg-primary/5 p-5 sm:p-6">
            <p className="text-primary text-[10px] uppercase tracking-[0.3em] font-semibold mb-2">
              {copy.eyebrow}
            </p>
            <h2 className="font-display text-lg sm:text-xl text-foreground mb-4 leading-tight">
              {copy.heading}
            </h2>
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/seo-packages/${primary}`}
                className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-xs uppercase tracking-widest text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                {PKG_META[primary].emoji} {copy.button}
              </Link>
              {secondary.map((k) => (
                <Link
                  key={k}
                  to={`/seo-packages/${k}`}
                  className="inline-flex items-center rounded-md border border-primary/40 bg-background px-3 py-1.5 text-xs uppercase tracking-widest text-foreground hover:border-primary hover:text-primary transition-colors"
                >
                  {PKG_META[k].emoji} {PKG_META[k].name} · {PKG_META[k].tagline}
                </Link>
              ))}
              <Link
                to="/seo-packages"
                className="inline-flex items-center rounded-md border border-border bg-background px-3 py-1.5 text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground hover:border-primary transition-colors"
              >
                Compare all packages
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center rounded-md border border-border bg-background px-3 py-1.5 text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground hover:border-primary transition-colors"
              >
                Territory pricing →
              </Link>
            </div>
          </aside>}

          {post.video && (
            <figure className="mb-10">
              <div className="relative rounded-lg overflow-hidden border border-border bg-card" style={{ paddingBottom: "56.25%" }}>
                <iframe
                  className="absolute inset-0 w-full h-full"
                  src={`https://www.youtube.com/embed/${post.video}`}
                  title={`${post.brand} — ${post.trade} in ${post.city}`}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  frameBorder="0"
                />
              </div>
              <figcaption className="text-muted-foreground text-xs uppercase tracking-widest mt-3">
                Video: {post.brand} territory overview — {post.trade}, {post.city}
              </figcaption>
            </figure>
          )}

          {manuscript && post.richContent ? (
            <BlogRichContentView
              content={post.richContent}
              afterIntro={<BlogToc headings={tocHeadings} />}
            />
          ) : post.slug === "programmatic-search-ai-visibility-vancouver" ? <ProgrammaticSearchArticle slugifyHeading={slugifyHeading} /> : post.slug === "vancouver-seo-aeo-geo" ? <VancouverSeoArticle slugifyHeading={slugifyHeading} /> : <>
          {post.richContent ? (
            <BlogRichContentView
              content={post.richContent}
              afterIntro={<BlogToc headings={tocHeadings} />}
            />
          ) : (
            <>
              <p className="text-xl md:text-2xl text-foreground/90 leading-relaxed mb-12 font-medium">
                {post.pain}
              </p>
              <BlogToc headings={tocHeadings} />
              {sections.map((s) => (
            <section key={s.h} className="mb-12">
              <h2
                id={slugifyHeading(s.h)}
                className="font-display text-2xl md:text-3xl text-foreground mb-5 leading-tight scroll-mt-24"
              >
                {s.h}
              </h2>
              {s.body.map((p, i) => (
                <p key={i} className="text-muted-foreground leading-relaxed mb-5 text-[1.05rem]">
                  {p}
                </p>
              ))}
            </section>
              ))}
            </>
          )}

          <section className="mb-12">
            <h2
              id={faqAnchor}
              className="font-display text-2xl md:text-3xl text-foreground mb-6 scroll-mt-24"
            >
              {post.faqHeading ?? `Frequently asked: ${post.trade} in ${post.city}`}
            </h2>
            <div className="space-y-5">
              {post.faqs.map((f) => (
                (() => {
                  const qId = `faq-${slugifyHeading(f.q)}`;
                  const isHighlighted = highlightedFaqId === qId;
                  return (
                    <div
                      key={f.q}
                      id={qId}
                      data-highlighted={isHighlighted ? "true" : undefined}
                      className={
                        "p-5 rounded-lg bg-card border scroll-mt-24 group transition-colors " +
                        (isHighlighted
                          ? "border-primary ring-2 ring-primary/50 bg-primary/5"
                          : "border-border")
                      }
                    >
                      <div className="flex items-start gap-3 mb-2">
                        <h3 className="font-display text-lg text-foreground flex-1">
                          {f.q}
                        </h3>
                        <button
                          type="button"
                          onClick={() => copySectionLink(qId, f.q)}
                          aria-label={`Copy link to FAQ: ${f.q}`}
                          title="Copy link to this FAQ"
                          className="shrink-0 inline-flex items-center justify-center h-7 w-7 rounded-sm text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-primary transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-muted-foreground leading-relaxed">{f.a}</p>
                    </div>
                  );
                })()
              ))}
            </div>
          </section>

          {post.category === "Build Journal" && post.contactBusiness === "iam" ? <aside className="my-8 border-y border-primary/25 py-5" aria-label="IAM marketing services"><p className="text-xs uppercase tracking-widest text-primary mb-2">Industry Army Marketing · services</p><h2 className="text-xl font-semibold mb-3">Put a clear marketing plan behind your own work.</h2><p className="text-sm text-muted-foreground leading-relaxed">Explore <Link className="text-primary underline underline-offset-4" to="/seo/vancouver">Vancouver SEO and industry marketing</Link>, or see <Link className="text-primary underline underline-offset-4" to="/contractors">IAM’s contractor marketing approach</Link>. These are IAM service discussions; construction and other client enquiries stay with the businesses named in the article.</p></aside> : null}

          {(() => {
            const href = post.cta?.buttonHref ?? "/contact";
            const label = post.cta?.buttonText ?? `Claim my ${post.city} territory`;
            const isMailto = href.toLowerCase().startsWith("mailto:");
            const isExternal = /^(mailto:|tel:|https?:)/i.test(href);
            const email = isMailto ? href.slice(7).split("?")[0] : null;
            return (
              <section className="p-6 sm:p-8 md:p-10 rounded-lg bg-card border border-primary/40 text-center">
                <p className="text-primary text-[10px] sm:text-xs uppercase tracking-[0.25em] sm:tracking-[0.3em] mb-3">
                  {post.cta?.eyebrow ?? `Lock the ${post.city} territory`}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl md:text-4xl text-foreground mb-4 leading-tight">
                  {post.cta?.heading ?? `One ${post.tradeShort} contractor per city. $10 a month.`}
                </h2>
                <p className="text-muted-foreground mb-6 max-w-xl mx-auto leading-relaxed text-sm sm:text-base break-words">
                  {post.cta?.body ??
                    `Claim the ${post.brand} listing for ${post.city}, ${post.province} before a competitor does. EyeSpyr verified. WhatsApp lead routing. Cancel any time.`}
                </p>
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-center flex-wrap">
                  <Button variant="hero" asChild size="lg" className="whitespace-normal sm:whitespace-nowrap h-auto py-3 max-w-full">
                    {isExternal ? (
                      <a href={href}>{isMailto ? "Get your brand defence test" : label}</a>
                    ) : (
                      <Link to={href}>{label}</Link>
                    )}
                  </Button>
                  {email && (
                    <Button
                      variant="outline"
                      size="lg"
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(email);
                        } catch {
                          const ta = document.createElement("textarea");
                          ta.value = email;
                          document.body.appendChild(ta);
                          ta.select();
                          document.execCommand("copy");
                          document.body.removeChild(ta);
                        }
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="gap-2 max-w-full"
                      aria-label={`Copy ${email} to clipboard`}
                    >
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      <span className="truncate">{copied ? "Copied!" : `Copy ${email}`}</span>
                    </Button>
                  )}
                </div>
              </section>
            );
          })()}

          </>}

          <div className="mt-16">
            <AIIndexing
              articleTitle={post.title}
              articleUrl={`${SITE_URL}/blog/${post.slug}`}
              publication="iam"
            />
          </div>

          <div className="mt-12">
            <SocialShare
              url={articleUrl}
              title={post.title}
              description={post.metaDescription}
            />
          </div>

          <div className="mt-12">
            <NewsletterSignup
              variant="footer"
              source={`blog-post:${post.slug}`}
            />
          </div>

          <section className="mt-16">
            <p className="text-primary text-xs uppercase tracking-[0.3em] mb-3">Related Intel</p>
            <h3 className="font-display text-2xl text-foreground mb-6">Keep reading</h3>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  to={`/blog/${r.slug}`}
                  className="block p-5 rounded-lg bg-card border border-border hover:border-primary/40 transition-colors"
                >
                  <p className="text-primary text-xs uppercase tracking-widest mb-2">{r.category}</p>
                  <h4 className="font-display text-lg text-foreground leading-tight">
                    {r.cardTitle ?? r.title}
                  </h4>
                </Link>
              ))}
            </div>
          </section>

          {(newerPost || olderPost) && (
            <nav
              aria-label="Blog post navigation"
              className="mt-16 grid gap-4 sm:grid-cols-2"
            >
              {newerPost ? (
                <Link
                  to={`/blog/${newerPost.slug}`}
                  rel="prev"
                  className="group flex flex-col p-5 rounded-lg bg-card border border-border hover:border-primary/50 transition-colors sm:col-start-1"
                >
                  <span className="inline-flex items-center gap-1 text-primary text-[10px] uppercase tracking-[0.3em] mb-2">
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Previous article
                  </span>
                  <span className="font-display text-lg text-foreground leading-tight group-hover:text-primary transition-colors">
                    {newerPost.cardTitle ?? newerPost.title}
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block" aria-hidden="true" />
              )}
              {olderPost ? (
                <Link
                  to={`/blog/${olderPost.slug}`}
                  rel="next"
                  className="group flex flex-col p-5 rounded-lg bg-card border border-border hover:border-primary/50 transition-colors sm:col-start-2 sm:text-right sm:items-end"
                >
                  <span className="inline-flex items-center gap-1 text-primary text-[10px] uppercase tracking-[0.3em] mb-2">
                    Next article
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-lg text-foreground leading-tight group-hover:text-primary transition-colors">
                    {olderPost.cardTitle ?? olderPost.title}
                  </span>
                </Link>
              ) : (
                <div className="hidden sm:block" aria-hidden="true" />
              )}
            </nav>
          )}
        </div>
      </article>
      <CampaignContactCard site={post.campaignSite} label={post.campaignLabel ?? post.tradeShort}/>
    </Layout>
  );
};

function plural(post: { plural: string }) {
  return post.plural;
}

export default BlogPost;

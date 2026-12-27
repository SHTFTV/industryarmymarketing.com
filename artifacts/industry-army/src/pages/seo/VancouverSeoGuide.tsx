import { Link } from "react-router-dom";

export const vancouverSeoFaq: [string, string][] = [
  ["Does Industry Army Marketing do SEO in Vancouver?", "Yes. Industry Army Marketing (IAM) is a Metro Vancouver SEO and branding company based in Langley, BC. We work with trades, contractors and service businesses in Vancouver and across the Lower Mainland on local SEO, service and location pages, Google Business Profile, daily publishing and industry hub listings."],
  ["How much does SEO cost in Vancouver with IAM?", "It depends on what you need. A registration on one IAM industry hub site is $10 a year. City-page partnerships are priced by population and confirmed before you join. Full SEO campaigns, website builds and brand work are quoted for the agreed scope after we review your site and goals."],
  ["How long does SEO take to work in Vancouver?", "New pages are usually crawled within days to weeks, but rankings for competitive Vancouver searches build over months, not days. We agree a starting baseline from Search Console and track impressions, positions and enquiries from there. No one can honestly guarantee a ranking."],
  ["What is local SEO?", "Local SEO is the work that helps a business show up when people nearby search for its service, for example 'drywall contractor Vancouver'. It covers your Google Business Profile, accurate business details, service and location pages, reviews and useful content that answers local customers' questions."],
  ["Do you only work with trades?", "Most of our work is with trades, contractors and home-service businesses, because that is what our network of industry domains is built for. We also work with other service and local businesses where a clear brand, useful pages and a simple enquiry route will help."],
  ["What is an exact-match industry domain?", "It is a website address that says what the industry is, such as roofers.io or drywallers.io. IAM runs a network of these industry sites. Businesses can register on the relevant hub and appear alongside useful guides written for that trade's customers."],
  ["Do you help with AI search like ChatGPT and Google AI Overviews?", "Yes. We write pages with short, direct answers, clear facts, sources and consistent business details, which helps search engines and AI assistants understand and quote them. Google says normal SEO fundamentals still apply to its AI features, and no one can promise inclusion."],
];

const services: [string, string][] = [
  ["Local SEO and Google Business Profile", "Accurate business name, address, phone, hours, categories and service area, matched across your website and listings. We review your profile for gaps and help you keep it current with real photos and updates."],
  ["Service and location pages", "One clear page for each service you actually sell, plus location pages only for areas you really serve, such as Vancouver, Burnaby, Richmond, Surrey or Langley. Each page answers real customer questions instead of repeating the same paragraph with a new city name."],
  ["Technical SEO", "Page speed, mobile layout, crawlable content, titles and descriptions, internal links, sitemaps, structured data and indexing checks in Google Search Console."],
  ["Daily publishing", "Useful, sourced guides published on a steady schedule, written around the questions your customers search before they call. Our own network publishes daily across its industry sites."],
  ["AEO and GEO (AI answers)", "Answer-first writing, quick-answer sections, FAQs, key facts and clear sourcing so Google, Bing and AI assistants can understand and quote your pages."],
  ["Industry hubs and the $10 Hub Listing", "Register your business on the relevant IAM industry site, such as a roofing, drywall or snow removal hub, for $10 a year, and be found next to guides written for that trade's customers."],
  ["Brand creation and brand pages", "Names, logos, brand hubs and lasting brand pages that make your business recognisable and easy to recommend. See our brand creation and management work."],
];

const steps: [string, string][] = [
  ["1. Baseline", "We look at your site, your Google Business Profile and, with your permission, your Search Console data, to see which searches and pages already bring impressions and clicks."],
  ["2. Plan", "We agree which services and areas matter most, which pages to fix or build first and how progress will be measured."],
  ["3. Build and fix", "Technical fixes, page rewrites, new service and location pages, structured data and internal links."],
  ["4. Publish", "Useful guides and project stories on a steady schedule, written answer-first and backed by real sources."],
  ["5. Measure", "Monthly review of impressions, average position, clicks and enquiries, compared with the starting baseline."],
];

export default function VancouverSeoGuide() {
  return (
    <section className="market-wrap market-section" aria-labelledby="vancouver-seo-guide">
      <p className="market-eyebrow">SEO VANCOUVER / LOCAL SEO FOR TRADES AND SERVICE BUSINESSES</p>
      <h2 id="vancouver-seo-guide">SEO in Vancouver, done for the businesses that do the work</h2>
      <p className="market-lead">
        Industry Army Marketing is a Metro Vancouver SEO and branding company based in Langley, BC. We help trades,
        contractors and service businesses in Vancouver and the Lower Mainland get found on Google and in AI answers with
        local SEO, clear service and location pages, Google Business Profile work, daily publishing and listings on our
        network of exact-match industry sites, starting at $10 a year.
      </p>

      <h3>Quick answers</h3>
      <div className="market-faq">
        <h4>What does a Vancouver SEO company do?</h4>
        <p>It helps your business appear when people in and around Vancouver search for what you sell. That means fixing your website so Google can read it, building pages for your real services and areas, keeping your Google Business Profile accurate and publishing content that answers customers' questions.</p>
        <h4>Who does IAM work with?</h4>
        <p>Mostly trades, contractors and home-service businesses, such as roofers, drywallers, framers, gas fitters, snow removal companies and property service firms, plus other local service businesses.</p>
        <h4>What makes IAM different from a typical Vancouver SEO agency?</h4>
        <p>We run our own network of industry websites and publish on them every day, so the methods we use for clients are the ones we use on our own sites. You can start small with a $10 hub listing, or scope a full campaign.</p>
      </div>

      <h3>Vancouver SEO services</h3>
      <div className="market-grid">
        {services.map(([h, p]) => (
          <article className="market-card" key={h}>
            <h4>{h}</h4>
            <p>{p}</p>
          </article>
        ))}
      </div>

      <h3>Why local SEO matters for Vancouver service businesses</h3>
      <p>
        When a pipe bursts, a roof leaks or snow buries a parking lot, people search, compare a few results and call.
        For a service business, being in that short list matters more than almost any other marketing. Vancouver is a
        crowded market: most trades compete with dozens of companies across Vancouver, Burnaby, Richmond, Surrey, Coquitlam,
        Langley and the North Shore. The businesses that show up are usually the ones with an accurate Google Business
        Profile, a clear page for each service, real project evidence and steady, useful content.
      </p>
      <p>
        Search is also changing. Google AI Overviews, ChatGPT, Perplexity and other assistants now answer many questions
        directly. Those answers draw on pages that state facts plainly, cite sources and keep business details consistent.
        Good SEO and good AI visibility come from the same work.
      </p>

      <h3>How we work</h3>
      <div className="market-grid">
        {steps.map(([h, p]) => (
          <article className="market-card" key={h}>
            <h4>{h}</h4>
            <p>{p}</p>
          </article>
        ))}
      </div>

      <h3>Areas we serve</h3>
      <p>
        Vancouver, Burnaby, Richmond, Surrey, Langley, Coquitlam, Port Coquitlam, Port Moody, New Westminster, Delta,
        North Vancouver, West Vancouver, Maple Ridge, Abbotsford and the rest of the Lower Mainland. Projects outside the
        region start with a remote call. See our <Link to="/seo/surrey">Surrey</Link> and <Link to="/seo/burnaby">Burnaby</Link> pages
        and <Link to="/seo">all market pages</Link>.
      </p>

      <h3>Industries and examples</h3>
      <p>
        Our network includes industry sites for roofing, drywall, framing, steel stud, gas fitting, insurance brokers,
        financial advisors, strata property services, snow removal and more. See the <Link to="/network">domain network</Link>,
        our <Link to="/brands">brand pages</Link>, <Link to="/snow-removal-marketing">snow removal marketing</Link> and{" "}
        <Link to="/steel-stud-drywall-marketing">steel stud and drywall marketing</Link>.
      </p>

      <h3>Pricing</h3>
      <p>
        A registration on one IAM industry hub site is <strong>$10 a year</strong>. City-page partnerships, which give one
        selected business per trade per city a featured place, are priced at $10 a month per 100,000 residents, confirmed
        before you join. Full SEO campaigns, websites and brand work are quoted for the agreed scope.{" "}
        <Link to="/pricing">Compare pricing</Link> or <Link to="/seo-packages">see SEO packages</Link>.
      </p>

      <h3>Vancouver SEO questions</h3>
      <div className="market-faq">
        {vancouverSeoFaq.map(([q, a]) => (
          <div key={q}>
            <h4>{q}</h4>
            <p>{a}</p>
          </div>
        ))}
      </div>

      <h3>About Industry Army Marketing</h3>
      <p>
        Industry Army Marketing is run by Colin Hamilton from Langley, BC. IAM builds brand hubs and exact-match industry
        websites for trades and service businesses, and publishes sourced guides on them every day. Results depend on your
        market, your competition and your starting point. We agree a baseline before work begins and report against it,
        and we never promise a specific ranking.
      </p>
      <Link className="market-button" to="/contact?request=marketing&market=vancouver">Get a Vancouver SEO plan ↗</Link>
    </section>
  );
}

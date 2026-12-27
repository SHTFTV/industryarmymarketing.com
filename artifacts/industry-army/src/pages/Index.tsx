import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import Seo from "@/components/Seo";
import HeroSection from "@/components/HeroSection";
import ArmyBand from "@/components/ArmyBand";
import ContactSection from "@/components/ContactSection";
import { brands, brandPath } from "@/data/brands";

const FEATURED = ["Kong Tractors", "PlowWow™", "Weddings.io", "Roofers.io", "BuildersHaus", "Love Our Listings"];
const featured = FEATURED.map((name) => brands.find((brand) => brand.name === name)).filter((brand): brand is (typeof brands)[number] => Boolean(brand));

const doors = [
  {
    eyebrow: "Join for $10",
    title: "The $10 Hub Listing",
    text: "Your business listed on an exact-match industry site—name, contact details, trade and service area—for $10 a year per hub.",
    cta: "Join a hub — $10/year",
    href: "/contact?tier=directory",
  },
  {
    eyebrow: "Build your brand",
    title: "Brand Building",
    text: "Name, identity, mascot, website and launch, built the same way we build our own brands. Scope and pricing agreed upfront.",
    cta: "Build your brand",
    href: "/contact?request=branding",
  },
  {
    eyebrow: "By application",
    title: "City-Page Partnership",
    text: "One selected business per trade per city, at $10 a month per 100,000 residents, for businesses ready to share real projects and expertise.",
    cta: "Apply for a city page",
    href: "/apply/contractors",
  },
];

const industries = [
  { title: "Snow removal marketing", text: "Seasonal SEO and lead flow for snow and ice companies.", href: "/snow-removal-marketing" },
  { title: "Steel stud & drywall marketing", text: "Marketing for framing, drywall and ceiling contractors.", href: "/steel-stud-drywall-marketing" },
  { title: "Contractor marketing by trade", text: "Trade-by-trade marketing for contractors.", href: "/contractor-marketing/" },
];

const Index = () => (
  <Layout>
    <Seo
      title="Brand Hubs & Exact-Match Industry Domains | $10 to Join | IAM"
      description="Industry Army Marketing builds industry brands like PlowWow, Roofers.io and Weddings.io and turns them into hubs where real businesses get found. Join a hub for $10 a year."
      path="/"
      image="/industry-army-marketing-share-v2.jpg"
      imageAlt="Industry Army Marketing — name and green logo"
      jsonLd={{
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: "Industry Army Marketing",
        foundingDate: "2011-11-18",
        email: "colin@industryarmymarketing.com",
        priceRange: "$10+",
        address: { "@type": "PostalAddress", streetAddress: "3645 Kingsway", addressLocality: "Vancouver", addressRegion: "BC", postalCode: "V5R 5M1", addressCountry: "CA" },
        areaServed: ["Vancouver", "Surrey", "Calgary", "Edmonton", "Toronto", "Kelowna"],
      }}
    />

    <ArmyBand band="boom">We Make Business <span className="text-amber-400">Boom</span></ArmyBand>

    <HeroSection />

    <section id="iam-industry-doors" aria-labelledby="doors-title" className="py-14 md:py-20">
      <div className="container mx-auto px-4 max-w-6xl">
        <p className="text-primary uppercase tracking-[0.2em] text-sm font-semibold mb-3">Three ways in</p>
        <h2 id="doors-title" className="font-display text-4xl md:text-5xl text-foreground">Three ways to work with IAM</h2>
        <div className="grid md:grid-cols-3 gap-5 mt-10">
          {doors.map((door) => (
            <article key={door.title} className="rounded-lg border border-border bg-card p-6 flex flex-col">
              <p className="text-primary text-xs uppercase tracking-[0.2em] font-semibold">{door.eyebrow}</p>
              <h3 className="font-display text-2xl text-foreground mt-2">{door.title}</h3>
              <p className="text-muted-foreground mt-3 leading-relaxed flex-1">{door.text}</p>
              <Link to={door.href} className="mt-6 inline-block rounded-md bg-primary px-4 py-2 text-center font-semibold text-primary-foreground hover:opacity-90">{door.cta}</Link>
            </article>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">Websites, SEO packages and other services are priced separately. <Link to="/pricing" className="text-primary underline">Compare the options →</Link></p>
        <p className="mt-2 text-sm text-muted-foreground">Based in Metro Vancouver? <Link to="/seo/vancouver" className="text-primary underline">SEO Vancouver: local SEO for trades and service businesses →</Link></p>
      </div>
    </section>

    <ArmyBand band="disruptor" kicker="Industry Army Marketing" href="/pricing">The <span className="text-amber-400">$10</span> Disruptor</ArmyBand>

    <section id="iam-pseo" aria-labelledby="why-title" className="py-14 md:py-20">
      <div className="container mx-auto px-4 max-w-4xl">
        <h2 id="why-title" className="font-display text-4xl md:text-5xl text-foreground">Why exact-match industry domains</h2>
        <p className="mt-6 text-lg text-muted-foreground leading-relaxed">Each IAM hub is built around one industry—roofing on Roofers.io, snow removal on PlowWow, weddings on Weddings.io. The people who visit a hub are already looking for that trade, so a listing there puts your business in front of the right audience instead of a general crowd.</p>
        <p className="mt-4 text-lg text-muted-foreground leading-relaxed">The low price is on purpose. It makes joining easy, so each hub fills with real businesses, real projects and useful knowledge—which is what makes it worth visiting.</p>
      </div>
    </section>

    <section aria-labelledby="brands-title" className="py-14 md:py-20 bg-card border-y border-border">
      <div className="container mx-auto px-4 max-w-6xl">
        <p className="text-primary uppercase tracking-[0.2em] text-sm font-semibold mb-3">The IAM network</p>
        <h2 id="brands-title" className="font-display text-4xl md:text-5xl text-foreground">Brands we build and run</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
          {featured.map((brand) => (
            <article key={brand.slug} className="rounded-lg border border-border bg-background overflow-hidden flex flex-col">
              <img src={brand.image} alt={`${brand.name} brand artwork`} loading="lazy" className="aspect-[16/9] w-full object-cover" />
              <div className="p-5 flex flex-col flex-1">
                <h3 className="font-display text-2xl text-foreground">{brand.name}</h3>
                <p className="text-muted-foreground mt-1 flex-1">{brand.topic}</p>
                <div className="flex flex-wrap gap-4 mt-4 text-sm font-semibold">
                  <Link to={brandPath(brand)} className="text-primary underline">About {brand.name}</Link>
                  <a href={brand.url} className="text-primary underline">Visit {brand.domain} ↗</a>
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-6"><Link to="/brands" className="text-primary underline font-semibold">All IAM brands →</Link><Link to="/network" className="text-primary underline font-semibold">See the whole network →</Link></div>
      </div>
    </section>

    <section id="network-results" aria-labelledby="proof-title" className="py-14 md:py-20">
      <div className="container mx-auto px-4 max-w-5xl">
        <p className="text-primary uppercase tracking-[0.2em] text-sm font-semibold mb-3">Real outcomes</p>
        <h2 id="proof-title" className="font-display text-4xl md:text-5xl text-foreground">From an industry site to a closed deal</h2>
        <article className="mt-8 rounded-lg border border-primary/30 bg-card p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <a href="https://steelstud.ca/" className="text-primary underline font-semibold">Steelstud.ca</a>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-sm text-primary">Closed deal</span>
          </div>
          <h3 className="font-display text-2xl md:text-3xl text-foreground">Southpointe Academy school project</h3>
          <p className="mt-4 text-muted-foreground leading-relaxed">The enquiry for this school dropped-ceiling project came through Steelstud.ca, part of the IAM network, and was referred to Rambo Wall &amp; Ceiling. The project was subsequently awarded to Rambo—one documented example of an industry website generating an enquiry that turned into a job.</p>
        </article>
        <article className="mt-6 rounded-lg border border-border bg-card p-6 md:p-8">
          <h3 className="font-display text-2xl md:text-3xl text-foreground">LSFencing: years of SEO work</h3>
          <p className="mt-4 text-muted-foreground leading-relaxed">Our work with LSFencing spans years of SEO. That long-term work, alongside the industry sites we have built, shapes how we develop every IAM hub.</p>
        </article>
      </div>
    </section>

    <section aria-labelledby="industries-title" className="py-14 md:py-20 bg-card border-y border-border">
      <div className="container mx-auto px-4 max-w-6xl">
        <h2 id="industries-title" className="font-display text-4xl md:text-5xl text-foreground">Marketing by industry</h2>
        <div className="grid md:grid-cols-3 gap-5 mt-8">
          {industries.map((item) => (
            <Link key={item.href} to={item.href} className="rounded-lg border border-border bg-background p-6 hover:border-primary">
              <h3 className="font-display text-2xl text-primary">{item.title}</h3>
              <p className="text-muted-foreground mt-2">{item.text}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>

    <section aria-labelledby="family-title" className="py-14 md:py-20">
      <div className="container mx-auto px-4 max-w-5xl">
        <h2 id="family-title" className="font-display text-3xl md:text-4xl text-foreground">Part of the IAM family</h2>
        <div className="grid md:grid-cols-2 gap-5 mt-8">
          <a href="https://eyespyr.com" className="rounded-lg border border-border bg-card p-6 hover:border-primary">
            <h3 className="font-display text-2xl text-primary">EyeSpyR ↗</h3>
            <p className="text-muted-foreground mt-2">Business verification. We check that a business is real before it joins a hub.</p>
          </a>
          <a href="https://talc.tv" className="rounded-lg border border-border bg-card p-6 hover:border-primary">
            <h3 className="font-display text-2xl text-primary">TALC.tv ↗</h3>
            <p className="text-muted-foreground mt-2">Video and shout-outs that share your real work across the network.</p>
          </a>
        </div>
      </div>
    </section>

    <ContactSection intro="Tell us about your business or the brand you want to build. Ask about a $10 hub listing, a city-page partnership or brand building." />
  </Layout>
);

export default Index;

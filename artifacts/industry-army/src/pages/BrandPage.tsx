import { Link, useParams } from "react-router-dom";
import Layout from "@/components/Layout";
import Seo from "@/components/Seo";
import ArmyBand from "@/components/ArmyBand";
import NotFound from "./NotFound";
import { brands, brandBySlug, brandPath } from "@/data/brands";

const BrandPage = () => {
  const { slug } = useParams();
  const brand = brandBySlug(slug);
  if (!brand) return <NotFound />;
  const path = brandPath(brand);
  const others = brands.filter((other) => other.slug !== brand.slug).slice(0, 6);
  return (
    <Layout>
      <Seo
        title={`${brand.name} — ${brand.topic} | An IAM Brand`}
        description={`${brand.name} (${brand.domain}) is an Industry Army Marketing brand: ${brand.topic.toLowerCase()}. Visit the site or join its hub for $10 a year.`}
        path={path}
        image={brand.image}
        imageAlt={`${brand.name} brand artwork`}
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "Brand",
            name: brand.name,
            url: brand.url,
            description: brand.topic,
            image: `https://www.industryarmymarketing.com${brand.image}`,
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://www.industryarmymarketing.com/" },
              { "@type": "ListItem", position: 2, name: "Brands", item: "https://www.industryarmymarketing.com/brands" },
              { "@type": "ListItem", position: 3, name: brand.name, item: `https://www.industryarmymarketing.com${path}` },
            ],
          },
        ]}
      />
      <ArmyBand band="boom">We Make Business <span className="text-amber-400">Boom</span></ArmyBand>

      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4 max-w-6xl grid md:grid-cols-2 gap-8 items-center">
          <div>
            <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground mb-4"><Link to="/" className="hover:text-primary">Home</Link> / <Link to="/brands" className="hover:text-primary">Brands</Link> / {brand.name}</nav>
            <p className="text-primary uppercase tracking-[0.2em] text-sm font-semibold">An IAM brand</p>
            <h1 className="font-display text-4xl md:text-6xl text-foreground mt-2">{brand.name}</h1>
            <p className="mt-4 text-xl text-muted-foreground">{brand.topic}</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <a href={brand.url} className="rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground hover:opacity-90">Visit {brand.domain} ↗</a>
              <Link to={`/contact?tier=directory&brand=${encodeURIComponent(brand.domain)}`} className="rounded-md border border-primary px-5 py-3 font-semibold text-primary hover:bg-primary/10">Join this hub — $10/year</Link>
            </div>
          </div>
          <a href={brand.url} aria-label={`Visit ${brand.domain}`}>
            <img src={brand.image} alt={`${brand.name} brand artwork`} className="w-full rounded-lg border border-border" />
          </a>
        </div>
      </section>

      <article className="container mx-auto px-4 max-w-3xl pb-12">
        <h2 className="font-display text-3xl md:text-4xl text-foreground">{brand.title}</h2>
        {brand.intro && <p className="mt-5 text-lg text-muted-foreground leading-relaxed">{brand.intro}</p>}
        {brand.sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h3 className="font-display text-2xl text-foreground">{section.heading}</h3>
            {section.paragraphs.map((paragraph, index) => (
              <p key={index} className="mt-4 text-muted-foreground leading-relaxed">{paragraph}</p>
            ))}
          </section>
        ))}
        <div className="mt-12 rounded-lg border border-primary/30 bg-card p-6">
          <h3 className="font-display text-2xl text-foreground">Go to {brand.name}</h3>
          <p className="mt-2 text-muted-foreground">See the live site, or list your business on its hub for $10 a year.</p>
          <div className="flex flex-wrap gap-3 mt-5">
            <a href={brand.url} className="rounded-md bg-primary px-5 py-3 font-semibold text-primary-foreground hover:opacity-90">Visit {brand.domain} ↗</a>
            <Link to="/contact?request=branding" className="rounded-md border border-primary px-5 py-3 font-semibold text-primary hover:bg-primary/10">Build a brand like this</Link>
          </div>
        </div>
      </article>

      <ArmyBand band="disruptor" kicker="Industry Army Marketing" href="/pricing">The <span className="text-amber-400">$10</span> Disruptor</ArmyBand>

      <section className="py-10 md:py-14 bg-card border-t border-border">
        <div className="container mx-auto px-4 max-w-6xl">
          <h2 className="font-display text-3xl text-foreground">More IAM brands</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
            {others.map((other) => (
              <Link key={other.slug} to={brandPath(other)} className="rounded-lg border border-border bg-background p-5 hover:border-primary">
                <h3 className="font-display text-xl text-primary">{other.name}</h3>
                <p className="text-muted-foreground mt-1 text-sm">{other.topic}</p>
              </Link>
            ))}
          </div>
          <Link to="/brands" className="mt-6 inline-block text-primary underline font-semibold">All IAM brands →</Link>
        </div>
      </section>
    </Layout>
  );
};

export default BrandPage;

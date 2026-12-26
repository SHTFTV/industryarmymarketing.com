import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import Seo from "@/components/Seo";
import ArmyBand from "@/components/ArmyBand";
import { brands, brandPath } from "@/data/brands";

const Brands = () => (
  <Layout>
    <Seo
      title="All IAM Brands — Industry Hubs Built by Industry Army Marketing"
      description="Every brand and industry hub built and run by Industry Army Marketing, from PlowWow and Kong Tractors to Weddings.io and Roofers.io."
      path="/brands"
      jsonLd={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Industry Army Marketing brands",
        itemListElement: brands.map((brand, index) => ({ "@type": "ListItem", position: index + 1, name: brand.name, url: `https://www.industryarmymarketing.com${brandPath(brand)}` })),
      }}
    />
    <ArmyBand band="boom">We Make Business <span className="text-amber-400">Boom</span></ArmyBand>
    <section className="py-10 md:py-16">
      <div className="container mx-auto px-4 max-w-6xl">
        <p className="text-primary uppercase tracking-[0.2em] text-sm font-semibold mb-3">The IAM network</p>
        <h1 className="font-display text-4xl md:text-6xl text-foreground">All IAM brands</h1>
        <p className="mt-5 text-lg text-muted-foreground max-w-3xl">Every brand below was created and is run by Industry Army Marketing. Open a brand to see what it is and who it serves, then visit the site or join its hub for $10 a year.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
          {brands.map((brand) => (
            <article key={brand.slug} className="rounded-lg border border-border bg-card overflow-hidden flex flex-col">
              <Link to={brandPath(brand)}><img src={brand.image} alt={`${brand.name} brand artwork`} loading="lazy" className="aspect-[16/9] w-full object-cover" /></Link>
              <div className="p-5 flex flex-col flex-1">
                <h2 className="font-display text-2xl text-foreground"><Link to={brandPath(brand)} className="hover:text-primary">{brand.name}</Link></h2>
                <p className="text-muted-foreground mt-1 flex-1">{brand.topic}</p>
                <div className="flex flex-wrap gap-4 mt-4 text-sm font-semibold">
                  <Link to={brandPath(brand)} className="text-primary underline">About {brand.name}</Link>
                  <a href={brand.url} className="text-primary underline">Visit {brand.domain} ↗</a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  </Layout>
);

export default Brands;

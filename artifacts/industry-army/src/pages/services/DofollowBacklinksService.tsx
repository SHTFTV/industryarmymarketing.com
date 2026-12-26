import Layout from "@/components/Layout";
import Seo from "@/components/Seo";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ShieldCheck, Users, Globe2 } from "lucide-react";
import BidRequestForm from "@/components/BidRequestForm";

// The $10 Hub Listing. This URL used to sell "dofollow backlinks"; the product is
// now presented as what it is for customers: a listing on the hub for their trade.
const faqs = [
  {
    q: "What do I get for $10?",
    a: "A listing for your business on the IAM industry hub for your trade—your business name, contact details, trade and service area—for one year. You can also share a project post on that hub.",
  },
  {
    q: "Which hub will my business go on?",
    a: "The hub that matches your trade. A roofer goes on Roofers.io, a snow removal company on PlowWow, a wedding vendor on Weddings.io. We do not place businesses on unrelated sites.",
  },
  {
    q: "Is this a backlink package?",
    a: "No. It is a listing where customers looking for your trade can find you. We sell visibility on the right industry site, not links for search rankings.",
  },
  {
    q: "Do you check businesses before listing them?",
    a: "Yes. Businesses are verified through EyeSpyR before they join a hub, so each hub stays full of real, working businesses.",
  },
  {
    q: "Can I get more than a listing?",
    a: "Yes. City-page partnerships (one selected business per trade per city) and full marketing services are available separately, with scope and pricing agreed upfront.",
  },
];

const benefits = [
  { icon: Users, title: "The right audience", body: "Each hub is built around one industry, so its visitors are already looking for your kind of work." },
  { icon: ShieldCheck, title: "Verified businesses only", body: "EyeSpyR verification keeps every hub full of real businesses, which is what makes it worth visiting." },
  { icon: Globe2, title: "A low, honest price", body: "$10 a year per hub. No long contract and no hidden monthly fee." },
];

const DofollowBacklinksService = () => {
  const path = "/services/dofollow-backlinks";
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: "$10 Hub Listing",
      serviceType: "Industry directory listing",
      provider: { "@type": "Organization", name: "Industry Army Marketing", url: "https://www.industryarmymarketing.com" },
      description: "A one-year listing for your business on the IAM industry hub for your trade.",
      offers: { "@type": "Offer", price: "10.00", priceCurrency: "USD", url: `https://www.industryarmymarketing.com${path}` },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://www.industryarmymarketing.com/" },
        { "@type": "ListItem", position: 2, name: "Services", item: "https://www.industryarmymarketing.com/services" },
        { "@type": "ListItem", position: 3, name: "$10 Hub Listing", item: `https://www.industryarmymarketing.com${path}` },
      ],
    },
  ];

  return (
    <Layout>
      <Seo
        title="$10 Hub Listing — Get Your Business on Your Industry's Hub | IAM"
        description="List your business on the IAM industry hub for your trade—Roofers.io, PlowWow, Weddings.io and more—for $10 a year."
        path={path}
        jsonLd={jsonLd}
      />
      <PageHeader
        eyebrow="Service · $10 Hub Listing"
        title="The $10 Hub Listing"
        highlight="Be found on your industry's hub"
        description="Your business listed on the IAM hub built for your trade, for $10 a year. Verified businesses only."
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="hero" asChild><Link to="#bid-dofollow-backlinks">Join a hub — $10/year</Link></Button>
          <Button variant="heroOutline" asChild><Link to="/dofollow-backlinks">Browse the hubs</Link></Button>
        </div>
      </PageHeader>

      <article className="container mx-auto px-4 max-w-4xl py-16 space-y-14">
        <section>
          <h2 className="font-display text-3xl md:text-4xl mb-6">How it works</h2>
          <ol className="space-y-4 text-muted-foreground leading-relaxed list-decimal pl-5">
            <li>Tell us your business, trade and service area.</li>
            <li>We verify your business through EyeSpyR.</li>
            <li>Your listing goes live on the hub for your trade, where customers looking for that work can find you.</li>
          </ol>
        </section>

        <section className="grid md:grid-cols-3 gap-5">
          {benefits.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-lg border border-border bg-card p-6">
              <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
              <h3 className="font-display text-xl mt-3">{title}</h3>
              <p className="text-muted-foreground mt-2">{body}</p>
            </div>
          ))}
        </section>

        <section>
          <h2 className="font-display text-3xl md:text-4xl mb-6">Frequently asked questions</h2>
          <div className="space-y-6">
            {faqs.map((f) => (
              <div key={f.q}>
                <h3 className="font-display text-xl mb-2">{f.q}</h3>
                <p className="text-muted-foreground leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="pt-4">
          <BidRequestForm
            service="dofollow-backlinks"
            serviceLabel="$10 Hub Listing"
            heading="Join a hub"
            subheading="Tell us your business, trade and city. We confirm the right hub and send one $10 invoice."
          />
        </section>
      </article>
    </Layout>
  );
};

export default DofollowBacklinksService;

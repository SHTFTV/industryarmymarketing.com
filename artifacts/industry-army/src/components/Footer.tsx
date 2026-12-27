import { Link } from "react-router-dom";

const cols = [
  {
    title: "Platform",
    links: [
      { label: "Search Architecture Playbook", to: "/seo-aeo-geo-llm-eeat-playbook", external: true },
      { label: "SEO Vancouver", to: "/seo/vancouver" },
      { label: "SEO by city", to: "/seo" },
      { label: "Steel stud & drywall beta", to: "/steel-stud-drywall-marketing" },
      { label: "Snow removal marketing", to: "/snow-removal-marketing" },
      { label: "US SEO markets", to: "/seo/united-states" },
      { label: "Branding & SEO", to: "/brand-creation-management-vancouver" },
      { label: "Domain Network", to: "/network" },
      { label: "How It Works", to: "/how-it-works" },
      { label: "Pricing", to: "/pricing" },
      { label: "SEO Packages", to: "/seo-packages" },
      { label: "Free Scan", to: "/scan-wizard" },
      { label: "EyeSpyr", to: "/eyespyr" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Our Mission & Client Beta", to: "/mission" },
      { label: "Site Builder", to: "/builder" },
      { label: "Investors", to: "/investors" },
      { label: "Blog", to: "/blog" },
      { label: "Contractors", to: "/contractors" },
      { label: "Marketing by trade", to: "/contractor-marketing/", external: true },
      { label: "Apply as a Contractor", to: "/apply/contractors" },
      { label: "Service Pros", to: "/service-professionals" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Backlinks", to: "/backlinks" },
      { label: "Guest Post", to: "/guest-post" },
      { label: "Industries", to: "/industries" },
      { label: "Dofollow Network", to: "/dofollow-backlinks" },
      { label: "Legal Hub", to: "/legal" },
      { label: "Contact", to: "/contact" },
      { label: "Sitemap", to: "/sitemap" },
      { label: "RSS Feed", to: "/rss.xml", external: true },
    ],
  },
];

const Footer = () => {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto px-4 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div>
          <Link to="/" className="font-display text-3xl text-primary text-glow tracking-wider">IAM</Link>
          <p className="text-muted-foreground text-sm mt-3 leading-relaxed">
            Industry Army Marketing. Brand strategy, identity, websites, apps and rollout.
            Follow the build journal and explore our specialist industry network.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-foreground font-semibold uppercase tracking-widest text-xs mb-4">{c.title}</p>
            <ul className="space-y-2">
              {c.links.map((l) => (
                <li key={l.label}>
                  {"external" in l && l.external ? (
                    <a
                      href={l.to}
                      className="text-muted-foreground hover:text-primary text-sm transition-colors"
                    >
                      {l.label}
                    </a>
                  ) : (
                    <Link to={l.to} className="text-muted-foreground hover:text-primary text-sm transition-colors">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="container mx-auto px-4 py-5 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-muted-foreground text-xs">© {new Date().getFullYear()} Industry Army Marketing · Vancouver, BC</p>
          <p className="text-muted-foreground text-xs uppercase tracking-widest">Brand & Search Ecosystem · Est. November 18, 2011</p>
        </div>
      </div>
    <div data-iam-credit="true" style={{ boxSizing: 'border-box', width: '100%', gridColumn: '1 / -1', padding: '16px 24px', textAlign: 'center', fontSize: '12px', lineHeight: 1.5, color: 'inherit' }}>Powered by <a rel="nofollow" href="https://www.industryarmymarketing.com/" style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: '3px' }}>Industry Army Marketing</a></div>
</footer>
  );
};

export default Footer;

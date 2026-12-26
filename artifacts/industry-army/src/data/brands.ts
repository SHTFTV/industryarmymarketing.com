import brandPortfolio from "./brandPortfolio.json";
import buildJournal from "./buildJournal.json";

export type BrandSection = { heading: string; paragraphs: string[] };
export type Brand = {
  slug: string;
  storySlug: string;
  name: string;
  url: string;
  domain: string;
  topic: string;
  image: string;
  title: string;
  intro: string;
  sections: BrandSection[];
};

const SUFFIX = "-iam-brand-creation-management";

type JournalEntry = { slug: string; title: string; richContent?: { intro?: string; sections?: { heading?: string; paragraphs?: string[] }[] } };

export const brands: Brand[] = brandPortfolio.map((item) => {
  const story = (buildJournal as JournalEntry[]).find((entry) => entry.slug === item.slug);
  const sections = (story?.richContent?.sections ?? [])
    .filter((section) => section.heading && section.paragraphs?.length)
    .map((section) => ({ heading: section.heading as string, paragraphs: section.paragraphs as string[] }));
  return {
    slug: item.slug.replace(SUFFIX, ""),
    storySlug: item.slug,
    name: item.name,
    url: item.url,
    domain: item.url.replace(/^https?:\/\//, "").replace(/\/$/, ""),
    topic: item.topic,
    image: item.image,
    title: story?.title ?? item.name,
    intro: story?.richContent?.intro ?? "",
    sections,
  };
});

export const brandBySlug = (slug: string | undefined) => brands.find((brand) => brand.slug === slug);
export const brandPath = (brand: Pick<Brand, "slug">) => `/brands/${brand.slug}`;

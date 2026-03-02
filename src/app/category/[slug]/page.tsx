import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewsFeed } from "@/components/news/NewsFeed";
import { CATEGORIES } from "@/types/article";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const cat = CATEGORIES.find((c) => c.value === slug);
  if (!cat) return { title: "Category Not Found" };
  return {
    title: `${cat.icon} ${cat.label} News`,
    description: `Latest ${cat.label} news from trusted sources around the world.`,
  };
}

export async function generateStaticParams() {
  return CATEGORIES.map((cat) => ({ slug: cat.value }));
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const cat = CATEGORIES.find((c) => c.value === slug);
  if (!cat) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <span className="text-3xl">{cat.icon}</span>
          {cat.label} News
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Latest {cat.label.toLowerCase()} headlines from trusted sources
        </p>
      </div>
      <NewsFeed
        apiUrl={`/api/articles?category=${slug}&sortBy=relevance`}
        category={slug}
      />
    </div>
  );
}

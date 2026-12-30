import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { EmptyRacks } from "@/features/stores/components/empty-racks";
import { findPublicStore } from "@/features/stores/store-queries";

/** Uses the store's name and bio in the browser tab and in search results. */
export async function generateMetadata({ params }: PageProps<"/stores/[slug]">): Promise<Metadata> {
  const store = await findPublicStore((await params).slug);
  return store ? { title: store.name, description: store.bio || undefined } : {};
}

/** A store's public page. Milestone 3 adds its items and milestone 4 its own look. */
export default async function StorePage({ params }: PageProps<"/stores/[slug]">) {
  const store = await findPublicStore((await params).slug);
  if (!store) notFound();

  return (
    <PageMain>
      <PageTitle>{store.name}</PageTitle>
      {store.bio && <p className="max-w-xl wrap-anywhere whitespace-pre-line">{store.bio}</p>}
      {store.aestheticTags.length > 0 && (
        <ul aria-label="Style tags" className="flex flex-wrap gap-2">
          {store.aestheticTags.map((tag) => (
            <li key={tag} className="caps-label bg-pink px-2 py-0.5">
              {tag}
            </li>
          ))}
        </ul>
      )}
      <EmptyRacks />
    </PageMain>
  );
}

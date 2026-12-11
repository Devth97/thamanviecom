import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getAllProducts, getCollection, getCollections, ShopifyCollection } from "@/lib/shopify";
import { SAREE_COLLECTIONS, findSareeCollection, productMatchesTag } from "@/lib/collections";
import { isMensWear } from "@/lib/mensWear";
import PLPClient from "./PLPClient";

export const revalidate = 600; // keep in sync with CATALOG_REVALIDATE_SECONDS

// /collections/all — the whole saree catalogue.
const ALL_HANDLE = "all";

export async function generateStaticParams() {
  const collections = await getCollections().catch(() => []);
  const handles = new Set([
    ...collections.map((c) => c.handle).filter((h) => h !== "frontpage"),
    ...SAREE_COLLECTIONS.map((c) => c.handle),
    ALL_HANDLE,
  ]);
  return [...handles].map((handle) => ({ handle }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const saree = findSareeCollection(handle);
  const collection = saree || handle === ALL_HANDLE ? null : await getCollection(handle).catch(() => null);

  const title =
    handle === ALL_HANDLE ? "All Sarees" : saree?.title ?? collection?.title ?? null;
  if (!title) return {};

  const description =
    handle === ALL_HANDLE
      ? "Shop every saree at Thamanvi Silks, Puttur: Kanjivaram, Banarasi, Mysore silk, Tussar, cotton and more. Free shipping across India."
      : saree
        ? `${saree.desc} Shop ${saree.title} online at Thamanvi Silks, Puttur. Free shipping across India.`
        : collection?.description || `Shop ${title} at Thamanvi Silks, Puttur. Free shipping across India.`;
  const url = `/collections/${handle}`;

  return {
    title: `${title} Online`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title: `${title} | Thamanvi Silks`,
      description,
      images: [{ url: saree?.image ?? "/logo-512.png" }],
    },
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;

  // frontpage is Shopify's default collection — redirect to homepage shop section
  if (handle === "frontpage") redirect("/#shop");

  const saree = findSareeCollection(handle);

  // A real Shopify collection with this handle wins.
  if (!saree && handle !== ALL_HANDLE) {
    const collection = await getCollection(handle).catch(() => null);
    if (collection) return <PLPClient collection={collection} />;
    // Unknown handle: a real 404, not a copy of the whole catalogue.
    notFound();
  }

  // Our saree categories (and "all") are built from product tags, using the
  // same rule as the Shop All filters. Men's wear is never listed here.
  const products = (
    await getAllProducts({ sortKey: "CREATED_AT", reverse: true, fields: "card" }).catch(() => [])
  ).filter((p) => !isMensWear(p) && (!saree || productMatchesTag(p, saree.tag)));

  const tagCollection: ShopifyCollection = {
    id: handle,
    handle,
    title: saree?.title ?? "All Sarees",
    description: saree?.desc ?? "Every saree in our store, newest first.",
    image: null,
    products: { nodes: products },
  };

  return <PLPClient collection={tagCollection} showAllProducts matchTag={saree?.tag} />;
}

import { MetadataRoute } from "next";
import { getAllProducts, getCollections, getShopPolicies } from "@/lib/shopify";
import { LANDING_PAGES } from "@/lib/landingPages";
import { SAREE_COLLECTIONS } from "@/lib/collections";
import { POLICY_ROUTES } from "@/components/PolicyPage";

const BASE_URL = "https://thamanvi.com";

// No lastModified: we don't have a real change date for these pages, and a
// "now" timestamp on every URL teaches Google to ignore the field.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections, policies] = await Promise.all([
    getAllProducts({ fields: "card" }).catch(() => []),
    getCollections().catch(() => []),
    getShopPolicies().catch(() => null),
  ]);

  const productUrls = products.map((p) => ({
    url: `${BASE_URL}/products/${p.handle}`,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  // Our saree categories + /collections/all + any real Shopify collections.
  // "frontpage" only redirects to the homepage, so it is left out.
  const collectionHandles = new Set([
    "all",
    ...SAREE_COLLECTIONS.map((c) => c.handle),
    ...collections.map((c) => c.handle).filter((h) => h !== "frontpage"),
  ]);
  const collectionUrls = [...collectionHandles].map((handle) => ({
    url: `${BASE_URL}/collections/${handle}`,
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  const landingUrls = LANDING_PAGES.map((p) => ({
    url: `${BASE_URL}/sarees/${p.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));

  const infoUrls = [
    { url: `${BASE_URL}/about`, changeFrequency: "monthly" as const, priority: 0.5 },
    ...POLICY_ROUTES.filter((r) => policies?.[r.kind]?.body.trim()).map((r) => ({
      url: `${BASE_URL}${r.path}`,
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ];

  return [
    { url: BASE_URL, changeFrequency: "daily", priority: 1.0 },
    ...landingUrls,
    ...collectionUrls,
    ...productUrls,
    ...infoUrls,
  ];
}

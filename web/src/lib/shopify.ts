// Shopify Storefront API client for Thamanvi Silks
// API version: 2024-10

// ─── Types ───────────────────────────────────────────────────────────────────

export type ShopifyImage = {
  url: string;
  altText: string | null;
  width: number;
  height: number;
};

export type ShopifyMoney = {
  amount: string;
  currencyCode: string;
};

export type ShopifyMetafield = {
  key: string;
  value: string;
  type: string;
};

export type ShopifyVariant = {
  id: string;
  title: string;
  price: ShopifyMoney;
  compareAtPrice: ShopifyMoney | null;
  availableForSale: boolean;
  quantityAvailable: number | null;
  selectedOptions: { name: string; value: string }[];
  /** The image assigned to this variant in Shopify (e.g. the colour's photo). */
  image: ShopifyImage | null;
  /** custom.variant_gallery metafield — the full set of images for this colour. */
  variantGallery?: {
    references: { nodes: { image: ShopifyImage | null }[] };
  } | null;
};

/** A product option, e.g. { name: "Colour", values: ["Black", "White"] }. */
export type ShopifyOption = {
  name: string;
  optionValues: { name: string }[];
};

export type ShopifyProduct = {
  id: string;
  handle: string;
  title: string;
  /** Brand/label set in Shopify (e.g. the shop name, or "ADDICTED"). */
  vendor?: string;
  description: string;
  descriptionHtml: string;
  /** True when at least one variant can be bought. */
  availableForSale: boolean;
  priceRange: { minVariantPrice: ShopifyMoney };
  compareAtPriceRange: { minVariantPrice: ShopifyMoney };
  images: { nodes: ShopifyImage[] };
  options?: ShopifyOption[];
  variants: { nodes: ShopifyVariant[] };
  metafields: (ShopifyMetafield | null)[];
  collections: { nodes: { handle: string; title: string }[] };
  tags: string[];
  media?: {
    nodes: {
      mediaContentType: string;
      previewImage?: ShopifyImage | null;
      sources?: { url: string; mimeType: string; height?: number }[];
    }[];
  };
};

export type ShopifyProductPreview = Pick<ShopifyProduct, "id" | "handle" | "title" | "images" | "priceRange">;

/**
 * The slice of a product that grids and cards need (PRODUCT_CARD_FRAGMENT).
 * A full ShopifyProduct is assignable to it, so card components accept both.
 */
export type ShopifyProductCard = Pick<
  ShopifyProduct,
  "id" | "handle" | "title" | "tags" | "availableForSale" | "priceRange" | "compareAtPriceRange" | "images"
> & {
  variants: { nodes: Pick<ShopifyVariant, "id" | "availableForSale">[] };
  collections: { nodes: { handle: string; title: string }[] };
};

export type ShopifyCollection = {
  id: string;
  handle: string;
  title: string;
  description: string;
  image: ShopifyImage | null;
  products: { nodes: ShopifyProductCard[] };
};

// Used by getCollections() which fetches partial product data
export type ShopifyCollectionPreview = Omit<ShopifyCollection, "products"> & {
  products: { nodes: ShopifyProductPreview[] };
};

export type ShopifyCartLine = {
  id: string;
  quantity: number;
  cost: { totalAmount: ShopifyMoney };
  merchandise: {
    id: string;
    title: string;
    quantityAvailable: number | null;
    price: ShopifyMoney;
    product: {
      id: string;
      title: string;
      handle: string;
      images: { nodes: ShopifyImage[] };
    };
  };
};

export type ShopifyCart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: {
    totalAmount: ShopifyMoney;
    subtotalAmount: ShopifyMoney;
  };
  lines: { nodes: ShopifyCartLine[] };
};

// ─── Internal GraphQL Fragments ───────────────────────────────────────────────

const PRODUCT_FRAGMENT = `
  id
  handle
  title
  vendor
  description
  descriptionHtml
  availableForSale
  priceRange {
    minVariantPrice {
      amount
      currencyCode
    }
  }
  compareAtPriceRange {
    minVariantPrice {
      amount
      currencyCode
    }
  }
  images(first: 10) {
    nodes {
      url
      altText
      width
      height
    }
  }
  options {
    name
    optionValues {
      name
    }
  }
  variants(first: 100) {
    nodes {
      id
      title
      price {
        amount
        currencyCode
      }
      compareAtPrice {
        amount
        currencyCode
      }
      availableForSale
      quantityAvailable
      selectedOptions {
        name
        value
      }
      image {
        url
        altText
        width
        height
      }
      variantGallery: metafield(namespace: "custom", key: "variant_gallery") {
        references(first: 25) {
          nodes {
            ... on MediaImage {
              image {
                url
                altText
                width
                height
              }
            }
          }
        }
      }
    }
  }
  metafields(identifiers: [
    { namespace: "custom", key: "fabric_type" },
    { namespace: "custom", key: "weave_type" },
    { namespace: "custom", key: "zari_purity" },
    { namespace: "custom", key: "wash_care" },
    { namespace: "custom", key: "region_of_origin" },
    { namespace: "custom", key: "blouse_piece" },
    { namespace: "custom", key: "product_video_url" }
  ]) {
    key
    value
    type
  }
  collections(first: 3) {
    nodes {
      handle
      title
    }
  }
  tags
  media(first: 10) {
    nodes {
      mediaContentType
      ... on Video {
        previewImage {
          url
          altText
          width
          height
        }
        sources {
          url
          mimeType
          height
        }
      }
    }
  }
`;

// Listing pages render hundreds of these, and the result is embedded in the
// ISR page Vercel stores, so keep it to what ProductCard and the grid filters
// read. Descriptions, every variant, metafields and media stay on the PDP.
const PRODUCT_CARD_FRAGMENT = `
  id
  handle
  title
  tags
  availableForSale
  priceRange {
    minVariantPrice {
      amount
      currencyCode
    }
  }
  compareAtPriceRange {
    minVariantPrice {
      amount
      currencyCode
    }
  }
  images(first: 2) {
    nodes {
      url
      altText
      width
      height
    }
  }
  variants(first: 1) {
    nodes {
      id
      availableForSale
    }
  }
  collections(first: 1) {
    nodes {
      handle
      title
    }
  }
`;

const CART_FRAGMENT = `
  id
  checkoutUrl
  totalQuantity
  cost {
    totalAmount {
      amount
      currencyCode
    }
    subtotalAmount {
      amount
      currencyCode
    }
  }
  lines(first: 50) {
    nodes {
      id
      quantity
      cost {
        totalAmount {
          amount
          currencyCode
        }
      }
      merchandise {
        ... on ProductVariant {
          id
          title
          quantityAvailable
          price {
            amount
            currencyCode
          }
          product {
            id
            title
            handle
            images(first: 1) {
              nodes {
                url
                altText
                width
                height
              }
            }
          }
        }
      }
    }
  }
`;

// ─── Internal Fetch ───────────────────────────────────────────────────────────

// How long catalogue reads stay in Next's data cache. Every refresh that
// changes the output is a Vercel ISR write, so this trades freshness for cost.
// Keep in sync with `export const revalidate` on the catalogue pages.
export const CATALOG_REVALIDATE_SECONDS = 600;

type FetchCacheOptions = Pick<RequestInit, "cache"> & { next?: { revalidate?: number } };

const CATALOG_CACHE: FetchCacheOptions = { next: { revalidate: CATALOG_REVALIDATE_SECONDS } };
// Carts are per-shopper and mutations must always reach Shopify, so never cache them.
const NO_CACHE: FetchCacheOptions = { cache: "no-store" };

async function shopifyFetch<T>(
  query: string,
  variables?: Record<string, unknown>,
  cacheOptions: FetchCacheOptions = CATALOG_CACHE
): Promise<T> {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;

  if (!domain || !token) {
    throw new Error("Missing SHOPIFY_STORE_DOMAIN or SHOPIFY_STOREFRONT_ACCESS_TOKEN env vars");
  }

  const endpoint = `https://${domain}/api/2024-10/graphql.json`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": token,
    },
    body: JSON.stringify({ query, variables }),
    ...cacheOptions,
  });

  if (!res.ok) {
    throw new Error(`Shopify API HTTP error: ${res.status} ${res.statusText}`);
  }

  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };

  if (json.errors && json.errors.length > 0) {
    throw new Error(`Shopify GraphQL error: ${json.errors.map((e) => e.message).join(", ")}`);
  }

  if (json.data === undefined) {
    throw new Error("Shopify API returned no data");
  }

  return json.data;
}

// ─── Products ─────────────────────────────────────────────────────────────────

type ProductConnection<P> = {
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  nodes: P[];
};

type GetProductsResult<P> = {
  products?: ProductConnection<P>;
  collection?: { products: ProductConnection<P> };
};

type GetProductsOptions = {
  collection?: string;
  first?: number;
  after?: string;
  sortKey?: string;
  reverse?: boolean;
  query?: string;
  /** "card" fetches only what product grids render; "full" (default) everything. */
  fields?: "card" | "full";
};

type ProductsPage<P> = { products: P[]; hasNextPage: boolean; endCursor: string | null };

export async function getProducts(
  options: GetProductsOptions & { fields: "card" }
): Promise<ProductsPage<ShopifyProductCard>>;
export async function getProducts(
  options: GetProductsOptions & { fields?: "full" }
): Promise<ProductsPage<ShopifyProduct>>;
export async function getProducts(
  options: GetProductsOptions
): Promise<ProductsPage<ShopifyProduct | ShopifyProductCard>> {
  const { collection, first = 24, after, sortKey, reverse, query, fields = "full" } = options;
  const PRODUCT_FIELDS = fields === "card" ? PRODUCT_CARD_FRAGMENT : PRODUCT_FRAGMENT;

  if (collection) {
    const gql = `
      query GetCollectionProducts(
        $handle: String!
        $first: Int!
        $after: String
        $sortKey: ProductCollectionSortKeys
        $reverse: Boolean
      ) {
        collection(handle: $handle) {
          products(first: $first, after: $after, sortKey: $sortKey, reverse: $reverse) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              ${PRODUCT_FIELDS}
            }
          }
        }
      }
    `;

    const data = await shopifyFetch<GetProductsResult<ShopifyProduct | ShopifyProductCard>>(gql, {
      handle: collection,
      first,
      after: after ?? null,
      sortKey: sortKey ?? null,
      reverse: reverse ?? false,
    });

    const productsConn = data.collection?.products;
    return {
      products: productsConn?.nodes ?? [],
      hasNextPage: productsConn?.pageInfo.hasNextPage ?? false,
      endCursor: productsConn?.pageInfo.endCursor ?? null,
    };
  } else {
    const gql = `
      query GetProducts(
        $first: Int!
        $after: String
        $sortKey: ProductSortKeys
        $reverse: Boolean
        $query: String
      ) {
        products(first: $first, after: $after, sortKey: $sortKey, reverse: $reverse, query: $query) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            ${PRODUCT_FIELDS}
          }
        }
      }
    `;

    const data = await shopifyFetch<GetProductsResult<ShopifyProduct | ShopifyProductCard>>(gql, {
      first,
      after: after ?? null,
      sortKey: sortKey ?? null,
      reverse: reverse ?? false,
      query: query ?? null,
    });

    const productsConn = data.products;
    return {
      products: productsConn?.nodes ?? [],
      hasNextPage: productsConn?.pageInfo.hasNextPage ?? false,
      endCursor: productsConn?.pageInfo.endCursor ?? null,
    };
  }
}

// Shopify's maximum page size for a products connection.
const MAX_PAGE_SIZE = 250;
// Hard stop so a pagination bug can never loop forever (40 × 250 = 10,000).
const MAX_PAGES = 40;

/**
 * Every product (in a collection, or the whole storefront), following
 * Shopify's cursor pagination 250 at a time until `hasNextPage` is false.
 * Use this anywhere the site shows or filters "all products" — a single
 * `first: 250` request silently drops the oldest products once the catalogue
 * grows past 250.
 */
export async function getAllProducts(
  options: Omit<GetProductsOptions, "first" | "after"> & { fields: "card" }
): Promise<ShopifyProductCard[]>;
export async function getAllProducts(
  options: Omit<GetProductsOptions, "first" | "after"> & { fields?: "full" }
): Promise<ShopifyProduct[]>;
export async function getAllProducts(
  options: Omit<GetProductsOptions, "first" | "after">
): Promise<(ShopifyProduct | ShopifyProductCard)[]> {
  const all: (ShopifyProduct | ShopifyProductCard)[] = [];
  let after: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    // Cast: the overloads above already pin `fields` to the right return shape.
    const res = (await getProducts({ ...options, first: MAX_PAGE_SIZE, after } as GetProductsOptions & {
      fields: "card";
    })) as ProductsPage<ShopifyProduct | ShopifyProductCard>;
    all.push(...res.products);
    if (!res.hasNextPage || !res.endCursor) break;
    after = res.endCursor;
  }
  return all;
}

// ─── Shop policies ────────────────────────────────────────────────────────────

export type ShopPolicy = { title: string; body: string; handle: string };
export type ShopPolicies = {
  privacyPolicy: ShopPolicy | null;
  refundPolicy: ShopPolicy | null;
  shippingPolicy: ShopPolicy | null;
  termsOfService: ShopPolicy | null;
};

/** Policies written in Shopify admin (Settings → Policies). Empty ones are null. */
export async function getShopPolicies(): Promise<ShopPolicies> {
  const fields = "title body handle";
  const gql = `
    query ShopPolicies {
      shop {
        privacyPolicy { ${fields} }
        refundPolicy { ${fields} }
        shippingPolicy { ${fields} }
        termsOfService { ${fields} }
      }
    }
  `;
  const data = await shopifyFetch<{ shop: ShopPolicies }>(gql);
  return data.shop;
}

export async function getProduct(handle: string): Promise<ShopifyProduct | null> {
  const gql = `
    query GetProduct($handle: String!) {
      product(handle: $handle) {
        ${PRODUCT_FRAGMENT}
      }
    }
  `;

  const data = await shopifyFetch<{ product: ShopifyProduct | null }>(gql, { handle });
  return data.product;
}

// ─── Collections ──────────────────────────────────────────────────────────────

export async function getCollections(): Promise<ShopifyCollectionPreview[]> {
  const gql = `
    query GetCollections {
      collections(first: 20) {
        nodes {
          id
          handle
          title
          description
          image {
            url
            altText
            width
            height
          }
          products(first: 4) {
            nodes {
              id
              handle
              title
              images(first: 1) {
                nodes {
                  url
                  altText
                  width
                  height
                }
              }
              priceRange {
                minVariantPrice {
                  amount
                  currencyCode
                }
              }
            }
          }
        }
      }
    }
  `;

  const data = await shopifyFetch<{ collections: { nodes: ShopifyCollectionPreview[] } }>(gql);
  return data.collections.nodes;
}

export async function getCollection(handle: string): Promise<ShopifyCollection | null> {
  const gql = `
    query GetCollection($handle: String!) {
      collection(handle: $handle) {
        id
        handle
        title
        description
        image {
          url
          altText
          width
          height
        }
        products(first: 250, sortKey: CREATED, reverse: true) {
          pageInfo {
            hasNextPage
          }
          nodes {
            ${PRODUCT_CARD_FRAGMENT}
          }
        }
      }
    }
  `;

  const data = await shopifyFetch<{
    collection: (ShopifyCollection & { products: { pageInfo?: { hasNextPage: boolean } } }) | null;
  }>(gql, { handle });
  const collection = data.collection;
  if (!collection) return null;

  // Large collection: page through the rest so no product is left out.
  if (collection.products.pageInfo?.hasNextPage) {
    const nodes = await getAllProducts({
      collection: handle,
      sortKey: "CREATED",
      reverse: true,
      fields: "card",
    });
    return { ...collection, products: { nodes } };
  }
  return { ...collection, products: { nodes: collection.products.nodes } };
}

// ─── Cart ─────────────────────────────────────────────────────────────────────

// Fetch an existing cart by ID (used to rehydrate the cart after a page reload).
// Returns null if the cart no longer exists (e.g. expired).
export async function getCart(cartId: string): Promise<ShopifyCart | null> {
  const gql = `
    query GetCart($cartId: ID!) {
      cart(id: $cartId) {
        ${CART_FRAGMENT}
      }
    }
  `;
  const data = await shopifyFetch<{ cart: ShopifyCart | null }>(gql, { cartId }, NO_CACHE);
  return data.cart;
}

export async function createCart(): Promise<ShopifyCart> {
  const gql = `
    mutation CreateCart {
      cartCreate {
        cart {
          ${CART_FRAGMENT}
        }
      }
    }
  `;

  const data = await shopifyFetch<{ cartCreate: { cart: ShopifyCart } }>(gql, undefined, NO_CACHE);
  return data.cartCreate.cart;
}

export async function addToCart(
  cartId: string,
  lines: { merchandiseId: string; quantity: number }[]
): Promise<ShopifyCart> {
  const gql = `
    mutation AddToCart($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart {
          ${CART_FRAGMENT}
        }
      }
    }
  `;

  const data = await shopifyFetch<{ cartLinesAdd: { cart: ShopifyCart } }>(gql, { cartId, lines }, NO_CACHE);
  return data.cartLinesAdd.cart;
}

export async function updateCartLine(
  cartId: string,
  lineId: string,
  quantity: number
): Promise<ShopifyCart> {
  const gql = `
    mutation UpdateCartLine($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) {
        cart {
          ${CART_FRAGMENT}
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const data = await shopifyFetch<{
    cartLinesUpdate: { cart: ShopifyCart; userErrors: { field: string[]; message: string }[] };
  }>(gql, {
    cartId,
    lines: [{ id: lineId, quantity }],
  }, NO_CACHE);
  if (data.cartLinesUpdate.userErrors.length > 0) {
    throw new Error(data.cartLinesUpdate.userErrors[0].message);
  }
  return data.cartLinesUpdate.cart;
}

export async function removeFromCart(cartId: string, lineIds: string[]): Promise<ShopifyCart> {
  const gql = `
    mutation RemoveFromCart($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart {
          ${CART_FRAGMENT}
        }
      }
    }
  `;

  const data = await shopifyFetch<{ cartLinesRemove: { cart: ShopifyCart } }>(gql, {
    cartId,
    lineIds,
  }, NO_CACHE);
  return data.cartLinesRemove.cart;
}

// ─── Recommendations ──────────────────────────────────────────────────────────

export async function getProductRecommendations(productId: string): Promise<ShopifyProductCard[]> {
  const gql = `
    query GetProductRecommendations($productId: ID!) {
      productRecommendations(productId: $productId) {
        ${PRODUCT_CARD_FRAGMENT}
      }
    }
  `;

  const data = await shopifyFetch<{ productRecommendations: ShopifyProductCard[] }>(gql, { productId });
  return data.productRecommendations;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function formatPrice(money: ShopifyMoney): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: money.currencyCode,
    maximumFractionDigits: 0,
  }).format(parseFloat(money.amount));
}

export function getMetafield(product: ShopifyProduct, key: string): string | null {
  const field = product.metafields.find((m) => m !== null && m.key === key);
  return field ? field.value : null;
}

export type ProductVideo = {
  url: string;
  /** Shopify's auto-generated thumbnail for the video; null for metafield URLs. */
  poster: ShopifyImage | null;
};

// Every video for the product gallery: the `product_video_url` metafield (if
// set) plus each video uploaded to the product's Media in Shopify, in Shopify's
// media order. New uploads appear automatically.
export function getProductVideos(product: ShopifyProduct): ProductVideo[] {
  const videos: ProductVideo[] = [];
  const fromMetafield = getMetafield(product, "product_video_url");
  if (fromMetafield) videos.push({ url: fromMetafield, poster: null });

  for (const node of product.media?.nodes ?? []) {
    if (node.mediaContentType !== "VIDEO" || !node.sources?.length) continue;
    // Shopify transcodes several MP4 sizes (plus HLS). Take the sharpest MP4
    // up to 720p (plenty for the ~600px gallery frame, quicker on mobile data);
    // fall back to the smallest MP4, then any source.
    const mp4s = node.sources
      .filter((s) => s.mimeType === "video/mp4")
      .sort((a, b) => (b.height ?? 0) - (a.height ?? 0));
    const src =
      mp4s.find((s) => (s.height ?? 0) <= 720) ?? mp4s[mp4s.length - 1] ?? node.sources[0];
    if (!videos.some((v) => v.url === src.url)) {
      videos.push({ url: src.url, poster: node.previewImage ?? null });
    }
  }
  return videos;
}
// shopify connected Mon Jun 29 13:33:52 IST 2026

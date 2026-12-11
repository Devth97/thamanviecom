import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getShopPolicies, type ShopPolicies } from "@/lib/shopify";

/**
 * Store policies are written in Shopify admin (Settings → Policies) and shown
 * here, so the wording is always the shop's own. A policy that hasn't been
 * written yet is a 404, and the footer hides its link.
 */
export type PolicyKind = keyof ShopPolicies;

export const POLICY_ROUTES: { kind: PolicyKind; path: string; label: string }[] = [
  { kind: "privacyPolicy", path: "/privacy", label: "Privacy" },
  { kind: "refundPolicy", path: "/refund", label: "Refund Policy" },
  { kind: "shippingPolicy", path: "/shipping", label: "Shipping Policy" },
  { kind: "termsOfService", path: "/terms", label: "Terms of Service" },
];

async function getPolicy(kind: PolicyKind) {
  const policies = await getShopPolicies().catch(() => null);
  const policy = policies?.[kind];
  return policy && policy.body.trim() ? policy : null;
}

export async function policyMetadata(kind: PolicyKind): Promise<Metadata> {
  const policy = await getPolicy(kind);
  if (!policy) return {};
  const path = POLICY_ROUTES.find((r) => r.kind === kind)!.path;
  return {
    title: policy.title,
    description: `${policy.title} for Thamanvi Silks, Puttur, Karnataka.`,
    alternates: { canonical: path },
  };
}

export default async function PolicyPage({ kind }: { kind: PolicyKind }) {
  const policy = await getPolicy(kind);
  if (!policy) notFound();
  return (
    <main className="bg-[#FAF6F0] min-h-screen pt-24 pb-16">
      <article className="mx-auto max-w-3xl px-6">
        <h1 className="font-display text-3xl md:text-4xl text-[#1A1A1A] mb-8">{policy.title}</h1>
        {/* Merchant-authored HTML from Shopify admin. */}
        <div
          className="text-sm leading-relaxed text-[#333] space-y-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-[#1A1A1A] [&_h2]:mt-8 [&_h3]:font-semibold [&_h3]:mt-6 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[#8B1A1A] [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: policy.body }}
        />
      </article>
    </main>
  );
}

/** Footer links for the policies that exist in Shopify. */
export async function PolicyFooterLinks({ className }: { className: string }) {
  const policies = await getShopPolicies().catch(() => null);
  if (!policies) return null;
  return (
    <>
      {POLICY_ROUTES.filter((r) => policies[r.kind]?.body.trim()).map((r) => (
        <div key={r.path}>
          <a href={r.path} className={className}>{r.label}</a>
        </div>
      ))}
    </>
  );
}

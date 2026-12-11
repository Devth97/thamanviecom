import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

export const revalidate = 3600;

export const generateMetadata = () => policyMetadata("shippingPolicy");

export default function Page() {
  return <PolicyPage kind="shippingPolicy" />;
}

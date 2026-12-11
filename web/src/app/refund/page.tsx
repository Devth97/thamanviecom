import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

export const revalidate = 3600;

export const generateMetadata = () => policyMetadata("refundPolicy");

export default function Page() {
  return <PolicyPage kind="refundPolicy" />;
}

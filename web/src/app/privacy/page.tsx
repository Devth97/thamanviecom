import PolicyPage, { policyMetadata } from "@/components/PolicyPage";

export const revalidate = 3600;

export const generateMetadata = () => policyMetadata("privacyPolicy");

export default function Page() {
  return <PolicyPage kind="privacyPolicy" />;
}

import { HubClient } from "@/components/HubClient";
import { HUB_SITE_NAME, HUB_SITE_URL } from "@/config/tools";

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: HUB_SITE_NAME,
  url: HUB_SITE_URL,
  description:
    "Free no-signup freelance pricing and scope protection tools by CraftApp Studio.",
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <HubClient />
    </>
  );
}

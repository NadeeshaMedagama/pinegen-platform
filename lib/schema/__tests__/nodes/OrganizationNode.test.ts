/** @jest-environment node */
import { ORGANIZATION_DESCRIPTION, buildOrganizationInput } from "@/lib/schema/config/organization";
import { OrganizationNode, type OrganizationInput } from "@/lib/schema/nodes/level0-site/OrganizationNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<OrganizationInput>({
  title: "OrganizationNode (spec: Organization rows · D7 · S14 · S15 · S16)",
  make: (ctx, input) => new OrganizationNode(ctx, input),
  input: ({ ids }) => buildOrganizationInput(ids),
  expected: {
    "@type": "Organization",
    "@id": "https://www.pinegen.ai/#organization",
    name: "PineGen AI",
    url: "https://www.pinegen.ai/",
    logo: { "@type": "ImageObject", url: "https://www.pinegen.ai/logo-icon.png", width: 1014, height: 1014 },
    description: ORGANIZATION_DESCRIPTION,
    email: "info@pinegen.ai",
    sameAs: [
      "https://www.youtube.com/@pinegenai",
      "https://t.me/PineGenAI",
      "https://www.instagram.com/pinegenai",
      "https://x.com/PineGenAI",
      "https://www.facebook.com/PineGenAi/",
      "https://www.tiktok.com/@pinegenai",
      "https://www.linkedin.com/showcase/pinegen-ai",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      url: "https://www.pinegen.ai/help-center/contact-us",
      email: "info@pinegen.ai",
      availableLanguage: "en",
    },
    parentOrganization: {
      "@type": "Organization",
      name: "Ranga Technologies (Pvt) Ltd",
      sameAs: "https://www.linkedin.com/company/rangatechnologies",
    },
  },
  id: "https://www.pinegen.ai/#organization",
  never: ["inLanguage"],
  droppable: [
    { field: "logo", bad: { url: "/logo-icon.png", width: 1014, height: 1014 } },
    { field: "description", bad: "" },
    { field: "email", bad: "info" },
    { field: "sameAs", bad: [] },
    { field: "contactPoint", bad: { contactType: "customer support", url: "/help-center/contact-us" } },
    { field: "parentOrganization", bad: { name: "" } },
  ],
  required: [
    { field: "name", bad: "" },
    { field: "url", bad: "/" },
  ],
});

describe("OrganizationNode facts", () => {
  it("prints the description once the SEO owner provides it (D7, P0-12)", () => {
    const { ctx, ids } = createTestContext();
    const json = new OrganizationNode(ctx, { ...buildOrganizationInput(ids), description: "A fixture sentence." }).toJsonLd();
    expect(json).toMatchObject({ description: "A fixture sentence." });
  });

  it("keeps Discord out of sameAs (D7)", () => {
    const { ctx, ids } = createTestContext();
    const json = new OrganizationNode(ctx, buildOrganizationInput(ids)).toJsonLd();
    expect(JSON.stringify(json)).not.toContain("discord");
  });

  it("uses the 1014×1014 logo with its size", () => {
    const { ctx, ids } = createTestContext();
    expect(new OrganizationNode(ctx, buildOrganizationInput(ids)).toJsonLd()).toMatchObject({
      logo: { url: "https://www.pinegen.ai/logo-icon.png", width: 1014, height: 1014 },
    });
  });
});

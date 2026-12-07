/** @jest-environment node */
import { ParentOrganizationValue, type ParentOrganizationInput } from "@/lib/schema/nodes/inline/ParentOrganizationValue";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<ParentOrganizationInput>({
  title: "ParentOrganizationValue (spec: Organization.parentOrganization · D7)",
  make: (ctx, input) => new ParentOrganizationValue(ctx, input),
  input: { name: "Ranga Technologies (Pvt) Ltd", sameAs: "https://www.linkedin.com/company/rangatechnologies" },
  expected: {
    "@type": "Organization",
    name: "Ranga Technologies (Pvt) Ltd",
    sameAs: "https://www.linkedin.com/company/rangatechnologies",
  },
  id: null,
  droppable: [{ field: "sameAs", bad: "/company/rangatechnologies" }],
  required: [{ field: "name", bad: "   " }],
});

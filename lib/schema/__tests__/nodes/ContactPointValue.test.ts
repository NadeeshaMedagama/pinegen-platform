/** @jest-environment node */
import { ContactPointValue, type ContactPointInput } from "@/lib/schema/nodes/inline/ContactPointValue";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<ContactPointInput>({
  title: "ContactPointValue (spec: Organization.contactPoint · D7)",
  make: (ctx, input) => new ContactPointValue(ctx, input),
  input: {
    contactType: "customer support",
    url: "https://www.pinegen.ai/help-center/contact-us",
    email: "info@pinegen.ai",
    availableLanguage: "en",
  },
  expected: {
    "@type": "ContactPoint",
    contactType: "customer support",
    url: "https://www.pinegen.ai/help-center/contact-us",
    email: "info@pinegen.ai",
    availableLanguage: "en",
  },
  id: null,
  droppable: [
    { field: "email", bad: "not-an-email" },
    { field: "availableLanguage", bad: "" },
  ],
  required: [
    { field: "contactType", bad: "" },
    { field: "url", bad: "/help-center/contact-us" },
  ],
});

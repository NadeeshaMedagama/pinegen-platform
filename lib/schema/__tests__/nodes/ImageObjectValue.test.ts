/** @jest-environment node */
import { ImageObjectValue, type ImageObjectInput } from "@/lib/schema/nodes/inline/ImageObjectValue";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<ImageObjectInput>({
  title: "ImageObjectValue (spec: Organization.logo, WebPage.primaryImageOfPage, SoftwareApplication.screenshot)",
  make: (ctx, input) => new ImageObjectValue(ctx, input),
  input: { url: "https://www.pinegen.ai/logo-icon.png", width: 1014, height: 1014 },
  expected: { "@type": "ImageObject", url: "https://www.pinegen.ai/logo-icon.png", width: 1014, height: 1014 },
  id: null,
  droppable: [
    { field: "width", bad: -5 },
    { field: "height", bad: 0 },
  ],
  required: [{ field: "url", bad: "/logo-icon.png" }],
});

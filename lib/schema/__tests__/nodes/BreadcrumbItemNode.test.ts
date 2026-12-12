/** @jest-environment node */
import { BreadcrumbItemNode, type BreadcrumbItemInput } from "@/lib/schema/nodes/level3-children/BreadcrumbItemNode";
import { describeNode } from "@/lib/schema/testing/describeNode";

describeNode<BreadcrumbItemInput>({
  title: "BreadcrumbItemNode (spec: ListItem rows, breadcrumb · S22 · S2)",
  make: (ctx, input) => new BreadcrumbItemNode(ctx, input),
  input: { position: 2, name: "Pricing", item: "https://www.pinegen.ai/pricing" },
  expected: { "@type": "ListItem", position: 2, name: "Pricing", item: "https://www.pinegen.ai/pricing" },
  id: null,
  required: [
    { field: "position", bad: 0 },
    { field: "name", bad: "" },
    { field: "item", bad: "/pricing" },
  ],
});

/** @jest-environment node */
import * as levels from "@/lib/schema/core/levels";
import type { NodeContext } from "@/lib/schema/core/SchemaNode";
import type { NodeLevel, NodeLike } from "@/lib/schema/core/types";
import { OrganizationNode } from "@/lib/schema/nodes/level0-site/OrganizationNode";
import { WebSiteNode } from "@/lib/schema/nodes/level0-site/WebSiteNode";
import { FaqHubPageNode } from "@/lib/schema/nodes/level1-page/FaqHubPageNode";
import { WebPageNode } from "@/lib/schema/nodes/level1-page/WebPageNode";
import { BreadcrumbListNode } from "@/lib/schema/nodes/level2-parts/BreadcrumbListNode";
import { SoftwareApplicationNode } from "@/lib/schema/nodes/level2-parts/SoftwareApplicationNode";
import { AggregateOfferNode } from "@/lib/schema/nodes/level3-children/AggregateOfferNode";
import { BreadcrumbItemNode } from "@/lib/schema/nodes/level3-children/BreadcrumbItemNode";
import { QuestionNode } from "@/lib/schema/nodes/level3-children/QuestionNode";
import { AnswerNode } from "@/lib/schema/nodes/level4-grandchildren/AnswerNode";
import { OfferNode } from "@/lib/schema/nodes/level4-grandchildren/OfferNode";
import { UnitPriceSpecificationNode } from "@/lib/schema/nodes/level5-leaves/UnitPriceSpecificationNode";
import { ContactPointValue } from "@/lib/schema/nodes/inline/ContactPointValue";
import { ImageObjectValue } from "@/lib/schema/nodes/inline/ImageObjectValue";
import { ParentOrganizationValue } from "@/lib/schema/nodes/inline/ParentOrganizationValue";
import { createTestContext } from "@/lib/schema/testing/createTestContext";

type NodeClass = new (ctx: NodeContext, input: never) => NodeLike;

describe("the level tree (spec: A6.2, A6.3)", () => {
  it("exports the seven level base classes", () => {
    expect(Object.keys(levels).sort()).toEqual(["ChildNode", "GrandchildNode", "InlineValue", "LeafNode", "PageNode", "PagePartNode", "SiteNode"]);
  });

  const cases: ReadonlyArray<readonly [string, NodeClass, NodeLevel]> = [
    ["OrganizationNode", OrganizationNode, 0],
    ["WebSiteNode", WebSiteNode, 0],
    ["WebPageNode", WebPageNode, 1],
    ["FaqHubPageNode", FaqHubPageNode, 1],
    ["BreadcrumbListNode", BreadcrumbListNode, 2],
    ["SoftwareApplicationNode", SoftwareApplicationNode, 2],
    ["QuestionNode", QuestionNode, 3],
    ["AggregateOfferNode", AggregateOfferNode, 3],
    ["BreadcrumbItemNode", BreadcrumbItemNode, 3],
    ["OfferNode", OfferNode, 4],
    ["AnswerNode", AnswerNode, 4],
    ["UnitPriceSpecificationNode", UnitPriceSpecificationNode, 5],
    ["ImageObjectValue", ImageObjectValue, "inline"],
    ["ContactPointValue", ContactPointValue, "inline"],
    ["ParentOrganizationValue", ParentOrganizationValue, "inline"],
  ];

  it.each(cases)("%s is at level %s", (_name, NodeClass, level) => {
    const { ctx } = createTestContext();
    expect(new NodeClass(ctx, {} as never).level).toBe(level);
  });

  it("only the L0 to L2 nodes can have an @id that other nodes link to; inline values, L4 and L5 never have one", () => {
    const { ctx } = createTestContext();
    for (const [, NodeClass, level] of cases) {
      const node = new NodeClass(ctx, {} as never);
      if (level === "inline" || level === 4 || level === 5) expect(node.ref()).toBeNull();
    }
  });
});

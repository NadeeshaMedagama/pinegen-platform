import { manualCmsPayloadToView } from "@/lib/cms/manual-cms-transform";
import { buildManualExportPayload } from "@/lib/cms/build-manual-export";
import {
  isSaveableBlock,
  newNavGroupRow,
} from "../../apps/cms/app/cms-editor-space/manualCmsEditorUtils";
import fs from "fs";
import path from "path";

describe("manual CMS transform", () => {
  it("builds export payload with pages, nav groups, and images", () => {
    const messagesPath = path.join(process.cwd(), "messages", "en.json");
    const messages = JSON.parse(
      fs.readFileSync(messagesPath, "utf8"),
    ) as Record<string, unknown>;
    const payload = buildManualExportPayload(messages);

    expect(payload.pages?.length).toBe(15);
    expect(payload.navGroups?.length).toBe(4);
    expect(payload.headerSubtitle).toBeTruthy();

    const welcome = payload.pages?.find((p) => p.slug === "welcome");
    expect(welcome?.blocks.some((b) => b.type === "image")).toBe(true);
    expect(welcome?.blocks.some((b) => b.type === "h1")).toBe(true);
  });

  it("normalizes payload into navigable view", () => {
    const view = manualCmsPayloadToView({
      h1: "Manual",
      navGroups: [
        { id: "gettingStarted", title: "Getting Started", order: 0 },
      ],
      pages: [
        {
          slug: "welcome",
          title: "Welcome",
          sidebarLabel: "Welcome",
          navGroupId: "gettingStarted",
          order: 0,
          blocks: [
            { type: "h1", text: "Welcome", order: 0 },
            { type: "p", text: "Intro", order: 1 },
          ],
        },
      ],
    });

    expect(view?.defaultSlug).toBe("welcome");
    expect(view?.navGroups[0].pages).toHaveLength(1);
    expect(view?.pagesBySlug.welcome.blocks).toHaveLength(2);
  });

  it("detects saveable manual blocks", () => {
    expect(isSaveableBlock({ type: "p", text: "Hello", imageUrl: "", imageAlt: "", href: "", order: "0" })).toBe(true);
    expect(isSaveableBlock({ type: "p", text: "", imageUrl: "", imageAlt: "", href: "", order: "0" })).toBe(false);
    expect(isSaveableBlock({ type: "image", text: "", imageUrl: "https://x.com/a.png", imageAlt: "", href: "", order: "0" })).toBe(true);
    expect(newNavGroupRow(2).id).toBe("group-3");
  });

  it("migrates legacy sections into pages", () => {
    const view = manualCmsPayloadToView({
      h1: "Manual",
      sections: [
        {
          sectionTitle: "Chapter 1",
          sectionBody: "Body text",
          order: 0,
        },
      ],
    });

    expect(view?.pagesBySlug["section-0"].title).toBe("Chapter 1");
    expect(view?.navGroups[0].id).toBe("legacy");
  });
});

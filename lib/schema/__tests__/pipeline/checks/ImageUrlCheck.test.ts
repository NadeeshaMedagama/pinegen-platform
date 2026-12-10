/** @jest-environment node */
import { ImageUrlCheck } from "@/lib/schema/pipeline/checks/ImageUrlCheck";
import { PAGE_URL, pageNode, runCheck } from "@/lib/schema/testing/checkKit";

const check = new ImageUrlCheck();
const post = (extra: Record<string, unknown>) => ({ "@type": "BlogPosting", "@id": `${PAGE_URL}#article`, ...extra });

describe("ImageUrlCheck (A10: posts: image is absolute or absent · S8 · N15)", () => {
  it("passes absolute images", () => {
    const page = pageNode({ primaryImageOfPage: { "@type": "ImageObject", url: "https://www.pinegen.ai/og.png?v=20250330" } });
    expect(runCheck(check, [page, post({ image: "https://cms.pinegen.ai/uploads/cover.png" })])).toEqual([]);
  });

  it("drops an article image that is a relative Strapi path", () => {
    expect(runCheck(check, [post({ image: "/uploads/cover.png" })])).toEqual([
      expect.objectContaining({ action: "dropField", path: ["image"], message: expect.stringContaining("/uploads/cover.png") }),
    ]);
  });

  it("checks guides too (type Article)", () => {
    expect(runCheck(check, [{ "@type": "Article", "@id": `${PAGE_URL}#article`, image: "cover.png" }])).toHaveLength(1);
  });

  it("drops an embedded ImageObject with a relative url from its parent", () => {
    const page = pageNode({ primaryImageOfPage: { "@type": "ImageObject", url: "/og.png" } });
    expect(runCheck(check, [page])).toEqual([expect.objectContaining({ action: "dropField", path: ["primaryImageOfPage"] })]);
  });

  it("drops a top-level ImageObject without a url", () => {
    expect(runCheck(check, [{ "@type": "ImageObject", "@id": `${PAGE_URL}#img` }])).toEqual([expect.objectContaining({ action: "dropNode" })]);
  });

  it("allows an article with no image", () => {
    expect(runCheck(check, [post({})])).toEqual([]);
  });
});

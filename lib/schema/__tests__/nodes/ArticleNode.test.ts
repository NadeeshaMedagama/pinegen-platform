/** @jest-environment node */
import { ArticleNode, type ArticleInput } from "@/lib/schema/nodes/level2-parts/ArticleNode";
import { createTestContext } from "@/lib/schema/testing/createTestContext";
import { describeNode } from "@/lib/schema/testing/describeNode";

const POST = "https://www.pinegen.ai/resources/pinegen-ai-blogs/how-to-build-a-pine-script-strategy";
const CATEGORY = "https://www.pinegen.ai/resources/pinegen-ai-blogs";
const AUTHOR_PAGE = "https://www.pinegen.ai/resources/authors/jane-doe";
const ORGANIZATION = { "@id": "https://www.pinegen.ai/#organization" };

const fullPost: ArticleInput = {
  variant: "blogPost",
  headline: "How to Build a Pine Script Strategy",
  description: "<p>Learn   the <b>basics</b>.</p>",
  image: "https://cms.pinegen.ai/uploads/cover.png",
  datePublished: "2026-05-01T09:00:00.000Z",
  dateModified: "2026-05-10T09:00:00.000Z",
  author: { kind: "person", pageUrl: AUTHOR_PAGE, name: "Jane Doe" },
  categoryPageUrl: CATEGORY,
  articleSection: "PineGen AI Blogs",
};

describeNode<ArticleInput>({
  title: "ArticleNode, a blog post (spec: Article rows · S7 · S8 · S21 · R3 · D16)",
  canonicalUrl: POST,
  make: (ctx, input) => new ArticleNode(ctx, input),
  input: fullPost,
  expected: {
    "@type": "BlogPosting",
    "@id": `${POST}#article`,
    url: POST,
    headline: "How to Build a Pine Script Strategy",
    description: "Learn the basics.",
    image: "https://cms.pinegen.ai/uploads/cover.png",
    datePublished: "2026-05-01T09:00:00.000Z",
    dateModified: "2026-05-10T09:00:00.000Z",
    author: { "@type": "Person", "@id": `${AUTHOR_PAGE}#person`, name: "Jane Doe", url: AUTHOR_PAGE },
    publisher: ORGANIZATION,
    mainEntityOfPage: { "@id": `${POST}#webpage` },
    isPartOf: { "@id": `${CATEGORY}#webpage` },
    articleSection: "PineGen AI Blogs",
    inLanguage: "en",
  },
  id: `${POST}#article`,
  never: ["speakable", "step", "hasPart"],
  droppable: [
    { field: "image", bad: "/uploads/cover.png" },
    { field: "datePublished", bad: "yesterday" },
    { field: "dateModified", bad: "soon" },
    { field: "categoryPageUrl", bad: "/resources/pinegen-ai-blogs", property: "isPartOf" },
    { field: "articleSection", bad: "" },
  ],
  required: [
    { field: "headline", bad: "" },
    { field: "variant", bad: "podcast" },
  ],
});

describe("ArticleNode variants", () => {
  it("a guide is an Article, belongs to the WebSite and has no articleSection", () => {
    const { ctx } = createTestContext({ canonicalUrl: "https://www.pinegen.ai/learn-in-depth/pine-script-guide" });
    const json = new ArticleNode(ctx, { ...fullPost, variant: "guide" }).toJsonLd();
    expect(json).toMatchObject({ "@type": "Article", isPartOf: { "@id": "https://www.pinegen.ai/#website" }, inLanguage: "en" });
    expect(json).not.toHaveProperty("articleSection");
  });

  it("a post without a category page has no isPartOf", () => {
    const { ctx } = createTestContext({ canonicalUrl: POST });
    const json = new ArticleNode(ctx, { ...fullPost, categoryPageUrl: undefined }).toJsonLd();
    expect(json).not.toHaveProperty("isPartOf");
  });

  it("leaves out a relative cover image and says so (S8)", () => {
    const { ctx, logger } = createTestContext({ canonicalUrl: POST });
    const json = new ArticleNode(ctx, { ...fullPost, image: "/uploads/cover.png" }).toJsonLd();
    expect(json).not.toHaveProperty("image");
    expect(logger.find("warn", "field dropped: image")).toBeDefined();
  });

  it("is null without a canonical URL", () => {
    const { ctx, logger } = createTestContext({ canonicalUrl: null });
    expect(new ArticleNode(ctx, fullPost).toJsonLd()).toBeNull();
    expect(logger.find("error", "canonical URL")).toBeDefined();
  });
});

describe("ArticleNode author rule (spec: Article.author · S21 · D8 · N29 · P0-8)", () => {
  const authorOf = (author: ArticleInput["author"]) => {
    const { ctx, logger } = createTestContext({ canonicalUrl: POST });
    const json = new ArticleNode(ctx, { ...fullPost, author }).toJsonLd();
    return { author: json?.author, logger };
  };

  it("a Strapi author of type Person is a Person with @id, name and url", () => {
    expect(authorOf({ kind: "person", pageUrl: AUTHOR_PAGE, name: "Jane Doe" }).author).toEqual({
      "@type": "Person",
      "@id": `${AUTHOR_PAGE}#person`,
      name: "Jane Doe",
      url: AUTHOR_PAGE,
    });
  });

  it("a Strapi author of type Organization is an Organization with @id, name and url", () => {
    expect(authorOf({ kind: "organization", pageUrl: AUTHOR_PAGE, name: "Ranga Technologies" }).author).toEqual({
      "@type": "Organization",
      "@id": `${AUTHOR_PAGE}#organization`,
      name: "Ranga Technologies",
      url: AUTHOR_PAGE,
    });
  });

  it("a byline that exists only in the post text is a Person with the name only", () => {
    const { author } = authorOf({ kind: "name", name: "Jane Doe" });
    expect(author).toEqual({ "@type": "Person", name: "Jane Doe" });
  });

  it.each([[undefined], [{ kind: "none" as const }]])("no author is a reference to the Organization (%j)", (input) => {
    expect(authorOf(input).author).toEqual(ORGANIZATION);
  });

  it("never prints the fallback Person: the Organization is used and it is logged", () => {
    const { author, logger } = authorOf({ kind: "name", name: "PineGen AI" });
    expect(author).toEqual(ORGANIZATION);
    expect(logger.find("warn", "fallback Person")).toBeDefined();
  });

  it("emits an array of authors when multiple authors are provided", () => {
    const { author } = authorOf([
      { kind: "person", pageUrl: AUTHOR_PAGE, name: "Jane Doe" },
      { kind: "person", pageUrl: "https://www.pinegen.ai/resources/authors/alex-boardon", name: "Alex Boardon" },
    ]);
    expect(author).toEqual([
      { "@type": "Person", "@id": `${AUTHOR_PAGE}#person`, name: "Jane Doe", url: AUTHOR_PAGE },
      {
        "@type": "Person",
        "@id": "https://www.pinegen.ai/resources/authors/alex-boardon#person",
        name: "Alex Boardon",
        url: "https://www.pinegen.ai/resources/authors/alex-boardon",
      },
    ]);
  });

  it("a bad author is dropped and the Organization is used", () => {
    const { author, logger } = authorOf({ kind: "person", name: "Jane Doe" } as unknown as ArticleInput["author"]);
    expect(author).toEqual(ORGANIZATION);
    expect(logger.find("warn", "field dropped: author")).toBeDefined();
  });
});

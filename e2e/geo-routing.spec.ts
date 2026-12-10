import { test, expect } from "@playwright/test";

test.describe("geo routing (origin proxy fallback)", () => {
  test("redirects GB visitors from / to /uk", async ({ page }) => {
    const response = await page.goto("/?cf_country=GB", {
      waitUntil: "commit",
    });
    expect(response?.url()).toMatch(/\/uk\/?$/);
  });

  test("keeps /resources global (no geo redirect)", async ({ page }) => {
    const response = await page.goto("/resources?cf_country=GB", {
      waitUntil: "commit",
    });
    expect(response?.url()).toMatch(/\/resources/);
    expect(response?.url()).not.toMatch(/\/uk\/resources/);
  });

  test("honours global opt-out cookie", async ({ context, page }) => {
    await context.addCookies([
      {
        name: "pinegen_geo_optout",
        value: "1",
        domain: "localhost",
        path: "/",
      },
    ]);
    const response = await page.goto("/?cf_country=GB", {
      waitUntil: "commit",
    });
    expect(response?.url()).toMatch(/localhost:3000\/?$/);
  });

  test("header logo links to regional home when on a geo page", async ({ page }) => {
    await page.goto("/uk/pricing?cf_country=GB", { waitUntil: "domcontentloaded" });
    const logo = page.getByRole("link", { name: "PineGen AI - Home" });
    await expect(logo).toHaveAttribute("href", "/uk");
  });

  test("header logo links to sg home when entering auth flow from /sg", async ({ context, page }) => {
    // Simulate having visited /sg (cookie set by the region switcher / server)
    await context.addCookies([
      {
        name: "pinegen_region",
        value: "sg",
        domain: "localhost",
        path: "/",
      },
    ]);
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    const logo = page.getByRole("link", { name: "PineGen AI - Home" });
    await expect(logo).toHaveAttribute("href", "/sg");
  });


  test("honours sticky manual region over cf_country", async ({ context, page }) => {
    await context.addCookies([
      {
        name: "pinegen_region",
        value: "uk",
        domain: "localhost",
        path: "/",
      },
      {
        name: "pinegen_region_manual",
        value: "1",
        domain: "localhost",
        path: "/",
        httpOnly: true,
      },
    ]);
    const response = await page.goto("/?cf_country=US", {
      waitUntil: "commit",
    });
    expect(response?.url()).toMatch(/\/uk\/?$/);
  });

  test("region query param works without cookies (global opt-out)", async ({
    page,
  }) => {
    await page.context().clearCookies();
    const response = await page.goto("/?cf_country=GB&region=global", {
      waitUntil: "commit",
    });
    expect(response?.url()).toMatch(/localhost:3000\/?(\?|$)/);
    expect(response?.url()).not.toMatch(/\/uk/);
  });

  test("GET /api/geo/hint returns detected region", async ({ request }) => {
    const response = await request.get("/api/geo/hint?cf_country=SG");
    expect(response.ok()).toBeTruthy();
    const body = await response.json();
    expect(body.detectedRegion).toBe("sg");
  });

  test("POST /api/geo/preference sets sticky manual cookie", async ({ request }) => {
    const response = await request.post("/api/geo/preference", {
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
      },
      data: { region: "au" },
    });
    expect(response.ok()).toBeTruthy();
    const setCookie = response.headers()["set-cookie"] ?? "";
    expect(setCookie).toContain("pinegen_region=au");
    expect(setCookie).toContain("pinegen_region_manual=1");
  });
});

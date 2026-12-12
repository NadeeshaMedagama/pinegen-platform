import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

describe("Broken QA Redirects (#59, #60, #61)", () => {
  it("redirects #60 double-slash URL to clean canonical article URL with 301", async () => {
    const req = new NextRequest(
      "https://www.pinegen.ai/resources/pinegen-ai-blogs//how-to-start-algo-trading-without-coding-beginners-guide-usa"
    );
    const res = await proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe(
      "https://www.pinegen.ai/resources/pinegen-ai-blogs/how-to-start-algo-trading-without-coding-beginners-guide-usa"
    );
  });

  it("redirects #59 encoded slash (%2F) URL to clean canonical article URL with 301", async () => {
    const req = new NextRequest(
      "https://www.pinegen.ai/resources/pinegen-ai-blogs/%2Fhow-to-start-algo-trading-without-coding-beginners-guide-usa"
    );
    const res = await proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe(
      "https://www.pinegen.ai/resources/pinegen-ai-blogs/how-to-start-algo-trading-without-coding-beginners-guide-usa"
    );
  });

  it("redirects #61 /ar/signup to /signup with 301 (not /ar)", async () => {
    const req = new NextRequest("https://www.pinegen.ai/ar/signup");
    const res = await proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://www.pinegen.ai/signup");
  });
});

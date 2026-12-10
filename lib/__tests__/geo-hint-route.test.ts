import { NextRequest } from "next/server";
import { GET } from "@/app/api/geo/hint/route";

describe("GET /api/geo/hint", () => {
  it("returns detected region from cf-ipcountry when cf-ray present", async () => {
    const request = new NextRequest("http://localhost:3000/api/geo/hint", {
      headers: {
        "cf-ray": "abc123",
        "cf-ipcountry": "GB",
        cookie: "pinegen_region=us",
      },
    });

    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.detectedRegion).toBe("uk");
    expect(body.savedRegion).toBe("us");
    expect(body.manual).toBe(false);
    expect(body.country).toBe("GB");
  });

  it("reports manual sticky flag from cookie", async () => {
    const request = new NextRequest("http://localhost:3000/api/geo/hint", {
      headers: {
        "cf-ray": "abc123",
        "cf-ipcountry": "US",
        cookie: "pinegen_region=uk; pinegen_region_manual=1",
      },
    });

    const response = await GET(request);
    const body = await response.json();

    expect(body.manual).toBe(true);
    expect(body.savedRegion).toBe("uk");
  });

  it("supports dev cf_country override without cf-ray", async () => {
    const request = new NextRequest(
      "http://localhost:3000/api/geo/hint?cf_country=AU",
    );

    const response = await GET(request);
    const body = await response.json();

    expect(body.detectedRegion).toBe("au");
    expect(body.country).toBe("AU");
  });
});

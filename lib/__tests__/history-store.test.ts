import {
  CMS_VERSION_HISTORY_KEY,
  cmsRowToHistoryPayload,
  stripNestedVersionHistory,
} from "../cms/history-store";

describe("cms history snapshots", () => {
  it("omits version_history from page payloads", () => {
    const row = {
      heroTitle: "Hello",
      [CMS_VERSION_HISTORY_KEY]: {
        abc: { snapshot: { heroTitle: "Old" } },
      },
      updatedBy: "editor@test.com",
    };
    expect(cmsRowToHistoryPayload(row)).toEqual({ heroTitle: "Hello" });
  });

  it("strips nested version_history inside snapshots", () => {
    const nested = {
      planOverrides: [{ featureLines: ["a"] }],
      [CMS_VERSION_HISTORY_KEY]: {
        id1: {
          snapshot: {
            [CMS_VERSION_HISTORY_KEY]: { id2: { snapshot: { x: 1 } } },
          },
        },
      },
    };
    expect(stripNestedVersionHistory(nested)).toEqual({
      planOverrides: [{ featureLines: ["a"] }],
    });
  });
});

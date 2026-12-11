/// <reference types="jest" />

import {
  CMS_HISTORY_MIN_RETAINED,
  CmsHistoryProtectedError,
  isHistoryEntryDeletable,
} from "../cms/history-retention";

describe("history retention", () => {
  const rows = [
    { id: "newest" },
    { id: "second" },
    { id: "third" },
    { id: "fourth" },
  ];

  it("requires keeping the latest two entries", () => {
    expect(CMS_HISTORY_MIN_RETAINED).toBe(2);
  });

  it("marks only entries older than the latest two as deletable", () => {
    expect(isHistoryEntryDeletable("newest", rows)).toBe(false);
    expect(isHistoryEntryDeletable("second", rows)).toBe(false);
    expect(isHistoryEntryDeletable("third", rows)).toBe(true);
    expect(isHistoryEntryDeletable("fourth", rows)).toBe(true);
  });

  it("rejects unknown history ids", () => {
    expect(isHistoryEntryDeletable("missing", rows)).toBe(false);
  });

  it("exposes a protected error message for API use", () => {
    expect(new CmsHistoryProtectedError().message).toMatch(/latest two/i);
  });
});

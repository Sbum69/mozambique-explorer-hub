import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { feedbackErrorKey, summariseFeedback } from "./feedback";

describe("platform feedback", () => {
  it("counts each star from 0 to 5 and averages", () => {
    const s = summariseFeedback([{ rating: 5 }, { rating: 0 }, { rating: 4 }, { rating: 5 }]);
    expect(s.counts).toEqual([1, 0, 0, 0, 1, 2]);
    expect(s.total).toBe(4);
    expect(s.average).toBe(3.5);
    expect(summariseFeedback([]).average).toBeNull();
  });

  it("turns server errors into text keys", () => {
    expect(feedbackErrorKey("FEEDBACK_LIMIT")).toBe("limit");
    expect(feedbackErrorKey("FEEDBACK_COMMENT_REQUIRED")).toBe("comment");
    expect(feedbackErrorKey("FEEDBACK_COMMENT_TOO_LONG")).toBe("tooLong");
    expect(feedbackErrorKey("FEEDBACK_INVALID_RATING")).toBe("rating");
    expect(feedbackErrorKey("NOT_AUTHENTICATED")).toBe("signIn");
    expect(feedbackErrorKey("network down")).toBe("generic");
  });

  it("0089 gives visitors no access and writes only through the function", () => {
    const sql = readFileSync(
      join(process.cwd(), "drizzle/migrations/0089_platform_feedback.sql"),
      "utf8",
    );
    expect(sql).toMatch(/REVOKE ALL ON public\.platform_feedback FROM PUBLIC, anon, authenticated/);
    expect(sql).not.toMatch(/GRANT (INSERT|UPDATE|DELETE)[^;]*platform_feedback/);
    expect(sql).not.toMatch(/GRANT[^;]*TO[^;]*\banon\b/);
    expect(sql).toMatch(/rating BETWEEN 0 AND 5/);
    expect(sql).toMatch(/ON DELETE CASCADE/);
  });
});

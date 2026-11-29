import { describe, expect, it } from "vitest";
import { assignLeaderboardRanks, getWeekStartForDate } from "../leaderboard";

describe("Deterministic leaderboard helpers", () => {
  it("computes Monday week start for any day of week", () => {
    // 2026-11-27 is a Friday -> Monday is 2026-11-23
    expect(getWeekStartForDate("2026-11-27")).toBe("2026-11-23");
    // Sunday 2026-11-29 -> Monday is 2026-11-23
    expect(getWeekStartForDate("2026-11-29")).toBe("2026-11-23");
    // Monday 2026-11-23 -> 2026-11-23
    expect(getWeekStartForDate("2026-11-23")).toBe("2026-11-23");
  });

  it("ranks entries by weekly_xp desc then username asc", () => {
    const ranked = assignLeaderboardRanks([
      {
        user_id: "3",
        username: "riya",
        display_name: "Riya",
        weekly_xp: 710,
        is_self: false,
      },
      {
        user_id: "1",
        username: "aarav",
        display_name: "Aarav",
        weekly_xp: 980,
        is_self: false,
      },
      {
        user_id: "2",
        username: "karthik",
        display_name: "You",
        weekly_xp: 840,
        is_self: true,
      },
    ]);

    expect(ranked.map((r) => [r.rank, r.username])).toEqual([
      [1, "aarav"],
      [2, "karthik"],
      [3, "riya"],
    ]);
  });
});

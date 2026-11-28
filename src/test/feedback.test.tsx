import { act, cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FeedbackStats } from "../api/types";
import { excerptProse } from "../genui/split";

const row = (i: number, helpful: boolean, excerpt = `Reply ${i}`) => ({
  message_id: `m${i}`,
  helpful,
  comment: null,
  created_at: "2026-11-28T18:00:00Z",
  conversation_id: `c${i}`,
  message_excerpt: excerpt,
  user_email: "layla@foodies.demo",
});

// 25 rows (more than one page), 5 of them 👎.
const STATS: FeedbackStats = {
  total: 25,
  helpful: 20,
  not_helpful: 5,
  helpful_pct: 80,
  recent: Array.from({ length: 25 }, (_, i) => row(i, i % 5 !== 0)),
};

vi.mock("../api/api", () => ({ api: { admin: { feedbackStats: vi.fn(async () => STATS) } } }));
const { FeedbackPage } = await import("../admin/FeedbackPage");

afterEach(cleanup);

describe("admin feedback", () => {
  it("excerpts show the prose, never the OpenUI program", () => {
    expect(excerptProse("Try the **Kabsa**!\n\n```openui-lang\nroot = Reply([cards])\ncards = MenuItemCards([…])\n```")).toBe("Try the Kabsa!");
    expect(excerptProse("Here you go.\n\n```openui-la…")).toBe("Here you go."); // fence cut by the excerpt length
    expect(excerptProse("```openui-lang\nroot = Reply([o])\no = OrderCard(\"x\")\n```")).toBe("[cards]");
  });

  it("pages through every row and filters by 👍/👎", async () => {
    render(
      <MemoryRouter>
        <FeedbackPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Reply 0")).toBeTruthy();
    expect(screen.queryByText("Reply 24")).toBeNull(); // first page: 20 rows
    await act(async () => screen.getByText("Load more (5 left)").click());
    expect(screen.getByText("Reply 24")).toBeTruthy();
    await act(async () => screen.getByText("👎 5").click());
    expect(screen.getAllByText(/^Reply \d+$/).map((e) => e.textContent)).toEqual(["Reply 0", "Reply 5", "Reply 10", "Reply 15", "Reply 20"]);
  });
});

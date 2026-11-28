import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AdminOverview } from "../api/types";

const OMAR = { id: "00000000-0000-4000-a000-000000000012", display_name: "Omar" };
const NOURA = { id: "00000000-0000-4000-a000-000000000013", display_name: "Noura" };

const OVERVIEW: AdminOverview = {
  generated_at: "2026-11-28T18:00:00Z",
  users_total: 7,
  users_active_7d: 5,
  users_active_30d: 6,
  conversations: 22,
  user_messages: 94,
  orders_served: 17,
  revenue: "1301.00",
  avg_order_value: "76.53",
  ratings: 48,
  avg_rating: 4.46,
  feedback_total: 51,
  feedback_helpful_pct: 80.4,
  top_restaurants: [{ id: "r1", name: "Najd Kitchen", subtitle: null, orders: 4, ratings: 9, avg_rating: 4.7 }],
  top_dishes: [{ id: "d1", name: "Saudi Coffee", subtitle: "Najd Kitchen", orders: 3, ratings: 0, avg_rating: null }],
  top_cuisines: [{ cuisine: "indian", users: 2, score: 2.1, user_refs: [] }],
  allergies: [
    { label: "peanut", count: 1, users: [OMAR] },
    { label: "gluten", count: 1, users: [NOURA] },
  ],
  diets: [{ label: "vegetarian", count: 1, users: [OMAR] }],
  likes: [],
  dislikes: [],
  spice: [{ label: "Medium", count: 2, users: [NOURA] }],
  budget: [{ label: "36–60 SAR", count: 1, users: [OMAR] }],
  preferences_total: 22,
  preferences_active: 16,
  preferences_superseded: 6,
  preferences_retracted: 0,
  preferences_per_user: 3.7,
  languages: [
    { label: "en", count: 14, users: [] },
    { label: "ar", count: 8, users: [] },
  ],
  recent: [
    {
      id: "c1", user_id: OMAR.id, display_name: "Omar", email: "omar@foodies.demo", title: "هلا! I'm at Green Bowl Co.",
      language: "ar", message_count: 12, updated_at: "2026-11-27T18:00:00Z",
    },
  ],
};

vi.mock("../api/api", () => ({ api: { admin: { overview: vi.fn(async () => OVERVIEW) } } }));
const { OverviewPage } = await import("../admin/OverviewPage");

afterEach(cleanup);

describe("admin overview", () => {
  it("shows the KPIs, bar lists and links to profiles and transcripts", async () => {
    render(
      <MemoryRouter>
        <OverviewPage />
      </MemoryRouter>,
    );
    const kpis = await screen.findByRole("region", { name: "Key numbers" });
    expect(within(kpis).getByText("7").closest("a")?.getAttribute("href")).toBe("/admin/users");
    expect(within(kpis).getByText("5 active 7d · 6 active 30d")).toBeTruthy();
    expect(within(kpis).getByText("★ 4.5")).toBeTruthy();
    expect(within(kpis).getByText("80%").closest("a")?.getAttribute("href")).toBe("/admin/feedback");
    expect(within(kpis).getByText(/1,301/)).toBeTruthy();

    expect(screen.getByText("Peanut")).toBeTruthy(); // allergen labels, not ids
    expect(screen.getByText("Najd Kitchen")).toBeTruthy();
    expect(screen.getByText("English")).toBeTruthy();
    expect(screen.getByText("27%")).toBeTruthy(); // 6 of 22 preferences superseded or retracted

    const omarLinks = screen.getAllByRole("link", { name: "Omar" }).map((a) => a.getAttribute("href"));
    expect(new Set(omarLinks)).toEqual(new Set([`/admin/users/${OMAR.id}`]));
    expect(screen.getByRole("link", { name: "هلا! I'm at Green Bowl Co." }).getAttribute("href")).toBe("/admin/conversations/c1");
  });
});

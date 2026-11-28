import { Renderer } from "@openuidev/react-lang";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MenuItemCard, Order } from "../api/types";
import { allergenLabel } from "../i18n/i18n";

const ITEM: MenuItemCard = {
  id: "11111111-1111-4111-8111-111111111111",
  restaurant_id: "r1",
  restaurant_name: "Spice Route",
  name: "Butter Chicken",
  name_ar: "دجاج بالزبدة",
  description: "Creamy",
  category: "main",
  price: 48,
  is_vegetarian: false,
  is_vegan: false,
  spice_level: 2,
  allergens: ["dairy"],
  is_available: true,
};

const ORDER: Order = {
  id: "22222222-2222-4222-8222-222222222222",
  user_id: "u1",
  restaurant_id: "r1",
  restaurant_name: "Spice Route",
  conversation_id: null,
  lifecycle: "draft",
  status: "draft",
  total: 57,
  created_at: "2026-01-01T00:00:00Z",
  confirmed_at: null,
  seconds_since_confirmed: null,
  items: [
    { id: "l1", menu_item_id: ITEM.id, name: "Butter Chicken", unit_price: 48, quantity: 1, note: null, line_total: 48, rating: null },
    { id: "l2", menu_item_id: "x", name: "Garlic Naan", unit_price: 9, quantity: 1, note: null, line_total: 9, rating: null },
  ],
};

// Components must take data from the API, never from the program text.
vi.mock("../api/api", () => ({
  api: {
    menuItems: vi.fn(async (ids: string[]) => (ids.includes(ITEM.id) ? [ITEM] : [])),
    order: vi.fn(async () => ORDER),
    confirmOrder: vi.fn(async () => ({ ...ORDER, lifecycle: "confirmed", status: "confirmed", confirmed_at: "2026-01-01T00:00:01Z" })),
  },
}));

const { library } = await import("../genui/library");
const { api } = await import("../api/api");

afterEach(cleanup);

describe("GenUI components render API data", () => {
  it("MenuItemCards shows the API name and price, the model's reason, and drops unknown ids", async () => {
    const program = `root = Reply([cards])
cards = MenuItemCards([{id: "${ITEM.id}", reason: "You rated it 5★"}, {id: "99999999-9999-4999-8999-999999999999", reason: "Invented"}])`;
    render(<Renderer response={program} library={library} />);
    expect(await screen.findByText("Butter Chicken")).toBeTruthy();
    expect(screen.getByText(/SAR\s*48\.00/)).toBeTruthy();
    expect(screen.getByText("You rated it 5★")).toBeTruthy();
    expect(screen.queryByText("Invented")).toBeNull();
    expect(screen.getByText("Dairy")).toBeTruthy(); // allergen id `dairy` shown as a label
  });

  it("OrderCard shows lines and total, and Confirm calls the confirm endpoint", async () => {
    render(<Renderer response={`root = Reply([o])\no = OrderCard("${ORDER.id}")`} library={library} />);
    expect(await screen.findByText("1 × Garlic Naan")).toBeTruthy();
    expect(screen.getByText(/SAR\s*57\.00/)).toBeTruthy();
    await act(async () => screen.getByText("Confirm order").click());
    expect(api.confirmOrder).toHaveBeenCalledWith(ORDER.id);
    await waitFor(() => expect(screen.getAllByText("Confirmed").length).toBeGreaterThan(0));
  });

  it("OrderCard shows a replaced draft as cancelled, without Confirm", async () => {
    vi.mocked(api.order).mockResolvedValueOnce({ ...ORDER, lifecycle: "cancelled", status: "cancelled" });
    render(<Renderer response={`root = Reply([o])\no = OrderCard("${ORDER.id}")`} library={library} />);
    expect(await screen.findByText(/replaced by a newer one/)).toBeTruthy();
    expect(screen.queryByText("Confirm order")).toBeNull();
  });

  it("QuickReplies fires a continue_conversation action with the option text", async () => {
    const onAction = vi.fn();
    render(<Renderer response={`root = Reply([q])\nq = QuickReplies(["Something vegetarian", "Show desserts"])`} library={library} onAction={onAction} />);
    await act(async () => screen.getByText("Show desserts").click());
    expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: "continue_conversation", humanFriendlyMessage: "Show desserts" }));
  });

  it("only the newest assistant reply keeps its quick replies", async () => {
    const { MessageList } = await import("../chat/MessageList");
    Element.prototype.scrollIntoView = vi.fn(); // not in jsdom
    const reply = (option: string) => "Here you go.\n\n```openui-lang\nroot = Reply([q])\nq = QuickReplies([\"" + option + "\"])\n```";
    render(
      <MessageList
        messages={[
          { key: "a1", role: "assistant", content: reply("Confirm order") },
          { key: "u1", role: "user", content: "done" },
          { key: "a2", role: "assistant", content: reply("Rate the dishes") },
        ]}
        onSend={() => {}}
        onRetry={() => {}}
      />,
    );
    expect(await screen.findByText("Rate the dishes")).toBeTruthy();
    expect(screen.queryByText("Confirm order")).toBeNull();
  });
});

describe("allergenLabel", () => {
  it("maps allergen ids to English and Saudi Arabic labels, and prettifies unknown ids", () => {
    expect(allergenLabel("en", "tree_nut")).toBe("Tree nuts");
    expect(allergenLabel("ar", "tree_nut")).toBe("مكسرات");
    expect(allergenLabel("ar", "gluten")).toBe("قلوتين");
    expect(allergenLabel("en", "lupin_seed")).toBe("Lupin seed");
  });
});

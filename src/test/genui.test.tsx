import { createParser } from "@openuidev/lang-core";
import { describe, expect, it } from "vitest";
import { library } from "../genui/library";
import { orderExample, pickerExample, recommendationExample } from "../genui/prompt-options";
import { split } from "../genui/split";

const parser = createParser(library.toJSONSchema(), "Reply");

function parse(program: string) {
  return parser.parse(program);
}

describe("OpenUI library", () => {
  it.each([
    ["recommendation example", recommendationExample],
    ["order example", orderExample],
    ["picker example", pickerExample],
  ])("parses the %s without errors", (_name, program) => {
    const result = parse(program);
    expect(result.meta.errors).toEqual([]);
    expect(result.root?.typeName).toBe("Reply");
  });

  it("parses a reply mixing all four components", () => {
    const program = `root = Reply([picker, cards, order, next])
picker = RestaurantPicker()
cards = MenuItemCards([{id: "11111111-1111-4111-8111-111111111111", reason: "Mild"}])
order = OrderCard("22222222-2222-4222-8222-222222222222")
next = QuickReplies(["Yes", "No"])`;
    const result = parse(program);
    expect(result.meta.errors).toEqual([]);
    const children = result.root?.props.children as { typeName: string }[];
    expect(children.map((c) => c.typeName)).toEqual(["RestaurantPicker", "MenuItemCards", "OrderCard", "QuickReplies"]);
  });

  it("keeps item ids and reasons as props (positional object array)", () => {
    const result = parse(recommendationExample);
    const cards = (result.root?.props.children as { typeName: string; props: Record<string, unknown> }[])[0];
    expect(cards.typeName).toBe("MenuItemCards");
    expect(cards.props.items).toEqual([
      { id: "6f1c2a9e-4b7d-4c1e-9a3f-2d8b5e7c1a04", reason: expect.stringContaining("Butter Chicken") },
      { id: "9a2e7b41-0c3d-4f8a-b6e5-1d2c3b4a5f60", reason: "Creamy and milder, under your budget" },
    ]);
  });

  it("reports an unknown component", () => {
    const result = parse(`root = Reply([x])\nx = PriceTag("SAR 10")`);
    expect(result.meta.errors.length).toBeGreaterThan(0);
  });
});

describe("split()", () => {
  it("returns plain markdown when there is no fence", () => {
    expect(split("Hello **there**")).toEqual({ markdown: "Hello **there**", program: null });
  });

  it("separates prose from a closed openui-lang fence", () => {
    const content = "Here are two picks.\n\n```openui-lang\nroot = Reply([p])\np = RestaurantPicker()\n```\n";
    expect(split(content)).toEqual({ markdown: "Here are two picks.", program: "root = Reply([p])\np = RestaurantPicker()" });
  });

  it("accepts the short ```openui tag and keeps text after the fence", () => {
    const content = "Before\n```openui\nroot = Reply([])\n```\nAfter";
    expect(split(content)).toEqual({ markdown: "Before\n\nAfter", program: "root = Reply([])" });
  });

  it("treats an unclosed fence as the (streaming) program", () => {
    const content = "Picking…\n```openui-lang\nroot = Reply([cards])\ncards = MenuItemCards([{id: \"6f1c";
    expect(split(content)).toEqual({ markdown: "Picking…", program: 'root = Reply([cards])\ncards = MenuItemCards([{id: "6f1c' });
  });

  it("hides a fence opener that is still arriving", () => {
    expect(split("Sure!\n```openui-l")).toEqual({ markdown: "Sure!", program: null });
  });

  it("leaves other code fences alone", () => {
    const content = "```js\nconsole.log(1)\n```";
    expect(split(content)).toEqual({ markdown: content, program: null });
  });
});

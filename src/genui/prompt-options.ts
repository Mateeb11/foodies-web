// Prompt options for the generated component prompt (genui/prompt.txt). No components here,
// so server-side tooling can import it. Examples must be complete, valid programs.
import type { PromptOptions } from "@openuidev/lang-core";

export const recommendationExample = `root = Reply([cards, next])
cards = MenuItemCards([{id: "6f1c2a9e-4b7d-4c1e-9a3f-2d8b5e7c1a04", reason: "You rated the Butter Chicken at Spice Route 5★ — the closest match here"}, {id: "9a2e7b41-0c3d-4f8a-b6e5-1d2c3b4a5f60", reason: "Creamy and milder, under your budget"}])
next = QuickReplies(["Order the first one", "Something vegetarian", "Show desserts"])`;

export const orderExample = `root = Reply([order, next])
order = OrderCard("3b8d5f2a-7e1c-4a9b-8d6f-0c2e4a6b8d10")
next = QuickReplies(["Add a drink", "Remove the naan"])`;

export const pickerExample = `root = Reply([picker])
picker = RestaurantPicker()`;

export const promptOptions: PromptOptions = {
  inlineMode: true,
  examples: [recommendationExample, orderExample],
  additionalRules: [
    "Components take ids only. Never put dish names, prices or descriptions in component arguments; the app loads them by id.",
    "Use only ids returned by tools in this conversation.",
  ],
};

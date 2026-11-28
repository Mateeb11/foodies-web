// The OpenUI component library: the single source of truth for both the browser renderer and the
// generated model prompt (`npm run genui:prompt` → genui/prompt.txt, vendored by foodies-agent).
// Prop order is the positional argument order: never reorder props; add new ones at the end with defaults.
import { createLibrary } from "@openuidev/react-lang";
import { MenuItemCards } from "./components/MenuItemCards";
import { OrderCard } from "./components/OrderCard";
import { QuickReplies } from "./components/QuickReplies";
import { Reply } from "./components/Reply";
import { RestaurantPicker } from "./components/RestaurantPicker";

export { promptOptions } from "./prompt-options";

export const library = createLibrary({
  id: "foodies",
  root: "Reply",
  components: [Reply, MenuItemCards, OrderCard, RestaurantPicker, QuickReplies],
});

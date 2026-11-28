import { defineComponent } from "@openuidev/react-lang";
import { z } from "zod";
import { MenuItemCards } from "./MenuItemCards";
import { OrderCard } from "./OrderCard";
import { QuickReplies } from "./QuickReplies";
import { RestaurantPicker } from "./RestaurantPicker";

export const Reply = defineComponent({
  name: "Reply",
  description: "Root container. Put the components for this reply in order.",
  props: z.object({
    children: z.array(z.union([MenuItemCards.ref, OrderCard.ref, RestaurantPicker.ref, QuickReplies.ref])),
  }),
  component: ({ props, renderNode }) => <div className="genui-reply">{renderNode(props.children)}</div>,
});

import { defineComponent, useTriggerAction } from "@openuidev/react-lang";
import { z } from "zod";
import { useGenUI } from "../context";

function QuickRepliesView({ options }: { options: string[] }) {
  const { busy, readOnly, stale } = useGenUI();
  const trigger = useTriggerAction();
  const list = (options ?? []).filter((o) => typeof o === "string" && o.trim()).slice(0, 4);
  if (!list.length || stale) return null; // e.g. "Confirm order" under a card that was answered long ago
  return (
    <div className="quick-replies">
      {list.map((option) => (
        <button key={option} type="button" className="chip chip--button" disabled={busy || readOnly} onClick={() => trigger(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}

export const QuickReplies = defineComponent({
  name: "QuickReplies",
  description: "2–4 short tappable next steps, in the user's language.",
  props: z.object({
    options: z.array(z.string()),
  }),
  component: ({ props }) => <QuickRepliesView options={props.options as string[]} />,
});

import { BuiltinActionType, Renderer, type ActionEvent } from "@openuidev/react-lang";
import Markdown, { type Components } from "react-markdown";
import { library } from "../genui/library";
import { split } from "../genui/split";

export interface SendExtras {
  restaurant_id?: string;
  location?: { lat: number; lng: number };
}

function isPoint(v: unknown): v is { lat: number; lng: number } {
  return typeof v === "object" && v !== null && typeof (v as any).lat === "number" && typeof (v as any).lng === "number";
}

/** Map an OpenUI action to a chat send. Only `continue_conversation` is used; others are ignored. */
function actionToSend(event: ActionEvent): { text: string; extras: SendExtras } | null {
  if (event.type !== BuiltinActionType.ContinueConversation || !event.humanFriendlyMessage) return null;
  const extras: SendExtras = {};
  if (typeof event.params?.restaurant_id === "string") extras.restaurant_id = event.params.restaurant_id;
  if (isPoint(event.params?.location)) extras.location = event.params.location;
  return { text: event.humanFriendlyMessage, extras };
}

// Links in replies open in a new tab. Module-level so Markdown is not handed a new object each render.
const MARKDOWN_COMPONENTS: Components = {
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};

/** Markdown prose first, then the OpenUI program (if any) rendered with our component library. */
export function AssistantMessage({
  content,
  streaming = false,
  onSend,
}: {
  content: string;
  streaming?: boolean;
  onSend?: (text: string, extras: SendExtras) => void;
}) {
  const { markdown, program } = split(content);
  return (
    <div className="assistant">
      {markdown && (
        <div className="markdown" dir="auto">
          <Markdown components={MARKDOWN_COMPONENTS}>
            {markdown}
          </Markdown>
        </div>
      )}
      {program && (
        <Renderer
          response={program}
          library={library}
          isStreaming={streaming}
          onAction={(event) => {
            const send = actionToSend(event);
            if (send) onSend?.(send.text, send.extras);
          }}
        />
      )}
    </div>
  );
}

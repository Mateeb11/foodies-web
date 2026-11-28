import { useEffect, useMemo, useRef } from "react";
import type { Feedback } from "../api/types";
import type { MessageKey } from "../i18n/en";
import { GenUIContext, useGenUI } from "../genui/context";
import { useI18n } from "../i18n/i18n";
import { AssistantMessage, type SendExtras } from "./AssistantMessage";
import { FeedbackButtons } from "./FeedbackButtons";

export interface ToolChip {
  id: string;
  name: string;
  done: boolean;
  ok: boolean;
}

export interface UIMessage {
  key: string;
  role: "user" | "assistant";
  content: string;
  id?: string; // set once persisted (needed for feedback)
  feedback?: Feedback | null;
  streaming?: boolean;
  tools?: ToolChip[];
  error?: string;
}

export function MessageList({
  messages,
  onSend,
  onRetry,
}: {
  messages: UIMessage[];
  onSend: (text: string, extras?: SendExtras) => void;
  onRetry: () => void;
}) {
  const { t } = useI18n();
  const end = useRef<HTMLDivElement>(null);
  const last = messages[messages.length - 1];
  const genui = useGenUI();
  const stale = useMemo(() => ({ ...genui, stale: true }), [genui]);
  // Quick replies belong to the newest assistant reply only; older ones are hidden.
  const latestAssistant = [...messages].reverse().find((m) => m.role === "assistant")?.key;

  // Keep the newest content in view while it streams.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, last?.content.length, last?.tools?.length]);

  const toolLabel = (name: string) => {
    const key = `tool.${name}` as MessageKey;
    const label = t(key);
    return label === key ? name : label;
  };

  return (
    <div className="messages">
      {messages.map((m) =>
        m.role === "user" ? (
          <div key={m.key} className="bubble bubble--user">
            {m.content}
          </div>
        ) : (
          <div key={m.key} className="bubble bubble--assistant">
            {m.streaming && !!m.tools?.length && (
              <div className="tool-chips">
                {m.tools.map((tool) => (
                  <span key={tool.id} className={tool.done ? "tool-chip tool-chip--done" : "tool-chip"}>
                    {tool.done ? (tool.ok ? "✓" : "!") : <span className="spinner spinner--sm" />} {toolLabel(tool.name)}
                  </span>
                ))}
              </div>
            )}
            {m.streaming && !m.content && !m.tools?.some((x) => !x.done) && (
              <span className="typing" aria-label={t("chat.thinking")}>
                <i />
                <i />
                <i />
              </span>
            )}
            {m.content &&
              (m.key === latestAssistant ? (
                <AssistantMessage content={m.content} streaming={m.streaming} onSend={onSend} />
              ) : (
                <GenUIContext.Provider value={stale}>
                  <AssistantMessage content={m.content} streaming={m.streaming} onSend={onSend} />
                </GenUIContext.Provider>
              ))}
            {m.error && (
              <p className="error small">
                {m.error}{" "}
                <button type="button" className="link" onClick={onRetry}>
                  {t("chat.retry")}
                </button>
              </p>
            )}
            {m.id && !m.streaming && <FeedbackButtons messageId={m.id} initial={m.feedback ?? null} />}
          </div>
        ),
      )}
      <div ref={end} />
    </div>
  );
}

import { useState } from "react";
import { api } from "../api/api";
import type { Feedback } from "../api/types";
import { useI18n } from "../i18n/i18n";

export function FeedbackButtons({ messageId, initial }: { messageId: string; initial: Feedback | null }) {
  const { t } = useI18n();
  const [helpful, setHelpful] = useState<boolean | null>(initial?.helpful ?? null);
  const [commenting, setCommenting] = useState(false);
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState(false);

  async function rate(value: boolean, text?: string) {
    setHelpful(value);
    try {
      await api.feedback(messageId, value, text);
      if (text !== undefined) setSent(true);
    } catch {
      setHelpful(initial?.helpful ?? null);
    }
  }

  return (
    <div className="feedback">
      <button
        type="button"
        className={helpful === true ? "icon-btn icon-btn--on" : "icon-btn"}
        aria-pressed={helpful === true}
        title={t("feedback.helpful")}
        onClick={() => {
          setCommenting(false);
          rate(true);
        }}
      >
        👍
      </button>
      <button
        type="button"
        className={helpful === false ? "icon-btn icon-btn--on" : "icon-btn"}
        aria-pressed={helpful === false}
        title={t("feedback.notHelpful")}
        onClick={() => {
          rate(false);
          setCommenting(true);
        }}
      >
        👎
      </button>
      {commenting && !sent && (
        <form
          className="feedback__form"
          onSubmit={(e) => {
            e.preventDefault();
            rate(false, comment.trim());
            setCommenting(false);
          }}
        >
          <input
            className="input input--sm"
            autoFocus
            placeholder={t("feedback.commentPlaceholder")}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button className="btn btn--sm">{t("feedback.submit")}</button>
        </form>
      )}
      {sent && <span className="muted small">{t("feedback.thanks")}</span>}
    </div>
  );
}

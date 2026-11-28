import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/api";
import { excerptProse } from "../genui/split";
import { formatRelative, useI18n } from "../i18n/i18n";
import { ErrorText, Loading } from "../ui/bits";
import { useLoad } from "../ui/useLoad";

const PAGE = 20;
type Filter = "all" | "up" | "down";

export function FeedbackPage() {
  const { locale } = useI18n();
  const { data, error, loading } = useLoad(() => api.admin.feedbackStats(), []);
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  if (loading && !data) return <Loading />;
  if (!data) return <ErrorText error={error} />;
  const rows = data.recent.filter((f) => filter === "all" || f.helpful === (filter === "up"));
  const pick = (next: Filter) => {
    setFilter(next);
    setShown(PAGE);
  };

  return (
    <div className="page">
      <h1>Feedback</h1>
      <div className="stats">
        <div className="stat">
          <span className="stat__value">{data.helpful_pct == null ? "—" : `${Math.round(data.helpful_pct)}%`}</span>
          <span className="stat__label">helpful</span>
        </div>
        <div className="stat">
          <span className="stat__value">{data.total}</span>
          <span className="stat__label">ratings</span>
        </div>
        <div className="stat">
          <span className="stat__value">{data.helpful}</span>
          <span className="stat__label">👍</span>
        </div>
        <div className="stat">
          <span className="stat__value">{data.not_helpful}</span>
          <span className="stat__label">👎</span>
        </div>
      </div>

      <div className="row">
        <h2>All feedback</h2>
        <span className="spacer" />
        {(["all", "up", "down"] as const).map((k) => (
          <button key={k} type="button" className={filter === k ? "chip chip--button chip--active" : "chip chip--button"} aria-pressed={filter === k} onClick={() => pick(k)}>
            {k === "all" ? `All (${data.total})` : k === "up" ? `👍 ${data.helpful}` : `👎 ${data.not_helpful}`}
          </button>
        ))}
      </div>
      {!rows.length && <p className="muted">No feedback yet.</p>}
      <ul className="feedback-list">
        {rows.slice(0, shown).map((f) => (
          <li key={f.message_id} className="panel">
            <div className="row">
              <span>{f.helpful ? "👍" : "👎"}</span>
              <span className="muted small">
                {f.user_email} · {formatRelative(locale, f.created_at)}
              </span>
              <span className="spacer" />
              <Link to={`/admin/conversations/${f.conversation_id}`} className="small">
                Open conversation →
              </Link>
            </div>
            {f.comment && <p>“{f.comment}”</p>}
            <p className="muted small excerpt">{excerptProse(f.message_excerpt)}</p>
          </li>
        ))}
      </ul>
      {rows.length > shown && (
        <button type="button" className="btn btn--ghost" onClick={() => setShown((n) => n + PAGE)}>
          Load more ({rows.length - shown} left)
        </button>
      )}
    </div>
  );
}

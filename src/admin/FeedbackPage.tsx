import { Link } from "react-router-dom";
import { api } from "../api/api";
import { formatRelative, useI18n } from "../i18n/i18n";
import { ErrorText, Loading } from "../ui/bits";
import { useLoad } from "../ui/useLoad";

export function FeedbackPage() {
  const { locale } = useI18n();
  const { data, error, loading } = useLoad(() => api.admin.feedbackStats(), []);
  if (loading && !data) return <Loading />;
  if (!data) return <ErrorText error={error} />;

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

      <h2>Recent</h2>
      {!data.recent.length && <p className="muted">No feedback yet.</p>}
      <ul className="feedback-list">
        {data.recent.map((f) => (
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
            <p className="muted small excerpt">{f.message_excerpt.replace(/[*_`#]/g, "")}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

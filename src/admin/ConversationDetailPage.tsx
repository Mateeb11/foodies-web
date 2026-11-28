import { Link, useParams } from "react-router-dom";
import { api } from "../api/api";
import { AssistantMessage } from "../chat/AssistantMessage";
import { GenUIContext } from "../genui/context";
import { formatDate, useI18n } from "../i18n/i18n";
import { ErrorText, Loading } from "../ui/bits";
import { useLoad } from "../ui/useLoad";

const READ_ONLY = { busy: false, readOnly: true };

export function ConversationDetailPage() {
  const { id = "" } = useParams();
  const { locale } = useI18n();
  const { data, error, loading } = useLoad(() => api.admin.conversation(id), [id]);

  if (loading && !data) return <Loading />;
  if (!data) return <ErrorText error={error} />;
  const c = data.conversation;

  return (
    <div className="page">
      <Link to="/admin/conversations" className="muted small">
        ← All conversations
      </Link>
      <h1>{c.title || "(untitled)"}</h1>
      <p className="muted small">
        <Link to={`/admin/users/${c.user_id}`}>{c.display_name}</Link> · {c.email} · started {formatDate(locale, c.created_at)} ·{" "}
        {c.message_count} messages · 👍 {c.helpful_count} 👎 {c.unhelpful_count}
      </p>

      <GenUIContext.Provider value={READ_ONLY}>
        <div className="transcript">
          {data.messages.map((m) => (
            <div key={m.id} className={`transcript__msg transcript__msg--${m.role}`}>
              <div className="transcript__meta">
                <strong>{m.role === "user" ? c.display_name : "Assistant"}</strong> · {formatDate(locale, m.created_at)}
                {m.feedback && (
                  <span className={m.feedback.helpful ? "chip chip--green" : "chip chip--warn"}>
                    {m.feedback.helpful ? "👍 helpful" : "👎 not helpful"}
                    {m.feedback.comment && ` — “${m.feedback.comment}”`}
                  </span>
                )}
              </div>
              {m.role === "user" ? <p className="transcript__user">{m.content}</p> : <AssistantMessage content={m.content} />}
              {!!m.tool_calls?.length && (
                <details className="tool-calls">
                  <summary>Tool calls ({m.tool_calls.length})</summary>
                  <ol>
                    {m.tool_calls.map((tc, i) => (
                      <li key={i}>
                        <code>{tc.name}</code> {tc.ok ? "✓" : "✗"} <span className="muted">{tc.summary}</span>
                        <pre>{JSON.stringify(tc.args, null, 2)}</pre>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
              {m.role === "assistant" && (
                <details className="tool-calls">
                  <summary>Raw reply</summary>
                  <pre>{m.content}</pre>
                </details>
              )}
            </div>
          ))}
        </div>
      </GenUIContext.Provider>
    </div>
  );
}

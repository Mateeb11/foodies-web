import { useRef } from "react";
import Markdown from "react-markdown";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/api";
import type { Preference } from "../api/types";
import { preferenceText } from "../chat/MemoryDrawer";
import { formatDate, useI18n } from "../i18n/i18n";
import { ErrorText, Loading } from "../ui/bits";
import { useLoad } from "../ui/useLoad";
import { ConversationTable } from "./ConversationsPage";

function PrefRow({ p, byId }: { p: Preference; byId: Map<string, Preference> }) {
  const { locale, money } = useI18n();
  const replacement = p.superseded_by ? byId.get(p.superseded_by) : undefined;
  return (
    <tr className={p.status === "active" ? "" : "row--inactive"}>
      <td>{p.kind}</td>
      <td>
        {preferenceText(p, money)}
        {replacement && (
          <span className="muted">
            {" "}
            → replaced by <strong>{preferenceText(replacement, money)}</strong>
          </span>
        )}
        {p.evidence && <div className="muted small">“{p.evidence}”</div>}
      </td>
      <td>{p.strength > 0 ? `+${p.strength}` : p.strength}</td>
      <td>
        <span className={p.status === "active" ? "chip chip--green" : p.status === "superseded" ? "chip chip--warn" : "chip"}>{p.status}</span>
      </td>
      <td>{p.source}</td>
      <td className="small">{formatDate(locale, p.created_at)}</td>
    </tr>
  );
}

function SummaryBox({ userId }: { userId: string }) {
  const { locale } = useI18n();
  // Regenerate = reload with refresh=true, once; switching users loads the cached summary.
  const regenerate = useRef(false);
  const { data: summary, error, loading: busy, reload } = useLoad(() => {
    const refresh = regenerate.current;
    regenerate.current = false;
    return api.admin.summary(userId, refresh);
  }, [userId]);

  return (
    <section className="panel summary">
      <header className="row">
        <h2>Taste summary</h2>
        <span className="badge badge--ai">AI-generated</span>
        <span className="spacer" />
        <button type="button" className="btn btn--sm" disabled={busy} onClick={() => {
            regenerate.current = true;
            reload();
          }}>
          {busy ? "Generating…" : "Regenerate"}
        </button>
      </header>
      <ErrorText error={error} />
      {summary ? (
        <>
          <div className="markdown">
            <Markdown>{summary.summary}</Markdown>
          </div>
          <p className="muted small">
            Generated {formatDate(locale, summary.generated_at)} · {summary.model}
          </p>
        </>
      ) : (
        busy && <Loading />
      )}
    </section>
  );
}

export function UserDetailPage() {
  const { id = "" } = useParams();
  const { locale, money } = useI18n();
  const { data, error, loading } = useLoad(() => api.admin.user(id), [id]);
  const convs = useLoad(() => api.admin.conversations(id), [id]);

  if (loading && !data) return <Loading />;
  if (!data) return <ErrorText error={error} />;

  const byId = new Map(data.preferences.map((p) => [p.id, p]));
  const active = data.preferences.filter((p) => p.status === "active");
  const history = data.preferences.filter((p) => p.status !== "active");

  return (
    <div className="page">
      <Link to="/admin/users" className="muted small">
        ← All users
      </Link>
      <h1>{data.profile.display_name || data.profile.email}</h1>
      <p className="muted small">
        {data.profile.email} · language {data.profile.locale} · joined {formatDate(locale, data.profile.created_at)}
      </p>

      <SummaryBox userId={id} />

      <section className="panel">
        <h2>Preferences</h2>
        {!data.preferences.length && <p className="muted">No preferences yet.</p>}
        {data.preferences.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Kind</th>
                  <th>Preference</th>
                  <th>Strength</th>
                  <th>Status</th>
                  <th>Source</th>
                  <th>Stated</th>
                </tr>
              </thead>
              <tbody>
                {active.map((p) => (
                  <PrefRow key={p.id} p={p} byId={byId} />
                ))}
                {history.length > 0 && (
                  <tr>
                    <td colSpan={6} className="table__divider">
                      History (superseded / retracted)
                    </td>
                  </tr>
                )}
                {history.map((p) => (
                  <PrefRow key={p.id} p={p} byId={byId} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Affinities (learned from ratings)</h2>
        {!data.affinities.length ? (
          <p className="muted">None yet.</p>
        ) : (
          <div className="chips">
            {data.affinities.map((a) => (
              <span key={`${a.attribute_type}:${a.attribute_value}`} className={a.score >= 0 ? "chip chip--green" : "chip chip--warn"}>
                {a.attribute_type}: {a.attribute_value} ({a.score > 0 ? "+" : ""}
                {a.score.toFixed(2)}, {a.signals} signals)
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Orders and ratings</h2>
        {!data.orders.length && <p className="muted">No orders yet.</p>}
        {data.orders.map((o) => (
          <div key={o.id} className="order-summary">
            <div className="row">
              <strong>{o.restaurant_name}</strong>
              <span className={`status status--${o.status}`}>{o.status}</span>
              <span className="muted small">{formatDate(locale, o.created_at)}</span>
              <span className="spacer" />
              <strong>{money(o.total)}</strong>
            </div>
            <ul className="plain-list">
              {o.items.map((l) => (
                <li key={l.id}>
                  {l.quantity} × {l.name}{" "}
                  {l.rating ? (
                    <span>
                      <span className="stars-inline">{"★".repeat(l.rating.stars)}</span>
                      <span className="muted">{"★".repeat(5 - l.rating.stars)}</span>
                      {l.rating.comment && <span className="muted small"> “{l.rating.comment}”</span>}
                    </span>
                  ) : (
                    <span className="muted small">not rated</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>Conversations</h2>
        {convs.data ? <ConversationTable rows={convs.data} /> : convs.error ? <ErrorText error={convs.error} /> : <Loading />}
      </section>
    </div>
  );
}

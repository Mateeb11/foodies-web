import { Link } from "react-router-dom";
import { api } from "../api/api";
import type { ConversationOverview } from "../api/types";
import { formatRelative, useI18n } from "../i18n/i18n";
import { ErrorText, Loading } from "../ui/bits";
import { useLoad } from "../ui/useLoad";

export function ConversationTable({ rows }: { rows: ConversationOverview[] }) {
  const { locale } = useI18n();
  if (!rows.length) return <p className="muted">No conversations.</p>;
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>User</th>
            <th>Title</th>
            <th>Messages</th>
            <th>👍 / 👎</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td>
                {c.display_name}
                <div className="muted small">{c.email}</div>
              </td>
              <td>
                <Link to={`/admin/conversations/${c.id}`}>{c.title || "(untitled)"}</Link>
              </td>
              <td>{c.message_count}</td>
              <td>
                {c.helpful_count} / {c.unhelpful_count}
              </td>
              <td>{formatRelative(locale, c.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ConversationsPage() {
  const { data, error, loading } = useLoad(() => api.admin.conversations(), []);
  return (
    <div className="page">
      <h1>Conversations</h1>
      {loading && !data && <Loading />}
      <ErrorText error={error} />
      {data && <ConversationTable rows={data} />}
    </div>
  );
}

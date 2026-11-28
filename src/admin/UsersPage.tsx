import { Link } from "react-router-dom";
import { api } from "../api/api";
import { formatRelative, useI18n } from "../i18n/i18n";
import { ErrorText, Loading } from "../ui/bits";
import { useLoad } from "../ui/useLoad";

export function UsersPage() {
  const { locale } = useI18n();
  const { data, error, loading } = useLoad(() => api.admin.users(), []);
  return (
    <div className="page">
      <h1>Users</h1>
      {loading && !data && <Loading />}
      <ErrorText error={error} />
      {data && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Preferences</th>
                <th>Orders</th>
                <th>Ratings</th>
                <th>Conversations</th>
                <th>Last active</th>
              </tr>
            </thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td>
                    <Link to={`/admin/users/${u.id}`}>{u.display_name || u.email}</Link>
                    <div className="muted small">{u.email}</div>
                  </td>
                  <td>{u.active_preferences}</td>
                  <td>{u.orders_count}</td>
                  <td>{u.ratings_count}</td>
                  <td>{u.conversations_count}</td>
                  <td>{u.last_active_at ? formatRelative(locale, u.last_active_at) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/api";
import type { CountItem, RankedItem, UserRef } from "../api/types";
import { allergenLabel, formatMoney, formatRelative, prettifyId } from "../i18n/i18n";
import { ErrorText, Loading, pct, Tile } from "../ui/bits";
import { useLoad } from "../ui/useLoad";

/** Admin landing page: a general picture of every user (GET /admin/overview, aggregated in core). */
export function OverviewPage() {
  const { data: o, error, loading } = useLoad(() => api.admin.overview(), []);
  if (loading && !o) return <Loading />;
  if (!o) return <ErrorText error={error} />;
  const evolved = o.preferences_superseded + o.preferences_retracted;

  return (
    <div className="page overview">
      <h1>Overview</h1>

      <section className="stats" aria-label="Key numbers">
        <Tile to="/admin/users" value={o.users_total} label="users" sub={`${o.users_active_7d} active 7d · ${o.users_active_30d} active 30d`} />
        <Tile to="/admin/conversations" value={o.conversations} label="conversations" sub={`${o.user_messages} user messages`} />
        <Tile value={o.orders_served} label="orders served" sub={o.avg_order_value == null ? undefined : `avg ${formatMoney("en", o.avg_order_value)}`} />
        <Tile value={sar(o.revenue)} label="revenue (SAR)" sub="from served orders" />
        <Tile value={o.avg_rating == null ? "—" : `★ ${o.avg_rating.toFixed(1)}`} label="avg item rating" sub={`${o.ratings} ratings`} />
        <Tile to="/admin/feedback" value={pct(o.feedback_helpful_pct)} label="helpful feedback" sub={`${o.feedback_total} 👍/👎`} />
      </section>

      <div className="overview__grid overview__grid--two">
        <Panel title="Top restaurants" note="by orders served">
          <Ranked rows={o.top_restaurants} />
        </Panel>
        <Panel title="Top dishes" note="by portions ordered">
          <Ranked rows={o.top_dishes} />
        </Panel>
        <Panel title="Top cuisines" note="users with a positive taste affinity">
          <Bars
            rows={o.top_cuisines.map((c) => ({ label: prettifyId(c.cuisine), count: c.users, users: c.user_refs }))}
            unit="user"
          />
        </Panel>
        <Panel title="Language" note="conversations, by opening message">
          <Bars rows={o.languages.map((l) => ({ ...l, label: l.label === "ar" ? "Arabic" : "English" }))} unit="conversation" />
        </Panel>
      </div>

      <h2>What users want</h2>
      <p className="muted small overview__lead">Active preferences, counted once per user. Names open the profile.</p>
      <div className="overview__grid">
        <Panel title="Allergies">
          <Bars rows={o.allergies.map((a) => ({ ...a, label: allergenLabel("en", a.label) }))} unit="user" />
        </Panel>
        <Panel title="Diets">
          <Bars rows={pretty(o.diets)} unit="user" />
        </Panel>
        <Panel title="Likes">
          <Bars rows={pretty(o.likes)} unit="user" />
        </Panel>
        <Panel title="Dislikes">
          <Bars rows={pretty(o.dislikes)} unit="user" />
        </Panel>
        <Panel title="Spice preference">
          <Bars rows={o.spice} unit="user" />
        </Panel>
        <Panel title="Budget per meal">
          <Bars rows={o.budget} unit="user" />
        </Panel>
      </div>

      <h2>Memory health</h2>
      <section className="stats" aria-label="Memory health">
        <Tile value={o.preferences_total} label="preferences stored" sub={`${o.preferences_active} active`} />
        <Tile
          value={o.preferences_total ? pct((100 * evolved) / o.preferences_total) : "—"}
          label="superseded or retracted"
          sub={`${o.preferences_superseded} superseded · ${o.preferences_retracted} retracted`}
        />
        <Tile value={o.preferences_per_user ?? "—"} label="preferences per user" sub="users with any preference" />
      </section>

      <h2>Recent activity</h2>
      {!o.recent.length && <p className="muted">No conversations yet.</p>}
      <ul className="recent-list panel">
        {o.recent.map((c) => (
          <li key={c.id}>
            <Link to={`/admin/users/${c.user_id}`} className="recent-list__user truncate">
              {c.display_name}
            </Link>
            <Link to={`/admin/conversations/${c.id}`} className="recent-list__title truncate" dir="auto">
              {c.title || "Untitled"}
            </Link>
            <span className="muted small recent-list__meta">
              <span className="badge">{c.language.toUpperCase()}</span> {c.message_count} {c.message_count === 1 ? "msg" : "msgs"} · {formatRelative("en", c.updated_at)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="panel overview__panel">
      <h3>{title}</h3>
      {note && <p className="muted small">{note}</p>}
      {children}
    </section>
  );
}

/** Bar list: one hue (a single series), bar length relative to the largest row, the figure printed beside it. */
function Bars({ rows, unit }: { rows: CountItem[]; unit: string }) {
  if (!rows.length) return <p className="muted small">None yet.</p>;
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <ul className="bars">
      {rows.map((r) => (
        <BarRow key={r.label} label={r.label} ratio={r.count / max} title={`${r.label}: ${r.count} ${unit}${r.count === 1 ? "" : "s"}`} value={r.count}>
          {r.users.length > 0 && <Users users={r.users} />}
        </BarRow>
      ))}
    </ul>
  );
}

function Ranked({ rows }: { rows: RankedItem[] }) {
  if (!rows.length) return <p className="muted small">No served orders yet.</p>;
  const max = Math.max(...rows.map((r) => r.orders), 1);
  return (
    <ul className="bars">
      {rows.map((r) => (
        <BarRow
          key={r.id}
          ratio={r.orders / max}
          title={`${r.name}: ${r.orders} orders${r.avg_rating == null ? "" : `, ★ ${r.avg_rating.toFixed(1)} from ${r.ratings} ratings`}`}
          label={
            <>
              {r.name}
              {r.subtitle && <span className="muted small"> · {r.subtitle}</span>}
            </>
          }
          value={
            <>
              {r.orders}
              <span className="muted small"> {r.avg_rating == null ? "· no ratings" : `· ★ ${r.avg_rating.toFixed(1)}`}</span>
            </>
          }
        />
      ))}
    </ul>
  );
}

function BarRow({ label, value, ratio, title, children }: { label: ReactNode; value: ReactNode; ratio: number; title: string; children?: ReactNode }) {
  return (
    <li className="bars__row" title={title}>
      <span className="bars__label">{label}</span>
      <span className="bars__track" aria-hidden="true">
        <span className="bars__fill" style={{ inlineSize: `${100 * ratio}%` }} />
      </span>
      <span className="bars__value">{value}</span>
      {children}
    </li>
  );
}

const pretty = (rows: CountItem[]) => rows.map((d) => ({ ...d, label: prettifyId(d.label) }));

function Users({ users }: { users: UserRef[] }) {
  return (
    <span className="bars__users small">
      {users.map((u, i) => (
        <Fragment key={u.id}>
          {i > 0 && ", "}
          <Link to={`/admin/users/${u.id}`}>{u.display_name}</Link>
        </Fragment>
      ))}
    </span>
  );
}

/** Whole riyals for a headline tile ("1,301", the label says SAR); exact amounts stay on the order pages. */
function sar(amount: number | string) {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(Number(amount));
}

import { memo } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import type { ConversationOverview } from "../api/types";
import { formatRelative, useI18n } from "../i18n/i18n";
import { Icon } from "../ui/icons";

/** Memoised: the chat page re-renders on every streamed token, the sidebar does not need to. */
export const ConversationList = memo(function ConversationList({
  conversations,
  onDelete,
  onNavigate,
}: {
  conversations: ConversationOverview[] | null;
  onDelete: (id: string) => void;
  onNavigate: () => void;
}) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  return (
    <nav className="convs">
      <button
        type="button"
        className="btn btn--primary btn--block"
        onClick={() => {
          navigate("/");
          onNavigate();
        }}
      >
        <Icon name="plus" /> {t("nav.newChat")}
      </button>
      <div className="convs__label">{t("nav.conversations")}</div>
      {conversations && !conversations.length && <p className="muted small">{t("nav.noConversations")}</p>}
      <ul>
        {conversations?.map((c) => (
          <li key={c.id}>
            <NavLink to={`/c/${c.id}`} className={({ isActive }) => (isActive ? "conv conv--active" : "conv")} onClick={onNavigate}>
              <span className="conv__title truncate">{c.title || "…"}</span>
              <span className="conv__time">{formatRelative(locale, c.updated_at)}</span>
            </NavLink>
            <button
              type="button"
              className="icon-btn conv__delete"
              aria-label={t("nav.delete")}
              title={t("nav.delete")}
              onClick={() => confirm(t("nav.deleteConfirm")) && onDelete(c.id)}
            >
              <Icon name="trash" size={16} />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
});

import { NavLink, Outlet } from "react-router-dom";
import { EnglishOnly } from "../i18n/i18n";
import { HeaderActions, Logo } from "../ui/bits";

const TABS = [
  ["overview", "Overview"],
  ["settings", "Settings"],
  ["conversations", "Conversations"],
  ["feedback", "Feedback"],
  ["users", "Users"],
] as const;

/** Admin console. English only, left-to-right: it is an internal tool. */
export function AdminLayout() {
  return (
    <EnglishOnly>
    <div className="admin">
      <header className="topbar topbar--admin">
        <Logo />
        <span className="badge">Admin</span>
        <nav className="tabs">
          {TABS.map(([path, label]) => (
            <NavLink key={path} to={`/admin/${path}`} className={({ isActive }) => (isActive ? "tab tab--active" : "tab")}>
              {label}
            </NavLink>
          ))}
        </nav>
        <span className="spacer" />
        <HeaderActions place="admin" />
      </header>
      <main className="admin__main">
        <Outlet />
      </main>
    </div>
    </EnglishOnly>
  );
}

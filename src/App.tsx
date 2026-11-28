import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { api } from "./api/api";
import type { Locale } from "./api/types";
import { getAccessToken } from "./auth/auth";
import { I18nProvider } from "./i18n/i18n";
import { LoginPage } from "./LoginPage";
import { RequireAdmin, RequireAuth, RequireCustomer } from "./session";

// Code-split by audience: customers never download the admin console, admins never download the chat.
const named = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));
const ChatPage = named(() => import("./chat/ChatPage"), "ChatPage");
const AdminLayout = named(() => import("./admin/AdminLayout"), "AdminLayout");
const OverviewPage = named(() => import("./admin/OverviewPage"), "OverviewPage");
const SettingsPage = named(() => import("./admin/SettingsPage"), "SettingsPage");
const ConversationsPage = named(() => import("./admin/ConversationsPage"), "ConversationsPage");
const ConversationDetailPage = named(() => import("./admin/ConversationDetailPage"), "ConversationDetailPage");
const FeedbackPage = named(() => import("./admin/FeedbackPage"), "FeedbackPage");
const UsersPage = named(() => import("./admin/UsersPage"), "UsersPage");
const UserDetailPage = named(() => import("./admin/UserDetailPage"), "UserDetailPage");

/** Persist the language choice to the profile when signed in (fire and forget). */
function persistLocale(locale: Locale) {
  getAccessToken().then((token) => {
    if (token) api.updateMe({ locale }).catch(() => {});
  });
}

export function App() {
  return (
    <I18nProvider onChange={persistLocale}>
      <BrowserRouter>
        <Suspense fallback={<div className="splash"><div className="spinner" /></div>}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            {/* One ChatPage instance for both paths, so a new chat keeps streaming when the URL becomes /c/:id. */}
            <Route
              element={
                <RequireCustomer>
                  <ChatPage />
                </RequireCustomer>
              }
            >
              <Route index element={null} />
              <Route path="c/:conversationId" element={null} />
            </Route>
            <Route
              path="admin"
              element={
                <RequireAdmin>
                  <AdminLayout />
                </RequireAdmin>
              }
            >
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<OverviewPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="conversations" element={<ConversationsPage />} />
              <Route path="conversations/:id" element={<ConversationDetailPage />} />
              <Route path="feedback" element={<FeedbackPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="users/:id" element={<UserDetailPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </I18nProvider>
  );
}

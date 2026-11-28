import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AdminLayout } from "./admin/AdminLayout";
import { ConversationDetailPage } from "./admin/ConversationDetailPage";
import { ConversationsPage } from "./admin/ConversationsPage";
import { FeedbackPage } from "./admin/FeedbackPage";
import { OverviewPage } from "./admin/OverviewPage";
import { SettingsPage } from "./admin/SettingsPage";
import { UserDetailPage } from "./admin/UserDetailPage";
import { UsersPage } from "./admin/UsersPage";
import { api } from "./api/api";
import type { Locale } from "./api/types";
import { getAccessToken } from "./auth/auth";
import { ChatPage } from "./chat/ChatPage";
import { I18nProvider } from "./i18n/i18n";
import { LoginPage } from "./LoginPage";
import { RequireAdmin, RequireAuth, RequireCustomer } from "./session";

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
      </BrowserRouter>
    </I18nProvider>
  );
}

// One function per agent endpoint (contract 03-agent-api). Nothing else builds URLs.
import { request } from "./client";
import { normalizeModels } from "./models";
import type {
  AdminOverview,
  AdminSettings,
  AdminUserDetail,
  AgentSettings,
  Conversation,
  ConversationDetail,
  ConversationOverview,
  Feedback,
  FeedbackStats,
  Locale,
  Me,
  Memory,
  MenuItemCard,
  Message,
  Order,
  Preference,
  Provider,
  Restaurant,
  UserOverview,
  UserSummary,
} from "./types";

const q = encodeURIComponent;

export const api = {
  me: () => request<Me>("GET", "/me"),
  updateMe: (patch: { display_name?: string; locale?: Locale }) => request<Me>("PATCH", "/me", patch),
  memory: () => request<Memory>("GET", "/me/memory"),
  removePreference: (id: string) => request<Preference>("DELETE", `/me/preferences/${q(id)}`),

  restaurants: (at?: { lat: number; lng: number }) =>
    request<Restaurant[]>("GET", at ? `/restaurants?lat=${at.lat}&lng=${at.lng}` : "/restaurants"),
  menuItems: (ids: string[]) => request<MenuItemCard[]>("GET", `/menu-items?ids=${ids.map(q).join(",")}`),

  conversations: () => request<ConversationOverview[]>("GET", "/conversations"),
  conversation: (id: string) => request<ConversationDetail>("GET", `/conversations/${q(id)}`),
  renameConversation: (id: string, title: string) => request<Conversation>("PATCH", `/conversations/${q(id)}`, { title }),
  deleteConversation: (id: string) => request<void>("DELETE", `/conversations/${q(id)}`),
  feedback: (messageId: string, helpful: boolean, comment?: string) =>
    request<Feedback>("POST", `/messages/${q(messageId)}/feedback`, { helpful, comment }),

  order: (id: string) => request<Order>("GET", `/orders/${q(id)}`),
  confirmOrder: (id: string) => request<Order>("POST", `/orders/${q(id)}/confirm`),
  cancelOrder: (id: string) => request<Order>("POST", `/orders/${q(id)}/cancel`),
  rateOrder: (id: string, ratings: { order_item_id: string; stars: number; comment?: string }[]) =>
    request<Order>("POST", `/orders/${q(id)}/ratings`, { ratings }),

  admin: {
    settings: () => request<AdminSettings>("GET", "/admin/settings"),
    saveSettings: (patch: Partial<Omit<AgentSettings, "updated_at">>) =>
      request<AgentSettings>("PUT", "/admin/settings", patch),
    setKey: (provider: Provider, api_key: string) => request<void>("PUT", `/admin/provider-keys/${provider}`, { api_key }),
    removeKey: (provider: Provider) => request<void>("DELETE", `/admin/provider-keys/${provider}`),
    models: (provider: Provider) => request<unknown>("GET", `/admin/models?provider=${provider}`).then(normalizeModels),
    conversations: (userId?: string) =>
      request<ConversationOverview[]>("GET", `/admin/conversations?limit=100${userId ? `&user_id=${q(userId)}` : ""}`),
    conversation: (id: string) =>
      request<{ conversation: ConversationOverview; messages: Message[] }>("GET", `/admin/conversations/${q(id)}`),
    overview: () => request<AdminOverview>("GET", "/admin/overview"),
    feedbackStats: () => request<FeedbackStats>("GET", "/admin/feedback/stats"),
    users: () => request<UserOverview[]>("GET", "/admin/users"),
    user: (id: string) => request<AdminUserDetail>("GET", `/admin/users/${q(id)}`),
    summary: (id: string, refresh = false) =>
      request<UserSummary>("POST", `/admin/users/${q(id)}/summary?refresh=${refresh}`),
  },
};

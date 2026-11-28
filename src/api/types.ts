// TypeScript mirrors of the agent JSON shapes (contracts 02-core / 03-agent-api).
// Ids are UUID strings, money is a number (SAR), timestamps are ISO-8601 strings.

export type Locale = "en" | "ar";
export type Provider = "openrouter" | "gemini" | "openai" | "anthropic";
export type KitchenStatus = "draft" | "confirmed" | "preparing" | "served" | "cancelled";

export interface Me {
  id: string;
  email: string;
  display_name: string;
  locale: Locale;
  role: "user" | "admin";
}

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  name_ar: string;
  cuisine: string;
  description: string;
  district: string;
  lat: number;
  lng: number;
  geofence_m: number;
  is_active: boolean;
  distance_m?: number;
  inside?: boolean;
}

export interface MenuItemCard {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  name: string;
  name_ar: string;
  description: string;
  category: string;
  price: number;
  is_vegetarian: boolean;
  is_vegan: boolean;
  spice_level: number;
  allergens: string[];
  is_available: boolean;
}

export interface Preference {
  id: string;
  user_id: string;
  kind: string;
  subject: string;
  value: string | null;
  strength: number;
  status: "active" | "superseded" | "retracted";
  superseded_by: string | null;
  source: "stated" | "inferred";
  evidence: string | null;
  conversation_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Affinity {
  attribute_type: "dish_family" | "cuisine" | "tag" | "spice" | "term";
  attribute_value: string;
  score: number;
  signals: number;
  last_signal_at: string;
}

export interface RatedItem {
  rating_id: string;
  stars: number;
  comment: string | null;
  rated_at: string;
  order_item_id: string;
  menu_item_id: string;
  item_name: string;
  restaurant_id: string;
  restaurant_name: string;
  cuisine: string;
}

export interface Memory {
  preferences: Preference[];
  affinities: Affinity[];
  recent_ratings: RatedItem[];
}

export interface Rating {
  id: string;
  order_item_id: string;
  menu_item_id: string;
  stars: number;
  comment: string | null;
  created_at: string;
}

export interface OrderLine {
  id: string;
  menu_item_id: string;
  name: string;
  unit_price: number;
  quantity: number;
  note: string | null;
  line_total: number;
  rating: Rating | null;
}

export interface Order {
  id: string;
  user_id: string;
  restaurant_id: string;
  restaurant_name: string;
  conversation_id: string | null;
  lifecycle: "draft" | "confirmed" | "cancelled";
  status: KitchenStatus;
  total: number;
  created_at: string;
  confirmed_at: string | null;
  seconds_since_confirmed: number | null;
  items: OrderLine[];
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  current_restaurant_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConversationOverview extends Conversation {
  email: string;
  display_name: string;
  message_count: number;
  helpful_count: number;
  unhelpful_count: number;
}

export interface ToolCallLog {
  name: string;
  args: Record<string, unknown>;
  ok: boolean;
  summary: string;
}

export interface Feedback {
  message_id: string;
  helpful: boolean;
  comment: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  tool_calls: ToolCallLog[] | null;
  created_at: string;
  feedback: Feedback | null;
}

export interface ConversationDetail {
  conversation: Conversation;
  current_restaurant: Restaurant | null;
  messages: Message[];
}

export interface FeedbackWithContext extends Feedback {
  conversation_id: string;
  message_excerpt: string;
  user_email: string;
}

export interface FeedbackStats {
  total: number;
  helpful: number;
  not_helpful: number;
  helpful_pct: number | null;
  recent: FeedbackWithContext[];
}

export interface UserRef {
  id: string;
  display_name: string;
}

/** One bar in an overview list: how many users share it, and who. */
export interface CountItem {
  label: string;
  count: number;
  users: UserRef[];
}

export interface RankedItem {
  id: string;
  name: string;
  subtitle: string | null;
  orders: number;
  ratings: number;
  avg_rating: number | null;
}

export interface CuisineAffinity {
  cuisine: string;
  users: number;
  score: number;
  user_refs: UserRef[];
}

export interface RecentConversation {
  id: string;
  user_id: string;
  display_name: string;
  email: string;
  title: string;
  language: "en" | "ar";
  message_count: number;
  updated_at: string;
}

/** GET /admin/overview — platform-wide numbers (the viewing admin is not counted as a user). */
export interface AdminOverview {
  generated_at: string;
  users_total: number;
  users_active_7d: number;
  users_active_30d: number;
  conversations: number;
  user_messages: number;
  orders_served: number;
  revenue: number | string;
  avg_order_value: number | string | null;
  ratings: number;
  avg_rating: number | null;
  feedback_total: number;
  feedback_helpful_pct: number | null;
  top_restaurants: RankedItem[];
  top_dishes: RankedItem[];
  top_cuisines: CuisineAffinity[];
  allergies: CountItem[];
  diets: CountItem[];
  likes: CountItem[];
  dislikes: CountItem[];
  spice: CountItem[];
  budget: CountItem[];
  preferences_total: number;
  preferences_active: number;
  preferences_superseded: number;
  preferences_retracted: number;
  preferences_per_user: number | null;
  languages: CountItem[];
  recent: RecentConversation[];
}

export interface AgentSettings {
  provider: Provider;
  model: string;
  reasoning_effort: "low" | "medium" | "high" | null;
  thinking_enabled: boolean;
  thinking_budget: number | null;
  genui_enabled: boolean;
  persona_prompt: string;
  updated_at: string;
}

export interface ProviderKeyStatus {
  provider: Provider;
  has_key: boolean;
  updated_at: string | null;
}

export interface AdminSettings {
  settings: AgentSettings;
  keys: ProviderKeyStatus[];
  platform_key_provider: "openrouter";
}

export interface Profile {
  id: string;
  email: string;
  display_name: string;
  locale: Locale;
  created_at: string;
}

export interface UserOverview {
  id: string;
  email: string;
  display_name: string;
  created_at: string;
  active_preferences: number;
  orders_count: number;
  ratings_count: number;
  conversations_count: number;
  last_active_at: string | null;
}

export interface UserSummary {
  user_id: string;
  summary: string;
  model: string;
  generated_at: string;
}

export interface AdminUserDetail {
  profile: Profile;
  preferences: Preference[];
  affinities: Affinity[];
  orders: Order[];
  summary: UserSummary | null;
}

/** Body of POST /chat. */
export interface ChatRequest {
  conversation_id: string | null;
  message: string;
  locale: Locale;
  location?: { lat: number; lng: number };
  restaurant_id?: string | null;
}

/** Events of the /chat stream. */
export type ChatEvent =
  | { type: "conversation"; data: { conversation_id: string; title: string } }
  | { type: "tool_call"; data: { id: string; name: string; args: Record<string, unknown> } }
  | { type: "tool_result"; data: { id: string; name: string; ok: boolean; summary: string } }
  | { type: "restaurant"; data: { restaurant_id: string; name: string; name_ar: string } }
  | { type: "delta"; data: { text: string } }
  | { type: "message"; data: { message_id: string; content: string; created_at: string } }
  | { type: "error"; data: { code: string; message: string } }
  | { type: "done"; data: Record<string, never> };

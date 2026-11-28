// In-browser stand-in for the agent API (VITE_USE_MOCKS=true), following 03-agent-api.md, so the UI is
// fully clickable without a backend. Data lives in memory and resets on reload. The chat is scripted.
import type {
  AdminOverview,
  AdminSettings,
  AdminUserDetail,
  ConversationOverview,
  FeedbackStats,
  Locale,
  Me,
  MenuItemCard,
  Message,
  Order,
  Preference,
  Restaurant,
  ToolCallLog,
  UserOverview,
  UserSummary,
} from "./types";

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const now = () => new Date().toISOString();
const daysAgo = (d: number) => new Date(Date.now() - d * 86400_000).toISOString();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- static data

const R = (n: number, slug: string, name: string, name_ar: string, cuisine: string, district: string, lat: number, lng: number): Restaurant => ({
  id: uid(100 + n), slug, name, name_ar, cuisine, district, lat, lng, geofence_m: 150, is_active: true,
  description: `${name} — ${cuisine} food in ${district}.`,
});

const restaurants: Restaurant[] = [
  R(1, "spice-route", "Spice Route", "سبايس روت", "indian", "Al Olaya", 24.6941, 46.6853),
  R(2, "tandoor-house", "Tandoor House", "بيت التندور", "indian", "Al Malqa", 24.8053, 46.6266),
  R(3, "ember-burger", "Ember Burger Co.", "إمبر برجر", "burgers", "Hittin", 24.7614, 46.6012),
  R(4, "cedar-olive", "Cedar & Olive", "الأرز والزيتون", "lebanese", "As Sulimaniyah", 24.7019, 46.7003),
  R(5, "sakura-sushi", "Sakura Sushi", "ساكورا سوشي", "japanese", "Al Wurud", 24.7203, 46.6681),
  R(6, "bella-napoli", "Bella Napoli", "بيلا نابولي", "italian", "Al Nakheel", 24.7472, 46.6431),
  R(7, "najd-kitchen", "Najd Kitchen", "مطبخ نجد", "saudi", "Diriyah", 24.7340, 46.5750),
];

const M = (n: number, r: number, name: string, name_ar: string, category: string, price: number, extra: Partial<MenuItemCard> = {}): MenuItemCard => {
  const rest = restaurants[r - 1];
  return {
    id: uid(1000 + n), restaurant_id: rest.id, restaurant_name: rest.name, name, name_ar, category, price,
    description: "", is_vegetarian: false, is_vegan: false, spice_level: 0, allergens: [], is_available: true, ...extra,
  };
};

const menu: MenuItemCard[] = [
  M(1, 1, "Butter Chicken", "دجاج بالزبدة", "main", 48, { spice_level: 2, allergens: ["dairy"], description: "Tandoori chicken in a creamy tomato-butter sauce." }),
  M(2, 1, "Chana Masala", "تشانا ماسالا", "main", 36, { spice_level: 2, is_vegetarian: true, is_vegan: true, description: "Chickpeas slow-cooked with tomato and spices." }),
  M(3, 1, "Garlic Naan", "خبز نان بالثوم", "side", 9, { is_vegetarian: true, allergens: ["gluten", "dairy"] }),
  M(4, 1, "Mango Lassi", "لاسي المانجو", "drink", 14, { is_vegetarian: true, allergens: ["dairy"] }),
  M(5, 2, "Murgh Makhani", "مرغ مكهني", "main", 52, { spice_level: 2, allergens: ["dairy", "nuts"], description: "Classic butter chicken, cashew-rich gravy." }),
  M(6, 2, "Lamb Vindaloo", "لحم فيندالو", "main", 58, { spice_level: 3, description: "Fiery Goan-style lamb curry." }),
  M(7, 2, "Paneer Tikka", "بانير تكا", "starter", 32, { spice_level: 1, is_vegetarian: true, allergens: ["dairy"] }),
  M(8, 2, "Butter Naan", "نان بالزبدة", "side", 8, { is_vegetarian: true, allergens: ["gluten", "dairy"] }),
  M(9, 3, "Double Smash", "دبل سماش", "main", 45, { allergens: ["gluten", "dairy"], description: "Two smashed beef patties, cheddar, house sauce." }),
  M(10, 3, "Truffle Fries", "بطاطس بالكمأة", "side", 22, { is_vegetarian: true }),
  M(11, 4, "Falafel Wrap", "لفافة فلافل", "main", 24, { is_vegetarian: true, is_vegan: true, allergens: ["gluten", "sesame"] }),
  M(12, 4, "Kunafa Nabulsieh", "كنافة نابلسية", "dessert", 28, { is_vegetarian: true, allergens: ["gluten", "dairy", "nuts"] }),
  M(13, 5, "Salmon Sashimi", "ساشيمي سلمون", "main", 46, { allergens: ["fish"] }),
  M(14, 6, "Grilled Salmon", "سلمون مشوي", "main", 68, { allergens: ["fish"], description: "With lemon and herbs; gluten-free." }),
  M(15, 7, "Lamb Kabsa", "كبسة لحم", "main", 62, { spice_level: 1, description: "Spiced rice with slow-cooked lamb." }),
];

const users: { id: string; email: string; display_name: string; locale: Locale; admin?: boolean }[] = [
  { id: "00000000-0000-4000-a000-000000000001", email: "admin@foodies.demo", display_name: "Admin", locale: "en", admin: true },
  { id: "00000000-0000-4000-a000-000000000011", email: "layla@foodies.demo", display_name: "Layla Haddad", locale: "en" },
  { id: "00000000-0000-4000-a000-000000000012", email: "omar@foodies.demo", display_name: "Omar Al-Qahtani", locale: "en" },
  { id: "00000000-0000-4000-a000-000000000013", email: "noura@foodies.demo", display_name: "Noura Al-Otaibi", locale: "ar" },
  { id: "00000000-0000-4000-a000-000000000014", email: "faisal@foodies.demo", display_name: "Faisal Al-Harbi", locale: "en" },
  { id: "00000000-0000-4000-a000-000000000015", email: "reem@foodies.demo", display_name: "Reem Al-Shehri", locale: "en" },
  { id: "00000000-0000-4000-a000-000000000021", email: "hana@foodies.demo", display_name: "Hana", locale: "en" },
  { id: "00000000-0000-4000-a000-000000000022", email: "yousef@foodies.demo", display_name: "Yousef", locale: "en" },
];

const LAYLA = users[1].id;
const pref = (n: number, user_id: string, kind: string, subject: string, value: string | null, strength: number, status: Preference["status"] = "active", d = 20, superseded_by: string | null = null): Preference => ({
  id: uid(5000 + n), user_id, kind, subject, value, strength, status, superseded_by, source: "stated", evidence: null,
  conversation_id: null, created_at: daysAgo(d), updated_at: daysAgo(d),
});
const preferences: Preference[] = [
  pref(1, LAYLA, "spice", "spice", "3", 1, "active", 25),
  pref(2, LAYLA, "spice", "spice", "2", 1, "superseded", 40, uid(5001)),
  pref(3, LAYLA, "like", "butter_chicken", null, 2, "active", 30),
  pref(4, LAYLA, "dislike", "mushroom", null, -1, "active", 30),
];

// ---------------------------------------------------------------- mutable state

interface MockConversation extends ConversationOverview {
  messages: Message[];
}
const conversations: MockConversation[] = [];
const orders: Order[] = [];
let settings: AdminSettings = {
  settings: {
    provider: "openrouter", model: "google/gemini-3.5-flash-lite", reasoning_effort: null, thinking_enabled: false,
    thinking_budget: null, genui_enabled: true, persona_prompt: "You are Foodies, a warm and concise food-ordering assistant.", updated_at: now(),
  },
  keys: (["openrouter", "gemini", "openai", "anthropic"] as const).map((provider) => ({ provider, has_key: provider === "openrouter", updated_at: null })),
  platform_key_provider: "openrouter",
};
const summaries = new Map<string, UserSummary>();

// Seed one past conversation for Layla so history and admin pages have content.
(function seed() {
  const c: MockConversation = {
    id: uid(9001), user_id: LAYLA, title: "Spicy dinner at Spice Route", current_restaurant_id: restaurants[0].id,
    created_at: daysAgo(30), updated_at: daysAgo(30), email: "layla@foodies.demo", display_name: "Layla Haddad",
    message_count: 2, helpful_count: 1, unhelpful_count: 0, messages: [],
  };
  c.messages = [
    { id: uid(9101), conversation_id: c.id, role: "user", content: "I love really spicy food. What's good here?", tool_calls: null, created_at: daysAgo(30), feedback: null },
    {
      id: uid(9102), conversation_id: c.id, role: "assistant", created_at: daysAgo(30),
      content: "Noted — you like it hot! 🌶 Here are my picks at **Spice Route**:\n\n```openui-lang\nroot = Reply([cards])\ncards = MenuItemCards([{id: \"" + uid(1001) + "\", reason: \"Creamy, rich and a solid kick\"}, {id: \"" + uid(1002) + "\", reason: \"Vegetarian and spicy\"}])\n```",
      tool_calls: [
        { name: "remember_preference", args: { kind: "spice", subject: "spice", value: "3" }, ok: true, summary: "Remembered: spice level 3" },
        { name: "recommend", args: { request: "spicy" }, ok: true, summary: "5 candidates" },
      ],
      feedback: { message_id: uid(9102), helpful: true, comment: null, created_at: daysAgo(30) },
    },
  ];
  conversations.push(c);
})();

// ---------------------------------------------------------------- helpers

function json(body: unknown, status = 200): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
function err(status: number, code: string, message: string) {
  return json({ error: { code, message } }, status);
}
function userFor(token: string | null) {
  return users.find((u) => u.email === token) ?? null;
}
function deriveStatus(o: Order): Order {
  if (o.lifecycle !== "confirmed" || !o.confirmed_at) return { ...o, status: o.lifecycle === "draft" ? "draft" : "cancelled", seconds_since_confirmed: null };
  const age = Math.floor((Date.now() - new Date(o.confirmed_at).getTime()) / 1000);
  return { ...o, seconds_since_confirmed: age, status: age < 10 ? "confirmed" : age < 30 ? "preparing" : "served" };
}
function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.round(Math.sqrt(x * x + y * y) * 6371000);
}
function nearby(at: { lat: number; lng: number }): Restaurant[] {
  return restaurants
    .map((r) => {
      const d = distance(at, r);
      return { ...r, distance_m: d, inside: d <= r.geofence_m };
    })
    .sort((a, b) => a.distance_m! - b.distance_m!);
}
function overview(c: MockConversation): ConversationOverview {
  const { messages, ...rest } = c;
  return {
    ...rest,
    message_count: messages.length,
    helpful_count: messages.filter((m) => m.feedback?.helpful).length,
    unhelpful_count: messages.filter((m) => m.feedback && !m.feedback.helpful).length,
  };
}

// ---------------------------------------------------------------- REST

export async function mockFetch(method: string, path: string, body: unknown, token: string | null): Promise<Response> {
  await sleep(150);
  const user = userFor(token);
  if (!user) return err(401, "unauthorized", "Not signed in");
  const url = new URL(path, "http://mock");
  const p = url.pathname;
  const b = (body ?? {}) as Record<string, any>;
  let m: RegExpMatchArray | null;

  if (p.startsWith("/admin") && !user.admin) return err(403, "not_allowed", "Admins only");

  if (method === "GET" && p === "/me") return json(me(user));
  if (method === "PATCH" && p === "/me") {
    if (b.locale) user.locale = b.locale;
    if (b.display_name) user.display_name = b.display_name;
    return json(me(user));
  }
  if (method === "GET" && p === "/me/memory") {
    return json({
      preferences: preferences.filter((x) => x.user_id === user.id && x.status === "active"),
      affinities: user.id === LAYLA
        ? [
            { attribute_type: "dish_family", attribute_value: "butter chicken", score: 1.8, signals: 2, last_signal_at: daysAgo(30) },
            { attribute_type: "cuisine", attribute_value: "indian", score: 1.2, signals: 3, last_signal_at: daysAgo(30) },
            { attribute_type: "tag", attribute_value: "truffle", score: -0.4, signals: 1, last_signal_at: daysAgo(14) },
          ]
        : [],
      recent_ratings: [],
    });
  }
  if (method === "DELETE" && (m = p.match(/^\/me\/preferences\/(.+)$/))) {
    const x = preferences.find((y) => y.id === m![1] && y.user_id === user.id);
    if (!x) return err(404, "not_found", "Preference not found");
    x.status = "retracted";
    return json(x);
  }
  if (method === "GET" && p === "/restaurants") {
    const lat = url.searchParams.get("lat"), lng = url.searchParams.get("lng");
    return json(lat && lng ? nearby({ lat: +lat, lng: +lng }) : restaurants);
  }
  if (method === "GET" && p === "/menu-items") {
    const ids = (url.searchParams.get("ids") ?? "").split(",").filter(Boolean);
    return json(ids.map((id) => menu.find((x) => x.id === id)).filter(Boolean));
  }
  if (method === "GET" && p === "/conversations") {
    return json(conversations.filter((c) => c.user_id === user.id).map(overview).sort((a, b) => b.updated_at.localeCompare(a.updated_at)));
  }
  if ((m = p.match(/^\/conversations\/([^/]+)$/))) {
    const c = conversations.find((x) => x.id === m![1] && x.user_id === user.id);
    if (!c) return err(404, "not_found", "Conversation not found");
    if (method === "GET") {
      return json({
        conversation: overview(c),
        current_restaurant: restaurants.find((r) => r.id === c.current_restaurant_id) ?? null,
        messages: c.messages,
      });
    }
    if (method === "PATCH") {
      c.title = b.title;
      return json(overview(c));
    }
    if (method === "DELETE") {
      conversations.splice(conversations.indexOf(c), 1);
      return json(null, 204);
    }
  }
  if (method === "POST" && (m = p.match(/^\/messages\/([^/]+)\/feedback$/))) {
    const msg = conversations.flatMap((c) => c.messages).find((x) => x.id === m![1]);
    if (!msg) return err(404, "not_found", "Message not found");
    msg.feedback = { message_id: msg.id, helpful: b.helpful, comment: b.comment ?? null, created_at: now() };
    return json(msg.feedback);
  }
  if (method === "POST" && p === "/chat") return chat(user, b);

  if (method === "GET" && p === "/orders") return json(orders.filter((o) => o.user_id === user.id).map(deriveStatus));
  if ((m = p.match(/^\/orders\/([^/]+)(?:\/(confirm|cancel|ratings))?$/))) {
    const o = orders.find((x) => x.id === m![1]);
    if (!o || (o.user_id !== user.id && !user.admin)) return err(404, "not_found", "Order not found");
    const action = m[2];
    if (method === "GET" && !action) return json(deriveStatus(o));
    if (action === "confirm") {
      if (o.lifecycle !== "draft") return err(409, "conflict", "Order is not a draft");
      o.lifecycle = "confirmed";
      o.confirmed_at = now();
      return json(deriveStatus(o));
    }
    if (action === "cancel") {
      o.lifecycle = "cancelled";
      return json(deriveStatus(o));
    }
    if (action === "ratings") {
      if (deriveStatus(o).status !== "served") return err(422, "invalid_input", "Order not served yet");
      for (const r of b.ratings as { order_item_id: string; stars: number; comment?: string }[]) {
        const line = o.items.find((l) => l.id === r.order_item_id);
        if (line) line.rating = { id: crypto.randomUUID(), order_item_id: line.id, menu_item_id: line.menu_item_id, stars: r.stars, comment: r.comment ?? null, created_at: now() };
      }
      return json(deriveStatus(o));
    }
  }

  // ---- admin
  if (method === "GET" && p === "/admin/settings") return json(settings);
  if (method === "PUT" && p === "/admin/settings") {
    const provider = b.provider ?? settings.settings.provider;
    if (!settings.keys.find((k) => k.provider === provider)?.has_key) return err(422, "invalid_input", `No API key stored for ${provider}`);
    settings = { ...settings, settings: { ...settings.settings, ...b, updated_at: now() } };
    return json(settings.settings);
  }
  if ((m = p.match(/^\/admin\/provider-keys\/(\w+)$/))) {
    settings.keys = settings.keys.map((k) => (k.provider === m![1] ? { ...k, has_key: method === "PUT", updated_at: now() } : k));
    return json(null, 204);
  }
  if (method === "GET" && p === "/admin/models") {
    const provider = url.searchParams.get("provider");
    const list: Record<string, string[]> = {
      openrouter: ["google/gemini-3.5-flash-lite", "google/gemini-3.8-flash", "anthropic/claude-sonnet-4.5", "openai/gpt-5-mini"],
      gemini: ["gemini-3.8-flash"],
      openai: ["gpt-5-mini"],
      anthropic: ["claude-sonnet-4-5"],
    };
    const labels: Record<string, string> = {
      "google/gemini-3.5-flash-lite": "Gemini Flash-Lite (latest, default)",
      "google/gemini-3.8-flash": "Gemini Flash (latest)",
    };
    return json((list[provider ?? "openrouter"] ?? []).map((id) => ({ id, name: labels[id] ?? id })));
  }
  if (method === "GET" && p === "/admin/conversations") {
    const userId = url.searchParams.get("user_id");
    return json(conversations.filter((c) => !userId || c.user_id === userId).map(overview));
  }
  if (method === "GET" && (m = p.match(/^\/admin\/conversations\/([^/]+)$/))) {
    const c = conversations.find((x) => x.id === m![1]);
    return c ? json({ conversation: overview(c), messages: c.messages }) : err(404, "not_found", "Conversation not found");
  }
  if (method === "GET" && p === "/admin/overview") {
    const diners = users.filter((u) => !u.admin);
    const ref = (id: string) => ({ id, display_name: users.find((u) => u.id === id)?.display_name ?? id });
    const active = preferences.filter((x) => diners.some((u) => u.id === x.user_id) && x.status === "active");
    const count = (kind: string) => {
      const by = new Map<string, Set<string>>();
      active.filter((x) => x.kind === kind).forEach((x) => by.set(x.subject, (by.get(x.subject) ?? new Set()).add(x.user_id)));
      return [...by].map(([label, ids]) => ({ label, count: ids.size, users: [...ids].map(ref) }));
    };
    const served = orders.filter((o) => deriveStatus(o).status === "served");
    const revenue = served.reduce((n, o) => n + Number(o.total), 0);
    const fb = conversations.flatMap((c) => c.messages.filter((x) => x.feedback));
    const helpful = fb.filter((x) => x.feedback!.helpful).length;
    const lang = (t: string) => (/[\u0600-\u06FF]/.test(t) ? "ar" : "en") as "en" | "ar";
    const ov: AdminOverview = {
      generated_at: new Date().toISOString(), users_total: diners.length,
      users_active_7d: new Set(conversations.map((c) => c.user_id)).size, users_active_30d: new Set(conversations.map((c) => c.user_id)).size,
      conversations: conversations.length, user_messages: conversations.flatMap((c) => c.messages.filter((x) => x.role === "user")).length,
      orders_served: served.length, revenue, avg_order_value: served.length ? revenue / served.length : null,
      ratings: 0, avg_rating: null, feedback_total: fb.length, feedback_helpful_pct: fb.length ? Math.round((1000 * helpful) / fb.length) / 10 : null,
      top_restaurants: [], top_dishes: [],
      top_cuisines: [{ cuisine: "indian", users: 1, score: 1.8, user_refs: [ref(LAYLA)] }],
      allergies: count("allergy"), diets: count("diet"), likes: count("like"), dislikes: count("dislike"), spice: [], budget: [],
      preferences_total: preferences.length, preferences_active: active.length,
      preferences_superseded: preferences.filter((x) => x.status === "superseded").length,
      preferences_retracted: preferences.filter((x) => x.status === "retracted").length,
      preferences_per_user: null,
      languages: (["en", "ar"] as const).map((code) => ({ label: code, count: conversations.filter((c) => lang(c.title) === code).length, users: [] })),
      recent: conversations.slice(0, 10).map((c) => ({ id: c.id, user_id: c.user_id, display_name: ref(c.user_id).display_name, email: c.email, title: c.title, language: lang(c.title), message_count: c.messages.length, updated_at: c.updated_at })),
    };
    return json(ov);
  }
  if (method === "GET" && p === "/admin/feedback/stats") {
    const all = conversations.flatMap((c) => c.messages.filter((x) => x.feedback).map((x) => ({ c, x })));
    const helpful = all.filter(({ x }) => x.feedback!.helpful).length;
    const stats: FeedbackStats = {
      total: all.length, helpful, not_helpful: all.length - helpful,
      helpful_pct: all.length ? Math.round((helpful / all.length) * 1000) / 10 : null,
      recent: all.map(({ c, x }) => ({ ...x.feedback!, conversation_id: c.id, user_email: c.email, message_excerpt: x.content.slice(0, 120) })),
    };
    return json(stats);
  }
  if (method === "GET" && p === "/admin/users") {
    return json(users.map<UserOverview>((u) => ({
      id: u.id, email: u.email, display_name: u.display_name, created_at: daysAgo(60),
      active_preferences: preferences.filter((x) => x.user_id === u.id && x.status === "active").length,
      orders_count: orders.filter((o) => o.user_id === u.id).length, ratings_count: 0,
      conversations_count: conversations.filter((c) => c.user_id === u.id).length,
      last_active_at: conversations.find((c) => c.user_id === u.id)?.updated_at ?? null,
    })));
  }
  if (method === "GET" && (m = p.match(/^\/admin\/users\/([^/]+)$/))) {
    const u = users.find((x) => x.id === m![1]);
    if (!u) return err(404, "not_found", "User not found");
    const detail: AdminUserDetail = {
      profile: { id: u.id, email: u.email, display_name: u.display_name, locale: u.locale, created_at: daysAgo(60) },
      preferences: preferences.filter((x) => x.user_id === u.id),
      affinities: u.id === LAYLA ? [{ attribute_type: "dish_family", attribute_value: "butter chicken", score: 1.8, signals: 2, last_signal_at: daysAgo(30) }] : [],
      orders: orders.filter((o) => o.user_id === u.id).map(deriveStatus),
      summary: summaries.get(u.id) ?? null,
    };
    return json(detail);
  }
  if (method === "POST" && (m = p.match(/^\/admin\/users\/([^/]+)\/summary$/))) {
    const u = users.find((x) => x.id === m![1]);
    if (!u) return err(404, "not_found", "User not found");
    if (!summaries.has(u.id) || url.searchParams.get("refresh") === "true") {
      await sleep(600);
      summaries.set(u.id, {
        user_id: u.id, model: settings.settings.model, generated_at: now(),
        summary: `- ${u.display_name} (mock summary).\n- Loves spicy, creamy Indian dishes.\n- Spice tolerance went up from 2 to 3 over the last month.\n- Avoids mushrooms.`,
      });
    }
    return json(summaries.get(u.id));
  }
  return err(404, "not_found", `Mock has no route for ${method} ${p}`);
}

function me(u: (typeof users)[number]): Me {
  return { id: u.id, email: u.email, display_name: u.display_name, locale: u.locale, role: u.admin ? "admin" : "user" };
}

// ---------------------------------------------------------------- scripted chat (SSE)

function chat(user: (typeof users)[number], b: Record<string, any>): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) => controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      let conv = conversations.find((c) => c.id === b.conversation_id && c.user_id === user.id);
      if (!conv) {
        conv = {
          id: crypto.randomUUID(), user_id: user.id, title: String(b.message).slice(0, 60), current_restaurant_id: null,
          created_at: now(), updated_at: now(), email: user.email, display_name: user.display_name,
          message_count: 0, helpful_count: 0, unhelpful_count: 0, messages: [],
        };
        conversations.push(conv);
      }
      send("conversation", { conversation_id: conv.id, title: conv.title });
      conv.messages.push({ id: crypto.randomUUID(), conversation_id: conv.id, role: "user", content: b.message, tool_calls: null, created_at: now(), feedback: null });

      const tools: ToolCallLog[] = [];
      const tool = async (name: string, args: Record<string, unknown>, summary: string) => {
        const id = crypto.randomUUID();
        send("tool_call", { id, name, args });
        await sleep(500);
        send("tool_result", { id, name, ok: true, summary });
        tools.push({ name, args, ok: true, summary });
      };
      const setRestaurant = (r: Restaurant) => {
        conv!.current_restaurant_id = r.id;
        send("restaurant", { restaurant_id: r.id, name: r.name, name_ar: r.name_ar });
      };

      const text = String(b.message).toLowerCase();
      const named = restaurants.find((r) => text.includes(r.name.toLowerCase()) || b.message.includes(r.name_ar));
      let reply: string;

      if (b.restaurant_id || named) {
        const r = restaurants.find((x) => x.id === b.restaurant_id) ?? named!;
        await tool("set_current_restaurant", { restaurant_id: r.id }, `Now at ${r.name}`);
        setRestaurant(r);
        reply = recommend(r);
        await tool("recommend", { request: "" }, "3 candidates");
      } else if (b.location) {
        await tool("resolve_location", {}, "Found nearby restaurants");
        const r = nearby(b.location)[0];
        setRestaurant(r);
        reply = `The closest place to your pin is **${r.name}** (${r.cuisine}). ` + recommend(r);
      } else if (/order|اطلب|أريد/.test(text) && conv.current_restaurant_id) {
        const item = menu.find((x) => text.includes(x.name.toLowerCase())) ?? menu.find((x) => x.restaurant_id === conv!.current_restaurant_id)!;
        const r = restaurants.find((x) => x.id === item.restaurant_id)!;
        const side = menu.find((x) => x.restaurant_id === r.id && x.category === "side");
        const lines = [item, ...(side ? [side] : [])].map((x) => ({
          id: crypto.randomUUID(), menu_item_id: x.id, name: x.name, unit_price: x.price, quantity: 1, note: null, line_total: x.price, rating: null,
        }));
        const order: Order = {
          id: crypto.randomUUID(), user_id: user.id, restaurant_id: r.id, restaurant_name: r.name, conversation_id: conv.id,
          lifecycle: "draft", status: "draft", total: lines.reduce((s, l) => s + l.line_total, 0), created_at: now(),
          confirmed_at: null, seconds_since_confirmed: null, items: lines,
        };
        orders.push(order);
        await tool("propose_order", { items: lines.map((l) => ({ menu_item_id: l.menu_item_id, quantity: 1 })) }, `Draft order, ${lines.length} items`);
        reply = `Here's your order${side ? ` — I added a ${side.name} on the side` : ""}. Review it and tap **Confirm** when you're ready.\n\n\`\`\`openui-lang\nroot = Reply([order, next])\norder = OrderCard("${order.id}")\nnext = QuickReplies(["Add a drink", "Something else"])\n\`\`\``;
      } else if (/spic|vegetarian|allerg|حار|نباتي/.test(text)) {
        await tool("remember_preference", { kind: "like", subject: text.slice(0, 30) }, "Remembered your preference");
        reply = "Got it — I'll remember that for every restaurant. 👍";
        if (!conv.current_restaurant_id) reply += " Where are you eating today?\n\n```openui-lang\nroot = Reply([picker])\npicker = RestaurantPicker()\n```";
      } else if (conv.current_restaurant_id) {
        const r = restaurants.find((x) => x.id === conv!.current_restaurant_id)!;
        await tool("recommend", { request: b.message }, "3 candidates");
        reply = recommend(r);
      } else {
        await tool("find_restaurant", { query: "" }, `${restaurants.length} restaurants`);
        reply = "Happy to help! Which restaurant are you at? Pick it on the map, or drop a pin where you are.\n\n```openui-lang\nroot = Reply([picker])\npicker = RestaurantPicker()\n```";
      }

      // Stream the reply in small chunks like a model would.
      for (let i = 0; i < reply.length; i += 12) {
        send("delta", { text: reply.slice(i, i + 12) });
        await sleep(25);
      }
      const message: Message = { id: crypto.randomUUID(), conversation_id: conv.id, role: "assistant", content: reply, tool_calls: tools, created_at: now(), feedback: null };
      conv.messages.push(message);
      conv.updated_at = now();
      send("message", { message_id: message.id, content: reply, created_at: message.created_at });
      send("done", {});
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { "Content-Type": "text/event-stream" } });
}

function recommend(r: Restaurant): string {
  const items = menu.filter((x) => x.restaurant_id === r.id).slice(0, 3);
  const cards = items.map((x, i) => `{id: "${x.id}", reason: "${i === 0 ? "Closest match to dishes you rated highly" : "A good pairing"}"}`).join(", ");
  return `Here are my picks at **${r.name}**:\n\n\`\`\`openui-lang\nroot = Reply([cards, next])\ncards = MenuItemCards([${cards}])\nnext = QuickReplies(["Order the ${items[0]?.name ?? "first one"}", "Something vegetarian", "Show desserts"])\n\`\`\``;
}
